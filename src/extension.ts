import * as vscode from 'vscode';
import { ContextEngine } from './core/contextEngine';
import { StatusBarManager } from './ui/statusBar';
import { RankedFilesTreeProvider } from './ui/treeView';
import { createProvider, ContextProvider } from './providers/providers';
import { loadConfig } from './utils/configLoader';
import { Logger } from './utils/logger';
import { SmartContextConfig, ProviderType } from './types';

let contextEngine: ContextEngine;
let statusBar: StatusBarManager;
let treeProvider: RankedFilesTreeProvider;
let currentProvider: ContextProvider;
let config: SmartContextConfig;
let fileWatcher: vscode.FileSystemWatcher;
let debounceTimer: NodeJS.Timeout | undefined;

/**
 * Extension activation
 */
export function activate(context: vscode.ExtensionContext) {
  Logger.initialize();
  Logger.info('Smart Context Loader activating...');

  // Load configuration
  config = loadConfig();

  // Get workspace root
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    Logger.warn('No workspace folder open. Smart Context Loader requires a workspace.');
    vscode.window.showWarningMessage('Smart Context Loader: Please open a workspace folder.');
    return;
  }

  const workspaceRoot = workspaceFolders[0].uri;

  // Initialize components
  contextEngine = new ContextEngine(config, workspaceRoot);
  statusBar = new StatusBarManager();
  treeProvider = new RankedFilesTreeProvider();
  currentProvider = createProvider(config.provider);

  // Register tree view
  const treeView = vscode.window.createTreeView('smartContext.rankedFiles', {
    treeDataProvider: treeProvider,
    showCollapseAll: true,
  });

  // ─── Subscribe to context engine events ───────────────────

  contextEngine.onContextUpdated((result) => {
    statusBar.updateContext(result);
    treeProvider.updateContext(result);
  });

  contextEngine.onIndexingStarted(() => {
    statusBar.setIndexing();
  });

  contextEngine.onIndexingCompleted((fileCount) => {
    Logger.info(`Indexing complete: ${fileCount} files`);
  });

  // ─── Register commands ────────────────────────────────────

  // Show Context Panel (ranked files sidebar)
  context.subscriptions.push(
    vscode.commands.registerCommand('smartContext.showPanel', () => {
      treeView.reveal(undefined as any, { focus: true });
      Logger.info('Context panel shown');
    })
  );

  // Refresh Index
  context.subscriptions.push(
    vscode.commands.registerCommand('smartContext.refreshIndex', async () => {
      vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Smart Context: Rebuilding project index...',
          cancellable: false,
        },
        async () => {
          await contextEngine.refreshIndex();
          vscode.window.showInformationMessage(
            `Smart Context: Index rebuilt — ${contextEngine.getFileCount()} files scanned`
          );
        }
      );
    })
  );

  // Toggle Auto-Load
  context.subscriptions.push(
    vscode.commands.registerCommand('smartContext.toggleAutoLoad', () => {
      config.autoLoad = !config.autoLoad;
      const vsConfig = vscode.workspace.getConfiguration('smartContext');
      vsConfig.update('autoLoad', config.autoLoad, vscode.ConfigurationTarget.Workspace);
      statusBar.setAutoLoadStatus(config.autoLoad);
      vscode.window.showInformationMessage(
        `Smart Context: Auto-load ${config.autoLoad ? 'enabled' : 'disabled'}`
      );
      Logger.info(`Auto-load toggled: ${config.autoLoad}`);
    })
  );

  // Copy Context to Clipboard
  context.subscriptions.push(
    vscode.commands.registerCommand('smartContext.copyContext', async () => {
      // Load fresh context if none exists
      if (!contextEngine.getLastContext()) {
        await contextEngine.loadContext();
      }

      const formatted = contextEngine.getFormattedContext();
      await vscode.env.clipboard.writeText(formatted);

      const lastCtx = contextEngine.getLastContext();
      const fileCount = lastCtx?.files.length || 0;
      const tokens = lastCtx?.totalTokens || 0;
      vscode.window.showInformationMessage(
        `Smart Context: ${fileCount} files (${tokens} tokens) copied to clipboard`
      );
    })
  );

  // Set Token Budget
  context.subscriptions.push(
    vscode.commands.registerCommand('smartContext.setTokenBudget', async () => {
      const options = ['4,000', '8,000', '16,000', '32,000', '64,000', '128,000'];
      const selected = await vscode.window.showQuickPick(options, {
        placeHolder: `Current budget: ${config.tokenBudget.toLocaleString()} tokens`,
        title: 'Set Token Budget',
      });

      if (selected) {
        const newBudget = parseInt(selected.replace(/,/g, ''));
        config.tokenBudget = newBudget;
        const vsConfig = vscode.workspace.getConfiguration('smartContext');
        await vsConfig.update('tokenBudget', newBudget, vscode.ConfigurationTarget.Workspace);
        contextEngine.updateConfig(config);

        // Reload context with new budget
        if (config.autoLoad) {
          await contextEngine.loadContext();
        }

        vscode.window.showInformationMessage(
          `Smart Context: Token budget set to ${newBudget.toLocaleString()}`
        );
      }
    })
  );

  // Switch Provider
  context.subscriptions.push(
    vscode.commands.registerCommand('smartContext.switchProvider', async () => {
      const providers = [
        { label: '$(github) GitHub Copilot', description: 'Opens files as background tabs', value: 'copilot' },
        { label: '$(extensions) Continue.dev', description: 'Registers as context provider', value: 'continue' },
        { label: '$(clippy) Clipboard', description: 'Copy context for any AI tool', value: 'clipboard' },
      ];

      const selected = await vscode.window.showQuickPick(providers, {
        placeHolder: `Current: ${config.provider}`,
        title: 'Switch AI Provider',
      });

      if (selected) {
        config.provider = selected.value as ProviderType;
        currentProvider = createProvider(config.provider);
        const vsConfig = vscode.workspace.getConfiguration('smartContext');
        await vsConfig.update('provider', config.provider, vscode.ConfigurationTarget.Workspace);

        // Reload context with new provider
        const lastCtx = contextEngine.getLastContext();
        if (lastCtx) {
          await currentProvider.loadContext(lastCtx);
        }

        vscode.window.showInformationMessage(
          `Smart Context: Provider switched to ${selected.label}`
        );
      }
    })
  );

  // Show Ranked Files (quick pick)
  context.subscriptions.push(
    vscode.commands.registerCommand('smartContext.showRankedFiles', async () => {
      const lastCtx = contextEngine.getLastContext();
      if (!lastCtx || lastCtx.files.length === 0) {
        vscode.window.showInformationMessage('Smart Context: No files ranked yet. Try refreshing the index.');
        return;
      }

      const items = lastCtx.files.map((file, index) => ({
        label: `${index + 1}. ${file.relativePath}`,
        description: `Score: ${file.score.toFixed(3)} | ${file.tokens} tokens${file.truncated ? ' [truncated]' : ''}`,
        detail: `Import: ${file.breakdown.importProximity.toFixed(2)} | Dir: ${file.breakdown.directoryProximity.toFixed(2)} | Edit: ${file.breakdown.editRecency.toFixed(2)} | Config: ${file.breakdown.configBoost.toFixed(2)}`,
        uri: file.uri,
      }));

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: `${lastCtx.files.length} ranked files (${lastCtx.totalTokens} tokens)`,
        title: 'Ranked Context Files',
      });

      if (selected) {
        await vscode.window.showTextDocument(selected.uri);
      }
    })
  );

  // ─── File system watchers ─────────────────────────────────

  // Watch for file changes in workspace
  fileWatcher = vscode.workspace.createFileSystemWatcher('**/*', false, false, false);

  fileWatcher.onDidChange((uri) => {
    debouncedContextReload(uri, 'change');
  });

  fileWatcher.onDidCreate((uri) => {
    contextEngine.onFileCreated(uri);
  });

  fileWatcher.onDidDelete((uri) => {
    contextEngine.onFileDeleted(uri);
  });

  // ─── Active editor change listener ────────────────────────

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor && config.autoLoad) {
        debouncedContextReload(editor.document.uri, 'editor-change');
      }
    })
  );

  // ─── Document save listener ───────────────────────────────

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((doc) => {
      contextEngine.onFileSaved(doc.uri);
    })
  );

  // ─── Configuration change listener ────────────────────────

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('smartContext')) {
        Logger.info('Configuration changed, reloading...');
        config = loadConfig();
        contextEngine.updateConfig(config);
        currentProvider = createProvider(config.provider);
      }
    })
  );

  // ─── Disposables ──────────────────────────────────────────

  context.subscriptions.push(
    statusBar,
    treeView,
    fileWatcher,
    { dispose: () => contextEngine.dispose() },
    { dispose: () => treeProvider.dispose() },
    { dispose: () => Logger.dispose() }
  );

  // ─── Initial index build ──────────────────────────────────

  contextEngine.initialize().then(() => {
    if (vscode.window.activeTextEditor && config.autoLoad) {
      contextEngine.loadContext(vscode.window.activeTextEditor.document.uri);
    }
  });

  Logger.info('Smart Context Loader activated successfully');
}

/**
 * Debounced context reload to avoid excessive computation
 */
function debouncedContextReload(uri: vscode.Uri, reason: string): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(async () => {
    if (reason === 'change') {
      await contextEngine.onFileSaved(uri);
    }
    if (config.autoLoad) {
      const result = await contextEngine.loadContext();
      if (result.files.length > 0) {
        await currentProvider.loadContext(result);
      }
    }
  }, 500); // 500ms debounce
}

/**
 * Extension deactivation
 */
export function deactivate() {
  Logger.info('Smart Context Loader deactivating...');
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
}

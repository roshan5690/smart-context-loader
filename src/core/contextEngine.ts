import * as vscode from 'vscode';
import { ContextResult, SmartContextConfig, RankedFile } from '../types';
import { DependencyParser } from './dependencyParser';
import { FileRanker } from './fileRanker';
import { ParserRegistry } from '../parsers/parserRegistry';
import { getProjectFiles } from '../utils/fileUtils';
import { Logger } from '../utils/logger';

/**
 * Context Engine
 * Main orchestrator that coordinates dependency parsing, file ranking,
 * and context assembly for AI providers
 */
export class ContextEngine {
  private config: SmartContextConfig;
  private parserRegistry: ParserRegistry;
  private dependencyParser: DependencyParser;
  private fileRanker: FileRanker;
  private projectFiles: vscode.Uri[] = [];
  private workspaceRoot: vscode.Uri;
  private isIndexing: boolean = false;
  private lastContext: ContextResult | null = null;

  // Event emitters
  private _onContextUpdated = new vscode.EventEmitter<ContextResult>();
  readonly onContextUpdated = this._onContextUpdated.event;

  private _onIndexingStarted = new vscode.EventEmitter<void>();
  readonly onIndexingStarted = this._onIndexingStarted.event;

  private _onIndexingCompleted = new vscode.EventEmitter<number>();
  readonly onIndexingCompleted = this._onIndexingCompleted.event;

  constructor(config: SmartContextConfig, workspaceRoot: vscode.Uri) {
    this.config = config;
    this.workspaceRoot = workspaceRoot;

    this.parserRegistry = new ParserRegistry(config.languages);
    this.dependencyParser = new DependencyParser(this.parserRegistry, config.maxFileSize);
    this.fileRanker = new FileRanker(
      config.weights,
      this.dependencyParser,
      workspaceRoot.fsPath,
      config.maxFileSize
    );
  }

  /**
   * Initialize the engine: scan project and build dependency graph
   */
  async initialize(): Promise<void> {
    Logger.info('Initializing context engine...');
    this.isIndexing = true;
    this._onIndexingStarted.fire();

    try {
      // Discover all project files
      this.projectFiles = await getProjectFiles(this.workspaceRoot, this.config.alwaysExclude);
      Logger.info(`Discovered ${this.projectFiles.length} project files`);

      // Build dependency graph
      await this.dependencyParser.buildGraph(this.projectFiles);

      this._onIndexingCompleted.fire(this.projectFiles.length);
      Logger.info('Context engine initialized successfully');
    } catch (error) {
      Logger.error('Failed to initialize context engine', error as Error);
    } finally {
      this.isIndexing = false;
    }
  }

  /**
   * Load context for the current active file
   */
  async loadContext(activeFileUri?: vscode.Uri): Promise<ContextResult> {
    const fileUri = activeFileUri || vscode.window.activeTextEditor?.document.uri;
    if (!fileUri) {
      return this.emptyResult();
    }

    const startTime = Date.now();

    try {
      const rankedFiles = await this.fileRanker.rankFiles(
        fileUri,
        this.projectFiles,
        this.config.tokenBudget,
        this.config.truncationStrategy
      );

      const totalTokens = rankedFiles.reduce((sum, f) => sum + f.tokens, 0);

      const result: ContextResult = {
        files: rankedFiles,
        totalTokens,
        tokenBudget: this.config.tokenBudget,
        loadTimeMs: Date.now() - startTime,
      };

      this.lastContext = result;
      this._onContextUpdated.fire(result);

      return result;
    } catch (error) {
      Logger.error('Failed to load context', error as Error);
      return this.emptyResult();
    }
  }

  /**
   * Handle file save event: update dependency graph incrementally
   */
  async onFileSaved(fileUri: vscode.Uri): Promise<void> {
    Logger.debug(`File saved: ${fileUri.fsPath}`);

    // Update dependency graph for this file
    await this.dependencyParser.updateFile(fileUri);

    // Track the edit
    this.fileRanker.trackEdit(fileUri.fsPath);

    // Refresh context if auto-load is enabled
    if (this.config.autoLoad) {
      await this.loadContext();
    }
  }

  /**
   * Handle file creation: add to project files and parse
   */
  async onFileCreated(fileUri: vscode.Uri): Promise<void> {
    Logger.debug(`File created: ${fileUri.fsPath}`);

    if (!this.projectFiles.some(f => f.fsPath === fileUri.fsPath)) {
      this.projectFiles.push(fileUri);
    }

    await this.dependencyParser.updateFile(fileUri);
  }

  /**
   * Handle file deletion: remove from graph
   */
  onFileDeleted(fileUri: vscode.Uri): void {
    Logger.debug(`File deleted: ${fileUri.fsPath}`);

    this.projectFiles = this.projectFiles.filter(f => f.fsPath !== fileUri.fsPath);
    this.dependencyParser.removeFile(fileUri.fsPath);
  }

  /**
   * Force rebuild the entire index
   */
  async refreshIndex(): Promise<void> {
    Logger.info('Refreshing project index...');
    await this.initialize();
    if (this.config.autoLoad) {
      await this.loadContext();
    }
  }

  /**
   * Get the formatted context as a single string for clipboard/providers
   */
  getFormattedContext(): string {
    if (!this.lastContext || this.lastContext.files.length === 0) {
      return '// No context loaded. Open a file and run Smart Context: Refresh Index';
    }

    const parts: string[] = [
      '// ═══════════════════════════════════════════════════',
      '// Smart Context Loader — Relevant Project Files',
      `// ${this.lastContext.files.length} files | ${this.lastContext.totalTokens} tokens`,
      '// ═══════════════════════════════════════════════════',
      '',
    ];

    for (const file of this.lastContext.files) {
      parts.push(`// ─── ${file.relativePath} (score: ${file.score.toFixed(3)}, ${file.tokens} tokens) ───`);
      if (file.truncated) {
        parts.push('// [truncated to fit token budget]');
      }
      parts.push(file.content || '// content unavailable');
      parts.push('');
    }

    return parts.join('\n');
  }

  /**
   * Get the last computed context
   */
  getLastContext(): ContextResult | null {
    return this.lastContext;
  }

  /**
   * Update configuration
   */
  updateConfig(config: SmartContextConfig): void {
    this.config = config;
    this.parserRegistry.updateLanguages(config.languages);
    this.fileRanker.updateWeights(config.weights);
  }

  /**
   * Get indexing status
   */
  getIsIndexing(): boolean {
    return this.isIndexing;
  }

  /**
   * Get total project file count
   */
  getFileCount(): number {
    return this.projectFiles.length;
  }

  /**
   * Dispose resources
   */
  dispose(): void {
    this._onContextUpdated.dispose();
    this._onIndexingStarted.dispose();
    this._onIndexingCompleted.dispose();
  }

  // ─── Private Methods ──────────────────────────────────────

  private emptyResult(): ContextResult {
    return {
      files: [],
      totalTokens: 0,
      tokenBudget: this.config.tokenBudget,
      loadTimeMs: 0,
    };
  }
}

import * as vscode from 'vscode';
import * as path from 'path';
import { ContextResult, RankedFile } from '../types';

/**
 * Tree Data Provider for the Smart Context sidebar view
 * Shows ranked files with their scores and token counts
 */
export class RankedFilesTreeProvider implements vscode.TreeDataProvider<RankedFileItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<RankedFileItem | undefined | null | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private context: ContextResult | null = null;

  /**
   * Update the tree with new context data
   */
  updateContext(context: ContextResult): void {
    this.context = context;
    this._onDidChangeTreeData.fire();
  }

  /**
   * Clear the tree
   */
  clear(): void {
    this.context = null;
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: RankedFileItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: RankedFileItem): Thenable<RankedFileItem[]> {
    if (element) {
      // Child items: score breakdown
      return Promise.resolve(element.getBreakdownItems());
    }

    if (!this.context || this.context.files.length === 0) {
      return Promise.resolve([
        new RankedFileItem(
          'No context loaded',
          'Open a file and use Smart Context: Refresh Index',
          0,
          0,
          vscode.TreeItemCollapsibleState.None
        ),
      ]);
    }

    // Root items: ranked files
    const items = this.context.files.map((file, index) => {
      const item = new RankedFileItem(
        file.relativePath,
        `Score: ${file.score.toFixed(3)} | ${file.tokens} tokens${file.truncated ? ' [truncated]' : ''}`,
        file.score,
        file.tokens,
        vscode.TreeItemCollapsibleState.Collapsed,
        file
      );
      item.command = {
        command: 'vscode.open',
        title: 'Open File',
        arguments: [file.uri],
      };
      item.contextValue = 'rankedFile';
      item.iconPath = this.getFileIcon(file.relativePath);

      // Rank badge
      if (index < 3) {
        item.description = `#${index + 1} — ${file.tokens} tok`;
      } else {
        item.description = `${file.tokens} tok`;
      }

      return item;
    });

    return Promise.resolve(items);
  }

  private getFileIcon(filePath: string): vscode.ThemeIcon {
    const ext = path.extname(filePath).toLowerCase();
    const iconMap: Record<string, string> = {
      '.ts': 'symbol-class',
      '.tsx': 'symbol-class',
      '.js': 'symbol-method',
      '.jsx': 'symbol-method',
      '.py': 'symbol-namespace',
      '.json': 'json',
      '.yml': 'gear',
      '.yaml': 'gear',
      '.env': 'key',
      '.md': 'book',
    };
    return new vscode.ThemeIcon(iconMap[ext] || 'file');
  }

  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}

/**
 * Tree item representing a ranked file
 */
export class RankedFileItem extends vscode.TreeItem {
  private rankedFile?: RankedFile;

  constructor(
    label: string,
    public readonly detail: string,
    public readonly score: number,
    public readonly tokens: number,
    collapsibleState: vscode.TreeItemCollapsibleState,
    rankedFile?: RankedFile
  ) {
    super(label, collapsibleState);
    this.tooltip = detail;
    this.rankedFile = rankedFile;
  }

  /**
   * Get breakdown items for the score components
   */
  getBreakdownItems(): RankedFileItem[] {
    if (!this.rankedFile) { return []; }

    const b = this.rankedFile.breakdown;
    const items: RankedFileItem[] = [];

    if (b.importProximity > 0) {
      items.push(new RankedFileItem(
        `Import Proximity: ${b.importProximity.toFixed(3)}`,
        'Based on import/require distance',
        b.importProximity, 0,
        vscode.TreeItemCollapsibleState.None
      ));
    }
    if (b.symbolUsage > 0) {
      items.push(new RankedFileItem(
        `Symbol Usage: ${b.symbolUsage.toFixed(3)}`,
        'Based on shared symbol references',
        b.symbolUsage, 0,
        vscode.TreeItemCollapsibleState.None
      ));
    }
    if (b.editRecency > 0) {
      items.push(new RankedFileItem(
        `Edit Recency: ${b.editRecency.toFixed(3)}`,
        'Based on how recently the file was edited',
        b.editRecency, 0,
        vscode.TreeItemCollapsibleState.None
      ));
    }
    if (b.gitCoChange > 0) {
      items.push(new RankedFileItem(
        `Git Co-Change: ${b.gitCoChange.toFixed(3)}`,
        'Based on git commit history',
        b.gitCoChange, 0,
        vscode.TreeItemCollapsibleState.None
      ));
    }
    if (b.directoryProximity > 0) {
      items.push(new RankedFileItem(
        `Dir Proximity: ${b.directoryProximity.toFixed(3)}`,
        'Based on folder distance',
        b.directoryProximity, 0,
        vscode.TreeItemCollapsibleState.None
      ));
    }
    if (b.configBoost > 0) {
      items.push(new RankedFileItem(
        `Config Boost: ${b.configBoost.toFixed(3)}`,
        'Configuration file bonus',
        b.configBoost, 0,
        vscode.TreeItemCollapsibleState.None
      ));
    }

    return items;
  }
}

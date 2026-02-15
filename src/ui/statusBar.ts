import * as vscode from 'vscode';
import { ContextResult } from '../types';

/**
 * Status Bar Manager
 * Shows context loading status, token usage, and file count in the VS Code status bar
 */
export class StatusBarManager {
  private statusBarItem: vscode.StatusBarItem;
  private isIndexing: boolean = false;

  constructor() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'smartContext.showPanel';
    this.statusBarItem.tooltip = 'Smart Context Loader — Click to show context panel';
    this.setIdle();
    this.statusBarItem.show();
  }

  /**
   * Update status bar with context result
   */
  updateContext(context: ContextResult): void {
    const fileCount = context.files.length;
    const tokenPercent = Math.round((context.totalTokens / context.tokenBudget) * 100);

    this.statusBarItem.text = `$(file-code) SCL: ${this.formatTokens(context.totalTokens)}/${this.formatTokens(context.tokenBudget)} | ${fileCount} files`;

    // Color coding based on token usage
    if (tokenPercent >= 90) {
      this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    } else {
      this.statusBarItem.backgroundColor = undefined;
    }

    this.statusBarItem.tooltip = this.buildTooltip(context);
  }

  /**
   * Show indexing state
   */
  setIndexing(): void {
    this.isIndexing = true;
    this.statusBarItem.text = '$(sync~spin) SCL: Indexing...';
    this.statusBarItem.backgroundColor = undefined;
    this.statusBarItem.tooltip = 'Smart Context Loader — Building project index...';
  }

  /**
   * Show idle state
   */
  setIdle(): void {
    this.isIndexing = false;
    this.statusBarItem.text = '$(file-code) SCL: Ready';
    this.statusBarItem.backgroundColor = undefined;
    this.statusBarItem.tooltip = 'Smart Context Loader — Open a file to load context';
  }

  /**
   * Show error state
   */
  setError(message: string): void {
    this.statusBarItem.text = '$(error) SCL: Error';
    this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
    this.statusBarItem.tooltip = `Smart Context Loader — Error: ${message}`;
  }

  /**
   * Show auto-load status
   */
  setAutoLoadStatus(enabled: boolean): void {
    if (!this.isIndexing) {
      const prefix = enabled ? '$(file-code)' : '$(file-code) [PAUSED]';
      // Keep current text but update icon
      const currentText = this.statusBarItem.text;
      if (currentText.includes('SCL:')) {
        this.statusBarItem.text = currentText.replace(/^\$\([^)]+\)(\s*\[PAUSED\])?/, prefix);
      }
    }
  }

  /**
   * Dispose the status bar item
   */
  dispose(): void {
    this.statusBarItem.dispose();
  }

  // ─── Private Methods ──────────────────────────────────────

  private formatTokens(tokens: number): string {
    if (tokens >= 1000) {
      return `${(tokens / 1000).toFixed(1)}K`;
    }
    return tokens.toString();
  }

  private buildTooltip(context: ContextResult): string {
    const lines = [
      'Smart Context Loader',
      '─────────────────────',
      `Files loaded: ${context.files.length}`,
      `Tokens used: ${context.totalTokens.toLocaleString()} / ${context.tokenBudget.toLocaleString()}`,
      `Load time: ${context.loadTimeMs}ms`,
      '',
      'Top files:',
    ];

    const topFiles = context.files.slice(0, 5);
    for (const file of topFiles) {
      lines.push(`  ${file.relativePath} (${file.score.toFixed(3)}, ${file.tokens} tok)`);
    }

    if (context.files.length > 5) {
      lines.push(`  ... and ${context.files.length - 5} more`);
    }

    lines.push('', 'Click to show context panel');

    return lines.join('\n');
  }
}

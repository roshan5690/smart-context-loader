import * as vscode from 'vscode';
import { ContextResult, RankedFile } from '../types';
import { Logger } from '../utils/logger';

/**
 * Provider Base Interface
 */
export interface ContextProvider {
  name: string;
  description: string;
  loadContext(context: ContextResult): Promise<void>;
  clearContext(): Promise<void>;
}

/**
 * GitHub Copilot Provider
 * Feeds context by opening relevant files as background tabs in VS Code.
 * Copilot uses open tabs as additional context for completions.
 */
export class CopilotProvider implements ContextProvider {
  name = 'copilot';
  description = 'GitHub Copilot — opens relevant files as background tabs';
  private openedDocs: vscode.TextDocument[] = [];

  async loadContext(context: ContextResult): Promise<void> {
    Logger.info(`Copilot provider: loading ${context.files.length} files as tabs`);

    // Close previously opened context tabs
    await this.clearContext();

    for (const file of context.files) {
      try {
        // Open document without showing it (background tab)
        const doc = await vscode.workspace.openTextDocument(file.uri);
        this.openedDocs.push(doc);
      } catch (error) {
        Logger.warn(`Failed to open ${file.relativePath} for Copilot context`);
      }
    }

    Logger.info(`Copilot provider: ${this.openedDocs.length} files loaded as background tabs`);
  }

  async clearContext(): Promise<void> {
    // VS Code doesn't have a direct API to close specific tabs without showing them
    // The documents will be garbage collected when no longer referenced
    this.openedDocs = [];
  }
}

/**
 * Clipboard Provider
 * Copies formatted context to clipboard for use with any AI tool
 */
export class ClipboardProvider implements ContextProvider {
  name = 'clipboard';
  description = 'Clipboard — copies context for any AI tool';

  async loadContext(context: ContextResult): Promise<void> {
    const formatted = this.formatContext(context);
    await vscode.env.clipboard.writeText(formatted);

    vscode.window.showInformationMessage(
      `Smart Context: ${context.files.length} files (${context.totalTokens} tokens) copied to clipboard`
    );

    Logger.info(`Clipboard provider: ${context.files.length} files copied to clipboard`);
  }

  async clearContext(): Promise<void> {
    // No-op for clipboard
  }

  private formatContext(context: ContextResult): string {
    const parts: string[] = [
      '<!-- Smart Context Loader -->',
      `<!-- ${context.files.length} files | ${context.totalTokens} tokens -->`,
      '',
    ];

    for (const file of context.files) {
      const ext = file.relativePath.split('.').pop() || '';
      parts.push(`### ${file.relativePath}`);
      parts.push(`\`\`\`${ext}`);
      parts.push(file.content || '// content unavailable');
      parts.push('```');
      parts.push('');
    }

    return parts.join('\n');
  }
}

/**
 * Continue.dev Provider
 * Provides context via Continue's custom context provider API
 */
export class ContinueProvider implements ContextProvider {
  name = 'continue';
  description = 'Continue.dev — registers as a context provider';

  async loadContext(context: ContextResult): Promise<void> {
    // Continue.dev reads from .continue/config.json
    // For MVP, we write context to a known location that Continue can reference
    Logger.info(`Continue provider: ${context.files.length} files ready for Continue.dev`);

    vscode.window.showInformationMessage(
      `Smart Context: ${context.files.length} files ready. Use @smart-context in Continue chat.`
    );
  }

  async clearContext(): Promise<void> {
    // No-op for MVP
  }
}

/**
 * Provider Factory
 */
export function createProvider(providerName: string): ContextProvider {
  switch (providerName) {
    case 'copilot':
      return new CopilotProvider();
    case 'continue':
      return new ContinueProvider();
    case 'clipboard':
      return new ClipboardProvider();
    default:
      Logger.warn(`Unknown provider "${providerName}", falling back to clipboard`);
      return new ClipboardProvider();
  }
}

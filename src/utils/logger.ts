import * as vscode from 'vscode';

export class Logger {
  private static outputChannel: vscode.OutputChannel;

  static initialize(): void {
    this.outputChannel = vscode.window.createOutputChannel('Smart Context Loader');
  }

  static info(message: string, ...args: any[]): void {
    const formatted = `[INFO  ${this.timestamp()}] ${message}`;
    this.outputChannel.appendLine(args.length ? `${formatted} ${JSON.stringify(args)}` : formatted);
  }

  static warn(message: string, ...args: any[]): void {
    const formatted = `[WARN  ${this.timestamp()}] ${message}`;
    this.outputChannel.appendLine(args.length ? `${formatted} ${JSON.stringify(args)}` : formatted);
  }

  static error(message: string, error?: Error): void {
    const formatted = `[ERROR ${this.timestamp()}] ${message}`;
    this.outputChannel.appendLine(error ? `${formatted}\n${error.stack}` : formatted);
  }

  static debug(message: string, ...args: any[]): void {
    const formatted = `[DEBUG ${this.timestamp()}] ${message}`;
    this.outputChannel.appendLine(args.length ? `${formatted} ${JSON.stringify(args)}` : formatted);
  }

  static show(): void {
    this.outputChannel.show();
  }

  static dispose(): void {
    this.outputChannel?.dispose();
  }

  private static timestamp(): string {
    return new Date().toISOString().substring(11, 23);
  }
}

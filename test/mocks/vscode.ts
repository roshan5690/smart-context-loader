/**
 * VS Code API Mock for unit testing
 * Mocks the essential VS Code APIs used by the extension
 */

export const Uri = {
  file: (path: string) => ({
    fsPath: path,
    path: path,
    scheme: 'file',
    authority: '',
    query: '',
    fragment: '',
    with: jest.fn(),
    toString: () => path,
    toJSON: () => ({ scheme: 'file', path }),
  }),
  parse: (str: string) => Uri.file(str),
};

export const workspace = {
  getConfiguration: jest.fn().mockReturnValue({
    get: jest.fn((key: string, defaultValue: any) => defaultValue),
    update: jest.fn(),
  }),
  workspaceFolders: [
    { uri: Uri.file('/test-workspace'), name: 'test', index: 0 },
  ],
  findFiles: jest.fn().mockResolvedValue([]),
  createFileSystemWatcher: jest.fn().mockReturnValue({
    onDidChange: jest.fn(),
    onDidCreate: jest.fn(),
    onDidDelete: jest.fn(),
    dispose: jest.fn(),
  }),
  onDidSaveTextDocument: jest.fn(),
  onDidChangeConfiguration: jest.fn(),
  fs: {
    stat: jest.fn().mockResolvedValue({ size: 1024 }),
    readFile: jest.fn().mockResolvedValue(Buffer.from('')),
  },
};

export const window = {
  createStatusBarItem: jest.fn().mockReturnValue({
    text: '',
    tooltip: '',
    command: '',
    backgroundColor: undefined,
    show: jest.fn(),
    hide: jest.fn(),
    dispose: jest.fn(),
  }),
  createOutputChannel: jest.fn().mockReturnValue({
    appendLine: jest.fn(),
    show: jest.fn(),
    dispose: jest.fn(),
  }),
  showInformationMessage: jest.fn(),
  showWarningMessage: jest.fn(),
  showQuickPick: jest.fn(),
  createTreeView: jest.fn().mockReturnValue({
    reveal: jest.fn(),
    dispose: jest.fn(),
  }),
  onDidChangeActiveTextEditor: jest.fn(),
  activeTextEditor: undefined,
};

export const commands = {
  registerCommand: jest.fn(),
};

export const env = {
  clipboard: {
    writeText: jest.fn(),
    readText: jest.fn().mockResolvedValue(''),
  },
};

export enum StatusBarAlignment {
  Left = 1,
  Right = 2,
}

export enum TreeItemCollapsibleState {
  None = 0,
  Collapsed = 1,
  Expanded = 2,
}

export enum ConfigurationTarget {
  Global = 1,
  Workspace = 2,
  WorkspaceFolder = 3,
}

export enum ProgressLocation {
  SourceControl = 1,
  Window = 10,
  Notification = 15,
}

export class EventEmitter {
  private listeners: Function[] = [];
  event = (listener: Function) => {
    this.listeners.push(listener);
    return { dispose: () => { this.listeners = this.listeners.filter(l => l !== listener); } };
  };
  fire(data?: any) { this.listeners.forEach(l => l(data)); }
  dispose() { this.listeners = []; }
}

export class ThemeColor {
  constructor(public id: string) {}
}

export class ThemeIcon {
  constructor(public id: string) {}
}

export class RelativePattern {
  constructor(public base: any, public pattern: string) {}
}

export class TreeItem {
  label: string;
  collapsibleState: TreeItemCollapsibleState;
  description?: string;
  tooltip?: string;
  command?: any;
  contextValue?: string;
  iconPath?: any;

  constructor(label: string, collapsibleState: TreeItemCollapsibleState = TreeItemCollapsibleState.None) {
    this.label = label;
    this.collapsibleState = collapsibleState;
  }
}

import { ImportInfo } from '../types';
import { TypeScriptParser } from './typescript';
import { PythonParser } from './python';
import { getLanguageFromExtension } from '../utils/fileUtils';

/**
 * Parser interface that all language parsers must implement
 */
export interface LanguageParser {
  parseImports(content: string, filePath: string): ImportInfo[];
  getSupportedExtensions(): string[];
}

/**
 * Parser Registry
 * Factory for getting the appropriate parser for a file based on its extension
 */
export class ParserRegistry {
  private parsers: Map<string, LanguageParser> = new Map();
  private enabledLanguages: Record<string, boolean>;

  constructor(enabledLanguages: Record<string, boolean>) {
    this.enabledLanguages = enabledLanguages;
    this.registerDefaultParsers();
  }

  /**
   * Register built-in parsers
   */
  private registerDefaultParsers(): void {
    if (this.enabledLanguages['typescript'] !== false) {
      const tsParser = new TypeScriptParser();
      this.parsers.set('typescript', tsParser);
    }

    if (this.enabledLanguages['javascript'] !== false) {
      // TypeScript parser handles JS too
      const jsParser = new TypeScriptParser();
      this.parsers.set('javascript', jsParser);
    }

    if (this.enabledLanguages['python'] !== false) {
      const pyParser = new PythonParser();
      this.parsers.set('python', pyParser);
    }
  }

  /**
   * Get the parser for a given file path
   */
  getParser(filePath: string): LanguageParser | null {
    const language = getLanguageFromExtension(filePath);
    if (!language) { return null; }
    return this.parsers.get(language) || null;
  }

  /**
   * Parse imports from a file
   */
  parseImports(content: string, filePath: string): ImportInfo[] {
    const parser = this.getParser(filePath);
    if (!parser) { return []; }

    try {
      return parser.parseImports(content, filePath);
    } catch {
      return [];
    }
  }

  /**
   * Check if a file type is supported
   */
  isSupported(filePath: string): boolean {
    return this.getParser(filePath) !== null;
  }

  /**
   * Get all supported extensions
   */
  getAllSupportedExtensions(): string[] {
    const extensions = new Set<string>();
    for (const parser of this.parsers.values()) {
      for (const ext of parser.getSupportedExtensions()) {
        extensions.add(ext);
      }
    }
    return [...extensions];
  }

  /**
   * Update enabled languages (e.g., from settings change)
   */
  updateLanguages(enabledLanguages: Record<string, boolean>): void {
    this.enabledLanguages = enabledLanguages;
    this.parsers.clear();
    this.registerDefaultParsers();
  }
}

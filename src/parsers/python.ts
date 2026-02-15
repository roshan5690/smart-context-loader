import * as path from 'path';
import * as fs from 'fs';
import { ImportInfo } from '../types';

/**
 * Python Import Parser
 * Parses import and from...import statements
 */
export class PythonParser {
  private readonly extensions = ['.py', '.pyi'];

  /**
   * Extract all imports from Python file content
   */
  parseImports(content: string, filePath: string): ImportInfo[] {
    const imports: ImportInfo[] = [];
    const fileDir = path.dirname(filePath);

    // from X import Y, Z
    const fromImportRegex = /^from\s+(\.{0,3}[\w.]*)\s+import\s+(.+?)(?:\s*#.*)?$/gm;
    let match;
    while ((match = fromImportRegex.exec(content)) !== null) {
      const source = match[1];
      const importedNames = match[2]
        .split(',')
        .map(s => s.trim().split(/\s+as\s+/)[0].trim())
        .filter(s => s && s !== '(' && s !== ')');

      imports.push({
        source,
        namedImports: importedNames.length ? importedNames : undefined,
        resolvedPath: this.resolveImport(source, fileDir, filePath),
      });
    }

    // import X, import X.Y
    const importRegex = /^import\s+([\w.]+(?:\s+as\s+\w+)?(?:\s*,\s*[\w.]+(?:\s+as\s+\w+)?)*)(?:\s*#.*)?$/gm;
    while ((match = importRegex.exec(content)) !== null) {
      const modules = match[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0].trim());

      for (const moduleName of modules) {
        if (moduleName) {
          imports.push({
            source: moduleName,
            defaultImport: moduleName.split('.').pop(),
            resolvedPath: this.resolveImport(moduleName, fileDir, filePath),
          });
        }
      }
    }

    return imports;
  }

  /**
   * Resolve a Python import to an absolute file path
   */
  private resolveImport(importPath: string, fromDir: string, currentFile: string): string | undefined {
    // Handle relative imports (., .., ...)
    if (importPath.startsWith('.')) {
      return this.resolveRelativeImport(importPath, fromDir, currentFile);
    }

    // Handle absolute imports (try as local module first)
    return this.resolveAbsoluteImport(importPath, fromDir);
  }

  /**
   * Resolve relative Python import
   */
  private resolveRelativeImport(importPath: string, fromDir: string, currentFile: string): string | undefined {
    const dotMatch = importPath.match(/^(\.+)(.*)/);
    if (!dotMatch) { return undefined; }

    const dots = dotMatch[1].length;
    const modulePart = dotMatch[2];

    // Go up directories based on dot count
    let baseDir = fromDir;
    for (let i = 1; i < dots; i++) {
      baseDir = path.dirname(baseDir);
    }

    if (!modulePart) {
      // from . import X -> look in current package
      return this.findModule(baseDir, '__init__');
    }

    const parts = modulePart.replace(/^\./, '').split('.');
    return this.findModulePath(baseDir, parts);
  }

  /**
   * Resolve absolute Python import
   */
  private resolveAbsoluteImport(importPath: string, fromDir: string): string | undefined {
    const parts = importPath.split('.');

    // Walk up to find the workspace root, try from each level
    let searchDir = fromDir;
    const root = path.parse(searchDir).root;

    while (searchDir !== root) {
      const resolved = this.findModulePath(searchDir, parts);
      if (resolved) { return resolved; }

      // Check if there's a src/ directory
      const srcResolved = this.findModulePath(path.join(searchDir, 'src'), parts);
      if (srcResolved) { return srcResolved; }

      searchDir = path.dirname(searchDir);

      // Stop at common project boundaries
      if (this.isProjectRoot(searchDir)) {
        break;
      }
    }

    return undefined;
  }

  /**
   * Find a module file from path parts
   */
  private findModulePath(baseDir: string, parts: string[]): string | undefined {
    let currentPath = baseDir;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;

      if (isLast) {
        return this.findModule(currentPath, part);
      } else {
        // Check if this is a package (directory with __init__.py)
        const packageDir = path.join(currentPath, part);
        const initFile = path.join(packageDir, '__init__.py');
        if (this.fileExists(initFile)) {
          currentPath = packageDir;
        } else {
          return undefined;
        }
      }
    }

    return undefined;
  }

  /**
   * Find a specific module file
   */
  private findModule(directory: string, moduleName: string): string | undefined {
    for (const ext of this.extensions) {
      const filePath = path.join(directory, moduleName + ext);
      if (this.fileExists(filePath)) {
        return filePath;
      }
    }

    // Check if it's a package
    const packageInit = path.join(directory, moduleName, '__init__.py');
    if (this.fileExists(packageInit)) {
      return packageInit;
    }

    return undefined;
  }

  /**
   * Check common project root indicators
   */
  private isProjectRoot(dir: string): boolean {
    const indicators = ['setup.py', 'pyproject.toml', 'setup.cfg', '.git', 'requirements.txt'];
    return indicators.some(f => this.fileExists(path.join(dir, f)));
  }

  private fileExists(filePath: string): boolean {
    try {
      return fs.statSync(filePath).isFile();
    } catch {
      return false;
    }
  }

  getSupportedExtensions(): string[] {
    return [...this.extensions];
  }
}

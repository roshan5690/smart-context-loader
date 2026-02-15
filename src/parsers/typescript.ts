import * as path from 'path';
import * as fs from 'fs';
import { ImportInfo } from '../types';

/**
 * TypeScript / JavaScript Import Parser
 * Parses import/require statements and resolves them to file paths
 */
export class TypeScriptParser {
  private readonly extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.d.ts'];

  /**
   * Extract all imports from file content
   */
  parseImports(content: string, filePath: string): ImportInfo[] {
    const imports: ImportInfo[] = [];
    const fileDir = path.dirname(filePath);

    // ES6 imports: import X from 'path', import { X } from 'path'
    const esImportRegex = /import\s+(?:(?:(\w+)(?:\s*,\s*)?)?(?:\{([^}]*)\}\s*)?(?:(\*\s+as\s+\w+)\s*)?from\s+)?['"]([^'"]+)['"]/g;
    let match;
    while ((match = esImportRegex.exec(content)) !== null) {
      const defaultImport = match[1] || undefined;
      const namedRaw = match[2] || '';
      const source = match[4];
      const namedImports = namedRaw
        ? namedRaw.split(',').map(s => s.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean)
        : undefined;

      imports.push({
        source,
        defaultImport,
        namedImports: namedImports?.length ? namedImports : undefined,
        resolvedPath: this.resolveImport(source, fileDir),
      });
    }

    // Side-effect imports: import 'path'
    const sideEffectRegex = /import\s+['"]([^'"]+)['"]\s*;?/g;
    while ((match = sideEffectRegex.exec(content)) !== null) {
      const source = match[1];
      // Skip if already captured by ES import regex
      if (!imports.some(i => i.source === source)) {
        imports.push({
          source,
          resolvedPath: this.resolveImport(source, fileDir),
        });
      }
    }

    // CommonJS require: const X = require('path')
    const requireRegex = /(?:const|let|var)\s+(?:(\w+)|\{([^}]*)\})\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = requireRegex.exec(content)) !== null) {
      const defaultImport = match[1] || undefined;
      const namedRaw = match[2] || '';
      const source = match[3];
      const namedImports = namedRaw
        ? namedRaw.split(',').map(s => s.trim().split(/\s*:\s*/)[0].trim()).filter(Boolean)
        : undefined;

      imports.push({
        source,
        defaultImport,
        namedImports: namedImports?.length ? namedImports : undefined,
        resolvedPath: this.resolveImport(source, fileDir),
      });
    }

    // Dynamic imports: import('path')
    const dynamicRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = dynamicRegex.exec(content)) !== null) {
      const source = match[1];
      if (!imports.some(i => i.source === source)) {
        imports.push({
          source,
          resolvedPath: this.resolveImport(source, fileDir),
        });
      }
    }

    // Re-exports: export { X } from 'path'
    const reExportRegex = /export\s+(?:\{[^}]*\}|\*)\s+from\s+['"]([^'"]+)['"]/g;
    while ((match = reExportRegex.exec(content)) !== null) {
      const source = match[1];
      imports.push({
        source,
        resolvedPath: this.resolveImport(source, fileDir),
        isReExport: true,
      });
    }

    return imports;
  }

  /**
   * Resolve an import path to an absolute file path
   */
  private resolveImport(importPath: string, fromDir: string): string | undefined {
    // Skip node_modules / external packages
    if (!importPath.startsWith('.') && !importPath.startsWith('/')) {
      return undefined;
    }

    const absolutePath = path.resolve(fromDir, importPath);

    // Try exact match first
    if (this.fileExists(absolutePath)) {
      return absolutePath;
    }

    // Try with extensions
    for (const ext of this.extensions) {
      const withExt = absolutePath + ext;
      if (this.fileExists(withExt)) {
        return withExt;
      }
    }

    // Try index files in directory
    for (const ext of this.extensions) {
      const indexFile = path.join(absolutePath, `index${ext}`);
      if (this.fileExists(indexFile)) {
        return indexFile;
      }
    }

    return undefined;
  }

  /**
   * Check if file exists (synchronous for performance in parsing)
   */
  private fileExists(filePath: string): boolean {
    try {
      return fs.statSync(filePath).isFile();
    } catch {
      return false;
    }
  }

  /**
   * Get supported file extensions
   */
  getSupportedExtensions(): string[] {
    return [...this.extensions];
  }
}

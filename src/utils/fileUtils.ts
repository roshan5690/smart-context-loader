import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

/**
 * File utility functions for reading, filtering, and processing project files
 */

const CONFIG_FILE_NAMES = new Set([
  'tsconfig.json', 'jsconfig.json', 'package.json',
  '.env', '.env.local', '.env.development', '.env.production',
  'docker-compose.yml', 'docker-compose.yaml', 'Dockerfile',
  'webpack.config.js', 'webpack.config.ts',
  'vite.config.js', 'vite.config.ts',
  'rollup.config.js', 'rollup.config.ts',
  '.eslintrc', '.eslintrc.js', '.eslintrc.json',
  '.prettierrc', '.prettierrc.js', '.prettierrc.json',
  'jest.config.js', 'jest.config.ts',
  'babel.config.js', '.babelrc',
  'tailwind.config.js', 'tailwind.config.ts',
  'next.config.js', 'next.config.ts',
  'nuxt.config.js', 'nuxt.config.ts',
  'angular.json',
  'Makefile', 'CMakeLists.txt',
  'setup.py', 'setup.cfg', 'pyproject.toml', 'requirements.txt',
  'Pipfile', 'poetry.lock',
  'Cargo.toml', 'go.mod', 'go.sum',
  'pom.xml', 'build.gradle', 'build.gradle.kts',
  '.gitignore', '.dockerignore',
  'Procfile', 'app.yaml', 'serverless.yml',
]);

const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.ico', '.svg', '.webp',
  '.mp3', '.mp4', '.wav', '.avi', '.mov',
  '.zip', '.tar', '.gz', '.rar', '.7z',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx',
  '.exe', '.dll', '.so', '.dylib',
  '.woff', '.woff2', '.ttf', '.eot',
  '.db', '.sqlite', '.sqlite3',
  '.pyc', '.pyo', '.class',
]);

export function isConfigFile(filePath: string): boolean {
  const fileName = path.basename(filePath);
  return CONFIG_FILE_NAMES.has(fileName);
}

export function isBinaryFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return BINARY_EXTENSIONS.has(ext);
}

export function getLanguageFromExtension(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  const langMap: Record<string, string> = {
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.py': 'python',
    '.java': 'java',
    '.c': 'cpp',
    '.cpp': 'cpp',
    '.cc': 'cpp',
    '.h': 'cpp',
    '.hpp': 'cpp',
    '.go': 'go',
    '.rs': 'rust',
    '.rb': 'ruby',
    '.php': 'php',
    '.cs': 'csharp',
    '.swift': 'swift',
    '.kt': 'kotlin',
    '.scala': 'scala',
    '.vue': 'javascript',
    '.svelte': 'javascript',
  };
  return langMap[ext] || null;
}

/**
 * Calculate directory distance (number of hops) between two file paths
 */
export function directoryDistance(filePath1: string, filePath2: string): number {
  const dir1 = path.dirname(filePath1).split(path.sep);
  const dir2 = path.dirname(filePath2).split(path.sep);

  // Find common prefix length
  let commonLen = 0;
  const minLen = Math.min(dir1.length, dir2.length);
  for (let i = 0; i < minLen; i++) {
    if (dir1[i] === dir2[i]) {
      commonLen++;
    } else {
      break;
    }
  }

  // Distance = steps up from path1 + steps down to path2
  return (dir1.length - commonLen) + (dir2.length - commonLen);
}

/**
 * Read file content safely, returning null for binary/unreadable files
 */
export async function readFileSafe(uri: vscode.Uri, maxSize: number): Promise<string | null> {
  try {
    if (isBinaryFile(uri.fsPath)) {
      return null;
    }
    const stat = await vscode.workspace.fs.stat(uri);
    if (stat.size > maxSize) {
      return null;
    }
    const bytes = await vscode.workspace.fs.readFile(uri);
    return Buffer.from(bytes).toString('utf-8');
  } catch {
    return null;
  }
}

/**
 * Get all project files respecting exclude patterns
 */
export async function getProjectFiles(
  workspaceRoot: vscode.Uri,
  excludePatterns: string[]
): Promise<vscode.Uri[]> {
  const defaultExcludes = [
    '**/node_modules/**',
    '**/dist/**',
    '**/build/**',
    '**/.git/**',
    '**/out/**',
    '**/.next/**',
    '**/__pycache__/**',
    '**/venv/**',
    '**/.venv/**',
    '**/target/**',
  ];

  const allExcludes = [...new Set([...defaultExcludes, ...excludePatterns])];
  const excludeGlob = `{${allExcludes.join(',')}}`;

  try {
    const files = await vscode.workspace.findFiles(
      new vscode.RelativePattern(workspaceRoot, '**/*'),
      excludeGlob,
      10000 // Max files to scan
    );
    return files.filter(f => !isBinaryFile(f.fsPath));
  } catch {
    return [];
  }
}

/**
 * Get relative path from workspace root
 */
export function getRelativePath(filePath: string, workspaceRoot: string): string {
  return path.relative(workspaceRoot, filePath);
}

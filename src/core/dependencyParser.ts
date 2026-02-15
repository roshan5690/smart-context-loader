import * as vscode from 'vscode';
import { DependencyGraph, DependencyNode, ImportInfo } from '../types';
import { ParserRegistry } from '../parsers/parserRegistry';
import { readFileSafe } from '../utils/fileUtils';
import { Logger } from '../utils/logger';

/**
 * Dependency Parser
 * Builds and maintains a dependency graph of the entire project
 */
export class DependencyParser {
  private graph: DependencyGraph;
  private parserRegistry: ParserRegistry;
  private maxFileSize: number;

  constructor(parserRegistry: ParserRegistry, maxFileSize: number) {
    this.parserRegistry = parserRegistry;
    this.maxFileSize = maxFileSize;
    this.graph = {
      nodes: new Map(),
      lastUpdated: Date.now(),
    };
  }

  /**
   * Build dependency graph for all project files
   */
  async buildGraph(files: vscode.Uri[]): Promise<DependencyGraph> {
    Logger.info(`Building dependency graph for ${files.length} files...`);
    const startTime = Date.now();

    // Clear existing graph
    this.graph.nodes.clear();

    // Phase 1: Parse all files and extract imports
    for (const file of files) {
      await this.parseFile(file);
    }

    // Phase 2: Build reverse references (importedBy)
    this.buildReverseReferences();

    this.graph.lastUpdated = Date.now();
    Logger.info(`Dependency graph built in ${Date.now() - startTime}ms — ${this.graph.nodes.size} nodes`);

    return this.graph;
  }

  /**
   * Update a single file in the graph (incremental update)
   */
  async updateFile(fileUri: vscode.Uri): Promise<void> {
    const filePath = fileUri.fsPath;

    // Remove old reverse references for this file
    const oldNode = this.graph.nodes.get(filePath);
    if (oldNode) {
      for (const imp of oldNode.imports) {
        if (imp.resolvedPath) {
          const targetNode = this.graph.nodes.get(imp.resolvedPath);
          if (targetNode) {
            targetNode.importedBy = targetNode.importedBy.filter(p => p !== filePath);
          }
        }
      }
    }

    // Re-parse the file
    await this.parseFile(fileUri);

    // Rebuild reverse references for new imports
    const newNode = this.graph.nodes.get(filePath);
    if (newNode) {
      for (const imp of newNode.imports) {
        if (imp.resolvedPath) {
          const targetNode = this.graph.nodes.get(imp.resolvedPath);
          if (targetNode && !targetNode.importedBy.includes(filePath)) {
            targetNode.importedBy.push(filePath);
          }
        }
      }
    }

    this.graph.lastUpdated = Date.now();
  }

  /**
   * Remove a file from the graph
   */
  removeFile(filePath: string): void {
    const node = this.graph.nodes.get(filePath);
    if (!node) { return; }

    // Remove reverse references
    for (const imp of node.imports) {
      if (imp.resolvedPath) {
        const targetNode = this.graph.nodes.get(imp.resolvedPath);
        if (targetNode) {
          targetNode.importedBy = targetNode.importedBy.filter(p => p !== filePath);
        }
      }
    }

    // Remove from importedBy of this file
    for (const [, otherNode] of this.graph.nodes) {
      otherNode.importedBy = otherNode.importedBy.filter(p => p !== filePath);
    }

    this.graph.nodes.delete(filePath);
  }

  /**
   * Get direct imports of a file
   */
  getDirectImports(filePath: string): string[] {
    const node = this.graph.nodes.get(filePath);
    if (!node) { return []; }
    return node.imports
      .filter(i => i.resolvedPath)
      .map(i => i.resolvedPath!);
  }

  /**
   * Get files that import the given file
   */
  getImportedBy(filePath: string): string[] {
    const node = this.graph.nodes.get(filePath);
    if (!node) { return []; }
    return [...node.importedBy];
  }

  /**
   * Get imports up to N hops away
   */
  getImportsWithinHops(filePath: string, maxHops: number = 3): Map<string, number> {
    const result = new Map<string, number>(); // filePath -> hop distance
    const visited = new Set<string>();
    const queue: Array<{ path: string; hops: number }> = [{ path: filePath, hops: 0 }];

    while (queue.length > 0) {
      const { path: currentPath, hops } = queue.shift()!;

      if (visited.has(currentPath) || hops > maxHops) { continue; }
      visited.add(currentPath);

      if (currentPath !== filePath) {
        result.set(currentPath, hops);
      }

      // Add direct imports
      const directImports = this.getDirectImports(currentPath);
      for (const imp of directImports) {
        if (!visited.has(imp)) {
          queue.push({ path: imp, hops: hops + 1 });
        }
      }

      // Add files that import this file (reverse direction)
      const importedBy = this.getImportedBy(currentPath);
      for (const imp of importedBy) {
        if (!visited.has(imp)) {
          queue.push({ path: imp, hops: hops + 1 });
        }
      }
    }

    return result;
  }

  /**
   * Get the full dependency graph
   */
  getGraph(): DependencyGraph {
    return this.graph;
  }

  // ─── Private Methods ─────────────────────────────────────

  /**
   * Parse a single file and add to graph
   */
  private async parseFile(fileUri: vscode.Uri): Promise<void> {
    const filePath = fileUri.fsPath;

    if (!this.parserRegistry.isSupported(filePath)) {
      // Still add non-parseable files as nodes (they can be imported)
      this.graph.nodes.set(filePath, {
        filePath,
        imports: [],
        importedBy: [],
        lastModified: Date.now(),
      });
      return;
    }

    const content = await readFileSafe(fileUri, this.maxFileSize);
    if (!content) {
      this.graph.nodes.set(filePath, {
        filePath,
        imports: [],
        importedBy: [],
        lastModified: Date.now(),
      });
      return;
    }

    const imports = this.parserRegistry.parseImports(content, filePath);

    this.graph.nodes.set(filePath, {
      filePath,
      imports,
      importedBy: this.graph.nodes.get(filePath)?.importedBy || [],
      lastModified: Date.now(),
    });
  }

  /**
   * Build reverse references (importedBy) across all nodes
   */
  private buildReverseReferences(): void {
    // Clear existing reverse references
    for (const [, node] of this.graph.nodes) {
      node.importedBy = [];
    }

    // Rebuild
    for (const [filePath, node] of this.graph.nodes) {
      for (const imp of node.imports) {
        if (imp.resolvedPath) {
          const targetNode = this.graph.nodes.get(imp.resolvedPath);
          if (targetNode) {
            targetNode.importedBy.push(filePath);
          }
        }
      }
    }
  }
}

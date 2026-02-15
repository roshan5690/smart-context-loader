import * as vscode from 'vscode';

/**
 * A file ranked by relevance to the current editing context
 */
export interface RankedFile {
  uri: vscode.Uri;
  relativePath: string;
  score: number;
  tokens: number;
  breakdown: ScoreBreakdown;
  content?: string;
  truncated?: boolean;
}

/**
 * Breakdown of individual scoring components
 */
export interface ScoreBreakdown {
  importProximity: number;
  symbolUsage: number;
  editRecency: number;
  gitCoChange: number;
  directoryProximity: number;
  configBoost: number;
}

/**
 * Scoring weights configuration
 */
export interface ScoringWeights {
  importProximity: number;
  symbolUsage: number;
  editRecency: number;
  gitCoChange: number;
  directoryProximity: number;
  configBoost: number;
}

/**
 * Import information extracted from a file
 */
export interface ImportInfo {
  /** The import path as written in source (e.g., './utils/helper') */
  source: string;
  /** Resolved absolute file path, if found */
  resolvedPath?: string;
  /** Named imports (e.g., { foo, bar }) */
  namedImports?: string[];
  /** Default import name */
  defaultImport?: string;
  /** Whether this is a re-export */
  isReExport?: boolean;
}

/**
 * Dependency graph node for a single file
 */
export interface DependencyNode {
  filePath: string;
  imports: ImportInfo[];
  importedBy: string[];
  lastModified: number;
}

/**
 * Complete dependency graph for the project
 */
export interface DependencyGraph {
  nodes: Map<string, DependencyNode>;
  lastUpdated: number;
}

/**
 * Edit tracking information
 */
export interface EditInfo {
  filePath: string;
  lastEditTime: number;
  editCount: number;
}

/**
 * Git co-change data
 */
export interface GitCoChangeData {
  /** Map of file path -> Map of co-changed file path -> frequency (0-1) */
  coChangeFrequency: Map<string, Map<string, number>>;
  lastAnalyzed: number;
}

/**
 * Context loading result
 */
export interface ContextResult {
  files: RankedFile[];
  totalTokens: number;
  tokenBudget: number;
  loadTimeMs: number;
}

/**
 * Extension configuration
 */
export interface SmartContextConfig {
  tokenBudget: number;
  provider: ProviderType;
  autoLoad: boolean;
  maxFileSize: number;
  weights: ScoringWeights;
  alwaysInclude: string[];
  alwaysExclude: string[];
  languages: Record<string, boolean>;
  truncationStrategy: 'signatures' | 'top' | 'full';
}

export type ProviderType = 'copilot' | 'continue' | 'cursor' | 'cline' | 'clipboard';

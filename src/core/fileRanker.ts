import * as vscode from 'vscode';
import * as path from 'path';
import { RankedFile, ScoreBreakdown, ScoringWeights, EditInfo } from '../types';
import { DependencyParser } from './dependencyParser';
import { TokenCounter } from '../utils/tokenCounter';
import { directoryDistance, isConfigFile, readFileSafe, getRelativePath } from '../utils/fileUtils';
import { Logger } from '../utils/logger';

/**
 * File Ranker
 * Scores and ranks project files by relevance to the current editing context
 */
export class FileRanker {
  private weights: ScoringWeights;
  private dependencyParser: DependencyParser;
  private editTracker: Map<string, EditInfo> = new Map();
  private workspaceRoot: string;
  private maxFileSize: number;

  constructor(
    weights: ScoringWeights,
    dependencyParser: DependencyParser,
    workspaceRoot: string,
    maxFileSize: number
  ) {
    this.weights = weights;
    this.dependencyParser = dependencyParser;
    this.workspaceRoot = workspaceRoot;
    this.maxFileSize = maxFileSize;
  }

  /**
   * Rank all project files relative to the current file
   */
  async rankFiles(
    currentFileUri: vscode.Uri,
    projectFiles: vscode.Uri[],
    tokenBudget: number,
    truncationStrategy: 'signatures' | 'top' | 'full'
  ): Promise<RankedFile[]> {
    const startTime = Date.now();
    const currentFilePath = currentFileUri.fsPath;

    Logger.debug(`Ranking ${projectFiles.length} files relative to ${path.basename(currentFilePath)}`);

    // Get dependency data
    const importHops = this.dependencyParser.getImportsWithinHops(currentFilePath, 3);

    // Score all files
    const scoredFiles: Array<{ uri: vscode.Uri; score: number; breakdown: ScoreBreakdown }> = [];

    for (const fileUri of projectFiles) {
      if (fileUri.fsPath === currentFilePath) { continue; } // Skip current file

      const breakdown = this.scoreFile(currentFilePath, fileUri.fsPath, importHops);
      const totalScore =
        breakdown.importProximity * this.weights.importProximity +
        breakdown.symbolUsage * this.weights.symbolUsage +
        breakdown.editRecency * this.weights.editRecency +
        breakdown.gitCoChange * this.weights.gitCoChange +
        breakdown.directoryProximity * this.weights.directoryProximity +
        breakdown.configBoost * this.weights.configBoost;

      if (totalScore > 0.01) { // Skip files with negligible scores
        scoredFiles.push({ uri: fileUri, score: totalScore, breakdown });
      }
    }

    // Sort by score descending
    scoredFiles.sort((a, b) => b.score - a.score);

    // Fill token budget with ranked files
    const rankedFiles: RankedFile[] = [];
    let remainingTokens = tokenBudget;

    for (const scored of scoredFiles) {
      if (remainingTokens <= 0) { break; }

      const content = await readFileSafe(scored.uri, this.maxFileSize);
      if (!content) { continue; }

      let finalContent = content;
      let truncated = false;
      const fileTokens = TokenCounter.estimateFile(content, scored.uri.fsPath);

      if (fileTokens > remainingTokens) {
        // Truncate to fit
        finalContent = TokenCounter.truncateToTokens(content, remainingTokens, truncationStrategy);
        truncated = true;
      }

      const actualTokens = TokenCounter.estimate(finalContent);

      rankedFiles.push({
        uri: scored.uri,
        relativePath: getRelativePath(scored.uri.fsPath, this.workspaceRoot),
        score: scored.score,
        tokens: actualTokens,
        breakdown: scored.breakdown,
        content: finalContent,
        truncated,
      });

      remainingTokens -= actualTokens;
    }

    Logger.info(
      `Ranked ${rankedFiles.length} files in ${Date.now() - startTime}ms ` +
      `(${tokenBudget - remainingTokens}/${tokenBudget} tokens used)`
    );

    return rankedFiles;
  }

  /**
   * Track a file edit event
   */
  trackEdit(filePath: string): void {
    const existing = this.editTracker.get(filePath);
    this.editTracker.set(filePath, {
      filePath,
      lastEditTime: Date.now(),
      editCount: (existing?.editCount || 0) + 1,
    });
  }

  /**
   * Update scoring weights
   */
  updateWeights(weights: ScoringWeights): void {
    this.weights = weights;
  }

  // ─── Private Scoring Methods ──────────────────────────────

  /**
   * Calculate all score components for a file
   */
  private scoreFile(
    currentFilePath: string,
    candidateFilePath: string,
    importHops: Map<string, number>
  ): ScoreBreakdown {
    return {
      importProximity: this.scoreImportProximity(candidateFilePath, importHops),
      symbolUsage: this.scoreSymbolUsage(currentFilePath, candidateFilePath),
      editRecency: this.scoreEditRecency(candidateFilePath),
      gitCoChange: this.scoreGitCoChange(currentFilePath, candidateFilePath),
      directoryProximity: this.scoreDirectoryProximity(currentFilePath, candidateFilePath),
      configBoost: this.scoreConfigBoost(candidateFilePath),
    };
  }

  /**
   * Score based on import/dependency proximity
   * Direct import = 1.0, 2 hops = 0.5, 3 hops = 0.25
   */
  private scoreImportProximity(candidateFilePath: string, importHops: Map<string, number>): number {
    const hops = importHops.get(candidateFilePath);
    if (hops === undefined) { return 0; }
    return 1.0 / Math.pow(2, hops - 1); // 1 hop = 1.0, 2 hops = 0.5, 3 hops = 0.25
  }

  /**
   * Score based on symbol usage (simplified for MVP)
   * In MVP, this is approximated by import proximity
   * Full implementation would use LSP symbol resolution
   */
  private scoreSymbolUsage(_currentFilePath: string, _candidateFilePath: string): number {
    // TODO: Implement full symbol analysis using LSP in Phase 2
    // For MVP, import proximity serves as a proxy
    return 0;
  }

  /**
   * Score based on how recently the file was edited
   * Uses exponential decay: e^(-hours_since_edit / 24)
   */
  private scoreEditRecency(candidateFilePath: string): number {
    const editInfo = this.editTracker.get(candidateFilePath);
    if (!editInfo) { return 0; }

    const hoursSinceEdit = (Date.now() - editInfo.lastEditTime) / (1000 * 60 * 60);
    return Math.exp(-hoursSinceEdit / 24);
  }

  /**
   * Score based on git co-change frequency
   * TODO: Implement in Phase 2 using simple-git
   */
  private scoreGitCoChange(_currentFilePath: string, _candidateFilePath: string): number {
    // Placeholder for Phase 2
    return 0;
  }

  /**
   * Score based on directory proximity
   * Score = 1 / (1 + directory_hops)
   */
  private scoreDirectoryProximity(currentFilePath: string, candidateFilePath: string): number {
    const hops = directoryDistance(currentFilePath, candidateFilePath);
    return 1.0 / (1 + hops);
  }

  /**
   * Binary boost for config files
   */
  private scoreConfigBoost(candidateFilePath: string): number {
    return isConfigFile(candidateFilePath) ? 1.0 : 0;
  }
}

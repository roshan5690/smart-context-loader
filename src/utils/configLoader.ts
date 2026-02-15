import * as vscode from 'vscode';
import { SmartContextConfig, ScoringWeights, ProviderType } from '../types';

/**
 * Load extension configuration from VS Code settings
 */
export function loadConfig(): SmartContextConfig {
  const config = vscode.workspace.getConfiguration('smartContext');

  const weights: ScoringWeights = {
    importProximity: config.get<number>('weights.importProximity', 0.30),
    symbolUsage: config.get<number>('weights.symbolUsage', 0.25),
    editRecency: config.get<number>('weights.editRecency', 0.15),
    gitCoChange: config.get<number>('weights.gitCoChange', 0.15),
    directoryProximity: config.get<number>('weights.directoryProximity', 0.10),
    configBoost: config.get<number>('weights.configBoost', 0.05),
  };

  return {
    tokenBudget: config.get<number>('tokenBudget', 16000),
    provider: config.get<ProviderType>('provider', 'copilot'),
    autoLoad: config.get<boolean>('autoLoad', true),
    maxFileSize: config.get<number>('maxFileSize', 102400),
    weights,
    alwaysInclude: config.get<string[]>('alwaysInclude', [
      'tsconfig.json', 'package.json', '.env', 'docker-compose.yml',
    ]),
    alwaysExclude: config.get<string[]>('alwaysExclude', [
      'node_modules/**', 'dist/**', '.git/**', '*.min.js', '*.min.css',
      'package-lock.json', 'yarn.lock',
    ]),
    languages: config.get<Record<string, boolean>>('languages', {
      typescript: true,
      javascript: true,
      python: true,
      java: false,
      cpp: false,
      go: false,
    }),
    truncationStrategy: config.get<'signatures' | 'top' | 'full'>('truncation.strategy', 'signatures'),
  };
}

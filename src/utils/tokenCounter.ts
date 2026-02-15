/**
 * Token Counter Utility
 * Estimates token count using character-based heuristics.
 * For MVP, we use ~4 chars per token (GPT-family average).
 * Can be replaced with tiktoken WASM for exact counting later.
 */

export class TokenCounter {
  // Average chars per token for code (slightly lower than prose)
  private static readonly CHARS_PER_TOKEN = 3.8;

  /**
   * Estimate token count for a string
   */
  static estimate(text: string): number {
    if (!text) { return 0; }
    return Math.ceil(text.length / this.CHARS_PER_TOKEN);
  }

  /**
   * Estimate tokens for a file given its content
   */
  static estimateFile(content: string, filePath: string): number {
    // JSON files tend to have more tokens per char due to brackets/quotes
    if (filePath.endsWith('.json')) {
      return Math.ceil(content.length / 3.2);
    }
    // Minified files are denser
    const avgLineLength = content.length / Math.max(content.split('\n').length, 1);
    if (avgLineLength > 200) {
      return Math.ceil(content.length / 3.0);
    }
    return this.estimate(content);
  }

  /**
   * Truncate content to fit within a token budget
   */
  static truncateToTokens(content: string, maxTokens: number, strategy: TruncationStrategy = 'signatures'): string {
    const currentTokens = this.estimate(content);
    if (currentTokens <= maxTokens) {
      return content;
    }

    switch (strategy) {
      case 'signatures':
        return this.truncateToSignatures(content, maxTokens);
      case 'top':
        return this.truncateFromTop(content, maxTokens);
      case 'full':
        return content; // No truncation
      default:
        return this.truncateFromTop(content, maxTokens);
    }
  }

  /**
   * Keep function/class signatures, remove implementations
   */
  private static truncateToSignatures(content: string, maxTokens: number): string {
    const lines = content.split('\n');
    const result: string[] = [];
    let inBlock = false;
    let braceDepth = 0;
    let tokens = 0;

    for (const line of lines) {
      const trimmed = line.trim();

      // Always keep imports, exports, type definitions, interfaces
      if (this.isSignatureLine(trimmed)) {
        result.push(line);
        tokens += this.estimate(line + '\n');
        if (tokens >= maxTokens) { break; }
        continue;
      }

      // Track brace depth to skip function bodies
      const openBraces = (line.match(/{/g) || []).length;
      const closeBraces = (line.match(/}/g) || []).length;

      if (braceDepth === 0 && openBraces > 0) {
        // Keep the opening line (function signature)
        result.push(line);
        tokens += this.estimate(line + '\n');
        if (openBraces > closeBraces) {
          inBlock = true;
          braceDepth = openBraces - closeBraces;
          result.push('  // ... implementation');
          tokens += this.estimate('  // ... implementation\n');
        }
      } else if (inBlock) {
        braceDepth += openBraces - closeBraces;
        if (braceDepth <= 0) {
          result.push(line); // closing brace
          tokens += this.estimate(line + '\n');
          inBlock = false;
          braceDepth = 0;
        }
      } else {
        result.push(line);
        tokens += this.estimate(line + '\n');
      }

      if (tokens >= maxTokens) { break; }
    }

    return result.join('\n');
  }

  /**
   * Check if a line is a signature/declaration we should keep
   */
  private static isSignatureLine(line: string): boolean {
    const patterns = [
      /^import\s/,
      /^export\s/,
      /^from\s/,
      /^require\(/,
      /^const\s+\w+\s*:/,     // const with type annotation
      /^let\s+\w+\s*:/,
      /^type\s+\w+/,
      /^interface\s+\w+/,
      /^enum\s+\w+/,
      /^class\s+\w+/,
      /^abstract\s/,
      /^public\s|^private\s|^protected\s/,
      /^def\s+\w+/,            // Python
      /^class\s+\w+/,          // Python
      /^#\s*include/,           // C/C++
      /^package\s/,             // Java/Go
      /^\/\//,                  // Single line comments
      /^\/\*/,                  // Block comment start
      /^\*/,                    // Block comment continuation
      /^\*\//,                  // Block comment end
      /^#/,                     // Python comments / preprocessor
      /^@/,                     // Decorators / annotations
      /^\s*$/,                  // Empty lines
    ];
    return patterns.some(p => p.test(line));
  }

  /**
   * Simply keep the first N lines that fit the token budget
   */
  private static truncateFromTop(content: string, maxTokens: number): string {
    const maxChars = Math.floor(maxTokens * this.CHARS_PER_TOKEN);
    if (content.length <= maxChars) {
      return content;
    }

    const truncated = content.substring(0, maxChars);
    const lastNewline = truncated.lastIndexOf('\n');
    return truncated.substring(0, lastNewline) + '\n// ... truncated';
  }
}

export type TruncationStrategy = 'signatures' | 'top' | 'full';

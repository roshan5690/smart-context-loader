import { TokenCounter } from '../../src/utils/tokenCounter';

describe('TokenCounter', () => {
  describe('estimate', () => {
    it('should return 0 for empty string', () => {
      expect(TokenCounter.estimate('')).toBe(0);
    });

    it('should return 0 for null/undefined', () => {
      expect(TokenCounter.estimate(null as any)).toBe(0);
      expect(TokenCounter.estimate(undefined as any)).toBe(0);
    });

    it('should estimate tokens for short text', () => {
      const text = 'Hello, world!'; // 13 chars ~ 4 tokens
      const tokens = TokenCounter.estimate(text);
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeLessThan(10);
    });

    it('should estimate tokens for code', () => {
      const code = `
import React from 'react';

export function App() {
  const [count, setCount] = useState(0);
  return <div>{count}</div>;
}
`;
      const tokens = TokenCounter.estimate(code);
      expect(tokens).toBeGreaterThan(20);
      expect(tokens).toBeLessThan(100);
    });

    it('should produce larger estimates for larger content', () => {
      const small = 'short text';
      const large = 'a'.repeat(10000);
      expect(TokenCounter.estimate(large)).toBeGreaterThan(TokenCounter.estimate(small));
    });
  });

  describe('estimateFile', () => {
    it('should give higher token count for JSON files', () => {
      const content = '{"key": "value", "nested": {"a": 1, "b": 2}}';
      const jsonTokens = TokenCounter.estimateFile(content, 'config.json');
      const tsTokens = TokenCounter.estimateFile(content, 'config.ts');
      expect(jsonTokens).toBeGreaterThan(tsTokens);
    });

    it('should detect minified files and adjust estimate', () => {
      // Minified content: one very long line
      const minified = 'var a=1;var b=2;var c=3;' + 'function f(){return a+b+c;}'.repeat(100);
      const normal = Array(100).fill('var x = 1;\n').join('');

      const minTokens = TokenCounter.estimateFile(minified, 'app.min.js');
      const normalTokens = TokenCounter.estimateFile(normal, 'app.js');

      // Minified should estimate more tokens per char
      const minRatio = minTokens / minified.length;
      const normalRatio = normalTokens / normal.length;
      expect(minRatio).toBeGreaterThanOrEqual(normalRatio);
    });
  });

  describe('truncateToTokens', () => {
    it('should return content unchanged if within budget', () => {
      const content = 'short';
      const result = TokenCounter.truncateToTokens(content, 1000);
      expect(result).toBe(content);
    });

    it('should truncate content exceeding budget with top strategy', () => {
      const lines = Array.from({ length: 100 }, (_, i) => `const line${i} = "value ${i}";`);
      const content = lines.join('\n');
      const result = TokenCounter.truncateToTokens(content, 50, 'top');

      expect(TokenCounter.estimate(result)).toBeLessThanOrEqual(55); // Allow small margin
      expect(result).toContain('line0'); // Should keep beginning
      expect(result).toContain('truncated');
    });

    it('should use signatures strategy to keep function signatures', () => {
      const content = `
import { Logger } from './logger';
import { Config } from './config';

export interface UserData {
  id: string;
  name: string;
}

export class UserService {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
    this.initialize();
    this.loadCache();
    this.setupListeners();
    this.validateConnection();
  }

  async findById(id: string): Promise<UserData> {
    const result = await this.db.query('SELECT * FROM users WHERE id = $1', [id]);
    if (!result.rows.length) {
      throw new Error('User not found');
    }
    return result.rows[0];
  }

  async create(data: UserData): Promise<UserData> {
    const result = await this.db.query(
      'INSERT INTO users (id, name) VALUES ($1, $2) RETURNING *',
      [data.id, data.name]
    );
    return result.rows[0];
  }
}
`;
      const result = TokenCounter.truncateToTokens(content, 80, 'signatures');

      // Should keep imports
      expect(result).toContain('import');
      // Should keep interface/class declarations
      expect(result).toContain('interface UserData');
      expect(result).toContain('class UserService');
    });

    it('should return full content with full strategy regardless of budget', () => {
      const content = 'a'.repeat(10000);
      const result = TokenCounter.truncateToTokens(content, 10, 'full');
      expect(result).toBe(content);
    });
  });
});

import { TypeScriptParser } from '../../src/parsers/typescript';
import {
  TYPESCRIPT_SIMPLE,
  TYPESCRIPT_COMPLEX,
  TYPESCRIPT_REEXPORTS,
  TYPESCRIPT_DYNAMIC,
} from '../fixtures/sampleFiles';

describe('TypeScriptParser', () => {
  let parser: TypeScriptParser;

  beforeEach(() => {
    parser = new TypeScriptParser();
  });

  describe('parseImports', () => {
    it('should parse ES6 named imports', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const expressImport = imports.find(i => i.source === 'express');
      expect(expressImport).toBeDefined();
      expect(expressImport?.namedImports).toEqual(['Request', 'Response']);
    });

    it('should parse relative imports', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const serviceImport = imports.find(i => i.source === './services/userService');
      expect(serviceImport).toBeDefined();
      expect(serviceImport?.namedImports).toEqual(['UserService']);
    });

    it('should parse parent directory imports', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const validationImport = imports.find(i => i.source === '../utils/validation');
      expect(validationImport).toBeDefined();
      expect(validationImport?.namedImports).toEqual(['validateInput']);
    });

    it('should parse default imports', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const configImport = imports.find(i => i.source === './config');
      expect(configImport).toBeDefined();
      expect(configImport?.defaultImport).toBe('config');
    });

    it('should parse namespace imports (import * as X)', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const pathImport = imports.find(i => i.source === 'path');
      expect(pathImport).toBeDefined();
    });

    it('should parse CommonJS require', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const loggerImport = imports.find(i => i.source === './utils/logger');
      expect(loggerImport).toBeDefined();
      expect(loggerImport?.defaultImport).toBe('logger');
    });

    it('should parse destructured require', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const dbImport = imports.find(i => i.source === '../database/connection');
      expect(dbImport).toBeDefined();
      expect(dbImport?.namedImports).toEqual(['db']);
    });

    it('should not set resolvedPath for external packages', () => {
      const imports = parser.parseImports(TYPESCRIPT_SIMPLE, '/project/src/controllers/user.ts');

      const expressImport = imports.find(i => i.source === 'express');
      expect(expressImport?.resolvedPath).toBeUndefined();
    });

    it('should handle complex React component file', () => {
      const imports = parser.parseImports(TYPESCRIPT_COMPLEX, '/project/src/pages/dashboard.tsx');

      // Count total imports (should find all import statements)
      expect(imports.length).toBeGreaterThanOrEqual(8);

      // Check React import
      const reactImport = imports.find(i => i.source === 'react');
      expect(reactImport).toBeDefined();
      expect(reactImport?.defaultImport).toBe('React');
      expect(reactImport?.namedImports).toContain('useState');
      expect(reactImport?.namedImports).toContain('useEffect');

      // Check relative imports
      const dateFormatter = imports.find(i => i.source === '../../utils/dateFormatter');
      expect(dateFormatter).toBeDefined();
      expect(dateFormatter?.namedImports).toEqual(['formatDate']);
    });

    it('should parse re-exports', () => {
      const imports = parser.parseImports(TYPESCRIPT_REEXPORTS, '/project/src/components/index.ts');

      const buttonExport = imports.find(i => i.source === './Button');
      expect(buttonExport).toBeDefined();
      expect(buttonExport?.isReExport).toBe(true);

      const modalExport = imports.find(i => i.source === './Modal');
      expect(modalExport).toBeDefined();
      expect(modalExport?.isReExport).toBe(true);

      const typesExport = imports.find(i => i.source === './types' && i.isReExport);
      expect(typesExport).toBeDefined();
    });

    it('should parse dynamic imports', () => {
      const imports = parser.parseImports(TYPESCRIPT_DYNAMIC, '/project/src/app.ts');

      const analyticsImport = imports.find(i => i.source === './modules/analytics');
      expect(analyticsImport).toBeDefined();

      const chartImport = imports.find(i => i.source === './components/Chart');
      expect(chartImport).toBeDefined();

      const mapImport = imports.find(i => i.source === './components/Map');
      expect(mapImport).toBeDefined();
    });

    it('should return empty array for file with no imports', () => {
      const content = `
        const x = 42;
        function hello() { return "world"; }
        export default hello;
      `;
      const imports = parser.parseImports(content, '/project/src/simple.ts');
      expect(imports).toEqual([]);
    });

    it('should handle malformed imports gracefully', () => {
      const content = `
        import { from 'broken';
        import from '';
        const x = require();
        import normal from './valid';
      `;
      // Should not throw
      const imports = parser.parseImports(content, '/project/src/broken.ts');
      expect(Array.isArray(imports)).toBe(true);
    });
  });

  describe('getSupportedExtensions', () => {
    it('should return TypeScript and JavaScript extensions', () => {
      const extensions = parser.getSupportedExtensions();
      expect(extensions).toContain('.ts');
      expect(extensions).toContain('.tsx');
      expect(extensions).toContain('.js');
      expect(extensions).toContain('.jsx');
      expect(extensions).toContain('.mjs');
      expect(extensions).toContain('.cjs');
    });
  });
});

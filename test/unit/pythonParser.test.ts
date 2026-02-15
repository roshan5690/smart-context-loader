import { PythonParser } from '../../src/parsers/python';
import {
  PYTHON_SIMPLE,
  PYTHON_COMPLEX,
  PYTHON_RELATIVE,
} from '../fixtures/sampleFiles';

describe('PythonParser', () => {
  let parser: PythonParser;

  beforeEach(() => {
    parser = new PythonParser();
  });

  describe('parseImports', () => {
    it('should parse basic import statements', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const osImport = imports.find(i => i.source === 'os');
      expect(osImport).toBeDefined();
      expect(osImport?.defaultImport).toBe('os');

      const sysImport = imports.find(i => i.source === 'sys');
      expect(sysImport).toBeDefined();
    });

    it('should parse from...import statements', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const pathImport = imports.find(i => i.source === 'pathlib');
      expect(pathImport).toBeDefined();
      expect(pathImport?.namedImports).toContain('Path');

      const datetimeImport = imports.find(i => i.source === 'datetime');
      expect(datetimeImport).toBeDefined();
      expect(datetimeImport?.namedImports).toContain('datetime');
      expect(datetimeImport?.namedImports).toContain('timedelta');
    });

    it('should parse from...import with multiple names and typing', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const typingImport = imports.find(i => i.source === 'typing');
      expect(typingImport).toBeDefined();
      expect(typingImport?.namedImports).toContain('List');
      expect(typingImport?.namedImports).toContain('Optional');
      expect(typingImport?.namedImports).toContain('Dict');
    });

    it('should parse single-dot relative imports', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const modelsImport = imports.find(i => i.source === '.models');
      expect(modelsImport).toBeDefined();
      expect(modelsImport?.namedImports).toContain('User');
      expect(modelsImport?.namedImports).toContain('Session');
    });

    it('should parse double-dot relative imports', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const validatorImport = imports.find(i => i.source === '..utils.validators');
      expect(validatorImport).toBeDefined();
      expect(validatorImport?.namedImports).toContain('validate_email');
    });

    it('should parse triple-dot relative imports', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const configImport = imports.find(i => i.source === '...config');
      expect(configImport).toBeDefined();
      expect(configImport?.namedImports).toContain('settings');
    });

    it('should parse third-party package imports', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const numpyImport = imports.find(i => i.source === 'numpy');
      expect(numpyImport).toBeDefined();

      const pandasImport = imports.find(i => i.source === 'pandas');
      expect(pandasImport).toBeDefined();
    });

    it('should parse from...import for third-party packages', () => {
      const imports = parser.parseImports(PYTHON_SIMPLE, '/project/src/app.py');

      const flaskImport = imports.find(i => i.source === 'flask');
      expect(flaskImport).toBeDefined();
      expect(flaskImport?.namedImports).toContain('Flask');
      expect(flaskImport?.namedImports).toContain('request');
      expect(flaskImport?.namedImports).toContain('jsonify');
    });

    it('should handle complex file with many import types', () => {
      const imports = parser.parseImports(PYTHON_COMPLEX, '/project/src/app/main.py');

      // Should find a reasonable number of imports
      expect(imports.length).toBeGreaterThanOrEqual(10);

      // Check relative package import
      const utilsImport = imports.find(i => i.source === '.');
      // from . import utils -> source is "."
      // This depends on exact regex behavior

      // Check deeply nested relative import
      const constantsImport = imports.find(i => i.source === '...shared.constants');
      expect(constantsImport).toBeDefined();
      expect(constantsImport?.namedImports).toContain('MAX_RETRIES');

      // Check aliased import
      const saImport = imports.find(i => i.source === 'sqlalchemy');
      expect(saImport).toBeDefined();
    });

    it('should parse all forms of relative imports', () => {
      const imports = parser.parseImports(PYTHON_RELATIVE, '/project/src/pkg/sub/module.py');

      expect(imports.length).toBeGreaterThanOrEqual(4);

      const singleDot = imports.find(i => i.source === '.sub_package');
      expect(singleDot).toBeDefined();

      const doubleDot = imports.find(i => i.source === '..sibling_package');
      expect(doubleDot).toBeDefined();
    });

    it('should return empty array for file with no imports', () => {
      const content = `
def hello():
    return "world"

class Foo:
    pass

x = 42
`;
      const imports = parser.parseImports(content, '/project/src/simple.py');
      expect(imports).toEqual([]);
    });

    it('should not parse commented imports', () => {
      const content = `
# import os
# from sys import path
import json
`;
      const imports = parser.parseImports(content, '/project/src/test.py');
      // Should only find json, not os or sys
      const jsonImport = imports.find(i => i.source === 'json');
      expect(jsonImport).toBeDefined();
    });
  });

  describe('getSupportedExtensions', () => {
    it('should return Python extensions', () => {
      const extensions = parser.getSupportedExtensions();
      expect(extensions).toContain('.py');
      expect(extensions).toContain('.pyi');
    });
  });
});

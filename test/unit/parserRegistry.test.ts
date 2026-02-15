import { ParserRegistry } from '../../src/parsers/parserRegistry';

describe('ParserRegistry', () => {
  describe('with all languages enabled', () => {
    let registry: ParserRegistry;

    beforeEach(() => {
      registry = new ParserRegistry({
        typescript: true,
        javascript: true,
        python: true,
        java: false,
        cpp: false,
        go: false,
      });
    });

    it('should return parser for TypeScript files', () => {
      expect(registry.getParser('/project/app.ts')).not.toBeNull();
      expect(registry.getParser('/project/component.tsx')).not.toBeNull();
    });

    it('should return parser for JavaScript files', () => {
      expect(registry.getParser('/project/app.js')).not.toBeNull();
      expect(registry.getParser('/project/component.jsx')).not.toBeNull();
    });

    it('should return parser for Python files', () => {
      expect(registry.getParser('/project/main.py')).not.toBeNull();
    });

    it('should return null for unsupported files', () => {
      expect(registry.getParser('/project/style.css')).toBeNull();
      expect(registry.getParser('/project/data.json')).toBeNull();
      expect(registry.getParser('/project/README.md')).toBeNull();
    });

    it('should return null for disabled languages', () => {
      // Java is disabled in config
      expect(registry.getParser('/project/App.java')).toBeNull();
    });

    it('should check support correctly', () => {
      expect(registry.isSupported('/project/app.ts')).toBe(true);
      expect(registry.isSupported('/project/main.py')).toBe(true);
      expect(registry.isSupported('/project/style.css')).toBe(false);
    });

    it('should list all supported extensions', () => {
      const extensions = registry.getAllSupportedExtensions();
      expect(extensions).toContain('.ts');
      expect(extensions).toContain('.tsx');
      expect(extensions).toContain('.js');
      expect(extensions).toContain('.py');
    });

    it('should parse imports via registry', () => {
      const content = `import { foo } from './bar';`;
      const imports = registry.parseImports(content, '/project/app.ts');
      expect(imports.length).toBeGreaterThan(0);
      expect(imports[0].source).toBe('./bar');
    });

    it('should return empty array for unsupported file parsing', () => {
      const content = 'body { color: red; }';
      const imports = registry.parseImports(content, '/project/style.css');
      expect(imports).toEqual([]);
    });
  });

  describe('with all languages disabled', () => {
    let registry: ParserRegistry;

    beforeEach(() => {
      registry = new ParserRegistry({
        typescript: false,
        javascript: false,
        python: false,
      });
    });

    it('should return null for all parsers', () => {
      expect(registry.getParser('/project/app.ts')).toBeNull();
      expect(registry.getParser('/project/main.py')).toBeNull();
    });

    it('should return empty extensions list', () => {
      expect(registry.getAllSupportedExtensions()).toEqual([]);
    });
  });

  describe('updateLanguages', () => {
    it('should add parsers when languages are enabled', () => {
      const registry = new ParserRegistry({ typescript: false, python: false });
      expect(registry.getParser('/project/app.ts')).toBeNull();

      registry.updateLanguages({ typescript: true, python: false });
      expect(registry.getParser('/project/app.ts')).not.toBeNull();
    });

    it('should remove parsers when languages are disabled', () => {
      const registry = new ParserRegistry({ typescript: true, python: true });
      expect(registry.getParser('/project/main.py')).not.toBeNull();

      registry.updateLanguages({ typescript: true, python: false });
      expect(registry.getParser('/project/main.py')).toBeNull();
    });
  });
});

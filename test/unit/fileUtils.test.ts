import {
  isConfigFile,
  isBinaryFile,
  getLanguageFromExtension,
  directoryDistance,
  getRelativePath,
} from '../../src/utils/fileUtils';

describe('fileUtils', () => {
  describe('isConfigFile', () => {
    it('should recognize common config files', () => {
      expect(isConfigFile('/project/tsconfig.json')).toBe(true);
      expect(isConfigFile('/project/package.json')).toBe(true);
      expect(isConfigFile('/project/.env')).toBe(true);
      expect(isConfigFile('/project/.env.local')).toBe(true);
      expect(isConfigFile('/project/docker-compose.yml')).toBe(true);
      expect(isConfigFile('/project/Dockerfile')).toBe(true);
      expect(isConfigFile('/project/webpack.config.js')).toBe(true);
      expect(isConfigFile('/project/.eslintrc.json')).toBe(true);
      expect(isConfigFile('/project/jest.config.js')).toBe(true);
      expect(isConfigFile('/project/Makefile')).toBe(true);
      expect(isConfigFile('/project/pyproject.toml')).toBe(true);
      expect(isConfigFile('/project/Cargo.toml')).toBe(true);
      expect(isConfigFile('/project/go.mod')).toBe(true);
    });

    it('should not flag regular source files', () => {
      expect(isConfigFile('/project/src/app.ts')).toBe(false);
      expect(isConfigFile('/project/src/main.py')).toBe(false);
      expect(isConfigFile('/project/README.md')).toBe(false);
      expect(isConfigFile('/project/src/config.ts')).toBe(false);
    });
  });

  describe('isBinaryFile', () => {
    it('should detect image files', () => {
      expect(isBinaryFile('/project/logo.png')).toBe(true);
      expect(isBinaryFile('/project/photo.jpg')).toBe(true);
      expect(isBinaryFile('/project/icon.svg')).toBe(true);
      expect(isBinaryFile('/project/banner.webp')).toBe(true);
    });

    it('should detect archive files', () => {
      expect(isBinaryFile('/project/data.zip')).toBe(true);
      expect(isBinaryFile('/project/backup.tar')).toBe(true);
      expect(isBinaryFile('/project/bundle.gz')).toBe(true);
    });

    it('should detect compiled files', () => {
      expect(isBinaryFile('/project/module.pyc')).toBe(true);
      expect(isBinaryFile('/project/App.class')).toBe(true);
      expect(isBinaryFile('/project/lib.dll')).toBe(true);
    });

    it('should detect font files', () => {
      expect(isBinaryFile('/project/font.woff2')).toBe(true);
      expect(isBinaryFile('/project/font.ttf')).toBe(true);
    });

    it('should not flag text source files', () => {
      expect(isBinaryFile('/project/app.ts')).toBe(false);
      expect(isBinaryFile('/project/main.py')).toBe(false);
      expect(isBinaryFile('/project/style.css')).toBe(false);
      expect(isBinaryFile('/project/index.html')).toBe(false);
      expect(isBinaryFile('/project/data.json')).toBe(false);
      expect(isBinaryFile('/project/README.md')).toBe(false);
    });
  });

  describe('getLanguageFromExtension', () => {
    it('should identify TypeScript files', () => {
      expect(getLanguageFromExtension('/project/app.ts')).toBe('typescript');
      expect(getLanguageFromExtension('/project/component.tsx')).toBe('typescript');
    });

    it('should identify JavaScript files', () => {
      expect(getLanguageFromExtension('/project/app.js')).toBe('javascript');
      expect(getLanguageFromExtension('/project/component.jsx')).toBe('javascript');
      expect(getLanguageFromExtension('/project/module.mjs')).toBe('javascript');
      expect(getLanguageFromExtension('/project/module.cjs')).toBe('javascript');
    });

    it('should identify Python files', () => {
      expect(getLanguageFromExtension('/project/main.py')).toBe('python');
    });

    it('should identify Java files', () => {
      expect(getLanguageFromExtension('/project/App.java')).toBe('java');
    });

    it('should identify C/C++ files', () => {
      expect(getLanguageFromExtension('/project/main.c')).toBe('cpp');
      expect(getLanguageFromExtension('/project/main.cpp')).toBe('cpp');
      expect(getLanguageFromExtension('/project/header.h')).toBe('cpp');
      expect(getLanguageFromExtension('/project/header.hpp')).toBe('cpp');
    });

    it('should identify Go files', () => {
      expect(getLanguageFromExtension('/project/main.go')).toBe('go');
    });

    it('should identify Vue and Svelte as JavaScript', () => {
      expect(getLanguageFromExtension('/project/App.vue')).toBe('javascript');
      expect(getLanguageFromExtension('/project/App.svelte')).toBe('javascript');
    });

    it('should return null for unsupported extensions', () => {
      expect(getLanguageFromExtension('/project/style.css')).toBeNull();
      expect(getLanguageFromExtension('/project/index.html')).toBeNull();
      expect(getLanguageFromExtension('/project/data.json')).toBeNull();
      expect(getLanguageFromExtension('/project/README.md')).toBeNull();
    });
  });

  describe('directoryDistance', () => {
    it('should return 0 for files in the same directory', () => {
      expect(directoryDistance('/project/src/a.ts', '/project/src/b.ts')).toBe(0);
    });

    it('should return 1 for child directory', () => {
      expect(directoryDistance('/project/src/a.ts', '/project/src/sub/b.ts')).toBe(1);
    });

    it('should return 1 for parent directory', () => {
      expect(directoryDistance('/project/src/sub/a.ts', '/project/src/b.ts')).toBe(1);
    });

    it('should return 2 for sibling directories', () => {
      expect(directoryDistance('/project/src/foo/a.ts', '/project/src/bar/b.ts')).toBe(2);
    });

    it('should handle deep nesting', () => {
      const distance = directoryDistance(
        '/project/src/a/b/c/deep.ts',
        '/project/src/x/y/z/other.ts'
      );
      expect(distance).toBe(6); // 3 up + 3 down
    });

    it('should handle same file path', () => {
      expect(directoryDistance('/project/src/a.ts', '/project/src/a.ts')).toBe(0);
    });
  });

  describe('getRelativePath', () => {
    it('should return relative path from workspace root', () => {
      expect(getRelativePath('/project/src/app.ts', '/project')).toBe('src/app.ts');
    });

    it('should handle nested paths', () => {
      expect(getRelativePath('/project/src/core/engine.ts', '/project')).toBe('src/core/engine.ts');
    });

    it('should handle root-level files', () => {
      expect(getRelativePath('/project/package.json', '/project')).toBe('package.json');
    });
  });
});

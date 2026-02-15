# Changelog

## [0.1.0] - 2026-02-15

### Added
- Initial MVP release
- TypeScript/JavaScript import parser (ES6 imports, CommonJS require, dynamic imports, re-exports)
- Python import parser (import, from...import, relative imports)
- Multi-signal file ranking algorithm (import proximity, edit recency, directory proximity, config boost)
- GitHub Copilot provider (background tab strategy)
- Clipboard provider (copy formatted context for any AI tool)
- Continue.dev provider (basic integration)
- Status bar with real-time token budget display
- Sidebar tree view with ranked files and score breakdowns
- Smart truncation (signatures mode keeps function signatures, removes implementations)
- Configurable scoring weights via VS Code settings
- Project-level configuration via `.contextloader.json`
- Incremental dependency graph updates on file save
- Debounced context reloading (500ms)
- File system watchers for create/change/delete events
- Commands: Refresh Index, Copy Context, Set Token Budget, Switch Provider, Toggle Auto-Load

# 🧠 Smart Context Loader

**Supercharge your AI coding assistant by automatically loading the most relevant project files as context.**

[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code-Marketplace-blue?logo=visualstudiocode)](https://marketplace.visualstudio.com/items?itemName=roshan-patil.smart-context-loader)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## The Problem

AI coding assistants like GitHub Copilot only see the **current file** and a few **open tabs**. When you're working on a large codebase with hundreds of files, the AI misses critical context — types, utilities, configs, and related modules — leading to **wrong suggestions** and **hallucinated imports**.

## The Solution

Smart Context Loader **automatically identifies and ranks** the most relevant files in your entire project based on:

- 🔗 **Import proximity** — Files directly imported by or importing the current file
- ⏱️ **Edit recency** — Files you recently modified
- 📁 **Directory proximity** — Files in nearby folders
- ⚙️ **Config awareness** — Always includes relevant config files
- 🎛️ **Configurable weights** — Tune the ranking to your workflow

It then feeds these files as context to your AI assistant — **automatically**.

---

## ✨ Features

### 🎯 Smart File Ranking
Every file in your project gets a relevance score. Only the most important files are loaded, respecting your token budget.

### 📊 Real-Time Status Bar
See exactly how many files are loaded and how much of your token budget is used:
```
📦 SCL: 12.8K/16.0K tokens | 8 files loaded
```

### 🌲 Sidebar Tree View
Visual tree showing ranked files with their scores, token counts, and score breakdowns. Click any file to open it.

### 🔌 Multi-Provider Support
- **GitHub Copilot** — Opens relevant files as background tabs
- **Continue.dev** — Registers as a context provider
- **Clipboard** — Copy formatted context for any AI tool (ChatGPT, Claude, etc.)

### ⚡ Incremental Updates
The dependency graph updates incrementally when you save files — no full re-scan needed.

### ✂️ Smart Truncation
Large files are intelligently truncated to keep function signatures while removing implementations, maximizing the useful context per token.

---

## 🚀 Quick Start

1. **Install** from the VS Code Marketplace
2. **Open** any project workspace
3. The extension automatically indexes your project and starts loading context
4. Use `Ctrl+Shift+C` (`Cmd+Shift+C` on Mac) to view the context panel

### Commands

| Command | Shortcut | Description |
|---------|----------|-------------|
| `Smart Context: Show Context Panel` | `Ctrl+Shift+C` | Open the ranked files sidebar |
| `Smart Context: Refresh Index` | `Ctrl+Shift+R` | Rebuild the project index |
| `Smart Context: Copy Context to Clipboard` | `Ctrl+Shift+X` | Copy context for any AI tool |
| `Smart Context: Set Token Budget` | — | Choose token limit (4K–128K) |
| `Smart Context: Switch Provider` | — | Change AI provider |
| `Smart Context: Toggle Auto-Load` | — | Enable/disable automatic loading |
| `Smart Context: Show Ranked Files` | — | Quick pick view of ranked files |

---

## ⚙️ Configuration

### VS Code Settings

```json
{
  "smartContext.tokenBudget": 16000,
  "smartContext.provider": "copilot",
  "smartContext.autoLoad": true,
  "smartContext.maxFileSize": 102400,
  "smartContext.weights.importProximity": 0.30,
  "smartContext.weights.symbolUsage": 0.25,
  "smartContext.weights.editRecency": 0.15,
  "smartContext.weights.gitCoChange": 0.15,
  "smartContext.weights.directoryProximity": 0.10,
  "smartContext.weights.configBoost": 0.05,
  "smartContext.alwaysInclude": ["tsconfig.json", "package.json"],
  "smartContext.alwaysExclude": ["node_modules/**", "dist/**"],
  "smartContext.truncation.strategy": "signatures"
}
```

### Project-Level Config

Create a `.contextloader.json` in your project root for project-specific settings:

```json
{
  "tokenBudget": 32000,
  "weights": {
    "importProximity": 0.35,
    "editRecency": 0.20
  },
  "alwaysInclude": ["src/types/**/*.ts", "src/config/**"]
}
```

---

## 🧮 How Scoring Works

Each file gets a relevance score using this formula:

```
Score = w1 × ImportProximity
      + w2 × SymbolUsage
      + w3 × EditRecency
      + w4 × GitCoChange
      + w5 × DirectoryProximity
      + w6 × ConfigBoost
```

| Signal | How It's Calculated |
|--------|-------------------|
| **Import Proximity** | Direct import = 1.0, two hops = 0.5, three hops = 0.25 |
| **Edit Recency** | Exponential decay: `e^(-hours/24)` |
| **Directory Proximity** | `1 / (1 + folder_hops)` |
| **Config Boost** | 1.0 for recognized config files, 0 otherwise |

---

## 🗣️ Supported Languages

| Language | Status | Parser |
|----------|--------|--------|
| TypeScript / JavaScript | ✅ Full | Import/require/dynamic import |
| Python | ✅ Full | import / from...import (relative + absolute) |
| Java | 🔜 Phase 2 | Coming soon |
| C/C++ | 🔜 Phase 2 | Coming soon |
| Go | 🔜 Phase 2 | Coming soon |
| Rust | 🔜 Phase 2 | Coming soon |

---

## 🛣️ Roadmap

- [x] TypeScript/JavaScript dependency parser
- [x] Python dependency parser
- [x] Multi-signal file ranking algorithm
- [x] GitHub Copilot provider (background tabs)
- [x] Clipboard provider
- [x] Status bar with token budget display
- [x] Sidebar tree view with score breakdowns
- [x] Smart truncation (signatures mode)
- [x] Configurable weights
- [ ] Git co-change analysis
- [ ] Symbol-level indexing via LSP
- [ ] Continue.dev deep integration
- [ ] Cursor adapter
- [ ] Java, C++, Go parsers
- [ ] Monorepo support
- [ ] Team-shared context profiles

---

## 🤝 Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

```bash
# Clone the repo
git clone https://github.com/roshan-patil/smart-context-loader.git
cd smart-context-loader

# Install dependencies
npm install

# Open in VS Code
code .

# Press F5 to launch Extension Development Host
```

---

## 📄 License

MIT — see [LICENSE](LICENSE) for details.

---

**Built with ❤️ by [Roshan Patil](https://github.com/roshan-patil)**

# Smart Context Loader — Launch Posts

All posts ready to copy-paste. Update links once your GitHub repo and Marketplace listing are live.

---

## 1. Reddit — r/vscode

**Title:** I built a VS Code extension that automatically loads your entire project as context for GitHub Copilot

**Body:**

Hey r/vscode,

Like many of you, I got frustrated that GitHub Copilot only sees the current file and a few open tabs. On large codebases it misses your types, utilities, and configs — leading to wrong suggestions.

So I built Smart Context Loader — it automatically builds a dependency graph, ranks every file by relevance using 6 signals (import proximity, edit recency, directory proximity, config awareness, etc.), and loads the top-ranked files into Copilot's context.

Currently supports TypeScript, JavaScript, and Python. Works with Copilot, Continue.dev, and clipboard mode for any AI tool. Free, open source (MIT), no telemetry.

- GitHub: [link]
- VS Code Marketplace: [link]

Would love feedback from the community!

---

## 2. Reddit — r/programming

**Title:** Open source VS Code extension that gives AI coding assistants full project context — not just the current file

**Body:**

The number one complaint about AI coding assistants is "it doesn't understand my project." Copilot sees your current file and maybe some open tabs. That's it.

I built Smart Context Loader to fix this. It parses your entire project's import graph, scores every file using import proximity, edit recency, directory distance, and config awareness, then loads the most relevant files into your AI's context window. Updates incrementally in under 200ms on save.

The scoring formula: Score = 0.30 x ImportProximity + 0.25 x SymbolUsage + 0.15 x EditRecency + 0.15 x GitCoChange + 0.10 x DirProximity + 0.05 x ConfigBoost

All weights are configurable. MIT licensed, 2,400 lines of TypeScript.

GitHub: [link]

Curious what the community thinks about the scoring algorithm — any signals I'm missing?

---

## 3. Hacker News — Show HN

**Title:** Show HN: Smart Context Loader – Auto-load relevant project files for AI coding assistants

**Body:**

I built a VS Code extension that gives AI coding assistants (Copilot, etc.) full project context instead of just the current file.

Core idea: build a dependency graph, score every file by relevance to what you're editing, and feed the top-ranked files as context. Scoring uses 6 weighted signals. Currently supports TypeScript/JavaScript and Python. Incremental updates in under 200ms.

MIT licensed, 2,400 lines of TypeScript.

https://github.com/roshan-patil/smart-context-loader

Would love technical feedback on the ranking algorithm.

---

## 4. Dev.to Article

**Title:** I Built a VS Code Extension That Makes GitHub Copilot 10x Smarter
**Tags:** vscode, copilot, opensource, productivity

One of my team members asked me: "When I'm using GitHub Copilot, it only reads the current file. How do I make it understand my whole project?"

Sound familiar? I manage a team supporting ALM tools for 10,000+ enterprise users. Every developer was hitting this problem.

So I built Smart Context Loader — a free, open-source extension that automatically identifies and loads the most relevant project files as context for your AI assistant.

How it works: builds a dependency graph, scores every file using 6 signals (import proximity, edit recency, directory proximity, config awareness), fills a configurable token budget with the top-ranked files, and feeds them to Copilot, Continue.dev, or any AI tool via clipboard.

Features: TypeScript/JS/Python support, incremental updates under 200ms, smart truncation that keeps function signatures, sidebar tree view with score breakdowns, and configurable weights.

GitHub: [link] | VS Code Marketplace: [link]

What features would you want to see? Drop a comment!

---

## 5. Twitter/X Thread

Tweet 1:
I built a free VS Code extension that makes GitHub Copilot actually understand your entire project — not just the current file.

Smart Context Loader: auto-loads the most relevant files as context.

Open source. 2,400 lines of TypeScript. Here's how it works...

Tweet 2:
The problem: Copilot only sees your current file + open tabs. On large codebases, it misses your types, utilities, configs, and patterns. Result: wrong suggestions and hallucinated imports.

Tweet 3:
Smart Context Loader builds a dependency graph of your entire project. It traces every import/require across TypeScript, JavaScript, and Python. Then scores EVERY file by relevance using 6 signals.

Tweet 4:
The 6 ranking signals:
- Import proximity (30%)
- Symbol usage (25%)
- Edit recency (15%)
- Git co-change (15%)
- Directory proximity (10%)
- Config boost (5%)
All weights configurable.

Tweet 5:
Works with GitHub Copilot (background tabs), Continue.dev, and any AI tool via clipboard mode. Free, MIT licensed, no telemetry.

GitHub: [link]
VS Code Marketplace: [link]

---

## 6. LinkedIn Post

I'm excited to share a project I've been building: Smart Context Loader — a free, open-source VS Code extension that supercharges AI coding assistants.

The problem: Tools like GitHub Copilot only see the file you're currently editing. On enterprise codebases with thousands of files, this means wrong type suggestions, hallucinated imports, and code that doesn't follow your project's established patterns.

The solution: Smart Context Loader automatically builds a dependency graph of your project, ranks every file by relevance using 6 configurable signals (import proximity, edit recency, directory proximity, config awareness, and more), and loads the most relevant files into your AI assistant's context window.

Key technical details:
- Supports TypeScript, JavaScript, and Python
- Incremental graph updates in under 200ms
- Smart truncation keeps function signatures, removes implementations
- Configurable token budget from 4K to 128K
- Works with GitHub Copilot, Continue.dev, and clipboard mode for any AI tool

This started when one of my interns asked how to make Copilot understand more than just the open file. As a DevOps lead managing ALM tools for 10,000+ enterprise users, I realized this was a universal pain point.

The extension is MIT licensed, free forever, and I welcome contributions.

GitHub: [link]
VS Code Marketplace: [link]

What's your biggest frustration with AI coding assistants? I'd love to hear in the comments.

#OpenSource #VSCode #DevTools #AIProductivity #DeveloperExperience

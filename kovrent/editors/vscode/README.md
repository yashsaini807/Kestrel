# Kovrent for VS Code

Official VS Code extension for **Kovrent** (`.kvt`) with syntax highlighting, auto-closing brackets, live diagnostics, autocomplete, and hover documentation powered by the bundled `kovrent lsp` server.

## Features
- TextMate syntax highlighting for keywords, strings, numbers, comments, and **220 standard library built-ins**
- Bracket matching and auto-closing pairs
- Live parse & effect diagnostics via `kovrent lsp`
- Autocomplete and hover documentation for built-ins and user symbols

## Install
- **From VS Code Marketplace:** Search for `Kovrent` in the Extensions panel, or run `ext install kovrent-contributors.kovrent-vscode`.
- **From local `.vsix`:** Run `code --install-extension kovrent-vscode-4.1.0.vsix`.
- **From folder:** Copy `editors/vscode` into `~/.vscode/extensions/kovrent-vscode` and reload VS Code.

## Requirements
- Node.js 18+ (required to run the bundled LSP server)

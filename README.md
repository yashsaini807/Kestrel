# Kestrel (`.kst`)

A readable programming language that compiles to ES2022 JavaScript, with a **zero-dependency CLI**, a **built-in test runner**, an **LSP server**, and a **browser Playground with time-travel debugging**.

**[Try it live in the Browser Playground](https://ais-pre-b6rq2bgouycipf67d34sfw-974680276617.asia-southeast1.run.app)** — no install required.

---

## Why Kestrel?

Most small languages make you bolt on a debugger, test runner, formatter, and editor tooling later. Kestrel bundles them out of the box:

- **Readable syntax** with curly braces, `fn(x) => expr` arrows, `|>` pipelines, string interpolation (`"Hello, {name}"`), and optional runtime type checks (`: int`, `: str`, `-> returnType`)
- **Time-travel Debugger** in the browser Playground — step backward/forward through execution with live line highlighting and variable snapshots
- **Zero-config test runner** (`expect()`, `test_case()`, and `kestrel test`)
- **Transpiles to readable ES2022 JavaScript** (`kestrel --compile`) and benchmarks interpreted vs V8 speed (`kestrel --bench`)
- **88 built-in standard library functions** covering core, math, strings, collections, CSV/regex/Base64/hashing, persistent KV store (`.kestrel-db/`), stats/AI helpers (`cosine_sim`, `linear_regression`), file I/O, and HTTP (`http_get`, `http_post`, `parallel_get`)
- **Interactive `input()`** in both the browser Playground and CLI (try the playable `tic_tac_toe.kst` example)
- **Built-in package manager & npm interop** (`kestrel init`, `kestrel add <pkg>`, `import "npm:<pkg>"`)
- **Zero-dependency stdio LSP server** (`kestrel lsp`) + included VS Code extension (`editors/vscode/`)

---

## Quick Start

Requires **Node.js 18+**. Run directly from the repo with zero dependencies:

```bash
git clone https://github.com/YOUR_USERNAME/kestrel.git
cd kestrel

node ./bin/kestrel.mjs examples/hello.kst
node ./bin/kestrel.mjs examples/tic_tac_toe.kst
npm install -g kestrel-lang
let numbers: list = [1, 2, 3, 4, 5, 6, 7, 8]
fn evens(xs) => filter(xs, fn(n) => n % 2 == 0)
fn squares(xs) => map(xs, fn(n) => n * n)

let total: int = numbers |> evens |> squares |> sum
print("Squared evens total: {total}")
fn add(a, b) {
  return a + b
}

fn test_addition() {
  expect(add(2, 3), 5, "2 + 3 should equal 5")
  expect(add(-4, 4), 0, "opposites cancel out")
}

test_case("addition works", test_addition)
node ./bin/kestrel.mjs test examples/unit_tests.kst
CLI Commands

Command	What it does
kestrel	Start the interactive kestrel> REPL
kestrel <file.kst>	Run a .kst program
kestrel test [file.kst]	Run a test file or auto-discover *_test.kst / test_*.kst
kestrel --bench <file.kst>	Compare interpreted Kestrel vs compiled ES2022 JS on V8
kestrel --compile <file.kst>	Transpile to readable ES2022 JavaScript
kestrel --check <file.kst>	Syntax-check without running
kestrel --eval "<code>"	Evaluate a one-liner
kestrel lsp	Start the stdio Language Server (completion, hover, diagnostics, symbols)
kestrel init / add / install / list	Manage kestrel.json and npm dependencies
Sample benchmark (examples/fibonacci.kst):

Text
Interpreted: 11.99 ms | Compiled JS (V8): 0.06 ms | Speedup: 210.5x
VS Code Extension

An extension lives in editors/vscode/ with syntax highlighting, language configuration, and LSP integration backed by kestrel lsp.

Included Examples

hello.kst, fibonacci.kst, pipeline.kst, checklist.kst, tic_tac_toe.kst, unit_tests.kst, data_ai.kst, errors_and_types.kst, modules_demo.kst, math_utils.kst, server.kst

Honest Scope

Kestrel is a young, readable language for learning, prototyping, and small scripts/CLIs—not a replacement for Rust on systems performance or Python's ecosystem in production ML. Feedback, bug reports, and small PRs are very welcome!

Contributing

See LANGUAGE_SPEC.md and PUBLISHING_GUIDE.md for grammar and release instructions. Open an issue if you hit a parser quirk, error message gap, or missing stdlib helper.

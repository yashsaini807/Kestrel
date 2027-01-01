# Kestrel v3.4 (`.kst`)

A readable programming language that compiles to ES2022 JavaScript and WebAssembly, with a **zero-dependency CLI**, **effect & contract checks**, a **built-in test & property-test runner**, an **LSP server**, and a **browser Playground with time-travel debugging**.

**[Try it live in the Browser Playground](https://ais-pre-b6rq2bgouycipf67d34sfw-974680276617.asia-southeast1.run.app)** — no install required.

---

## Why Kestrel v3.4?

Most small languages make you bolt on a debugger, test runner, formatter, and editor tooling later. Kestrel bundles them out of the box:

- **Modern readable syntax (v3.4)** with curly braces, `1..5` / `1..=5` ranges, `?.` optional chaining, `??` null-coalescing, `? :` ternary expressions, `fn(x) => expr` arrows, `|>` pipelines, string interpolation (`"Hello, {name}"`), and optional runtime type checks (`: int`, `: str`, `-> returnType`)
- **Pure effects & contracts** (`needs pure`, `requires`, `ensures`) plus deterministic record/replay (`--record` / `--replay`) and `with_mock()` sandboxing
- **Time-travel Debugger** in the browser Playground — step backward/forward through execution with live line highlighting and variable snapshots
- **Zero-config test & property runner** (`expect()`, `test_case()`, `prop_test()`, and `kestrel test`)
- **Transpiles to ES2022 JS & WebAssembly** (`kestrel --compile`, `kestrel build`, `kestrel --wasm`, `kestrel --bench`)
- **107 built-in standard library functions** covering core, math, strings (`pad_start`, `pad_end`), collections (`entries`, `from_entries`, `deep_merge`, `zip`, `flatten`), CSV/regex/Base64/SHA-256/HMAC, persistent KV store (`.kestrel-db/`), stats/AI helpers (`cosine_sim`, `linear_regression`), worker-thread `parallel_map()`, reliability (`retry`), file I/O, and HTTP (`http_get`, `http_post`, `parallel_get`)
- **Interactive `input()`** in both the browser Playground and CLI (try the playable `tic_tac_toe.kst` example)
- **Built-in package manager & npm interop** (`kestrel init`, `kestrel add <pkg>`, `use_npm()`)
- **Zero-dependency stdio LSP server** (`kestrel lsp`) + included VS Code extension (`editors/vscode/`)

---

## Quick Start

Requires **Node.js 18+**. Run directly from the repo with zero dependencies:

```bash
git clone https://github.com/YOUR_USERNAME/kestrel.git
cd kestrel

node ./bin/kestrel.mjs examples/modern_v34.kst
node ./bin/kestrel.mjs examples/tic_tac_toe.kst
npm install -g kestrel-lang
```

```kst
// v3.4 Modern Syntax
let nums = 1..=6
let cfg = deep_merge({ "port": 3000 }, { "host": "localhost" })
let port = cfg?.server?.port ?? 4000
let label = len(nums) == 6 ? "inclusive" : "partial"
print("Range ({label}):", nums, "Port:", port)
```

```kst
fn add(a, b) {
  return a + b
}

fn test_addition() {
  expect(add(2, 3), 5, "2 + 3 should equal 5")
  expect(add(-4, 4), 0, "opposites cancel out")
}

test_case("addition works", test_addition)
```

```bash
node ./bin/kestrel.mjs test examples/unit_tests.kst
```

## CLI Commands

| Command | What it does |
| --- | --- |
| `kestrel` | Start the interactive `kestrel>` REPL |
| `kestrel <file.kst>` | Run a `.kst` program |
| `kestrel test [file.kst]` | Run a test file or auto-discover `*_test.kst` / `test_*.kst` |
| `kestrel --bench <file.kst>` | Compare interpreted Kestrel vs compiled ES2022 JS on V8 |
| `kestrel --compile <file.kst>` | Transpile to readable ES2022 JavaScript |
| `kestrel --wasm <file.kst> -o out.wasm` | Compile pure numeric functions to WebAssembly |
| `kestrel build <file.kst> -o app.mjs` | Bundle multi-file modules into one standalone JS executable |
| `kestrel --check <file.kst>` | Syntax, effect, and contract check without running |
| `kestrel --eval "<code>"` | Evaluate a one-liner |
| `kestrel lsp` | Start the stdio Language Server (completion, hover, diagnostics, symbols) |
| `kestrel init / add / install / list` | Manage `kestrel.json` and npm dependencies |

Sample benchmark (`examples/fibonacci.kst`):

```text
Interpreted: 11.99 ms | Compiled JS (V8): 0.06 ms | Speedup: 210.5x
```

## VS Code Extension

An extension lives in `editors/vscode/` with syntax highlighting, language configuration, and LSP integration backed by `kestrel lsp`.

## Included Examples

`modern_v34.kst`, `replay_mocks.kst`, `ecosystem_threads.kst`, `hello.kst`, `fibonacci.kst`, `pipeline.kst`, `checklist.kst`, `tic_tac_toe.kst`, `unit_tests.kst`, `effects_and_props.kst`, `data_ai.kst`, `errors_and_types.kst`, `modules_demo.kst`, `math_utils.kst`, `server.kst`

Honest Scope

Kestrel is a young, readable language for learning, prototyping, and small scripts/CLIs—not a replacement for Rust on systems performance or Python's ecosystem in production ML. Feedback, bug reports, and small PRs are very welcome!

Contributing

See LANGUAGE_SPEC.md and PUBLISHING_GUIDE.md for grammar and release instructions. Open an issue if you hit a parser quirk, error message gap, or missing stdlib helper.

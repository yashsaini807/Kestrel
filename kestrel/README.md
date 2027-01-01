# Kestrel v3.4.0

> A clean, readable coding language that compiles straight to JavaScript with zero setup.

Built for **Builders who want Python-level clarity with zero-setup JavaScript tooling**. Readable syntax, helpful line-exact error hints, and a single-file CLI that compiles cleanly to standard ES2022 JavaScript.

- **Modern readable syntax:** Curly braces, `1..5` / `1..=5` ranges, `?.` optional chaining, `??` null-coalescing, `? :` ternary expressions, `fn(x) => expr` arrows, and `|>` pipelines.
- **Effects & contracts:** `needs pure`, `requires`, `ensures`, capability mocking via `with_mock()`, and deterministic `--record` / `--replay`.
- **Fast JS & WebAssembly:** Transpile to ES2022 JS (`--compile`), bundle standalone scripts (`build`), benchmark (`--bench`), or compile pure math to `.wasm` (`--wasm`).
- **107 built-ins & LSP:** Collections, SHA-256/HMAC, persistent KV store, `worker_threads` parallelism, HTTP, and stdio LSP (`kestrel lsp`).

## Get started

Requires **Node.js 18+** with zero external dependencies:

```bash
npm install -g kestrel
# or run directly from this folder:
node ./bin/kestrel.mjs examples/modern_v34.kst
node ./bin/kestrel.mjs examples/tic_tac_toe.kst
npm test
```

## Quick Example (`modern_v34.kst`)

```kst
// Kestrel v3.4 modern ergonomics: ranges (.. / ..=), ?? & ?., ternary ? :, and map helpers
let nums = 1..=6
let label = len(nums) == 6 ? "inclusive" : "partial"
print("Range 1..=6 (" + label + "):", json_stringify(nums))

fn port_of(cfg) {
  return cfg?.server?.port ?? 4000
}
print("Fallback port:", port_of({}), "| Configured:", port_of({ "server": { "port": 8080 } }))

let base_cfg = { "app": "Kestrel", "limits": { "retries": 2, "timeout": 1000 } }
let merged = deep_merge(base_cfg, { "limits": { "timeout": 3500 }, "version": "3.4.0" })
print("Merged pairs:", json_stringify(entries(merged["limits"])))

fn connect(try_num) {
  if try_num < 3 {
    throw "transient timeout"
  }
  return "connected on attempt " + str(try_num)
}
print("Retry:", retry(3, connect))
```

## Hello World (`hello.kst`)

```kst
// Welcome to Kestrel — edit any line and press Run
let language: str = "Kestrel"
let stars: int = 100

fn greet(name: str) -> str {
  return "Hello, {name}! Welcome to Kestrel."
}

print(greet("Builder"))
print("Language:", language, "| Target goal:", stars * 10, "developers")

if stars >= 50 and not false {
  print("Ready to publish your first release.")
}
```

## CLI Commands

| Command | Purpose |
| --- | --- |
| `kestrel` | Start interactive `kestrel>` REPL |
| `kestrel <file.kst>` | Run a `.kst` program |
| `kestrel test [file.kst]` | Run unit & property tests |
| `kestrel --compile <file.kst>` | Emit ES2022 JavaScript |
| `kestrel build <file.kst> -o app.mjs` | Bundle multi-file modules into one JS file |
| `kestrel --wasm <file.kst> -o out.wasm` | Compile pure numeric functions to WebAssembly |
| `kestrel --check --json <file.kst>` | Machine-readable syntax, effect, and contract check |
| `kestrel --bench <file.kst>` | Benchmark interpreted vs V8 speed |
| `kestrel lsp` | Start stdio Language Server |

## License

MIT © Kestrel Contributors

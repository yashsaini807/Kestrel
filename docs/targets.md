# Kovrent Compilation & Execution Targets

Kovrent v3.5 (`3.5.0`) supports five execution and compilation targets with identical core semantics:

| Target | Command | Output | Best for |
| --- | --- | --- | --- |
| **Standalone CLI Interpreter** | `node ./bin/kovrent.mjs app.kvt` | Direct execution + REPL | Scripts, CLIs, file I/O, HTTP servers, `.kovrent-db` KV store |
| **ES2022 JavaScript Compiler** | `node ./bin/kovrent.mjs --compile app.kvt` | Readable `.js` | Running on V8 / Bun / browsers (~100–200x faster loops than tree-walking) |
| **Single-File Bundler** | `node ./bin/kovrent.mjs build app.kvt -o app.mjs` | Self-contained `.mjs` | Distributing multi-file `.kvt` programs with zero Kovrent runtime dependency |
| **WebAssembly 1.0 Compiler** | `node ./bin/kovrent.mjs --wasm math.kvt -o math.wasm` | Spec `.wasm` binary | Pure numeric functions (`f64`), recursion, loops, and `? :` ternary expressions |
| **Browser Playground** | Web UI (`Playground`) | Live output + trace | Interactive learning, time-travel debugging, AST/Token inspection |

## Notes & Boundaries

- **WebAssembly (`.wasm`) scope:** Compiles pure numeric top-level functions (with `while`, `if`/`elif`/`else`, `break`/`continue`, arithmetic, comparisons, recursion, and `? :` ternary expressions) directly in TypeScript/Node with no external LLVM or `wasm-ld` toolchain. String, list, and I/O functions stay on the JS/CLI runtime.
- **Multi-core workers:** `parallel_map(list, fn)` dispatches pure functions across real Node.js `worker_threads` in the CLI and bundled `.mjs` targets, and runs sequentially in the browser sandbox.
- **Sandboxed testing:** `with_mock(mocks, fn)` intercepts `db`, `net`, `time`, `rand`, and `io` calls cleanly in both the browser engine and CLI.

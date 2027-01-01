# Kestrel v3.4.0

> A Go-inspired language for Backend APIs, Concurrent Workers & Zero-Config CLIs.

Built for **Backend and DevOps engineers who want Go-like clarity on Node.js & WebAssembly**. Built-in HTTP router, HS256 JWT auth, worker-thread parallelism, pure effect contracts, with_mock() service testing, and single-file ES2022 JS executables.

- **HTTP Router & Auth built in:** `router()`, `route()`, `json_response()`, `dispatch()`, `serve()`, HS256 `jwt_sign`/`jwt_verify`, and `hmac_verify()`.
- **Concurrent Workers & CLI Flags:** Multi-core `worker_threads` via `parallel_map()`, zero-config `parse_args()`, and single-file executables via `kestrel build`.
- **Effects, Contracts & Mocks:** `needs pure`, `requires`, `ensures`, `with_mock()` service sandboxing, and `--record` / `--replay`.
- **115 built-ins, JS & WASM:** Transpile to ES2022 JS (`--compile`), compile math to `.wasm` (`--wasm`), or launch LSP (`kestrel lsp`).

## Get started

Requires **Node.js 18+** with zero external dependencies:

```bash
npm install -g kestrel
# or run directly from this folder:
node ./bin/kestrel.mjs examples/backend_api.kst
node ./bin/kestrel.mjs examples/modern_v34.kst
npm test
```

## Backend API & Auth (`backend_api.kst`)

```kst
// Backend REST API, HS256 JWT Auth & CLI flags in Kestrel
let cli = parse_args(["serve", "--port=8080", "--workers=4"], { "port": 3000 })
print("CLI cmd:", cli.command, "port:", cli.flags.port)

let app = router()
fn on_health(req) {
  return json_response(200, { "service": "Kestrel", "version": "3.4.0", "ok": true })
}
fn on_user(req) {
  let token = req?.headers?.authorization ?? ""
  let claims = jwt_verify(replace(token, "Bearer ", ""), "dev-secret")
  if claims == null {
    return json_response(401, { "error": "unauthorized" })
  }
  return json_response(200, { "id": req.params.id, "role": claims?.role ?? "member", "page": req?.query?.page ?? "1" })
}
route(app, "GET", "/health", on_health)
route(app, "GET", "/users/:id", on_user)

let tok = jwt_sign({ "sub": "usr_42", "role": "admin" }, "dev-secret", 3600)
let res_ok = dispatch(app, { "method": "GET", "path": "/users/42?page=2", "headers": { "authorization": "Bearer " + tok } })
let res_401 = dispatch(app, { "method": "GET", "path": "/users/42" })
print("GET /users/42 ->", res_ok.status, res_ok.body)
print("No auth ->", res_401.status, res_401.body)
```

## Modern Syntax (`modern_v34.kst`)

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

## CLI Commands

| Command | Purpose |
| --- | --- |
| `kestrel` | Start interactive `kestrel>` REPL |
| `kestrel <file.kst>` | Run a `.kst` service or CLI script |
| `kestrel test [file.kst]` | Run unit & property tests |
| `kestrel --compile <file.kst>` | Emit ES2022 JavaScript |
| `kestrel build <file.kst> -o service.mjs` | Bundle multi-file service into one executable JS file |
| `kestrel --wasm <file.kst> -o out.wasm` | Compile pure numeric functions to WebAssembly |
| `kestrel --check --json <file.kst>` | Machine-readable syntax, effect, and contract check |
| `kestrel --bench <file.kst>` | Benchmark interpreted vs V8 speed |
| `kestrel lsp` | Start stdio Language Server |

## License

MIT © Kestrel Contributors

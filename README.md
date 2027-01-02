

https://github.com/user-attachments/assets/b009cbc9-ccf7-424a-b487-94c3f6f0199d







<div align="center">
  <img src="docs/assets/kovrent.svg" alt="Kovrent" width="360">

  **One readable language for Backend APIs, Safety Patterns, Data & Stats, Web Templates & Zero-Config CLIs.**

  [Playground](https://ais-pre-b6rq2bgouycipf67d34sfw-974680276617.asia-southeast1.run.app) · [Get started](#get-started) · [Docs](docs/README.md) · [Examples](#examples)
</div>

<p align="center">
  <a href="public/kovrent-launch.mp4">Watch Launch Trailer (2:00 MP4, 6.2 MB)</a> ·
  <a href="https://ais-pre-b6rq2bgouycipf67d34sfw-974680276617.asia-southeast1.run.app/kovrent-launch.mp4">Stream in Browser</a> ·
  <a href="kovrent/LANGUAGE_SPEC.md">Language Spec</a>
</p>

> [!NOTE]
> **Kovrent v4.0 (`4.0.0`) adds modern spread/rest syntax, map shorthand, `??=` & `**=`, weighted Dijkstra graphs & topo sort, finite state machines, LRU caching, fuzzy & BM25 search, matrix math, RLE compression, and histograms — on top of relational tables, SSR HTML/CSS/Markdown, and Rust-grade safety (`?`, `match`, `Result`/`Option`, `const`, deep `freeze`, `dbg`).**
> Compiles straight to readable ES2022 JavaScript (`kovrent build` single-file executables) and WebAssembly 1.0, running with zero external dependencies on Node.js 18+.

Instead of juggling separate languages for APIs, scripts, algorithms, search, templating, and safety checks, Kovrent gives you readable services, predictable effects, and **200 built-in functions** out of the box.

- **Modern syntax & ergonomics (v4.0).** Spread `...expr` in lists, maps, and calls, rest parameters `...args`, map shorthand `{ name, role }`, nullish assignment `??=`, and power assignment `**=`.
- **Graphs, FSMs, LRU cache, search & math (v4.0).** `graph_new`/`graph_add_edge`/`graph_bfs`/`graph_shortest_path`/`graph_topo_sort`, `fsm_create`/`fsm_can`/`fsm_send`, `cache_create`/`cache_set`/`cache_get`, `levenshtein`, `fuzzy_search`, `tokenize_words`, `bm25_search`, `mat_mul`, `mat_transpose`, lossless `rle_encode`/`rle_decode`, and `histogram`.
- **Embedded relational tables, SSR HTML/CSS/Markdown, ETL & cron (v3.8).** `table_create`/`table_insert`/`table_select`/`table_update`/`table_delete`/`table_join`, `html_el`/`html_raw`/`html_doc`, `markdown_to_html`, `css_rule`, `slugify`, `csv_stringify`, `pivot_sum`, `chunk`, `pluck`, `flatten_deep`, `cron_parse`/`cron_matches`, and `diff_lines`.
- **Rust-grade safety & zero borrow-checker friction (v3.7).** Postfix `?` error propagation (unwraps `Ok`/`Some`, returns `Err`/`None` early with LIFO `defer` cleanup and never swallowed by `try/catch`), expression-level `match`, immutable `const`, deep `freeze()`/`is_frozen()`, `clone()`, `deep_equal()`, `dbg()` (tracked as `io`), `tap()`, `option_from()`, `result_and_then()`, `result_or_else()`, and railway `pipe_result()`.
- **HTTP router, middleware, rate limiting & pub/sub.** Compose `use()` middleware and `group()` prefixes on `router()`, protect endpoints with sliding-window `rate_limiter()`/`allow_request()`, decouple workflows with `event_bus()`, validate JSON via `validate()`, and verify HS256 JWTs & HMAC webhooks.
- **200 built-ins, contracts, KV persistence & WebAssembly.** Ships with `needs pure`, `requires`/`ensures`, `with_mock()`, `--record`/`--replay`, `.kovrent-db/` KV persistence, SHA-256/HMAC, CSV/regex, `defer`, `retry()`, `.wasm` emission (`--wasm`), and stdio LSP (`kovrent lsp`).

## Get started

Requires **Node.js 18+**. Run directly from the repository with zero dependencies:

```sh
git clone https://github.com/YOUR_USERNAME/kovrent.git
cd kovrent

node ./kovrent/bin/kovrent.mjs kovrent/examples/power_v40.kvt
node ./kovrent/bin/kovrent.mjs kovrent/examples/fullstack_v38.kvt
node ./kovrent/bin/kovrent.mjs kovrent/examples/rust_safety_v37.kvt
node ./kovrent/bin/kovrent.mjs kovrent/examples/polyglot_v36.kvt
node ./kovrent/bin/kovrent.mjs kovrent/examples/backend_api.kvt
node ./kovrent/bin/kovrent.mjs kovrent/examples/modern_v35.kvt
```

Build a standalone single-file service or run the package test suite:

```sh
cd kovrent
npm test
node ./bin/kovrent.mjs build examples/backend_api.kvt -o dist-api.mjs
node ./dist-api.mjs
```

Or paste this prompt into your coding agent:

```text
Read kovrent/AGENTS.md and build a backend API, static site, graph/search tool, data pipeline, or CLI in Kovrent v4.0.
```

| Environment | Requirements | Notes |
| --- | --- | --- |
| **Backend Services & CLIs** | Node.js 18+ (macOS, Linux, Windows) | Zero npm dependencies required; optional `use_npm()` interop |
| **Browser Playground** | Any modern browser | Tests routes (`dispatch()`), auth, and logic with time-travel debugging |
| **VS Code Extension** | VS Code 1.80+ | Bundled in `kovrent/editors/vscode/` backed by `kovrent lsp` |

See [`docs/targets.md`](docs/targets.md) for details on the CLI Interpreter, ES2022 JS Compiler, `kovrent build` Bundler, and WebAssembly 1.0 Compiler.

## Examples

Run any example in the Playground or via `node ./kovrent/bin/kovrent.mjs <file.kvt>`.

### REST API with Middleware, Route Groups, Validation & JWT Auth

`router()`, `use()`, `group()`, `validate()`, `jwt_verify()`, and `dispatch()` let you compose and test real HTTP pipelines in memory before passing `app` to `serve(port, app)`:

```kvt
let app = router()

group(app, "/api/v1", fn(v1) {
  use(v1, fn(req, next) {
    let token = replace(req?.headers?.authorization ?? "", "Bearer ", "")
    let claims = jwt_verify(token, "prod-secret")
    if claims == null { return json_response(401, { "error": "unauthorized" }) }
    req.user = claims
    return next(req)
  })

  route(v1, "POST", "/users", fn(req) {
    let { ok, errors } = validate(req.json ?? {}, {
      "email": { "type": "str", "required": true, "contains": "@" }
    })
    if not ok { return json_response(422, { "errors": errors }) }
    return json_response(201, { "created": req.json.email, "role": req.user.role })
  })
})

let tok = jwt_sign({ "sub": "usr_42", "role": "admin" }, "prod-secret", 3600)
let res = dispatch(app, "POST", "/api/v1/users", {
  "headers": { "authorization": "Bearer " + tok },
  "body": json_stringify({ "email": "ada@kovrent.dev" })
})
print(res.status, res.body)
```

### Mocked Billing & Effect-Checked Business Logic

`with_mock()` replaces external HTTP/DB calls cleanly during tests while enforcing `requires` and `ensures` contracts:

```kvt
fn quote_total(amount: num) requires amount >= 0 ensures result >= 0 {
  let fx = http_get("https://api.fx.internal/rate")
  let mult = fx?.usd_eur ?? 1
  return round(amount * mult, 2)
}

with_mock({ "net": { "https://api.fx.internal/rate": { "usd_eur": 0.92 } } }, fn() {
  expect(quote_total(100), 92)
})
```

### Multi-Core Worker Pool & Zero-Config CLI Flags

`parallel_map()` executes pure workers across real Node.js `worker_threads`, and `parse_args()` handles subcommands and `--flag=value` options out of the box:

```kvt
let cli = parse_args(["hash", "--workers=4"], { "workers": 2 })

fn digest_job(id) needs pure {
  return slice(sha256("job-" + str(id)), 0, 12)
}

let out = parallel_map(1..=4, digest_job)
print("Command:", cli.command, "| Digests:", json_stringify(out))
```

## Batteries included

Kovrent includes its compiler, HTTP router, auth crypto, KV persistence, test/property runner, bundler, and browser Playground in one repository.

<img src="docs/assets/playground.png" alt="Kovrent v4.0 Playground running polyglot code" width="760">

### Polyglot standard library (`200` built-ins)

| Area | Built-ins & capabilities |
| --- | --- |
| **Graphs, FSM, LRU, Search & Matrix (v4.0)** | `graph_new`, `graph_add_edge`, `graph_bfs`, `graph_shortest_path`, `graph_topo_sort`, `fsm_create`, `fsm_can`, `fsm_send`, `cache_create`, `cache_set`, `cache_get`, `levenshtein`, `fuzzy_search`, `tokenize_words`, `bm25_search`, `mat_mul`, `mat_transpose`, `rle_encode`, `rle_decode`, `histogram` |
| **Tables, SSR HTML/CSS/MD, ETL & Cron (v3.8)** | `table_create`, `table_insert`, `table_select`, `table_update`, `table_delete`, `table_join`, `html_el`, `html_raw`, `html_doc`, `markdown_to_html`, `css_rule`, `csv_stringify`, `pivot_sum`, `chunk`, `pluck`, `flatten_deep`, `slugify`, `cron_parse`, `cron_matches`, `diff_lines` |
| **Safety, `?` Operator & Result/Option (v3.7)** | Postfix `?`, `freeze`, `is_frozen`, `clone`, `deep_equal`, `dbg`, `tap`, `option_from`, `result_and_then`, `result_or_else`, `pipe_result`, `ok`, `err`, `some`, `none`, `is_ok`, `is_err`, `unwrap_or`, `result_unwrap`, `result_map`, `try_call`, plus `match` & `const` |
| **HTTP Router, Middleware & Resilience** | `router`, `use`, `group`, `route`, `dispatch`, `rate_limiter`, `allow_request`, `event_bus`, `on_event`, `emit_event`, `validate`, `json_response`, `text_response`, `html_response`, `serve`, `http_get`, `http_post` |
| **Auth & Webhook Security** | `jwt_sign`, `jwt_verify`, `hmac_sha256`, `hmac_verify`, `sha256`, `uuid`, `base64_encode`, `base64_decode` |
| **Data, Stats & Pipelines** | `percentile`, `freq`, `take`, `drop`, `mean`, `median`, `std_dev`, `linear_regression`, `cosine_sim`, `csv_parse`, `json_parse`, `db_open` |
| **Web Templates & DevOps CLIs (v3.6)** | `template`, `escape_html`, `path_join`, `glob_match`, `semver_compare`, `duration_ms`, `bytes_format`, `parse_args`, `args`, `env`, `read_file`, `write_file`, `retry` |
| **Concurrency & Verification** | `parallel_map` (`worker_threads`), `cpu_count`, `with_mock`, `prop_test`, `test_case`, `expect`, `defer` |
| **Collections & Strings** | `entries`, `from_entries`, `deep_merge`, `map`, `filter`, `reduce`, `group_by`, `sort_by`, `zip`, `flatten`, `pad_start`, `pad_end` |
| **CLI Compiler Commands** | `--compile`, `build`, `--wasm`, `--run-wasm`, `--bench`, `--check --json`, `--effects`, `--record`, `--replay`, `test`, `lsp` |

## Repository

| Directory | Contents |
| --- | --- |
| [`src/`](src/) | TypeScript compiler, engine, ES2022 JS & WebAssembly 1.0 emitters, backend runtime, and Playground web app |
| [`kovrent/`](kovrent/) | Zero-dependency standalone Node.js CLI, bundler (`kovrent build`), examples, spec, and npm package |
| [`kovrent/editors/vscode/`](kovrent/editors/vscode/) | VS Code extension wired to `kovrent lsp` |
| [`docs/`](docs/README.md) | Language style guide, compilation targets reference, and visual assets |
| [`public/`](public/) | Launch trailer ([`kovrent-launch.mp4`](public/kovrent-launch.mp4), 2:00, 6.2 MB) |
| [`.github/`](.github/) | CI workflow, security policy, and issue/PR templates |

## Issues and license

Bug reports and feature suggestions are welcome in [issues](../../issues). See [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a PR, and report security issues privately per [`.github/SECURITY.md`](.github/SECURITY.md).

Kovrent is [MIT licensed](LICENSE).

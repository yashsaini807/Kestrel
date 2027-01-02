# Kovrent v3.8.0

> One readable language for APIs, relational tables, SSR HTML/Markdown, ETL/CSV, cron jobs & Rust-grade safety.

Built for **Builders who want relational tables, XSS-safe HTML/CSS/Markdown SSR, CSV/ETL analytics, cron jobs, and Rust-like ?, match, Result/Option & deep freeze on JS & WASM**. 180 built-ins: embedded SQL-like tables with joins, SSR HTML/CSS/Markdown, CSV/pivot_sum ETL, cron scheduler, LCS diff, postfix ? propagation, match with guards, HTTP router, JWT/HMAC, rate limiter, event bus, worker threads, and single-file executables.

- **Embedded Relational Tables (v3.8):** `table_create()`, `table_insert()`, `table_select()` (where map or predicate fn, `order_by`, `limit`, `offset`, column projection), `table_update()`, `table_delete()`, and `table_join()` (`inner` / `left`).
- **SSR HTML, CSS & Markdown (v3.8):** XSS-safe `html_el()`, `html_raw()`, `html_doc()`, `markdown_to_html()`, `css_rule()`, and `slugify()`.
- **ETL, CSV, Cron & Diff (v3.8):** `csv_stringify()`, `pivot_sum()`, `chunk()`, `pluck()`, `flatten_deep()`, UTC `cron_parse()`/`cron_matches()`, and LCS `diff_lines()`.
- **Rust-Grade Safety, Zero Borrow-Checker Friction:** Postfix `?` error propagation (unwraps `Ok`/`Some`, returns `Err`/`None` early with LIFO `defer` cleanup and never swallowed by `try/catch`), expression-level `match`, immutable `const`, deep `freeze()`, `is_frozen()`, `clone()`, `deep_equal()`, `dbg()` (tracked as `io`), `tap()`, `option_from()`, `result_and_then()`, `result_or_else()`, and railway `pipe_result()`.
- **Backend, Events & Rate Limiting:** `router()`, `use()` middleware, `group()`, `validate()`, HS256 `jwt_sign`/`jwt_verify`, `hmac_verify()`, sliding-window `rate_limiter()`, and pub/sub `event_bus()`.
- **Data, Stats, Web & DevOps:** `percentile()`, `freq()`, `take()`/`drop()`, `template()`, `escape_html()`, `path_join()`, `glob_match()`, `semver_compare()`, `duration_ms()`, and `bytes_format()`.
- **Concurrent Workers, Effects & WASM:** `parallel_map()`, `defer`, `needs pure`, `requires`/`ensures`, `with_mock()`, `--record`/`--replay`, ES2022 JS (`--compile`), `.wasm` (`--wasm`), and LSP.
- **180 built-ins** with zero external dependencies. (Kovrent runs on V8/Node.js and WebAssembly rather than replacing Rust/C++ for bare-metal manual memory management or PostgreSQL for massive multi-user ACID clusters.)

## Get started

Requires **Node.js 18+** with zero external dependencies:

```bash
npm install -g kovrent
# or run directly from this folder:
node ./bin/kovrent.mjs examples/fullstack_v38.kvt
node ./bin/kovrent.mjs examples/rust_safety_v37.kvt
node ./bin/kovrent.mjs examples/polyglot_v36.kvt
node ./bin/kovrent.mjs examples/backend_api.kvt
node ./bin/kovrent.mjs examples/modern_v35.kvt
npm test
```

## Full-Stack Tables, SSR HTML/Markdown, ETL & Cron (`fullstack_v38.kvt`)

```kvt
// Kovrent v3.8 — Full-Stack Tables, HTML/CSS/Markdown, CSV/ETL, Cron & Diff

// 1. Embedded relational tables with CRUD, predicate filters & JOIN
const users = table_create("users", ["id", "name", "role"])
const u1 = table_insert(users, { "name": "Ada", "role": "admin" })
const u2 = table_insert(users, { "name": "Grace", "role": "member" })
const orders = table_create("orders", ["id", "user_id", "amount"])
table_insert(orders, { "user_id": u1.id, "amount": 120 })
table_insert(orders, { "user_id": u1.id, "amount": 80 })
table_insert(orders, { "user_id": u2.id, "amount": 45 })
const joined = table_join(orders, users, "user_id", "id", "inner")
print("Join count:", len(joined), "| Revenue by user:", json_stringify(pivot_sum(joined, "name", "amount")))
const top = table_select(orders, { "where": fn(r) => r.amount >= 50, "order_by": "amount", "desc": true, "columns": ["id", "amount"] })
print("Top orders:", json_stringify(top))
table_update(users, { "id": u2.id }, { "role": "editor" })
print("Roles:", json_stringify(pluck(table_select(users, { "order_by": "id" }), "role")))

// 2. SSR HTML, CSS & Markdown rendering (XSS-safe)
const css = css_rule(".hero", { "color": "#1d4ed8", "font-family": "system-ui" })
const article = markdown_to_html("# Launch Notes\n\nBuilt with **Kovrent v3.8** and [docs](/docs).")
const body = html_el("main", { "class": "hero" }, [html_raw(article)])
const page = html_doc("Kovrent Site", body, { "css": css, "description": "Generated in Kovrent" })
print("SSR HTML bytes:", len(page), "| Slug:", slugify("Launch Notes: v3.8!"))

// 3. CSV export, chunking & deep flattening
const csv = csv_stringify(joined, ["name", "role", "amount"])
print("CSV header:", take(csv, 16), "| Chunks:", json_stringify(chunk(flatten_deep([1, [2, [3, 4]]]), 2)))

// 4. Cron scheduling & LCS line diff
print("Cron match:", cron_matches("30 9 * * 1-5", "2027-01-04T09:30:00Z"), cron_matches("30 9 * * 1-5", "2027-01-03T09:30:00Z"))
const d = diff_lines("a\nb\nc", "a\nB\nc\nd")
print("Diff entries:", len(d))
```

## Safety & `?` Error Propagation (`rust_safety_v37.kvt`)

```kvt
// Kovrent v3.7 — Rust-grade safety & ergonomics, zero borrow-checker friction
const CONFIG = freeze({ "host": "api.kovrent.dev", "ports": [80, 443] })
print("Frozen config:", is_frozen(CONFIG), is_frozen(CONFIG.ports))

// 1. Postfix ? error propagation with Result/Option & defer cleanup
fn parse_port(raw) {
  const n = try_call(fn() => int(raw))?
  if n < 1 or n > 65535 {
    return err("port out of range")
  }
  return ok(n)
}
fn connect_label(host_opt, raw_port) {
  defer print("cleanup: closed probe")
  const h = host_opt?
  const p = parse_port(raw_port)?
  return ok(h + ":" + str(p))
}
print("Ok path:", json_stringify(connect_label(some("api.kovrent.dev"), "443")))
print("Err path:", json_stringify(connect_label(some("api.kovrent.dev"), "99999")))
print("None path:", json_stringify(connect_label(option_from(null), "443")))

// 2. Railway-oriented pipelines with result_and_then, result_or_else & pipe_result
const step1 = result_and_then(ok(20), fn(x) => ok(x + 2))
const recovered = result_or_else(err("timeout"), fn(e) => ok("fallback:" + e))
print("Combinators:", json_stringify(step1), "|", json_stringify(recovered))
const piped = pipe_result(ok(5), [fn(x) => ok(x * 3), fn(x) => ok(x + 1)])
const short_circ = pipe_result(ok(5), [fn(x) => err("stopped"), fn(x) => ok(x * 99)])
print("Pipeline:", json_stringify(piped), "|", json_stringify(short_circ))

// 3. Deep clone isolation, structural equality & dbg()/tap()
const orig = { "user": { "name": "Ada" }, "tags": ["rust", "js"] }
const copy = clone(orig)
copy.user.name = "Grace"
print("Isolated clone:", orig.user.name, copy.user.name, "| eq:", deep_equal(orig, copy))
print("Deep equal:", deep_equal([1, { "a": 2 }], [1, { "a": 2 }]))
const total = dbg("total", tap(21, fn(x) => print("tap:", x)) * 2)
print("Final:", total)
```

## Polyglot Power (`polyglot_v36.kvt`)

```kvt
// Kovrent v3.6 — One language for Backend, Safety, Data, Web & DevOps
const APP_VERSION = "3.6.0"
const [host, port] = ["api.kovrent.dev", 8080]

// 1. Expression-level match with ranges, OR patterns, guards & Result/Option
fn classify_status(code) {
  return match code {
    200..=299 => "ok",
    301 | 302 => "redirect",
    400..500 => "client_err",
    c if c >= 500 => "server_err",
    _ => "unknown"
  }
}
print("HTTP 201/302/503:", classify_status(201), classify_status(302), classify_status(503))

const parsed = try_call(fn() => int("42"))
const doubled = result_map(parsed, fn(n) => n * 2)
const label = match doubled { Ok(v) => "value=" + str(v), Err(e) => "err=" + e }
const opt_name = unwrap_or(none(), "guest")
print("Result/Option:", label, "|", opt_name)

// 2. Backend rate limiter & pub/sub event bus
const lim = rate_limiter(2, 60000)
const r1 = allow_request(lim, "ip:1", 1000)
const r2 = allow_request(lim, "ip:1", 1010)
const r3 = allow_request(lim, "ip:1", 1020)
print("Rate limit allowed:", r1.allowed, r2.allowed, r3.allowed, "| remaining:", r2.remaining)

const bus = event_bus()
on_event(bus, "deploy", fn(p) => "notified:" + p.service)
const events = emit_event(bus, "deploy", { "service": host + ":" + str(port) })
print("Events:", json_stringify(events))

// 3. Python-style analytics & pipelines
const latencies = [12, 18, 22, 31, 45, 88, 120]
print("Latency p50/p95:", percentile(latencies, 50), percentile(latencies, 95))
print("Freq:", json_stringify(freq(["GET", "POST", "GET", "GET"])))
print("Slice take/drop:", json_stringify(take(latencies, 2)), json_stringify(drop(latencies, 5)))

// 4. Web templates, XSS escaping & DevOps CLI helpers
const safe_name = escape_html("<Ada & Friends>")
print("Template:", template("Hi {{user.name}} (v{{ver}})", { "user": { "name": safe_name }, "ver": APP_VERSION }))
print("Path/Glob:", path_join("src", "api", "../core/app.kvt"), glob_match("src/**/*.kvt", "src/api/server.kvt"))
print("Semver/Dur/Bytes:", semver_compare("3.5.0", APP_VERSION), duration_ms("2m"), bytes_format(6511561))
```

## Backend API, Middleware & Validation (`backend_api.kvt`)

```kvt
// Backend REST API, Middleware, Route Groups, Schema Validation & JWT Auth in Kovrent
let cli = parse_args(["serve", "--port=8080", "--workers=4"], { "port": 3000 })
print("CLI cmd:", cli.command, "port:", cli.flags.port)

let app = router()
fn add_server_header(req, next) {
  let res = next(req)
  let h = res.headers ?? {}
  h["x-powered-by"] = "Kovrent-3.8.0"
  res.headers = h
  return res
}
fn on_health(req) {
  return json_response(200, { "service": "Kovrent", "version": "3.8.0", "ok": true })
}
fn require_jwt(req, next) {
  let token = req?.headers?.authorization ?? ""
  let claims = jwt_verify(replace(token, "Bearer ", ""), "dev-secret")
  if claims == null {
    return json_response(401, { "error": "unauthorized" })
  }
  req.user = claims
  return next(req)
}
fn create_user(req) {
  let body = req.json ?? {}
  let { ok, errors } = validate(body, { "email": { "type": "str", "required": true, "contains": "@" }, "age": { "type": "int", "min": 18 } })
  if not ok {
    return json_response(422, { "errors": errors })
  }
  return json_response(201, { "created": body.email, "by": req?.user?.role ?? "member" })
}
fn setup_v1(v1) {
  use(v1, require_jwt)
  route(v1, "POST", "/users", create_user)
}

use(app, add_server_header)
route(app, "GET", "/health", on_health)
group(app, "/api/v1", setup_v1)

let tok = jwt_sign({ "sub": "usr_42", "role": "admin" }, "dev-secret", 3600)
let ok_res = dispatch(app, "POST", "/api/v1/users", { "headers": { "authorization": "Bearer " + tok }, "body": json_stringify({ "email": "ada@kovrent.dev", "age": 29 }) })
let bad_res = dispatch(app, "POST", "/api/v1/users", { "headers": { "authorization": "Bearer " + tok }, "body": json_stringify({ "email": "invalid", "age": 15 }) })
let unauth_res = dispatch(app, "POST", "/api/v1/users")
print("POST /api/v1/users ->", ok_res.status, ok_res.body, ok_res?.headers?.["x-powered-by"] ?? "ok")
print("Validation fail ->", bad_res.status, bad_res.body)
print("No auth ->", unauth_res.status, unauth_res.body)
```

## Modern Syntax (`modern_v35.kvt`)

```kvt
// Kovrent v3.5 ergonomics: default params, destructuring, defer cleanup, ranges & ??/?.
let nums = 1..=6
let [first, _, third] = nums
let label = len(nums) == 6 ? "inclusive" : "partial"
print("Range 1..=6 (" + label + "):", json_stringify(nums), "| picked:", first, third)

fn build_dsn(host, port = 5432, tls = true) {
  let scheme = tls ? "postgres+tls" : "postgres"
  return "{scheme}://{host}:{port}"
}
print("DSN:", build_dsn("db.internal"), "| Custom:", build_dsn("localhost", 5433, false))

fn port_of(cfg) {
  return cfg?.server?.port ?? 4000
}
let base_cfg = { "app": "Kovrent", "limits": { "retries": 2, "timeout": 1000 } }
let merged = deep_merge(base_cfg, { "limits": { "timeout": 3500 }, "version": "3.8.0" })
let { retries, timeout } = merged["limits"]
let pairs = []
for [k_name, k_val] in entries(merged["limits"]) {
  push(pairs, "{k_name}={k_val}")
}
print("Port:", port_of({}), "| Destructured:", retries, timeout, "| Pairs:", join(pairs, ", "))

fn run_task() {
  let trace = []
  defer push(trace, "close-db")
  defer push(trace, "flush-metrics")
  push(trace, "work")
  return trace
}
print("Defer LIFO:", json_stringify(run_task()))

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
| `kovrent` | Start interactive `kovrent>` REPL |
| `kovrent <file.kvt>` | Run a `.kvt` service or CLI script |
| `kovrent test [file.kvt]` | Run unit & property tests |
| `kovrent --compile <file.kvt>` | Emit ES2022 JavaScript |
| `kovrent build <file.kvt> -o service.mjs` | Bundle multi-file service into one executable JS file |
| `kovrent --wasm <file.kvt> -o out.wasm` | Compile pure numeric functions to WebAssembly |
| `kovrent --check --json <file.kvt>` | Machine-readable syntax, effect, and contract check |
| `kovrent --bench <file.kvt>` | Benchmark interpreted vs V8 speed |
| `kovrent lsp` | Start stdio Language Server |

## License

MIT © Kovrent Contributors

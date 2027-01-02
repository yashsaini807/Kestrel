# AGENTS.md — Writing & Verifying Kovrent (`.kvt`) Code

This guide helps AI coding agents write, check, and verify Kovrent programs quickly with structured feedback.

## Fast Verification Loop
- Syntax + static effects + contracts as JSON: `node ./bin/kovrent.mjs --check --json path/to/file.kvt`
- Inspect pure vs side-effecting functions & definition hashes: `node ./bin/kovrent.mjs --effects path/to/file.kvt`
- Record deterministic capability capsule: `node ./bin/kovrent.mjs --record out.replay.json path/to/file.kvt`
- Replay crash/run offline from capsule: `node ./bin/kovrent.mjs --replay out.replay.json path/to/file.kvt`
- Compile pure numeric functions to WebAssembly binary: `node ./bin/kovrent.mjs --wasm path/to/file.kvt -o out.wasm`
- Run exported WebAssembly function: `node ./bin/kovrent.mjs --run-wasm out.wasm fib 10`
- Run unit & property tests: `node ./bin/kovrent.mjs test path/to/file_test.kvt`
- Compare interpreted vs V8 JS speed: `node ./bin/kovrent.mjs --bench path/to/file.kvt`

## Core Syntax
- Variables: `let x: int = 10`
- Functions with effects & contracts: `fn discount(price: num, pct: num) needs pure requires price >= 0 ensures result >= 0 { return price * (1 - pct) }`
- Capability mocking sandbox: `with_mock({ db: {...}, net: {...}, time: 1700000000000, rand: [0.5], io: ["yes"] }, fn() { ... })`
- Functions: `fn add(a: int, b: int) -> int { return a + b }`
- Arrow functions: `fn double(x) => x * 2`
- Pipelines: `[1, 2, 3] |> map_fn |> sum`
- Default parameters & destructuring: `fn connect(host, port = 5432)`, `let [a, _] = pair`, `let { ok, errors } = res`, `for [k, v] in entries(m)`
- Resource cleanup: `defer cleanup_fn()` runs LIFO when enclosing scope exits (function return, throw, or script end)
- Assertions: `expect(actual, expected, message?)`
- Isolated tests: `test_case("name", test_fn)`
- Property tests with automatic shrinking: `prop_test("name", "int"|"nat"|"str"|"list_int", predicate_fn, runs?)`

## Backend Services & CLI Built-ins
- Routing, middleware & responses: `router()`, `use(app, fn(req, next))`, `group(app, prefix, fn(sub))`, `route(app, method, pattern, handler)`, `dispatch(app, method, url, opts?)`, `json_response(status, data, headers?)`, `text_response(status, text, headers?)`, `html_response(status, html, headers?)`, `serve(port, app)`
- Validation & URLs: `validate(data, schema)`, `url_encode(s)`, `url_decode(s)`, `query_parse(q)`, `query_stringify(map)`
- Auth & webhooks: `jwt_sign(claims, secret, ttl_secs?)`, `jwt_verify(token, secret)`, `hmac_verify(secret, payload, sig_hex)`
- CLI & resilience: `parse_args(args?)`, `parallel_map(items, worker_fn)`, `retry(attempts, fn)`

## Safety, Pattern Matching & Polyglot Built-ins (v3.6)
- Immutable bindings: `const x = 10`, `const [a, b] = pair`, `const { k } = map`
- Pattern matching: `match expr { 200..=299 => "ok", "GET" | "HEAD" => "read", Ok(v) => v, Err(e) => e, Some(v) => v, None => null, x if x > 10 => "hi", _ => "other" }`
- Result & Option: `ok(v)`, `err(e)`, `some(v)`, `none()`, `is_ok(r)`, `is_err(r)`, `unwrap_or(r, fb)`, `result_unwrap(r)`, `result_map(r, fn)`, `try_call(fn)`
- Backend resilience & events: `rate_limiter(max, window_ms)`, `allow_request(lim, key, now_ms?)`, `event_bus()`, `on_event(bus, topic, fn)`, `emit_event(bus, topic, payload?)`
- Data, stats & pipelines: `percentile(list, p)`, `freq(list)`, `take(xs, n)`, `drop(xs, n)`
- Web & DevOps CLI helpers: `template(str, vars)`, `escape_html(text)`, `path_join(...parts)`, `glob_match(pattern, text)`, `semver_compare(a, b)`, `duration_ms(spec)`, `bytes_format(n)`

## Safety & `?` Error Propagation (v3.7)
- Postfix `?` operator: unwraps `Ok(v)`/`Some(v)`, returns `Err(e)`/`None` early from enclosing function (runs `defer` LIFO; never swallowed by `try/catch`)
- Immutability, cloning & inspection: `freeze(val)`, `is_frozen(val)`, `clone(val)`, `deep_equal(a, b)`, `dbg(valOrLabel, val?)`, `tap(val, fn)`
- Railway combinators: `option_from(val)`, `result_and_then(res, fn)`, `result_or_else(res, fn)`, `pipe_result(initial, fns)`

## Full-Stack Tables, SSR HTML/CSS/Markdown, ETL & Cron (v3.8)
- Relational tables: `table_create(name, cols)`, `table_insert(tbl, row)`, `table_select(tbl, { where, order_by, desc, offset, limit, columns })`, `table_update(tbl, where, patch)`, `table_delete(tbl, where)`, `table_join(left, right, leftKey, rightKey?, "inner"|"left")`
- SSR & docs: `html_el(tag, attrs, children)`, `html_raw(html)`, `html_doc(title, body, opts?)`, `markdown_to_html(md)`, `css_rule(sel, props)`, `slugify(text)`
- ETL & automation: `csv_stringify(rows, headers?)`, `pivot_sum(rows, groupKey, valueKey)`, `chunk(list, size)`, `pluck(rows, key)`, `flatten_deep(list)`, `cron_parse(expr)`, `cron_matches(expr, isoOrMs)`, `diff_lines(oldText, newText)`

## Effect Kinds
`--effects` and `--check --json` report reachable capabilities for every function:
- `pure` — no observable side effects
- `io` — `print`, `input`, `read_line`, `dbg`
- `fs` — `read_file`, `write_file`, `append_file`, `file_exists`, `list_dir`
- `net` — `http_get`, `http_post`, `parallel_get`, `serve`, `serve_http`
- `db` — `db_open`, `db_set`, `db_get`, `db_del`, `db_keys`, `db_all`
- `time` — `now`, `sleep`, `clock`, `time`, `jwt_sign`, `jwt_verify`
- `rand` — `random`, `rand_int`, `uuid`, `prop_test`

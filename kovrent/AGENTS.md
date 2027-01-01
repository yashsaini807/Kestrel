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
- Assertions: `expect(actual, expected, message?)`
- Isolated tests: `test_case("name", test_fn)`
- Property tests with automatic shrinking: `prop_test("name", "int"|"nat"|"str"|"list_int", predicate_fn, runs?)`

## Backend Services & CLI Built-ins
- Routing & responses: `router()`, `route(app, method, pattern, handler)`, `dispatch(app, method, url, headers?, body?)`, `json_response(status, data, headers?)`, `serve(port, app)`
- Auth & webhooks: `jwt_sign(claims, secret, ttl_secs?)`, `jwt_verify(token, secret)`, `hmac_verify(secret, payload, sig_hex)`
- CLI & resilience: `parse_args(args?)`, `parallel_map(items, worker_fn)`, `retry(attempts, fn)`

## Effect Kinds
`--effects` and `--check --json` report reachable capabilities for every function:
- `pure` — no observable side effects
- `io` — `print`, `input`, `read_line`
- `fs` — `read_file`, `write_file`, `append_file`, `file_exists`, `list_dir`
- `net` — `http_get`, `http_post`, `parallel_get`, `serve`, `serve_http`
- `db` — `db_open`, `db_set`, `db_get`, `db_del`, `db_keys`, `db_all`
- `time` — `now`, `sleep`, `clock`, `time`, `jwt_sign`, `jwt_verify`
- `rand` — `random`, `rand_int`, `prop_test`

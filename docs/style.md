# Kovrent v3.5 Style Guide

Idiomatic patterns for clear, predictable `.kvt` backend services and CLIs.

## Modern v3.5 Ergonomics

- **Use default parameters** for configuration knobs instead of manual null checks:
  ```kvt
  fn build_dsn(host, port = 5432, tls = true) => (tls ? "postgres+tls" : "postgres") + "://{host}:{port}"
  ```
- **Destructure lists and maps cleanly** in bindings and loops (use `_` to skip slots):
  ```kvt
  let [first, _, third] = 1..=5
  let { ok, errors } = validate(payload, rules)
  for [k, v] in entries(merged_cfg) {
    print(k, v)
  }
  ```
- **Register resource teardown with `defer`** right after acquiring a handle; deferred statements execute LIFO when the scope returns or throws:
  ```kvt
  defer push(cleanup_log, "closed")
  ```
- **Prefer inclusive (`..=`) and exclusive (`..`) ranges** over manual counter loops:
  ```kvt
  let pages = 1..=5
  let indices = 0..len(items)
  ```
- **Use optional chaining (`?.`), null-coalescing (`??`), and ternary (`cond ? a : b`)**:
  ```kvt
  let port = cfg?.server?.port ?? 4000
  let badge = score >= 90 ? "pass" : "retry"
  ```
- **Use pipelines (`|>`)** when chaining two or more list or string transformations:
  ```kvt
  let total = 1..=10
    |> fn(xs) => filter(xs, fn(n) => n % 2 == 0)
    |> fn(xs) => map(xs, fn(n) => n * n)
    |> sum
  ```

## Backend APIs, Middleware & Validation

- **Compose `use()` middleware and `group()` route prefixes** over `router()`, testable in-memory with `dispatch()`:
  ```kvt
  let app = router()
  group(app, "/api/v1", fn(v1) {
    use(v1, fn(req, next) => next(req))
    route(v1, "POST", "/users", fn(req) => json_response(201, req.json))
  })
  ```
- **Validate JSON payloads declaratively with `validate(body, schema)`** before mutating state:
  ```kvt
  let { ok, errors } = validate(body, {
    "email": { "type": "str", "required": true, "contains": "@" },
    "age": { "type": "int", "min": 18 }
  })
  ```
- **Guard tokens with `jwt_sign` / `jwt_verify` and webhooks with `hmac_verify`**:
  ```kvt
  let tok = jwt_sign({ "sub": "usr_1" }, secret, 3600)
  let claims = jwt_verify(tok, secret)
  let ok = hmac_verify(secret, raw_body, sig_header)
  ```
- **Parse CLI invocations consistently with `parse_args(args())`** instead of manual index slicing.

## Purity, Contracts & Tests

- Mark side-effect-free helpers with `needs pure` so `kovrent --effects` and `--check --json` verify purity statically and at runtime.
- Guard critical invariants with `requires` preconditions and `ensures result ...` postconditions.
- Pair deterministic unit tests (`test_case` + `expect`) with property tests (`prop_test`) and `with_mock()` capability sandboxes.

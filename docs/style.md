# Kestrel v3.4 Style Guide

Idiomatic patterns for clear, predictable `.kst` programs.

## Modern v3.4 Ergonomics

- **Prefer inclusive (`..=`) and exclusive (`..`) ranges** over manual counter loops when generating sequences:
  ```kst
  let pages = 1..=5
  let indices = 0..len(items)
  ```
- **Use optional chaining (`?.`) and null-coalescing (`??`)** instead of nested null checks:
  ```kst
  let port = cfg?.server?.port ?? 4000
  ```
- **Use ternary (`cond ? a : b`)** for concise single-expression branches:
  ```kst
  let badge = score >= 90 ? "pass" : "retry"
  ```
- **Use pipelines (`|>`)** when chaining two or more list or string transformations:
  ```kst
  let total = 1..=10
    |> fn(xs) => filter(xs, fn(n) => n % 2 == 0)
    |> fn(xs) => map(xs, fn(n) => n * n)
    |> sum
  ```

## Purity, Contracts & Tests

- Mark side-effect-free helpers with `needs pure` so `kestrel --effects` and `--check --json` verify purity statically and at runtime.
- Guard critical invariants with `requires` preconditions and `ensures result ...` postconditions.
- Pair deterministic unit tests (`test_case` + `expect`) with property tests (`prop_test`) and `with_mock()` capability sandboxes.

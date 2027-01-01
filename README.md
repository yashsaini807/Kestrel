

https://github.com/user-attachments/assets/6a5da27a-f3e4-48e0-b713-37b619c805c8



<div align="center">
  <img src="docs/assets/kestrel.svg" alt="Kestrel" width="360">

  **A readable coding language that compiles straight to JavaScript and WebAssembly.**

  [Playground](https://ais-pre-b6rq2bgouycipf67d34sfw-974680276617.asia-southeast1.run.app) · [Get started](#get-started) · [Docs](docs/README.md) · [Examples](#examples)
</div>

<p align="center">
  <a href="public/kestrel_intro_video.mp4">Watch Intro Video (2:04 MP4)</a> ·
  <a href="https://ais-pre-b6rq2bgouycipf67d34sfw-974680276617.asia-southeast1.run.app/kestrel_intro_video.mp4">Stream in Browser</a> ·
  <a href="kestrel/LANGUAGE_SPEC.md">Language Spec</a>
</p>

> [!NOTE]
> **Kestrel v3.4 (`3.4.0`) is an open-source, batteries-included language for scripts, CLIs, prototyping, and small web apps.**
> Runs with zero external dependencies on Node.js 18+, compiles to readable ES2022 JavaScript or standalone WebAssembly 1.0, and executes live in the browser Playground. *(GitHub tip: drag `public/kestrel_intro_video.mp4` into GitHub's README editor to render an inline autoplay video card at the top of the page.)*

Kestrel blends Python-style clarity with modern expression ergonomics, static effect & contract checking, and zero-config developer tooling out of the box.

- **Readable modern syntax (v3.4).** Curly braces, `1..5` and `1..=5` ranges, `?.` optional chaining, `??` null-coalescing, `? :` ternary expressions, `fn(x) => expr` arrows, `|>` pipelines, and `"Hello, {name}"` string interpolation.
- **Easy to test & mock.** Annotate functions with `needs pure`, `requires`, and `ensures`. Replace file system, HTTP, clock, random, and DB services cleanly using `with_mock()` without touching real state.
  - **Property-based testing** runs generated inputs with `prop_test()` and shrinks failures automatically to minimal examples.
  - **Deterministic replay** captures external effects with `--record` and reproduces runs offline with `--replay`.
- **Optional static types & helpful diagnostics.** Prototype dynamically, add `: int`, `: str`, `: list`, or `-> returnType` annotations as your code grows, and get exact `Line, Col` carets with plain-English fix hints.
- **Time-travel debugging.** Step backward and forward through execution in the browser Playground with live line highlighting, AST/token inspection, and variable snapshots.
- **Fast JavaScript & WebAssembly targets.** Transpile to readable ES2022 JS (`kestrel --compile`), bundle multi-file programs into one executable (`kestrel build`), benchmark interpreted vs V8 speed (`kestrel --bench`), or compile pure numeric functions directly to `.wasm` (`kestrel --wasm`).
- **Batteries included.** Ships with **107 built-in standard library functions** covering collections, persistent KV storage (`.kestrel-db/`), SHA-256/HMAC, multi-core `parallel_map()` worker threads, HTTP servers, CSV/regex, and stats/AI helpers.

## Get started

Requires **Node.js 18+**. Run directly from the repository with zero external dependencies:

```sh
git clone https://github.com/YOUR_USERNAME/kestrel.git
cd kestrel

node ./kestrel/bin/kestrel.mjs kestrel/examples/modern_v34.kst
node ./kestrel/bin/kestrel.mjs kestrel/examples/tic_tac_toe.kst
```

Or run the standalone package tests and REPL from `kestrel/`:

```sh
cd kestrel
npm test
node ./bin/kestrel.mjs        # opens the interactive kestrel> shell
```

Or paste this prompt into your coding agent:

```text
Read kestrel/AGENTS.md and set up Kestrel v3.4 from this repository.
```

| Environment | Requirements | Notes |
| --- | --- | --- |
| **CLI & Bundler** | Node.js 18+ (macOS, Linux, Windows) | Zero npm dependencies required at runtime |
| **Browser Playground** | Any modern browser | Runs locally with time-travel trace & live REPL |
| **VS Code Extension** | VS Code 1.80+ | Bundled in `kestrel/editors/vscode/` backed by `kestrel lsp` |

See [`docs/targets.md`](docs/targets.md) for details on the Interpreter, ES2022 JS compiler, single-file `build` bundler, and `.wasm` compiler.

## Examples

Paste any snippet into a `.kst` file and run `node ./kestrel/bin/kestrel.mjs <file.kst>`, or try it in the Playground.

### Replace external services in a test

`with_mock()` swaps out database, HTTP, clock, and random values inside a sandboxed run while enforcing `requires` and `ensures` contracts:

```kst
fn checkout_total(amount: num) requires amount >= 0 ensures result >= 0 {
  let coupon = http_get("https://api.example.com/discount")
  let pct = coupon?.pct ?? 0
  return round(amount * (1 - pct / 100), 2)
}

let mocks = {
  "net": { "https://api.example.com/discount": { "pct": 25 } }
}

with_mock(mocks, fn() {
  print("Discounted total:", checkout_total(80))
})
```

### Find edge cases with shrinking property tests

`prop_test()` generates inputs and automatically shrinks failures down to the smallest counterexample:

```kst
fn fits_on_pages(rows: int) -> bool {
  let pages = floor(rows / 25)
  return pages * 25 >= rows
}

prop_test("all rows fit cleanly", "nat", fits_on_pages, 100)
```

### Ranges, null-safety, retries, and pipelines

v3.4 adds `1..=6` inclusive ranges, `?.` optional chaining, `??` null-coalescing, `? :` ternary expressions, `deep_merge`, and `retry()`:

```kst
let nums = 1..=6
let tier = len(nums) == 6 ? "full" : "partial"
let cfg = deep_merge({ "app": "Kestrel" }, { "server": { "port": 8080 } })
let port = cfg?.server?.port ?? 4000

fn connect(try_num) {
  if try_num < 3 { throw "transient timeout" }
  return "connected on attempt " + str(try_num)
}

print("Range ({tier}):", json_stringify(nums), "| Port:", port)
print("Status:", retry(3, connect))
```

## Batteries included

Kestrel includes the compiler, standard library, test runner, profiler/benchmark tool, bundler, and browser Playground in one repository.

<img src="docs/assets/playground.png" alt="Kestrel v3.4 Playground running modern_v34.kst with live output" width="760">

This interactive session in [`kestrel/examples/modern_v34.kst`](kestrel/examples/modern_v34.kst) runs both in the browser IDE and on Node.js via `node ./kestrel/bin/kestrel.mjs kestrel/examples/modern_v34.kst`:

```kst
fn work_item(n) needs pure {
  let total = 0
  for i in 1..=n { total += i * i }
  return total
}

let results = parallel_map([10, 20, 30, 40], work_item)
print("Worker squares:", json_stringify(results))
print("SHA-256 prefix:", slice(sha256("kestrel-v3.4"), 0, 12))
```

### Standard library & tools

| Area | Built-ins & capabilities |
| --- | --- |
| **Core & Reliability** | `print`, `input`, `type`, `len`, `str`, `int`, `float`, `retry`, `with_mock`, `sleep` |
| **Collections & Maps** | `map`, `filter`, `reduce`, `zip`, `flatten`, `group_by`, `sort_by`, `entries`, `from_entries`, `deep_merge` |
| **Strings & Text** | `split`, `join`, `replace`, `trim`, `pad_start`, `pad_end`, `regex_match`, `regex_replace` |
| **Data & Persistence** | `json_parse`, `json_stringify`, `csv_parse`, `base64_encode`, `db_open`, `db_set`, `db_get`, `db_keys` |
| **Crypto & Hashing** | `sha256`, `hmac_sha256`, `hash`, `uuid` |
| **Concurrency & HTTP** | `parallel_map` (`worker_threads`), `cpu_count`, `http_get`, `http_post`, `parallel_get`, `serve` |
| **AI & Statistics** | `mean`, `median`, `std_dev`, `cosine_sim`, `linear_regression`, `dot_product`, `softmax` |
| **CLI & Editor Tools** | `--compile`, `build`, `--wasm`, `--run-wasm`, `--bench`, `--check --json`, `--effects`, `--record`, `--replay`, `test`, `lsp` |

## Repository

| Directory | Contents |
| --- | --- |
| [`src/`](src/) | TypeScript compiler, lexer/parser/interpreter, ES2022 JS & WebAssembly 1.0 emitters, and Playground web app |
| [`kestrel/`](kestrel/) | Zero-dependency standalone Node.js CLI, bundler (`kestrel build`), examples, spec, and npm package |
| [`kestrel/editors/vscode/`](kestrel/editors/vscode/) | VS Code extension wired to `kestrel lsp` |
| [`docs/`](docs/README.md) | Language style guide, compilation targets reference, and visual assets |
| [`public/`](public/) | Video walkthrough ([`kestrel_intro_video.mp4`](public/kestrel_intro_video.mp4)) |
| [`.github/`](.github/) | CI workflow, security policy, and issue/PR templates |

## Issues and license

Bug reports and feature suggestions are welcome in [issues](../../issues). See [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a PR, and report security issues privately per [`.github/SECURITY.md`](.github/SECURITY.md).

Kestrel is [MIT licensed](LICENSE).

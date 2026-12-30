# Kestrel

> A clean, readable coding language that compiles straight to JavaScript with zero setup.

Built for **Builders who want Python-level clarity with zero-setup JavaScript tooling**. Readable syntax, helpful line-exact error hints, and a single-file CLI that compiles cleanly to standard ES2022 JavaScript.

## Install

```bash
npm install -g kestrel
```

Or run directly from this repository without installing globally:

```bash
node ./bin/kestrel.mjs examples/hello.kst
```

## Quick Example

Save as `hello.kst`:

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

Run it:

```bash
kestrel hello.kst
```

## Recursion & Lists

```kst
// Recursive Fibonacci sequence in Kestrel
fn fib(n: int) -> int {
  if n <= 1 {
    return n
  }
  return fib(n - 1) + fib(n - 2)
}

let results = []
for i in range(10) {
  push(results, fib(i))
}

print("First 10 numbers:", join(results, ", "))
print("Total sum:", sum(results))
```

## Why Kestrel?

- **Readable syntax:** Designed around clean curly-brace blocks and `//` comments.
- **Zero-dependency CLI:** Runs anywhere Node 18+ is installed.
- **JavaScript target:** Transpiles cleanly to readable ES2022 JavaScript.
- **Helpful errors:** Clear line/column diagnostics with plain-English fix hints.

## Publishing to npm

```bash
npm login
npm publish --access public
```

## License

MIT © Kestrel Contributors

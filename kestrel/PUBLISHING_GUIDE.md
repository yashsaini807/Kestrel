# Complete Publishing Guide for Kestrel (v3.4.0)

Everything in this folder is a zero-dependency Node.js package ready to publish globally to GitHub and npm.

## Step 1 — Verify locally (Node.js 18+)

```bash
# Run all built-in examples
npm test

# Syntax-check a file without running it
node ./bin/kestrel.mjs --check examples/tic_tac_toe.kst

# Compile a .kst file to ES2022 JavaScript
node ./bin/kestrel.mjs --compile examples/hello.kst

# Start the real HTTP server example
node ./bin/kestrel.mjs examples/server.kst
```

## Step 2 — Test the global CLI command on your computer

```bash
npm link
kestrel --version
kestrel examples/hello.kst
kestrel examples/modules_demo.kst
kestrel   # starts the interactive kestrel> shell
```

## Step 3 — Check your package name is free on npm

1. Open https://www.npmjs.com/package/kestrel
2. If the name is already taken, rename `"name"` in `package.json` (for example `"@your-username/kestrel"`).
3. Keep `"bin"` set to `"kestrel": "./bin/kestrel.mjs"` so users still type `kestrel`.

## Step 4 — Push to GitHub

```bash
git init
git add .
git commit -m "Release Kestrel v3.4.0"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/kestrel.git
git push -u origin main
git tag v3.4.0
git push --tags
```

Add a simple GitHub Actions workflow at `.github/workflows/ci.yml`:

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm test
      - run: npm run check
```

## Step 5 — Publish to npm

```bash
npm login
npm publish --dry-run
npm publish --access public
```

After publishing, anyone in the world can install and run Kestrel:

```bash
npm install -g kestrel
kestrel my_script.kst
```

## Step 6 — Shipping updates later

```bash
# Bug fix (1.0.0 -> 1.0.1)
npm version patch && npm publish

# New feature (1.0.0 -> 1.1.0)
npm version minor && npm publish
git push --follow-tags
```

## Step 7 — Promote and grow adoption

- Put a live Playground link right at the top of your README so developers can try Kestrel in 1 click.
- Share one short, concrete example (like Tic-Tac-Toe or the 15-line HTTP server) on Show HN, Reddit (`r/ProgrammingLanguages`), Discord, and X/Bluesky.
- Document every breaking change in GitHub Releases and ask early testers what error message or stdlib function confused them first.
- Add a VS Code TextMate syntax grammar for `.kst` files once your syntax stabilizes.

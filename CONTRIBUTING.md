# Contributing to Kovrent

Thanks for trying Kovrent v3.4 and helping improve the language, compiler, CLI, and Playground.

## Quick Verification

Before opening a pull request or filing a bug, run the test suite and build checks locally (requires Node.js 18+):

```sh
npm install
npm run lint
npm run build
npx --yes tsx --test src/lang/engine.test.ts
cd kovrent && npm test && npm run check
```

If you change core compiler or standard library files in `src/lang/`, regenerate the standalone package under `kovrent/` so the browser engine and exported CLI stay in sync.

## Filing an Issue

1. **Search existing issues first** to avoid duplicates.
2. **Include your environment and version:**
   - Output of `node kovrent/bin/kovrent.mjs --version`
   - Node.js version (`node --version`) and OS
3. **Include a minimal standalone `.kvt` reproduction** and expected vs. actual output (including any line/column error diagnostic).

## Security Vulnerabilities

Do not open public issues for security vulnerabilities. See [`.github/SECURITY.md`](.github/SECURITY.md) for private reporting details.

## License

Kovrent is [MIT licensed](LICENSE).

# Security Policy

## Reporting a Vulnerability

Please do not disclose security vulnerabilities in public GitHub issues or pull requests.

To report a vulnerability privately:

1. Use **GitHub Security Advisories** (**Security** tab -> **Report a vulnerability**) on this repository, or
2. Include a minimal `.kvt` or CLI reproduction, your Node.js version, and `kovrent --version`.

We aim to acknowledge reports quickly and issue a clean fix alongside a test case in `src/lang/engine.test.ts`.

## Runtime Boundaries

- `use_npm(pkg)` and `allow`-less direct execution run with normal Node.js user permissions in the CLI (`kovrent <file>`).
- Use `kovrent --check --json` and `kovrent --effects` to audit which functions touch `fs`, `net`, `db`, `io`, `time`, or `rand` before executing untrusted `.kvt` scripts.

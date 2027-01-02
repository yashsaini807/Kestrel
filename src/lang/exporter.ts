import type { LanguageConfig, PositioningState } from './types';
import {
  KEYWORD_META,
  buildHelloExample,
  buildFibonacciExample,
  buildTicTacToeExample,
  buildErrorsAndTypesExample,
  buildMathUtilsModule,
  buildModulesDemoExample,
  buildWebServerExample,
  buildDataAndAiExample,
  buildTestingExample,
  buildEffectsAndPropsExample,
  buildReplayMocksExample,
  buildEcosystemThreadsExample,
  buildModernV35Example,
  buildBackendApiExample,
  buildPolyglotV36Example,
  buildRustSafetyV37Example,
  buildFullstackV38Example,
  buildPowerV40Example,
  buildPowerV41Example,
  sanitizeCli,
  sanitizeExtension,
} from './presets';
import { STDLIB_ENTRIES } from './stdlib';
import { CRYPTO_JS_SOURCE, BACKEND_JS_SOURCE } from './crypto';

export interface PackageFile {
  path: string;
  content: string;
  language: 'json' | 'js' | 'md' | 'code';
}

export function buildPackageJson(config: LanguageConfig): string {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const pkg = {
    name: cli,
    version: config.version || '0.1.0',
    description: config.tagline,
    type: 'module',
    bin: {
      [cli]: `./bin/${cli}.mjs`,
    },
    files: ['bin', 'examples', 'README.md', 'LANGUAGE_SPEC.md', 'PUBLISHING_GUIDE.md'],
    scripts: {
      test: `node ./bin/${cli}.mjs examples/hello.${ext} && node ./bin/${cli}.mjs examples/errors_and_types.${ext} && node ./bin/${cli}.mjs examples/modules_demo.${ext} && node ./bin/${cli}.mjs examples/backend_api.${ext} && node ./bin/${cli}.mjs examples/modern_v35.${ext} && node ./bin/${cli}.mjs examples/polyglot_v36.${ext} && node ./bin/${cli}.mjs examples/rust_safety_v37.${ext} && node ./bin/${cli}.mjs examples/fullstack_v38.${ext} && node ./bin/${cli}.mjs examples/power_v40.${ext} && node ./bin/${cli}.mjs examples/power_v41.${ext}`,
      check: `node ./bin/${cli}.mjs --check examples/tic_tac_toe.${ext}`,
    },
    keywords: ['programming-language', 'compiler', 'interpreter', cli, ext],
    author: config.author || 'Anonymous',
    license: config.license || 'MIT',
    repository: config.repoUrl
      ? { type: 'git', url: config.repoUrl }
      : undefined,
    engines: {
      node: '>=18',
    },
  };
  return JSON.stringify(pkg, null, 2);
}

export function buildStandaloneCLI(config: LanguageConfig): string {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const cfgJson = JSON.stringify(config, null, 2);

  return `#!/usr/bin/env node
/**
 * ${config.name} v${config.version} — Standalone Compiler & Runtime
 * Zero external dependencies.
 * Usage:
 *   node ./bin/${cli}.mjs hello.${ext}
 *   node ./bin/${cli}.mjs --compile hello.${ext}
 *   node ./bin/${cli}.mjs --eval '${config.keywords.print}("Hello")'
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { MessageChannel, receiveMessageOnPort, Worker } from 'node:worker_threads';

const CONFIG = ${cfgJson};
const STDLIB_DOCS = ${JSON.stringify(STDLIB_ENTRIES.map((e) => ({ name: e.name, sig: e.signature, desc: e.description })))};

function buildKwMap() {
  const m = new Map();
  for (const [k, v] of Object.entries(CONFIG.keywords)) {
    if (v) m.set(v, k);
  }
  return m;
}

const isAlpha = (c) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
const isDigit = (c) => c >= '0' && c <= '9';
const isAlNum = (c) => isAlpha(c) || isDigit(c);

function tokenize(source) {
  const tokens = [];
  const kwMap = buildKwMap();
  const src = source.replace(/\\r\\n/g, '\\n').replace(/\\r/g, '\\n');
  let i = 0, line = 1, col = 1, depth = 0, atStart = true;
  const indents = [0];
  const adv = () => { const c = src[i++]; if (c === '\\n') { line++; col = 1; } else col++; return c; };
  const peek = (o = 0) => src[i + o] ?? '';

  while (i < src.length) {
    if (atStart && CONFIG.blockStyle === 'indent' && depth === 0) {
      let sp = 0;
      while (i < src.length && (peek() === ' ' || peek() === '\\t')) { sp += peek() === '\\t' ? 2 : 1; adv(); }
      if (peek() === '\\n') { adv(); continue; }
      if ((CONFIG.commentStyle === 'hash' && peek() === '#') || (CONFIG.commentStyle === 'slash' && peek() === '/' && peek(1) === '/')) {
        while (i < src.length && peek() !== '\\n') adv();
        if (peek() === '\\n') adv();
        continue;
      }
      if (i >= src.length) break;
      const cur = indents[indents.length - 1];
      if (sp > cur) { indents.push(sp); tokens.push({ kind: 'INDENT', lexeme: 'INDENT', line, col }); }
      else if (sp < cur) {
        while (indents.length > 1 && indents[indents.length - 1] > sp) {
          indents.pop(); tokens.push({ kind: 'DEDENT', lexeme: 'DEDENT', line, col });
        }
      }
      atStart = false;
    }
    const ch = peek();
    if (ch === ' ' || ch === '\\t') { adv(); continue; }
    if (ch === '\\n') {
      if (depth === 0) {
        if (tokens.length && tokens[tokens.length - 1].kind !== 'NEWLINE') tokens.push({ kind: 'NEWLINE', lexeme: '\\n', line, col });
        atStart = true;
      }
      adv(); continue;
    }
    if ((CONFIG.commentStyle === 'hash' && ch === '#') || (CONFIG.commentStyle === 'slash' && ch === '/' && peek(1) === '/')) {
      while (i < src.length && peek() !== '\\n') adv();
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = adv(), sl = line, sc = col;
      let str = '';
      while (i < src.length && peek() !== q) {
        if (peek() === '\\\\') {
          adv();
          const e = adv();
          str += e === 'n' ? '\\n' : e === 't' ? '\\t' : e;
        } else str += adv();
      }
      adv();
      tokens.push({ kind: 'STRING', lexeme: q + str + q, value: str, line: sl, col: sc });
      continue;
    }
    if (isDigit(ch)) {
      const sl = line, sc = col; let raw = ''; let hasDot = false;
      while (i < src.length && (isDigit(peek()) || (peek() === '.' && !hasDot && isDigit(peek(1))))) {
        if (peek() === '.') hasDot = true;
        raw += adv();
      }
      tokens.push({ kind: 'NUMBER', lexeme: raw, value: Number(raw), line: sl, col: sc });
      continue;
    }
    if (isAlpha(ch)) {
      const sl = line, sc = col; let raw = '';
      while (i < src.length && isAlNum(peek())) raw += adv();
      const kw = kwMap.get(raw);
      tokens.push(kw ? { kind: 'KEYWORD', lexeme: raw, value: kw, line: sl, col: sc } : { kind: 'IDENT', lexeme: raw, value: raw, line: sl, col: sc });
      continue;
    }
    const two = ch + peek(1);
    if (two === '..') {
      const sl = line, sc = col; adv(); adv();
      if (peek() === '.') { adv(); tokens.push({ kind: 'OP', lexeme: '...', line: sl, col: sc }); }
      else if (peek() === '=') { adv(); tokens.push({ kind: 'OP', lexeme: '..=', line: sl, col: sc }); }
      else tokens.push({ kind: 'OP', lexeme: '..', line: sl, col: sc });
      continue;
    }
    if (two === '??' && peek(2) === '=') { tokens.push({ kind: 'OP', lexeme: '??=', line, col }); adv(); adv(); adv(); continue; }
    if (two === '**' && peek(2) === '=') { tokens.push({ kind: 'OP', lexeme: '**=', line, col }); adv(); adv(); adv(); continue; }
    if (['==', '!=', '<=', '>=', '&&', '||', '->', '=>', '**', '+=', '-=', '*=', '/=', '??', '?.'].includes(two) || (CONFIG.pipeOperator && two === '|>')) {
      tokens.push({ kind: 'OP', lexeme: two, line, col }); adv(); adv(); continue;
    }
    if ('+-*/%<>=!?|'.includes(ch)) { tokens.push({ kind: 'OP', lexeme: adv(), line, col }); continue; }
    if ('(){}[],.:;'.includes(ch)) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch) && depth > 0) depth--;
      tokens.push({ kind: 'PUNCT', lexeme: adv(), line, col }); continue;
    }
    throw new Error(\`Syntax error at \${line}:\${col}: unexpected character "\${ch}"\`);
  }
  if (tokens.length && tokens[tokens.length - 1].kind !== 'NEWLINE') tokens.push({ kind: 'NEWLINE', lexeme: '\\n', line, col });
  while (indents.length > 1) { indents.pop(); tokens.push({ kind: 'DEDENT', lexeme: 'DEDENT', line, col }); }
  tokens.push({ kind: 'EOF', lexeme: 'EOF', line, col });
  return tokens;
}

class ReturnSig { constructor(v) { this.value = v; } }
class BreakSig {}
class ContSig {}
class ThrowSig { constructor(v) { this.value = v; } }

function descType(v) {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return 'list';
  if (typeof v === 'function') return 'fn';
  if (typeof v === 'object') return v.__className || 'map';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'boolean') return 'bool';
  return typeof v;
}

function checkType(v, ann, label) {
  if (!CONFIG.typeAnnotations || !ann || ann === 'any' || ann === 'void') return;
  const ok =
    ann === 'int' ? typeof v === 'number' && Number.isInteger(v) :
    (ann === 'float' || ann === 'num' || ann === 'number') ? typeof v === 'number' && !Number.isNaN(v) :
    (ann === 'str' || ann === 'string') ? typeof v === 'string' :
    (ann === 'bool' || ann === 'boolean') ? typeof v === 'boolean' :
    ann === 'list' ? Array.isArray(v) :
    ann === 'map' ? v !== null && typeof v === 'object' && !Array.isArray(v) :
    ann === 'fn' ? typeof v === 'function' :
    ann === 'null' ? v === null || v === undefined :
    (v && typeof v === 'object' && v.__className ? v.__className === ann : true);
  if (!ok) throw new Error(\`Type error: \${label} expected "\${ann}", got "\${descType(v)}"\`);
}

function readLineSync(prompt = '') {
  if (prompt) process.stdout.write(String(prompt));
  const buf = Buffer.alloc(1);
  const chunks = [];
  while (true) {
    let bytes = 0;
    try {
      bytes = fs.readSync(0, buf, 0, 1, null);
    } catch (err) {
      if (err && err.code === 'EAGAIN') continue;
      break;
    }
    if (bytes === 0) break;
    if (buf[0] === 0x0a) break;
    if (buf[0] === 0x0d) continue;
    chunks.push(buf[0]);
  }
  return Buffer.from(chunks).toString('utf8');
}

function createRuntime() {
  const env = new Map();
  env.set('input', (p = '') => readLineSync(p === null || p === undefined ? '' : String(p)));
  env.set('len', (v) => v?.length ?? (v && typeof v === 'object' ? Object.keys(v).length : 0));
  env.set('range', (a, b, s = 1) => {
    const start = b === undefined ? 0 : a;
    const end = b === undefined ? a : b;
    const out = [];
    for (let x = start; s > 0 ? x < end : x > end; x += s) out.push(x);
    return out;
  });
  env.set('type', (v) => v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v === 'function' ? 'fn' : typeof v === 'object' ? 'map' : typeof v);
  env.set('str', (v) => Array.isArray(v) ? '[' + v.join(', ') + ']' : v && typeof v === 'object' ? JSON.stringify(v) : String(v));
  env.set('num', (v) => { const n = Number(v); if (Number.isNaN(n)) throw new Error(\`Cannot convert "\${v}" to a number.\`); return n; });
  env.set('int', (v) => { const n = Number(v); if (Number.isNaN(n)) throw new Error(\`Cannot convert "\${v}" to an integer.\`); return Math.trunc(n); });
  env.set('float', (v) => { const n = Number(v); if (Number.isNaN(n)) throw new Error(\`Cannot convert "\${v}" to a float.\`); return n; });
  env.set('assert', (cond, msg = 'Assertion failed.') => { if (!cond) throw new Error(String(msg)); return true; });
  env.set('time', () => Date.now());
  env.set('sum', (l) => l.reduce((a, b) => a + b, 0));
  env.set('min', (...a) => Math.min(...(Array.isArray(a[0]) ? a[0] : a)));
  env.set('max', (...a) => Math.max(...(Array.isArray(a[0]) ? a[0] : a)));
  env.set('round', (n, d = 0) => { const f = Math.pow(10, d); return Math.round(n * f) / f; });
  env.set('floor', Math.floor);
  env.set('ceil', Math.ceil);
  env.set('pow', Math.pow);
  env.set('abs', Math.abs);
  env.set('sqrt', Math.sqrt);
  env.set('join', (l, sep = ', ') => l.join(sep));
  env.set('split', (s, sep = ' ') => String(s).split(sep));
  env.set('upper', (s) => String(s).toUpperCase());
  env.set('lower', (s) => String(s).toLowerCase());
  env.set('trim', (s) => String(s).trim());
  env.set('replace', (s, t, r) => String(s).split(String(t)).join(String(r)));
  env.set('contains', (c, x) => Array.isArray(c) || typeof c === 'string' ? c.includes(x) : Object.prototype.hasOwnProperty.call(c, String(x)));
  env.set('push', (l, v) => { l.push(v); return l; });
  env.set('pop', (l) => l.pop() ?? null);
  env.set('sort', (l) => [...l].sort((a, b) => typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
  env.set('reverse', (v) => Array.isArray(v) ? [...v].reverse() : String(v).split('').reverse().join(''));
  env.set('keys', (o) => Object.keys(o));
  env.set('values', (o) => Object.values(o));
  env.set('entries', (o) => Object.entries(o));
  env.set('from_entries', (pairs) => Object.fromEntries(pairs));
  env.set('deep_merge', (a, b) => {
    const isM = (v) => v && typeof v === 'object' && !Array.isArray(v);
    const mergeObj = (x, y) => {
      const out = { ...x };
      for (const [k, v] of Object.entries(y)) out[k] = isM(v) && isM(out[k]) ? mergeObj(out[k], v) : v;
      return out;
    };
    return mergeObj(a || {}, b || {});
  });
  env.set('retry', (attempts, fn) => {
    const maxTry = Math.max(1, Math.min(20, Math.trunc(Number(attempts) || 1)));
    let lastErr = null;
    for (let attempt = 1; attempt <= maxTry; attempt++) {
      try { return fn(attempt); } catch (err) {
        if (err instanceof ReturnSig || err instanceof BreakSig || err instanceof ContSig) throw err;
        lastErr = err;
      }
    }
    throw lastErr;
  });
  env.set('map', (l, fn) => l.map((x, idx) => fn(x, idx)));
  env.set('filter', (l, fn) => l.filter((x, idx) => fn(x, idx)));
  env.set('clamp', (n, lo, hi) => Math.min(Math.max(n, lo), hi));
  env.set('avg', (l) => l.reduce((a, b) => a + b, 0) / l.length);
  env.set('sign', Math.sign);
  env.set('random', () => Math.random());
  env.set('rand_int', (lo, hi) => Math.floor(Math.random() * (Math.floor(hi) - Math.ceil(lo) + 1)) + Math.ceil(lo));
  env.set('starts_with', (s, p) => String(s).startsWith(String(p)));
  env.set('ends_with', (s, x) => String(s).endsWith(String(x)));
  env.set('pad_left', (s, w, f = ' ') => String(s).padStart(w, f || ' '));
  env.set('pad_start', (s, w, f = ' ') => String(s).padStart(w, f || ' '));
  env.set('pad_end', (s, w, f = ' ') => String(s).padEnd(w, f || ' '));
  env.set('repeat', (s, n) => String(s).repeat(n));
  env.set('slice', (t, s = 0, e) => t.slice(s, e === null ? undefined : e));
  env.set('index_of', (t, x) => t.indexOf(x));
  env.set('count', (l, x) => typeof x === 'function' ? l.filter((v, idx) => x(v, idx)).length : l.filter((v) => v === x).length);
  env.set('any', (l, fn) => l.some((x, idx) => fn(x, idx)));
  env.set('all', (l, fn) => l.every((x, idx) => fn(x, idx)));
  env.set('find', (l, fn) => { const r = l.find((x, idx) => fn(x, idx)); return r === undefined ? null : r; });
  env.set('reduce', (l, fn, init = null) => l.reduce((acc, x, idx) => fn(acc, x, idx), init));
  env.set('unique', (l) => Array.from(new Set(l)));
  env.set('chunk', (l, size) => { const out = []; for (let i = 0; i < l.length; i += size) out.push(l.slice(i, i + size)); return out; });
  env.set('json_parse', (s) => JSON.parse(String(s)));
  env.set('json_stringify', (v, indent) => JSON.stringify(v, null, indent === null || indent === undefined ? undefined : Number(indent)));

  // Data & encoding helpers
  env.set('csv_parse', (raw) => {
    const text = String(raw ?? '').replace(/\\r\\n/g, '\\n').replace(/\\r/g, '\\n');
    if (!text.length) return [];
    const rows = []; let row = []; let field = ''; let inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
        else field += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\\n') { row.push(field); field = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
      else field += ch;
    }
    row.push(field);
    if (row.length > 1 || row[0] !== '') rows.push(row);
    return rows;
  });
  env.set('csv_stringify', (rows) => rows.map((r) => (Array.isArray(r) ? r : [r]).map((c) => {
    const s = c === null || c === undefined ? '' : String(c);
    return /[",\\n\\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\\n'));
  env.set('regex_match', (s, pat, flags = 'g') => String(s ?? '').match(new RegExp(String(pat ?? ''), String(flags).includes('g') ? String(flags) : String(flags) + 'g')) ?? []);
  env.set('regex_replace', (s, pat, rep, flags = 'g') => String(s ?? '').replace(new RegExp(String(pat ?? ''), String(flags)), String(rep ?? '')));
  env.set('base64_encode', (s) => Buffer.from(String(s ?? ''), 'utf8').toString('base64'));
  env.set('base64_decode', (s) => Buffer.from(String(s ?? ''), 'base64').toString('utf8'));
  env.set('hash', (s) => {
    const str = String(s ?? ''); let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0');
  });

  // Persistent JSON key-value store on disk (.${cli}-db/<name>.json)
  const dbDir = path.resolve(process.cwd(), '.${cli}-db');
  const safeDb = (raw) => String(raw ?? 'default').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'default';
  const dbFile = (name) => path.join(dbDir, safeDb(name) + '.json');
  const loadDb = (name) => {
    const fp = dbFile(name);
    if (!fs.existsSync(fp)) return {};
    try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { return {}; }
  };
  const saveDb = (name, data) => {
    fs.mkdirSync(dbDir, { recursive: true });
    fs.writeFileSync(dbFile(name), JSON.stringify(data, null, 2), 'utf8');
  };
  const dbNameOf = (store) => {
    if (!store || typeof store !== 'object' || !store.__db) throw new Error('Expected a store handle from db_open(name).');
    return safeDb(store.__db);
  };
  env.set('db_open', (name) => { const n = safeDb(name); return { __db: n, name: n }; });
  env.set('db_set', (store, k, v) => { const n = dbNameOf(store); const d = loadDb(n); d[String(k)] = v === undefined ? null : v; saveDb(n, d); return d[String(k)]; });
  env.set('db_get', (store, k, fb = null) => { const d = loadDb(dbNameOf(store)); const sk = String(k); return Object.prototype.hasOwnProperty.call(d, sk) ? d[sk] : fb; });
  env.set('db_del', (store, k) => { const n = dbNameOf(store); const d = loadDb(n); const sk = String(k); if (!Object.prototype.hasOwnProperty.call(d, sk)) return false; delete d[sk]; saveDb(n, d); return true; });
  env.set('db_keys', (store) => Object.keys(loadDb(dbNameOf(store))));
  env.set('db_all', (store) => loadDb(dbNameOf(store)));

  // AI & Statistics helpers
  env.set('mean', (l) => l.reduce((a, b) => a + Number(b), 0) / l.length);
  env.set('median', (l) => { const s = [...l].map(Number).sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m]; });
  env.set('variance', (l) => { const xs = l.map(Number); const m = xs.reduce((a, b) => a + b, 0) / xs.length; return xs.reduce((a, x) => a + (x - m) * (x - m), 0) / xs.length; });
  env.set('std_dev', (l) => { const xs = l.map(Number); const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, x) => a + (x - m) * (x - m), 0) / xs.length); });
  env.set('dot', (a, b) => { if (a.length !== b.length) throw new Error('dot() vectors must have equal length.'); let t = 0; for (let i = 0; i < a.length; i++) t += Number(a[i]) * Number(b[i]); return t; });
  env.set('cosine_sim', (a, b) => { if (a.length !== b.length) throw new Error('cosine_sim() vectors must have equal length.'); let d = 0, ma = 0, mb = 0; for (let i = 0; i < a.length; i++) { const x = Number(a[i]), y = Number(b[i]); d += x * y; ma += x * x; mb += y * y; } const dn = Math.sqrt(ma) * Math.sqrt(mb); return dn === 0 ? 0 : d / dn; });
  env.set('normalize', (l) => { const xs = l.map(Number); const lo = Math.min(...xs), hi = Math.max(...xs); return hi === lo ? xs.map(() => 0) : xs.map((x) => (x - lo) / (hi - lo)); });
  env.set('linear_regression', (xs, ys) => {
    const a = xs.map(Number), b = ys.map(Number), n = a.length;
    if (n !== b.length || n === 0) throw new Error('linear_regression() requires equal-length non-empty lists.');
    const mx = a.reduce((p, q) => p + q, 0) / n, my = b.reduce((p, q) => p + q, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (a[i] - mx) * (b[i] - my); den += (a[i] - mx) * (a[i] - mx); }
    const slope = den === 0 ? 0 : num / den;
    const intercept = my - slope * mx;
    return { slope, intercept, predict: (x) => slope * Number(x) + intercept };
  });

  // Live HTTP client & concurrent batch fetch (validates http:/https: URLs only)
  const validateHttpUrl = (u) => {
    const parsed = new URL(String(u));
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('Only http:// and https:// URLs are allowed.');
    return parsed.toString();
  };
  const runFetchWorker = (spec) => {
    const script = \`
      const spec = JSON.parse(process.argv[1]);
      async function one(req) {
        const res = await fetch(req.url, {
          method: req.method || 'GET',
          headers: req.headers || {},
          body: req.body,
          signal: AbortSignal.timeout(10000),
        });
        const body = await res.text();
        let json = null;
        try { json = JSON.parse(body); } catch {}
        return { url: req.url, ok: res.ok, status: res.status, body, json };
      }
      const out = Array.isArray(spec) ? await Promise.all(spec.map(one)) : await one(spec);
      process.stdout.write(JSON.stringify(out));
    \`;
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', script, JSON.stringify(spec)], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    return JSON.parse(out);
  };
  env.set('http_get', (url) => runFetchWorker({ url: validateHttpUrl(url), method: 'GET' }));
  env.set('http_post', (url, body = '', headers = {}) => {
    const isObj = body !== null && typeof body === 'object';
    const hdrs = { ...(isObj ? { 'Content-Type': 'application/json' } : {}), ...(headers && typeof headers === 'object' ? headers : {}) };
    return runFetchWorker({ url: validateHttpUrl(url), method: 'POST', headers: hdrs, body: isObj ? JSON.stringify(body) : String(body ?? '') });
  });
  env.set('parallel_get', (urls) => {
    if (!Array.isArray(urls)) throw new Error('parallel_get() expects a list of URLs.');
    return runFetchWorker(urls.map((u) => ({ url: validateHttpUrl(u), method: 'GET' })));
  });
  env.set('sleep', (ms) => {
    const clamped = Math.min(60000, Math.max(0, Math.trunc(Number(ms) || 0)));
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, clamped);
    return null;
  });

  env.set('read_file', (p) => fs.readFileSync(path.resolve(process.cwd(), String(p)), 'utf8'));
  env.set('write_file', (p, content) => { fs.writeFileSync(path.resolve(process.cwd(), String(p)), String(content), 'utf8'); return true; });
  env.set('file_exists', (p) => fs.existsSync(path.resolve(process.cwd(), String(p))));
  env.set('args', () => process.argv.slice(3));
  env.set('env', (name, fallback = null) => process.env[String(name)] ?? fallback);
  env.set('serve', (port, handler) => {
    const server = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        try {
          const url = new URL(req.url || '/', \`http://localhost:\${port}\`);
          const reqObj = { method: req.method || 'GET', path: url.pathname, url: req.url || '/', headers: req.headers, body };
          const out = handler && handler.__kovrent_router
            ? __dispatchRouter(handler, reqObj, (fn, rq, nextFn) => (nextFn ? fn(rq, nextFn) : fn(rq)))
            : handler(reqObj);
          if (out && typeof out === 'object' && !Array.isArray(out)) {
            const headers = { ...(out.headers && typeof out.headers === 'object' ? out.headers : {}) };
            if (!headers['Content-Type']) headers['Content-Type'] = String(out.type || 'text/plain; charset=utf-8');
            res.writeHead(Number(out.status || 200), headers);
            res.end(typeof out.body === 'string' ? out.body : JSON.stringify(out.body ?? ''));
          } else {
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end(String(out ?? ''));
          }
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Internal Error: ' + (err?.message || String(err)));
        }
      });
    });
    server.listen(Number(port), () => {
      console.log(\`\${CONFIG.name} server listening on http://localhost:\${port}\`);
    });
    return server;
  });
  env.set('expect', (actual, expected, msg = '') => {
    const eq = actual === expected || (() => { try { return JSON.stringify(actual) === JSON.stringify(expected); } catch { return false; } })();
    if (!eq) throw new Error(\`\${msg ? msg + ': ' : ''}Expected \${JSON.stringify(expected)}, got \${JSON.stringify(actual)}.\`);
    return true;
  });
  let __testStats = { passed: 0, failed: 0 };
  env.set('test_case', (name, fn) => {
    const t0 = performance.now();
    try {
      fn();
      __testStats.passed++;
      console.log(\`PASS: \${name} (\${(performance.now() - t0).toFixed(2)} ms)\`);
      return true;
    } catch (err) {
      __testStats.failed++;
      console.log(\`FAIL: \${name} — \${err instanceof ThrowSig ? err.value : (err?.message || String(err))}\`);
      return false;
    }
  });
  env.set('prop_test', (name, gen, fn, runs = 50) => {
    const count = Math.max(1, Math.min(500, Math.floor(Number(runs) || 50)));
    const valid = new Set(['int', 'nat', 'str', 'list_int']);
    if (!valid.has(gen)) throw new Error(\`Unknown prop_test() generator "\${gen}"\`);
    const ri = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const genVal = () => {
      if (gen === 'nat') return ri(0, 100);
      if (gen === 'int') return ri(-100, 100);
      if (gen === 'str') { const ch = 'abcdefghijklmnopqrstuvwxyz'; let s = ''; for (let i = 0, n = ri(0, 10); i < n; i++) s += ch[ri(0, ch.length - 1)]; return s; }
      return Array.from({ length: ri(0, 8) }, () => ri(-50, 50));
    };
    const fails = (v) => {
      try { return fn(v) ? { failed: false, reason: '' } : { failed: true, reason: 'returned false' }; }
      catch (err) { return { failed: true, reason: err instanceof ThrowSig ? String(err.value) : (err?.message || String(err)) }; }
    };
    const shrink = (v) => {
      if (typeof v === 'number') {
        if (v === 0) return [];
        const half = v > 0 ? Math.floor(v / 2) : Math.ceil(v / 2);
        const step = v > 0 ? v - 1 : v + 1;
        return [0, half, step, v < 0 ? -v : v].filter((x, i, a) => x !== v && a.indexOf(x) === i);
      }
      if (typeof v === 'string') {
        if (!v.length) return [];
        const half = Math.floor(v.length / 2);
        return ['', v.slice(0, half), v.slice(half), v.slice(0, -1), v.slice(1)].filter((x, i, a) => x !== v && a.indexOf(x) === i);
      }
      if (Array.isArray(v)) {
        if (!v.length) return [];
        const half = Math.floor(v.length / 2);
        return [[], v.slice(0, half), v.slice(half), v.slice(0, -1), v.slice(1)];
      }
      return [];
    };
    const t0 = performance.now();
    for (let i = 0; i < count; i++) {
      const sample = genVal();
      const first = fails(sample);
      if (first.failed) {
        let best = sample, reason = first.reason, steps = 0;
        for (let s = 0; s < 60; s++) {
          let moved = false;
          for (const c of shrink(best)) {
            const chk = fails(c);
            if (chk.failed) { best = c; reason = chk.reason; steps++; moved = true; break; }
          }
          if (!moved) break;
        }
        __testStats.failed++;
        const note = steps > 0 ? \` (shrunk from \${JSON.stringify(sample)} in \${steps} step\${steps === 1 ? '' : 's'})\` : '';
        console.log(\`FAIL (prop): \${name} — counterexample: \${JSON.stringify(best)}\${note} [\${reason}]\`);
        return false;
      }
    }
    __testStats.passed++;
    console.log(\`PASS (prop): \${name} (\${count} cases, \${(performance.now() - t0).toFixed(2)} ms)\`);
    return true;
  });
  // --- Capability Mock Stack & Deterministic Replay Capsule ---
  const __mockStack = [];
  const __replayLog = [];
  let __replaySrc = null;
  let __replayCursor = 0;
  const __findMock = (k) => { for (let i = __mockStack.length - 1; i >= 0; i--) if (__mockStack[i][k] !== undefined) return __mockStack[i]; return null; };
  const __takeRep = (kind, op) => {
    if (!__replaySrc || __replayCursor >= __replaySrc.length) return { hit: false, value: null };
    const e = __replaySrc[__replayCursor];
    if (e.kind === kind && e.op === op) { __replayCursor++; return { hit: true, value: e.result }; }
    return { hit: false, value: null };
  };
  const __recEff = (kind, op, args, result) => {
    if (__replaySrc || __replayLog.length >= 500) return;
    try { __replayLog.push({ kind, op, args: JSON.parse(JSON.stringify(args)), result: result === undefined ? null : JSON.parse(JSON.stringify(result)) }); } catch {}
  };
  const __dbKey = (s) => (s && typeof s === 'object' && '__db' in s) ? String(s.__db) : 'default';

  const origTime = env.get('time'), origRandom = env.get('random'), origRandInt = env.get('rand_int');
  const origDbOpen = env.get('db_open'), origDbSet = env.get('db_set'), origDbGet = env.get('db_get'), origDbDel = env.get('db_del'), origDbKeys = env.get('db_keys'), origDbAll = env.get('db_all');
  const origHttpGet = env.get('http_get'), origHttpPost = env.get('http_post'), origParallelGet = env.get('parallel_get');
  const origInput = env.get('input');

  env.set('input', (prompt = '') => {
    const mf = __findMock('io');
    if (mf && mf.io) return String(mf.io[mf.ioIdx < mf.io.length ? mf.ioIdx++ : mf.io.length - 1] ?? '');
    const rep = __takeRep('io', 'input');
    if (rep.hit) return String(rep.value ?? '');
    const v = origInput(prompt);
    __recEff('io', 'input', [prompt], v);
    return v;
  });
  env.set('time', () => {
    const mf = __findMock('time');
    if (mf && typeof mf.time === 'number') return mf.time;
    const rep = __takeRep('time', 'time');
    if (rep.hit) return Number(rep.value);
    const v = origTime();
    __recEff('time', 'time', [], v);
    return v;
  });
  env.set('random', () => {
    const mf = __findMock('rand');
    if (mf && mf.rand && mf.rand.length) { const v = mf.rand[mf.randIdx % mf.rand.length]; mf.randIdx++; return v; }
    const rep = __takeRep('rand', 'random');
    if (rep.hit) return Number(rep.value);
    const v = origRandom();
    __recEff('rand', 'random', [], v);
    return v;
  });
  env.set('rand_int', (lo, hi) => {
    const mf = __findMock('rand');
    if (mf && mf.rand && mf.rand.length) {
      const raw = mf.rand[mf.randIdx % mf.rand.length]; mf.randIdx++;
      if (raw >= 0 && raw < 1) return Math.floor(raw * (hi - lo + 1)) + lo;
      return Math.max(lo, Math.min(hi, Math.round(raw)));
    }
    const rep = __takeRep('rand', 'rand_int');
    if (rep.hit) return Number(rep.value);
    const v = origRandInt(lo, hi);
    __recEff('rand', 'rand_int', [lo, hi], v);
    return v;
  });
  env.set('db_open', (name = 'default') => {
    const mf = __findMock('db');
    if (mf && mf.db) { if (!mf.db[name]) mf.db[name] = {}; return { __db: name, name, __mock: true }; }
    const rep = __takeRep('db', 'db_open');
    if (rep.hit) return { __db: name, name };
    const v = origDbOpen(name);
    __recEff('db', 'db_open', [name], { __db: name, name });
    return v;
  });
  env.set('db_set', (store, k, val) => {
    const mf = __findMock('db');
    if (mf && mf.db) { const n = __dbKey(store); if (!mf.db[n]) mf.db[n] = {}; mf.db[n][String(k)] = val ?? null; return val ?? null; }
    const rep = __takeRep('db', 'db_set');
    if (rep.hit) return rep.value;
    const v = origDbSet(store, k, val);
    __recEff('db', 'db_set', [__dbKey(store), String(k), val ?? null], v);
    return v;
  });
  env.set('db_get', (store, k, defVal = null) => {
    const mf = __findMock('db');
    if (mf && mf.db) { const d = mf.db[__dbKey(store)] || {}; return Object.prototype.hasOwnProperty.call(d, String(k)) ? d[String(k)] : defVal; }
    const rep = __takeRep('db', 'db_get');
    if (rep.hit) return rep.value;
    const v = origDbGet(store, k, defVal);
    __recEff('db', 'db_get', [__dbKey(store), String(k)], v);
    return v;
  });
  env.set('db_del', (store, k) => {
    const mf = __findMock('db');
    if (mf && mf.db) { const d = mf.db[__dbKey(store)] || {}; if (!Object.prototype.hasOwnProperty.call(d, String(k))) return false; delete d[String(k)]; return true; }
    const rep = __takeRep('db', 'db_del');
    if (rep.hit) return Boolean(rep.value);
    const v = origDbDel(store, k);
    __recEff('db', 'db_del', [__dbKey(store), String(k)], v);
    return v;
  });
  env.set('db_keys', (store) => {
    const mf = __findMock('db');
    if (mf && mf.db) return Object.keys(mf.db[__dbKey(store)] || {});
    const rep = __takeRep('db', 'db_keys');
    if (rep.hit && Array.isArray(rep.value)) return rep.value;
    const v = origDbKeys(store);
    __recEff('db', 'db_keys', [__dbKey(store)], v);
    return v;
  });
  env.set('db_all', (store) => {
    const mf = __findMock('db');
    if (mf && mf.db) return { ...(mf.db[__dbKey(store)] || {}) };
    const rep = __takeRep('db', 'db_all');
    if (rep.hit && rep.value) return rep.value;
    const v = origDbAll(store);
    __recEff('db', 'db_all', [__dbKey(store)], v);
    return v;
  });
  const wrapNet = (op, orig) => (urlOrList, ...rest) => {
    const mf = __findMock('net');
    if (mf && mf.net) {
      if (op === 'parallel_get' && Array.isArray(urlOrList)) {
        return urlOrList.map((u) => {
          const mv = mf.net[String(u)];
          return { status: mv !== undefined ? 200 : 404, ok: mv !== undefined, body: typeof mv === 'string' ? mv : JSON.stringify(mv ?? {}), json: mv ?? null };
        });
      }
      const u = String(urlOrList ?? '');
      if (Object.prototype.hasOwnProperty.call(mf.net, u)) {
        const mv = mf.net[u];
        return { status: 200, ok: true, body: typeof mv === 'string' ? mv : JSON.stringify(mv), json: mv };
      }
      return { status: 404, ok: false, body: 'Mock route not found: ' + u, json: null };
    }
    const rep = __takeRep('net', op);
    if (rep.hit) return rep.value;
    const v = orig(urlOrList, ...rest);
    __recEff('net', op, [urlOrList, ...rest], v);
    return v;
  };
  env.set('http_get', wrapNet('http_get', origHttpGet));
  env.set('http_post', wrapNet('http_post', origHttpPost));
  env.set('parallel_get', wrapNet('parallel_get', origParallelGet));
  env.set('with_mock', (cfgMap, fn) => {
    const frame = { randIdx: 0, ioIdx: 0 };
    if (cfgMap && typeof cfgMap.db === 'object' && cfgMap.db) {
      frame.db = {};
      for (const [k, v] of Object.entries(cfgMap.db)) frame.db[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? { ...v } : { value: v };
    }
    if (cfgMap && typeof cfgMap.net === 'object' && cfgMap.net) frame.net = { ...cfgMap.net };
    if (cfgMap && typeof cfgMap.time === 'number') frame.time = cfgMap.time;
    if (cfgMap && typeof cfgMap.rand === 'number') frame.rand = [cfgMap.rand];
    else if (cfgMap && Array.isArray(cfgMap.rand)) frame.rand = cfgMap.rand.map(Number);
    if (cfgMap && Array.isArray(cfgMap.io)) frame.io = cfgMap.io.map(String);
    __mockStack.push(frame);
    try { return fn(); } finally { __mockStack.pop(); }
  });
  env.set('date_iso', (ms) => {
    let t = ms;
    if (t === undefined || t === null) {
      const mf = __findMock('time');
      if (mf && mf.time !== undefined) t = mf.time;
      else {
        const rep = __takeRep('time', 'time');
        t = rep.hit ? Number(rep.value) : Date.now();
        if (!rep.hit) __recEff('time', 'time', [], t);
      }
    }
    return new Date(Number(t)).toISOString();
  });
  env.set('uuid', () => {
    const nextRand = () => {
      const mf = __findMock('rand');
      if (mf && mf.rand && mf.rand.length > 0) { const v = mf.rand[mf.randIdx % mf.rand.length]; mf.randIdx++; return Math.abs(v) % 1; }
      const rep = __takeRep('rand', 'random');
      if (rep.hit) return Number(rep.value);
      const v = Math.random();
      __recEff('rand', 'random', [], v);
      return v;
    };
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
      const r = Math.floor(nextRand() * 16) & 0xf;
      return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  });
  env.set('zip', (a, b) => {
    if (!Array.isArray(a) || !Array.isArray(b)) throw new Error('zip() expects two lists.');
    return Array.from({ length: Math.min(a.length, b.length) }, (_, i) => [a[i], b[i]]);
  });
  env.set('flatten', (list) => {
    if (!Array.isArray(list)) throw new Error('flatten() expects a list.');
    const out = [];
    for (const it of list) { if (Array.isArray(it)) out.push(...it); else out.push(it); }
    return out;
  });
  env.set('group_by', (list, fn) => {
    if (!Array.isArray(list) || typeof fn !== 'function') throw new Error('group_by() expects (list, keyFn).');
    const out = {};
    for (const it of list) { const k = String(fn(it)); if (!out[k]) out[k] = []; out[k].push(it); }
    return out;
  });
  env.set('sort_by', (list, fn) => {
    if (!Array.isArray(list) || typeof fn !== 'function') throw new Error('sort_by() expects (list, keyFn).');
    return list.map((item, idx) => ({ item, key: fn(item), idx })).sort((a, b) => {
      if (typeof a.key === 'number' && typeof b.key === 'number') return a.key - b.key || a.idx - b.idx;
      const sa = String(a.key), sb = String(b.key);
      return sa < sb ? -1 : sa > sb ? 1 : a.idx - b.idx;
    }).map((d) => d.item);
  });
  ${CRYPTO_JS_SOURCE.replace(/\n/g, '\n  ')}
  ${BACKEND_JS_SOURCE.replace(/\n/g, '\n  ')}
  env.set('sha256', (t) => __sha256Hex(t ?? ''));
  env.set('hmac_sha256', (k, t) => __hmacSha256Hex(k ?? '', t ?? ''));
  env.set('hmac_verify', (k, p, s) => __hmacVerifyHex(k ?? '', p ?? '', s ?? ''));
  env.set('jwt_sign', (payload, secret, ttl) => {
    const nowFn = env.get('time');
    const nowMs = typeof nowFn === 'function' ? Number(nowFn()) : Date.now();
    return __jwtSign(payload, secret ?? '', ttl, nowMs);
  });
  env.set('jwt_verify', (token, secret) => {
    const nowFn = env.get('time');
    const nowMs = typeof nowFn === 'function' ? Number(nowFn()) : Date.now();
    return __jwtVerify(token ?? '', secret ?? '', nowMs);
  });
  env.set('parse_args', (rawOrDefaults, maybeDefaults) => {
    if (Array.isArray(rawOrDefaults)) return __parseArgs(rawOrDefaults, maybeDefaults);
    return __parseArgs(process.argv.slice(3), rawOrDefaults);
  });
  env.set('router', () => __createRouter());
  env.set('route', (r, method, pattern, handler) => {
    if (typeof handler !== 'function') throw new Error('route() expects (router, method, pattern, handlerFn).');
    return __addRoute(r, method, pattern, handler);
  });
  env.set('use', (r, handler) => {
    if (typeof handler !== 'function') throw new Error('use() expects (router, middlewareFn).');
    return __addMiddleware(r, handler);
  });
  env.set('group', (r, prefix, setupFn) => __createGroup(r, prefix, setupFn, (fn, grp) => { if (typeof fn === 'function') fn(grp); }));
  env.set('json_response', (status, data, headers) => __jsonResponse(status, data, headers));
  env.set('text_response', (status, text, headers) => __textResponse(status, text, headers));
  env.set('html_response', (status, html, headers) => __htmlResponse(status, html, headers));
  env.set('validate', (data, schema) => __validatePayload(data, schema));
  env.set('url_encode', (text) => __urlEncode(text));
  env.set('url_decode', (text) => __urlDecode(text));
  env.set('query_parse', (qs) => __queryParse(qs));
  env.set('query_stringify', (obj) => __queryStringify(obj));
  env.set('ok', (v) => __ok(v));
  env.set('err', (e) => __err(e));
  env.set('some', (v) => __some(v));
  env.set('none', () => __none());
  env.set('is_ok', (v) => __isOk(v));
  env.set('is_err', (v) => __isErr(v));
  env.set('unwrap_or', (v, fb) => __unwrapOr(v, fb));
  env.set('result_unwrap', (v) => __resultUnwrap(v));
  env.set('result_map', (v, fn) => {
    if (typeof fn !== 'function') throw new Error('result_map() expects a function as its second argument.');
    if (v && typeof v === 'object' && v.__tag === 'Ok') return __ok(fn(v.value));
    if (v && typeof v === 'object' && v.__tag === 'Some') return __some(fn(v.value));
    return v;
  });
  env.set('try_call', (fn) => {
    if (typeof fn !== 'function') throw new Error('try_call() expects a function.');
    try { return __ok(fn()); }
    catch (e) { return __err(e instanceof ThrowSig ? String(e.value) : (e && e.message ? e.message : String(e))); }
  });
  env.set('rate_limiter', (maxReqs, winMs) => __rateLimiter(maxReqs, winMs));
  env.set('allow_request', (lim, key, nowMs) => __allowRequest(lim, key, nowMs));
  env.set('event_bus', () => __eventBus());
  env.set('on_event', (bus, topic, handler) => __onEvent(bus, topic, handler));
  env.set('emit_event', (bus, topic, payload) => __emitEvent(bus, topic, payload, (fn, p) => fn(p)));
  env.set('percentile', (list, p) => __percentile(list, p));
  env.set('freq', (list) => __freq(list));
  env.set('take', (list, n) => __take(list, n));
  env.set('drop', (list, n) => __drop(list, n));
  env.set('escape_html', (text) => __escapeHtml(text));
  env.set('template', (str, vars) => __template(str, vars));
  env.set('path_join', (...parts) => __pathJoin(parts));
  env.set('semver_compare', (a, b) => __semverCompare(a, b));
  env.set('duration_ms', (spec) => __durationMs(spec));
  env.set('bytes_format', (n) => __bytesFormat(n));
  env.set('glob_match', (pat, text) => __globMatch(pat, text));
  env.set('freeze', (v) => __deepFreeze(v));
  env.set('is_frozen', (v) => __isFrozen(v));
  env.set('clone', (v) => __deepClone(v));
  env.set('deep_equal', (a, b) => __deepEqual(a, b));
  env.set('dbg', (...vals) => {
    const fmtDbg = (v) => (typeof v === 'string' ? v : (v === null || v === undefined ? 'null' : JSON.stringify(v)));
    if (vals.length >= 2) {
      console.log('[dbg] ' + String(vals[0]) + ' = ' + fmtDbg(vals[1]));
      return vals[1];
    }
    console.log('[dbg] ' + fmtDbg(vals[0]));
    return vals[0];
  });
  env.set('tap', (val, fn) => {
    if (typeof fn === 'function') fn(val);
    return val;
  });
  env.set('result_and_then', (r, fn) => {
    if (typeof fn !== 'function') throw new Error('result_and_then() expects (result, function).');
    if (r && typeof r === 'object' && (r.__tag === 'Ok' || r.__tag === 'Some')) return fn(r.value);
    return r;
  });
  env.set('result_or_else', (r, fn) => {
    if (typeof fn !== 'function') throw new Error('result_or_else() expects (result, function).');
    if (r && typeof r === 'object' && r.__tag === 'Err') return fn(r.error);
    if (r && typeof r === 'object' && r.__tag === 'None') return fn(null);
    return r;
  });
  env.set('option_from', (v) => __optionFrom(v));
  env.set('pipe_result', (initial, fns) => {
    let cur = initial;
    const list = Array.isArray(fns) ? fns : [];
    if (cur && typeof cur === 'object' && (cur.__tag === 'Err' || cur.__tag === 'None')) return cur;
    if (cur && typeof cur === 'object' && (cur.__tag === 'Ok' || cur.__tag === 'Some')) cur = cur.value;
    for (const fn of list) {
      if (typeof fn !== 'function') throw new Error('pipe_result() expects a list of functions as its second argument.');
      const next = fn(cur);
      if (next && typeof next === 'object' && (next.__tag === 'Err' || next.__tag === 'None')) return next;
      if (next && typeof next === 'object' && (next.__tag === 'Ok' || next.__tag === 'Some')) cur = next.value;
      else cur = next;
    }
    return __ok(cur);
  });
  env.set('table_create', (name, cols) => __tableCreate(name, cols));
  env.set('table_insert', (tbl, row) => __tableInsert(tbl, row));
  env.set('table_select', (tbl, opts) => __tableSelect(tbl, opts));
  env.set('table_update', (tbl, where, patch) => __tableUpdate(tbl, where, patch));
  env.set('table_delete', (tbl, where) => __tableDelete(tbl, where));
  env.set('table_join', (lt, rt, lk, rk, kind) => __tableJoin(lt, rt, lk, rk, kind));
  env.set('html_el', (tag, attrs, children) => __htmlEl(tag, attrs, children));
  env.set('html_raw', (html) => __htmlRaw(html));
  env.set('html_doc', (title, body, opts) => __htmlDoc(title, body, opts));
  env.set('markdown_to_html', (md) => __markdownToHtml(md));
  env.set('css_rule', (sel, props) => __cssRule(sel, props));
  env.set('csv_stringify', (rows, headers) => __csvStringify(rows, headers));
  env.set('chunk', (list, size) => __chunk(list, size));
  env.set('pivot_sum', (rows, gk, vk) => __pivotSum(rows, gk, vk));
  env.set('pluck', (rows, key) => __pluck(rows, key));
  env.set('flatten_deep', (list) => __flattenDeep(list));
  env.set('slugify', (text) => __slugify(text));
  env.set('cron_parse', (expr) => __cronParse(expr));
  env.set('cron_matches', (expr, t) => __cronMatches(expr, t));
  env.set('diff_lines', (a, b) => __diffLines(a, b));
  env.set('graph_new', (d) => __graphNew(d));
  env.set('graph_add_edge', (g, u, v, w) => __graphAddEdge(g, u, v, w));
  env.set('graph_bfs', (g, s) => __graphBfs(g, s));
  env.set('graph_shortest_path', (g, s, t) => __graphShortestPath(g, s, t));
  env.set('graph_topo_sort', (g) => __graphTopoSort(g));
  env.set('fsm_create', (i, tr) => __fsmCreate(i, tr));
  env.set('fsm_can', (f, e) => __fsmCan(f, e));
  env.set('fsm_send', (f, e) => __fsmSend(f, e));
  env.set('cache_create', (cap) => __cacheCreate(cap));
  env.set('cache_set', (c, k, v) => __cacheSet(c, k, v));
  env.set('cache_get', (c, k) => __cacheGet(c, k));
  env.set('levenshtein', (a, b) => __levenshtein(a, b));
  env.set('fuzzy_search', (items, q, key) => __fuzzySearch(items, q, key));
  env.set('tokenize_words', (t) => __tokenizeWords(t));
  env.set('bm25_search', (docs, q, lim) => __bm25Search(docs, q, lim));
  env.set('mat_mul', (a, b) => __matMul(a, b));
  env.set('mat_transpose', (m) => __matTranspose(m));
  env.set('rle_encode', (t) => __rleEncode(t));
  env.set('rle_decode', (e) => __rleDecode(e));
  env.set('histogram', (nums, bins) => __histogram(nums, bins));
  env.set('color_rgb', (r, g, b) => __colorRgb(r, g, b));
  env.set('color_hex', (hex) => __colorHex(hex));
  env.set('matrix_det', (m) => __matrixDet(m));
  env.set('matrix_inv', (m) => __matrixInv(m));
  env.set('t_test', (s1, s2) => __studentTTest(s1, s2));
  env.set('anova', (g) => __oneWayAnova(g));
  env.set('cron_next', (expr, from) => __cronNextRun(expr, from));
  env.set('vector_dist', (v1, v2, m) => __vectorDist(v1, v2, m));
  env.set('kmeans', (pts, k, iter) => __kmeansCluster(pts, k, iter));
  env.set('bezier_point', (p0, p1, p2, p3, t) => __cubicBezierPoint(p0, p1, p2, p3, t));
  env.set('hash_murmur3', (t) => __murmur3Hash(t));
  env.set('base45_encode', (t) => __base45Encode(t));
  env.set('base45_decode', (e) => __base45Decode(e));
  env.set('tree_flatten', (n, k) => __treeFlatten(n, k));
  env.set('schema_validate', (d, s) => __schemaValidate(d, s));
  env.set('bloom_create', (items, rate) => __bloomFilterCreate(items, rate));
  env.set('solve_euler', (y0, t0, t1, s) => __solveEulerOde(y0, t0, t1, s));
  env.set('fft_mag', (sig) => __fftMagnitude(sig));
  env.set('matrix_add', (m1, m2) => __matrixAdd(m1, m2));
  env.set('tree_map', (n, k) => __treeMap(n, k));
  env.set('dispatch', (r, a, b, c) => {
    const req = typeof a === 'string' && typeof b === 'string'
      ? Object.assign({}, (c && typeof c === 'object') ? c : {}, { method: a, url: b, path: b })
      : a;
    return __dispatchRouter(r, req, (fn, rq, nextFn) => (nextFn ? fn(rq, nextFn) : fn(rq)));
  });
  env.set('cpu_count', () => Math.max(1, (os.cpus() || []).length));
  env.set('parallel_map', (list, fn) => {
    if (!Array.isArray(list) || typeof fn !== 'function') throw new Error('parallel_map() expects (list, fn).');
    if (list.length <= 1 || !fn.__kovrentJsSource) return list.map((it, idx) => fn(it, idx));
    const maxWorkers = Math.min(list.length, Math.max(1, Math.min((os.cpus() || []).length || 2, 8)));
    const chunks = Array.from({ length: maxWorkers }, () => []);
    list.forEach((item, idx) => chunks[idx % maxWorkers].push({ item, idx }));
    const done = new Int32Array(new SharedArrayBuffer(4));
    const ports = [];
    const workers = [];
    const workerSrc = \`
      const { parentPort, workerData } = require('node:worker_threads');
      const userFn = (new Function('return (' + workerData.fnSrc + ')'))();
      const { port, done, chunk } = workerData;
      try {
        const out = chunk.map(({ item, idx }) => ({ idx, value: userFn(item, idx) }));
        port.postMessage({ ok: true, out });
      } catch (err) {
        port.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
      } finally {
        Atomics.add(done, 0, 1);
        Atomics.notify(done, 0);
        port.close();
      }
    \`;
    for (let w = 0; w < maxWorkers; w++) {
      const { port1, port2 } = new MessageChannel();
      ports.push(port1);
      const worker = new Worker(workerSrc, {
        eval: true,
        workerData: { fnSrc: fn.__kovrentJsSource, chunk: chunks[w], port: port2, done },
        transferList: [port2],
      });
      workers.push(worker);
    }
    while (true) {
      const count = Atomics.load(done, 0);
      if (count >= maxWorkers) break;
      Atomics.wait(done, 0, count);
    }
    const merged = new Array(list.length);
    let errMsg = null;
    for (let w = 0; w < maxWorkers; w++) {
      const msg = receiveMessageOnPort(ports[w]);
      ports[w].close();
      workers[w].terminate();
      if (!msg || !msg.message) { errMsg = 'Worker returned no response.'; continue; }
      if (!msg.message.ok) { errMsg = msg.message.error; continue; }
      for (const entry of msg.message.out) merged[entry.idx] = entry.value;
    }
    if (errMsg) {
      // Fall back only if worker failed to serialize/reference outer closure
      if (/is not defined/.test(errMsg)) return list.map((it, idx) => fn(it, idx));
      throw new Error('parallel_map() worker failed: ' + errMsg);
    }
    return merged;
  });
  env.set('use_npm', (spec) => {
    const pkgName = String(spec ?? '');
    const SAFE_SPEC = /^(node:[a-z0-9_/-]+|(@[a-z0-9._-]+\\/)?[a-z0-9._-]+(\\/[a-z0-9._/-]+)?)$/;
    if (!SAFE_SPEC.test(pkgName)) throw new Error(\`Invalid module or npm package name "\${pkgName}"\`);
    const req = createRequire(path.join(process.cwd(), 'package.json'));
    return req(pkgName);
  });
  env.__setReplay = (capsule) => { __replaySrc = capsule && Array.isArray(capsule.effects) ? capsule.effects : null; __replayCursor = 0; };
  env.__getReplayCapsule = (ok, error = null) => ({ version: 1, recordedAt: new Date().toISOString(), effects: __replaySrc || __replayLog, ok, error });

  env.__getTestStats = () => ({ ...__testStats });
  env.set('print', (...a) => { console.log(...a); return null; });
  env.set(CONFIG.keywords.print, (...a) => { console.log(...a); return null; });
  return env;
}

function parseProgram(source) {
  const tokens = tokenize(source);
  let pos = 0;
  const peek = (o = 0) => tokens[pos + o] ?? tokens[tokens.length - 1];
  const adv = () => tokens[pos++];
  const checkKw = (k) => peek().kind === 'KEYWORD' && peek().value === k;
  const matchKw = (k) => checkKw(k) ? adv() : null;
  const checkP = (p) => peek().kind === 'PUNCT' && peek().lexeme === p;
  const matchP = (p) => checkP(p) ? adv() : null;
  const checkOp = (o) => peek().kind === 'OP' && peek().lexeme === o;
  const matchOp = (o) => checkOp(o) ? adv() : null;
  const skipNL = () => { while (peek().kind === 'NEWLINE') adv(); };

  function expectP(p) {
    if (!checkP(p)) throw new Error(\`Line \${peek().line}: expected "\${p}", got "\${peek().lexeme}"\`);
    return adv();
  }
  function skipType() { if (CONFIG.typeAnnotations && matchP(':')) return adv().lexeme; return null; }

  function parseBlock(kind = 'block') {
    const body = [];
    if (CONFIG.blockStyle === 'braces') {
      expectP('{'); skipNL();
      while (!checkP('}') && peek().kind !== 'EOF') { body.push(parseStmt()); skipNL(); }
      expectP('}');
    } else if (CONFIG.blockStyle === 'indent') {
      expectP(':'); skipNL();
      if (peek().kind !== 'INDENT') { body.push(parseStmt()); return body; }
      adv(); skipNL();
      while (peek().kind !== 'DEDENT' && peek().kind !== 'EOF') { body.push(parseStmt()); skipNL(); }
      if (peek().kind === 'DEDENT') adv();
    } else {
      skipNL();
      while (peek().kind !== 'EOF' && !checkKw('end') && !(kind === 'if' && (checkKw('elif') || checkKw('else'))) && !(kind === 'try' && (checkKw('catch') || checkKw('finally')))) {
        body.push(parseStmt()); skipNL();
      }
    }
    return body;
  }

  function parseParams() {
    expectP('(');
    const ps = [];
    if (!checkP(')')) {
      do {
        if (checkP(')')) break;
        const isRest = matchOp('...');
        const name = adv().lexeme;
        const typeAnn = skipType();
        const defaultValue = !isRest && matchOp('=') ? parseExpr() : null;
        ps.push({ name, typeAnn, defaultValue, isRest });
        if (isRest) {
          if (checkP(',')) throw new Error('Rest parameter must be the last parameter.');
          break;
        }
      } while (matchP(','));
    }
    expectP(')');
    return ps;
  }

  function parseBindingPattern() {
    if (matchP('[')) {
      const names = [];
      if (!checkP(']')) { do { if (checkP(']')) break; names.push(adv().lexeme); } while (matchP(',')); }
      expectP(']');
      return { kind: 'ListPat', names };
    }
    expectP('{');
    const keys = [];
    if (!checkP('}')) { do { if (checkP('}')) break; keys.push(adv().lexeme); } while (matchP(',')); }
    expectP('}');
    return { kind: 'MapPat', keys };
  }

  function parseNeedsClause() {
    if (peek().kind !== 'IDENT' || peek().lexeme !== 'needs') return null;
    adv();
    const valid = new Set(['io', 'fs', 'net', 'db', 'time', 'rand']);
    if (peek().kind === 'IDENT' && peek().lexeme === 'pure') { adv(); return []; }
    const list = [];
    while (true) {
      const tok = adv();
      if (tok.lexeme === 'pure') {
        if (list.length > 0) throw new Error(\`Line \${tok.line}: Cannot combine "pure" with other effects in needs clause.\`);
        return [];
      }
      if (!valid.has(tok.lexeme)) throw new Error(\`Line \${tok.line}: Unknown effect capability "\${tok.lexeme}".\`);
      if (!list.includes(tok.lexeme)) list.push(tok.lexeme);
      if (!matchP(',')) break;
    }
    return list;
  }

  function parseFnDecl() {
    const name = adv().lexeme; const params = parseParams();
    const returnType = (CONFIG.typeAnnotations && matchOp('->')) ? adv().lexeme : null;
    const declaredEffects = parseNeedsClause();
    let requires = null, ensures = null;
    while (peek().kind === 'IDENT' && (peek().lexeme === 'requires' || peek().lexeme === 'ensures')) {
      const kw = adv().lexeme;
      const expr = parseExpr();
      if (kw === 'requires') requires = expr; else ensures = expr;
    }
    if (matchOp('=>')) {
      const expr = parseExpr(); matchP(';'); skipNL();
      return { kind: 'Fn', name, params, returnType, declaredEffects, requires, ensures, body: [{ kind: 'Return', val: expr }] };
    }
    const body = parseBlock();
    if (CONFIG.blockStyle === 'keywords') matchKw('end');
    skipNL();
    return { kind: 'Fn', name, params, returnType, declaredEffects, requires, ensures, body };
  }

  function parseStmt() {
    skipNL();
    const curTok = peek();
    const isConst = curTok.kind === 'IDENT' && curTok.lexeme === 'const' && (peek(1).kind === 'IDENT' || (peek(1).kind === 'PUNCT' && (peek(1).lexeme === '[' || peek(1).lexeme === '{')));
    if (matchKw('let') || (isConst && adv())) {
      if (checkP('[') || checkP('{')) {
        const pattern = parseBindingPattern();
        matchOp('=');
        const init = parseExpr(); matchP(';'); skipNL();
        return { kind: 'DestructLet', pattern, isConst, init };
      }
      const name = adv().lexeme; const typeAnn = skipType(); matchOp('=');
      const init = parseExpr(); matchP(';'); skipNL();
      return { kind: 'Let', name, typeAnn, isConst, init };
    }
    if (matchKw('fn')) return parseFnDecl();
    if (matchKw('class')) {
      const name = adv().lexeme;
      const methods = [];
      if (CONFIG.blockStyle === 'braces') {
        expectP('{'); skipNL();
        while (!checkP('}') && peek().kind !== 'EOF') { matchKw('fn'); methods.push(parseFnDecl()); skipNL(); }
        expectP('}');
      } else if (CONFIG.blockStyle === 'indent') {
        expectP(':'); skipNL(); adv(); skipNL();
        while (peek().kind !== 'DEDENT' && peek().kind !== 'EOF') { matchKw('fn'); methods.push(parseFnDecl()); skipNL(); }
        if (peek().kind === 'DEDENT') adv();
      } else {
        skipNL();
        while (!checkKw('end') && peek().kind !== 'EOF') { matchKw('fn'); methods.push(parseFnDecl()); skipNL(); }
        matchKw('end');
      }
      skipNL();
      return { kind: 'Class', name, methods };
    }
    if (matchKw('if')) {
      const branches = [{ test: parseExpr(), body: parseBlock('if') }];
      skipNL();
      while (matchKw('elif')) { branches.push({ test: parseExpr(), body: parseBlock('if') }); skipNL(); }
      const elseBody = matchKw('else') ? parseBlock() : null;
      if (CONFIG.blockStyle === 'keywords') matchKw('end');
      skipNL();
      return { kind: 'If', branches, elseBody };
    }
    if (matchKw('for')) {
      let v = '_';
      let pattern = null;
      if (checkP('[') || checkP('{')) {
        pattern = parseBindingPattern();
        v = pattern.kind === 'ListPat' ? (pattern.names[0] ?? '_') : (pattern.keys[0] ?? '_');
      } else {
        v = adv().lexeme;
      }
      matchKw('in');
      const iter = parseExpr(); const body = parseBlock();
      if (CONFIG.blockStyle === 'keywords') matchKw('end');
      skipNL();
      return { kind: 'For', v, pattern, iter, body };
    }
    if (matchKw('while')) {
      const test = parseExpr(); const body = parseBlock();
      if (CONFIG.blockStyle === 'keywords') matchKw('end');
      skipNL();
      return { kind: 'While', test, body };
    }
    if (matchKw('return')) {
      const val = (peek().kind === 'NEWLINE' || checkP(';') || checkP('}') || checkKw('end')) ? null : parseExpr();
      matchP(';'); skipNL();
      return { kind: 'Return', val };
    }
    if (matchKw('print')) {
      const args = [];
      if (matchP('(')) { if (!checkP(')')) { do { args.push(parseExpr()); } while (matchP(',')); } expectP(')'); }
      else if (peek().kind !== 'NEWLINE' && peek().kind !== 'EOF') { do { args.push(parseExpr()); } while (matchP(',')); }
      matchP(';'); skipNL();
      return { kind: 'Print', args };
    }
    if (matchKw('break')) { matchP(';'); skipNL(); return { kind: 'Break' }; }
    if (matchKw('continue')) { matchP(';'); skipNL(); return { kind: 'Continue' }; }
    if (matchKw('throw')) { const val = parseExpr(); matchP(';'); skipNL(); return { kind: 'Throw', val }; }
    if (matchKw('import')) {
      const p = adv();
      if (p.kind !== 'STRING') throw new Error(\`Line \${p.line}: expected quoted module path after import\`);
      matchP(';'); skipNL();
      return { kind: 'Import', path: p.value };
    }
    if (matchKw('try')) {
      const tryBody = parseBlock('try'); skipNL();
      let catchVar = null, catchBody = null, finallyBody = null;
      if (matchKw('catch')) {
        if (peek().kind === 'IDENT') catchVar = adv().lexeme;
        catchBody = parseBlock('try'); skipNL();
      }
      if (matchKw('finally')) { finallyBody = parseBlock(); }
      if (CONFIG.blockStyle === 'keywords') matchKw('end');
      skipNL();
      return { kind: 'Try', tryBody, catchVar, catchBody, finallyBody };
    }
    if (
      peek().kind === 'IDENT' &&
      peek().lexeme === 'defer' &&
      !(peek(1).kind === 'OP' && ['=', '+=', '-=', '*=', '/=', '**=', '??='].includes(peek(1).lexeme)) &&
      !(peek(1).kind === 'PUNCT' && ['(', '.', '['].includes(peek(1).lexeme))
    ) {
      adv();
      let bodyStmt;
      if (matchKw('print')) {
        const args = [];
        if (matchP('(')) { if (!checkP(')')) { do { args.push(parseExpr()); } while (matchP(',')); } expectP(')'); }
        else if (peek().kind !== 'NEWLINE' && peek().kind !== 'EOF' && !checkP(';')) { do { args.push(parseExpr()); } while (matchP(',')); }
        matchP(';'); skipNL();
        bodyStmt = { kind: 'Print', args };
      } else {
        const dexpr = parseExpr();
        if (['=', '+=', '-=', '*=', '/=', '**=', '??='].some(checkOp)) {
          const op = adv().lexeme;
          const val = parseExpr(); matchP(';'); skipNL();
          bodyStmt = { kind: 'Assign', target: dexpr, op, val };
        } else {
          matchP(';'); skipNL();
          bodyStmt = { kind: 'Expr', expr: dexpr };
        }
      }
      return { kind: 'Defer', body: bodyStmt };
    }
    const expr = parseExpr();
    if (['=', '+=', '-=', '*=', '/=', '**=', '??='].some(checkOp)) {
      const op = adv().lexeme;
      const val = parseExpr(); matchP(';'); skipNL();
      return { kind: 'Assign', target: expr, op, val };
    }
    matchP(';'); skipNL();
    return { kind: 'Expr', expr };
  }

  function parseExpr() {
    let e = parseTernary();
    while (CONFIG.pipeOperator && matchOp('|>')) e = { kind: 'Pipe', l: e, r: parseTernary() };
    return e;
  }
  function parseTernary() {
    const e = parseCoalesce();
    if (matchOp('?')) {
      const consequent = parseExpr();
      expectP(':');
      const alternate = parseTernary();
      return { kind: 'Ternary', test: e, consequent, alternate };
    }
    return e;
  }
  function parseCoalesce() { let e = parseOr(); while (matchOp('??')) e = { kind: 'Bin', op: '??', l: e, r: parseOr() }; return e; }
  function parseOr() { let e = parseAnd(); while (checkKw('or') || checkOp('||')) { adv(); e = { kind: 'Bin', op: 'or', l: e, r: parseAnd() }; } return e; }
  function parseAnd() { let e = parseEq(); while (checkKw('and') || checkOp('&&')) { adv(); e = { kind: 'Bin', op: 'and', l: e, r: parseEq() }; } return e; }
  function parseEq() { let e = parseCmp(); while (checkOp('==') || checkOp('!=')) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parseCmp() }; return e; }
  function parseCmp() { let e = parseRange(); while (['<','<=','>','>='].some(checkOp)) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parseRange() }; return e; }
  function parseRange() { let e = parseAdd(); while (checkOp('..') || checkOp('..=')) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parseAdd() }; return e; }
  function parseAdd() { let e = parseMul(); while (checkOp('+') || checkOp('-')) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parseMul() }; return e; }
  function parseMul() { let e = parsePow(); while (checkOp('*') || checkOp('/') || checkOp('%')) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parsePow() }; return e; }
  function parsePow() { let e = parseUnary(); if (matchOp('**')) e = { kind: 'Bin', op: '**', l: e, r: parsePow() }; return e; }
  function parseUnary() {
    if (checkOp('-') || checkOp('!') || checkKw('not')) { const o = adv(); return { kind: 'Un', op: o.kind === 'KEYWORD' ? 'not' : o.lexeme, x: parseUnary() }; }
    return parsePost();
  }
  function isTernaryQ() {
    const next = peek(1);
    if (
      next.kind === 'EOF' ||
      next.kind === 'NEWLINE' ||
      (next.kind === 'PUNCT' && (next.lexeme === ':' || next.lexeme === ';' || next.lexeme === ',' || next.lexeme === ')' || next.lexeme === ']' || next.lexeme === '}' || next.lexeme === '.')) ||
      (next.kind === 'OP' && ['+','*','/','%','**','==','!=','<','<=','>','>=','&&','||','??','|>','..','..=','?','?.','=>'].includes(next.lexeme)) ||
      (next.kind === 'KEYWORD' && (next.lexeme === CONFIG.keywords.and || next.lexeme === CONFIG.keywords.or))
    ) return false;
    let depth = 0;
    for (let off = 1; off < 256; off++) {
      const t = peek(off);
      if (t.kind === 'EOF') return false;
      if (depth === 0) {
        if (t.kind === 'NEWLINE') return false;
        if (t.kind === 'PUNCT' && (t.lexeme === ';' || t.lexeme === ',' || t.lexeme === ')' || t.lexeme === ']' || t.lexeme === '}')) return false;
        if (t.kind === 'OP' && t.lexeme === '=>') return false;
        if (t.kind === 'PUNCT' && t.lexeme === ':') return true;
      }
      if (t.kind === 'PUNCT') {
        if (t.lexeme === '(' || t.lexeme === '[' || t.lexeme === '{') depth++;
        else if (t.lexeme === ')' || t.lexeme === ']' || t.lexeme === '}') {
          if (depth === 0) return false;
          depth--;
        }
      }
    }
    return false;
  }
  function parsePost() {
    let e = parsePrim();
    while (true) {
      if (matchP('(')) { const args = []; if (!checkP(')')) { do { args.push(matchOp('...') ? { kind: 'Spread', arg: parseExpr() } : parseExpr()); } while (matchP(',')); } expectP(')'); e = { kind: 'Call', fn: e, args }; }
      else if (matchP('[')) { const idx = parseExpr(); expectP(']'); e = { kind: 'Idx', tgt: e, idx }; }
      else if (matchP('.')) { e = { kind: 'Mem', tgt: e, prop: adv().lexeme, optional: false }; }
      else if (matchOp('?.')) {
        if (matchP('[')) { const idx = parseExpr(); expectP(']'); e = { kind: 'Idx', tgt: e, idx, optional: true }; }
        else { e = { kind: 'Mem', tgt: e, prop: adv().lexeme, optional: true }; }
      }
      else if (checkOp('?') && !isTernaryQ()) { adv(); e = { kind: 'TryProp', operand: e }; }
      else break;
    }
    return e;
  }
  function parsePrim() {
    const t = peek();
    if (t.kind === 'NUMBER') { adv(); return { kind: 'Lit', v: t.value }; }
    if (t.kind === 'STRING') { adv(); return { kind: 'Str', v: t.value }; }
    if (matchKw('true')) return { kind: 'Lit', v: true };
    if (matchKw('false')) return { kind: 'Lit', v: false };
    if (matchKw('null')) return { kind: 'Lit', v: null };
    if (matchKw('this')) return { kind: 'This' };
    if (matchKw('fn')) {
      const params = parseParams();
      if (CONFIG.typeAnnotations && matchOp('->')) adv();
      if (matchOp('=>')) return { kind: 'FnExpr', params, body: [{ kind: 'Return', val: parseExpr() }] };
      const body = parseBlock();
      if (CONFIG.blockStyle === 'keywords') matchKw('end');
      return { kind: 'FnExpr', params, body };
    }
    if (t.kind === 'IDENT' && t.lexeme === 'match' && looksLikeMatchExpr()) {
      adv();
      return parseMatchExpr();
    }
    if (t.kind === 'IDENT' || (t.kind === 'KEYWORD' && t.value === 'print')) { adv(); return { kind: 'Id', name: t.lexeme }; }
    if (matchP('(')) { const e = parseExpr(); expectP(')'); return e; }
    if (matchP('[')) { const els = []; if (!checkP(']')) { do { if (checkP(']')) break; els.push(matchOp('...') ? { kind: 'Spread', arg: parseExpr() } : parseExpr()); } while (matchP(',')); } expectP(']'); return { kind: 'List', els }; }
    if (matchP('{')) {
      const ents = [];
      if (!checkP('}')) {
        do {
          if (checkP('}')) break;
          if (matchOp('...')) { ents.push([null, parseExpr(), true]); continue; }
          const kt = adv();
          const key = kt.kind === 'STRING' ? kt.value : kt.lexeme;
          if (kt.kind === 'IDENT' && (checkP(',') || checkP('}'))) ents.push([key, { kind: 'Id', name: kt.lexeme }, false]);
          else { expectP(':'); ents.push([key, parseExpr(), false]); }
        } while (matchP(','));
      }
      expectP('}'); return { kind: 'Map', ents };
    }
    throw new Error(\`Line \${t.line}: unexpected token "\${t.lexeme}"\`);
  }
  function looksLikeMatchExpr() {
    const next = peek(1);
    if (next.kind === 'EOF' || next.kind === 'NEWLINE') return false;
    if (next.kind === 'PUNCT' && [',', ';', ')', ']', '}', '.', ':'].includes(next.lexeme)) return false;
    if (next.kind === 'OP' && next.lexeme !== '-') return false;
    let d = 0;
    for (let k = 1; k < 60; k++) {
      const tk = peek(k);
      if (tk.kind === 'EOF') return false;
      if (tk.kind === 'PUNCT') {
        if (tk.lexeme === '(' || tk.lexeme === '[') d++;
        else if (tk.lexeme === ')' || tk.lexeme === ']') { if (d === 0) return false; d--; }
        else if (tk.lexeme === '{' && d === 0) return true;
        else if (tk.lexeme === ';' && d === 0) return false;
      }
      if (tk.kind === 'NEWLINE' && d === 0) return false;
    }
    return false;
  }
  function parseMatchAtomPat() {
    const t = peek();
    if (t.kind === 'IDENT' && t.lexeme === '_') { adv(); return { kind: 'Wild' }; }
    if (t.kind === 'NUMBER' || (t.kind === 'OP' && t.lexeme === '-' && peek(1).kind === 'NUMBER')) {
      let neg = false;
      if (t.kind === 'OP') { adv(); neg = true; }
      const nTok = adv();
      const start = neg ? -Number(nTok.value) : Number(nTok.value);
      if (matchOp('..=') || checkOp('..')) {
        const inc = tokens[pos - 1]?.lexeme === '..=';
        if (!inc) adv();
        const endNeg = matchOp('-');
        const eTok = adv();
        const end = endNeg ? -Number(eTok.value) : Number(eTok.value);
        return { kind: 'Range', start, end, inclusive: inc };
      }
      return { kind: 'Lit', value: start };
    }
    if (t.kind === 'STRING') { adv(); return { kind: 'Lit', value: String(t.value ?? '') }; }
    if (matchKw('true')) return { kind: 'Lit', value: true };
    if (matchKw('false')) return { kind: 'Lit', value: false };
    if (matchKw('null')) return { kind: 'Lit', value: null };
    if (t.kind === 'IDENT' && (t.lexeme === 'Ok' || t.lexeme === 'Err' || t.lexeme === 'Some' || t.lexeme === 'None')) {
      const tag = adv().lexeme;
      let binding = null;
      if (tag !== 'None' && matchP('(')) {
        if (!checkP(')')) { const b = adv().lexeme; binding = b === '_' ? null : b; }
        expectP(')');
      }
      return { kind: 'Tag', tag, binding };
    }
    if (t.kind === 'IDENT') { adv(); return { kind: 'Bind', name: t.lexeme }; }
    throw new Error(\`Line \${t.line}: invalid match pattern "\${t.lexeme}"\`);
  }
  function parseMatchPat() {
    const first = parseMatchAtomPat();
    if (!checkOp('|')) return first;
    const patterns = [first];
    while (matchOp('|')) patterns.push(parseMatchAtomPat());
    return { kind: 'Or', patterns };
  }
  function parseMatchExpr() {
    const subject = parseExpr();
    expectP('{'); skipNL();
    const arms = [];
    while (!checkP('}') && peek().kind !== 'EOF') {
      const pattern = parseMatchPat();
      const guard = matchKw('if') ? parseExpr() : null;
      if (!matchOp('=>')) throw new Error(\`Line \${peek().line}: expected "=>" in match arm\`);
      skipNL();
      if (checkP('{')) {
        adv(); skipNL();
        const bodyStmts = [];
        while (!checkP('}') && peek().kind !== 'EOF') { bodyStmts.push(parseStmt()); skipNL(); }
        expectP('}');
        arms.push({ pattern, guard, body: bodyStmts, isBlock: true });
      } else {
        arms.push({ pattern, guard, body: parseExpr(), isBlock: false });
      }
      matchP(','); skipNL();
    }
    expectP('}');
    return { kind: 'Match', subject, arms };
  }

  const body = [];
  skipNL();
  while (peek().kind !== 'EOF') { body.push(parseStmt()); skipNL(); }
  return body;
}

function transpile(stmts, lvl = 0, topWrap = lvl === 0, topVar = false) {
  const pad = '  '.repeat(lvl);
  const declKw = topVar ? 'var' : 'let';
  const emitE = (e) => {
    if (e.kind === 'Lit') return JSON.stringify(e.v);
    if (e.kind === 'Str') return CONFIG.stringInterpolation && e.v.includes('{')
      ? '\`' + e.v.replace(/\\{([^}]+)\\}/g, (m, inner) => {
          try {
            const stmts = parseProgram(inner);
            if (stmts.length === 1 && stmts[0].kind === 'Expr') return '\${' + emitE(stmts[0].expr) + '}';
          } catch { /* keep literal braces (e.g. JSON strings) */ }
          return m;
        }) + '\`'
      : JSON.stringify(e.v);
    if (e.kind === 'Id') return e.name;
    if (e.kind === 'This') return 'this';
    if (e.kind === 'List') return '[' + e.els.map(emitE).join(', ') + ']';
    if (e.kind === 'Map') return '{ ' + e.ents.map(([k, v, sp]) => sp ? '...' + emitE(v) : JSON.stringify(k) + ': ' + emitE(v)).join(', ') + ' }';
    if (e.kind === 'Spread') return '...' + emitE(e.arg);
    if (e.kind === 'Un') return (e.op === 'not' ? '!' : e.op) + emitE(e.x);
    if (e.kind === 'Ternary') return '(' + emitE(e.test) + ' ? ' + emitE(e.consequent) + ' : ' + emitE(e.alternate) + ')';
    if (e.kind === 'TryProp') return '__tryProp(' + emitE(e.operand) + ')';
    if (e.kind === 'Pipe') return e.r.kind === 'Call'
      ? emitE(e.r.fn) + '(' + [emitE(e.l), ...e.r.args.map(emitE)].join(', ') + ')'
      : emitE(e.r) + '(' + emitE(e.l) + ')';
    if (e.kind === 'Bin') {
      if (e.op === '..' || e.op === '..=') {
        const c1 = e.op === '..=' ? '<=' : '<';
        const c2 = e.op === '..=' ? '>=' : '>';
        return '((a, b) => { const r = []; if (a <= b) { for (let i = a; i ' + c1 + ' b; i++) r.push(i); } else { for (let i = a; i ' + c2 + ' b; i--) r.push(i); } return r; })(' + emitE(e.l) + ', ' + emitE(e.r) + ')';
      }
      const op = { and: '&&', or: '||', '==': '===', '!=': '!==' }[e.op] ?? e.op;
      return '(' + emitE(e.l) + ' ' + op + ' ' + emitE(e.r) + ')';
    }
    if (e.kind === 'Call') return emitE(e.fn) + '(' + e.args.map(emitE).join(', ') + ')';
    if (e.kind === 'Idx') return e.optional ? '(' + emitE(e.tgt) + '?.[' + emitE(e.idx) + '] ?? null)' : emitE(e.tgt) + '[' + emitE(e.idx) + ']';
    if (e.kind === 'Mem') return e.optional ? '(' + emitE(e.tgt) + '?.' + e.prop + ' ?? null)' : emitE(e.tgt) + '.' + e.prop;
    if (e.kind === 'Match') {
      const emitPC = (pat) => {
        if (pat.kind === 'Wild') return { cond: 'true', binds: [] };
        if (pat.kind === 'Lit') return { cond: '__m === ' + JSON.stringify(pat.value), binds: [] };
        if (pat.kind === 'Range') return { cond: '(typeof __m === "number" && __m >= ' + pat.start + ' && __m ' + (pat.inclusive ? '<=' : '<') + ' ' + pat.end + ')', binds: [] };
        if (pat.kind === 'Or') return { cond: '(' + pat.patterns.map((sub) => emitPC(sub).cond).join(' || ') + ')', binds: [] };
        if (pat.kind === 'Tag') return { cond: '(__m && typeof __m === "object" && __m.__tag === ' + JSON.stringify(pat.tag) + ')', binds: pat.binding ? ['const ' + pat.binding + ' = __m.' + (pat.tag === 'Err' ? 'error' : 'value') + ';'] : [] };
        return { cond: 'true', binds: ['const ' + pat.name + ' = __m;'] };
      };
      const arms = e.arms.map((arm) => {
        const { cond, binds } = emitPC(arm.pattern);
        const bp = binds.length ? binds.join(' ') + ' ' : '';
        const go = arm.guard ? 'if (' + emitE(arm.guard) + ') { ' : '';
        const gc = arm.guard ? ' }' : '';
        if (arm.isBlock) {
          const inner = arm.body.map((st, idx) => (idx === arm.body.length - 1 && st.kind === 'Expr') ? 'return ' + emitE(st.expr) + ';' : transpile([st], 0, false, false).trim()).join(' ');
          return '  if (' + cond + ') { ' + bp + go + inner + gc + ' }';
        }
        return '  if (' + cond + ') { ' + bp + go + 'return ' + emitE(arm.body) + ';' + gc + ' }';
      }).join('\\n');
      return '(() => {\\n  const __m = ' + emitE(e.subject) + ';\\n' + arms + '\\n  throw new Error("Non-exhaustive match: " + String(__m));\\n})()';
    }
    if (e.kind === 'FnExpr') return '(' + emitPs(e.params) + ') => {\\n' + emitDeferBlock(e.body, lvl + 1) + '\\n' + pad + '}';
    return 'null';
  };
  const emitPs = (ps) => (ps || []).map((p) => (typeof p === 'string' ? p : p.isRest ? '...' + p.name : p.defaultValue ? p.name + ' = ' + emitE(p.defaultValue) : p.name)).join(', ');
  const emitPat = (pat) => pat.kind === 'ListPat'
    ? '[' + pat.names.map((n) => (n === '_' ? '' : n + ' = null')).join(', ') + ']'
    : '{ ' + pat.keys.filter((k) => k !== '_').map((k) => k + ' = null').join(', ') + ' }';
  const hasDefer = (list) => {
    for (const st of list) {
      if (st.kind === 'Defer') return true;
      if (st.kind === 'If' && ((st.branches || []).some((b) => hasDefer(b.body)) || (st.elseBody && hasDefer(st.elseBody)))) return true;
      if ((st.kind === 'For' || st.kind === 'While') && hasDefer(st.body)) return true;
      if (st.kind === 'Try' && (hasDefer(st.tryBody) || (st.catchBody && hasDefer(st.catchBody)) || (st.finallyBody && hasDefer(st.finallyBody)))) return true;
    }
    return false;
  };
  const hasTryPropE = (e) => {
    if (!e || typeof e !== 'object') return false;
    if (e.kind === 'TryProp') return true;
    if (e.kind === 'Un') return hasTryPropE(e.x);
    if (e.kind === 'Bin' || e.kind === 'Pipe') return hasTryPropE(e.l) || hasTryPropE(e.r);
    if (e.kind === 'Ternary') return hasTryPropE(e.test) || hasTryPropE(e.consequent) || hasTryPropE(e.alternate);
    if (e.kind === 'Call') return hasTryPropE(e.fn) || (e.args || []).some(hasTryPropE);
    if (e.kind === 'Idx') return hasTryPropE(e.tgt) || hasTryPropE(e.idx);
    if (e.kind === 'Mem') return hasTryPropE(e.tgt);
    if (e.kind === 'List') return (e.els || []).some(hasTryPropE);
    if (e.kind === 'Map') return (e.ents || []).some(([, v]) => hasTryPropE(v));
    if (e.kind === 'Spread') return hasTryPropE(e.arg);
    if (e.kind === 'Match') return hasTryPropE(e.subject) || (e.arms || []).some((a) => (a.guard ? hasTryPropE(a.guard) : false) || (a.isBlock ? hasTryPropS(a.body || []) : hasTryPropE(a.body)));
    return false;
  };
  const hasTryPropS = (list) => {
    for (const st of list) {
      if (st.kind === 'Fn' || st.kind === 'Class') continue;
      if (st.kind === 'Let' || st.kind === 'DestructLet') { if (hasTryPropE(st.init)) return true; }
      else if (st.kind === 'Assign') { if (hasTryPropE(st.target) || hasTryPropE(st.val)) return true; }
      else if (st.kind === 'Return' || st.kind === 'Throw') { if (st.val && hasTryPropE(st.val)) return true; }
      else if (st.kind === 'Expr') { if (hasTryPropE(st.expr)) return true; }
      else if (st.kind === 'Print') { if ((st.args || []).some(hasTryPropE)) return true; }
      else if (st.kind === 'Defer') { if (hasTryPropS([st.body])) return true; }
      else if (st.kind === 'If' && ((st.branches || []).some((b) => hasTryPropE(b.test) || hasTryPropS(b.body)) || (st.elseBody && hasTryPropS(st.elseBody)))) return true;
      else if (st.kind === 'For' && (hasTryPropE(st.iter) || hasTryPropS(st.body))) return true;
      else if (st.kind === 'While' && (hasTryPropE(st.test) || hasTryPropS(st.body))) return true;
      else if (st.kind === 'Try' && (hasTryPropS(st.tryBody) || (st.catchBody && hasTryPropS(st.catchBody)) || (st.finallyBody && hasTryPropS(st.finallyBody)))) return true;
    }
    return false;
  };
  const emitDeferBlock = (list, l) => {
    const p = '  '.repeat(l);
    const wrapProp = l > 0 && hasTryPropS(list);
    const bl = wrapProp ? l + 1 : l;
    const bp = '  '.repeat(bl);
    let innerBlock;
    if (!hasDefer(list)) {
      innerBlock = transpile(list, bl, false, false);
    } else if (l === 0) {
      const fns = list.filter((st) => st.kind === 'Fn');
      const rest = list.filter((st) => st.kind !== 'Fn');
      const fnCode = fns.length ? transpile(fns, 0, false, false) + '\\n' : '';
      innerBlock = fnCode + 'var __defers = [];\\ntry {\\n' + transpile(rest, 1, false, true) + '\\n} finally {\\n  while (__defers.length > 0) __defers.pop()();\\n}';
    } else {
      innerBlock = bp + 'const __defers = [];\\n' + bp + 'try {\\n' + transpile(list, bl + 1, false, false) + '\\n' + bp + '} finally {\\n' + bp + '  while (__defers.length > 0) __defers.pop()();\\n' + bp + '}';
    }
    if (wrapProp) {
      return p + 'try {\\n' + innerBlock + '\\n' + p + '} catch (__propErr) {\\n' + bp + 'if (__propErr && __propErr.__kovrent_prop) return __propErr.value;\\n' + bp + 'throw __propErr;\\n' + p + '}';
    }
    return innerBlock;
  };
  if (topWrap && hasDefer(stmts)) return emitDeferBlock(stmts, lvl);
  return stmts.map((s) => {
    if (s.kind === 'Let') return pad + (topVar ? 'var' : s.isConst ? 'const' : 'let') + ' ' + s.name + ' = ' + emitE(s.init) + ';';
    if (s.kind === 'DestructLet') return pad + (topVar ? 'var' : s.isConst ? 'const' : 'let') + ' ' + emitPat(s.pattern) + ' = ' + emitE(s.init) + ';';
    if (s.kind === 'Defer') return pad + '__defers.push(() => { ' + transpile([s.body], 0, false, false).trim() + ' });';
    if (s.kind === 'Assign') return pad + emitE(s.target) + ' ' + s.op + ' ' + emitE(s.val) + ';';
    if (s.kind === 'Fn') return pad + 'function ' + s.name + '(' + emitPs(s.params) + ') {\\n' + emitDeferBlock(s.body, lvl + 1) + '\\n' + pad + '}';
    if (s.kind === 'Class') {
      const ms = s.methods.map((m) => '  ' + pad + (m.name === 'init' ? 'constructor' : m.name) + '(' + emitPs(m.params) + ') {\\n' + emitDeferBlock(m.body, lvl + 2) + '\\n  ' + pad + '}').join('\\n\\n');
      return topVar ? pad + 'var ' + s.name + ' = class ' + s.name + ' {\\n' + ms + '\\n' + pad + '};' : pad + 'class ' + s.name + ' {\\n' + ms + '\\n' + pad + '}';
    }
    if (s.kind === 'If') {
      const head = s.branches.map((b, idx) => (idx === 0 ? pad + 'if (' : pad + '} else if (') + emitE(b.test) + ') {\\n' + transpile(b.body, lvl + 1, false)).join('\\n');
      return head + (s.elseBody ? '\\n' + pad + '} else {\\n' + transpile(s.elseBody, lvl + 1, false) : '') + '\\n' + pad + '}';
    }
    if (s.kind === 'For') return pad + 'for (const ' + (s.pattern ? emitPat(s.pattern) : s.v) + ' of ' + emitE(s.iter) + ') {\\n' + transpile(s.body, lvl + 1, false) + '\\n' + pad + '}';
    if (s.kind === 'While') return pad + 'while (' + emitE(s.test) + ') {\\n' + transpile(s.body, lvl + 1, false) + '\\n' + pad + '}';
    if (s.kind === 'Return') return pad + 'return' + (s.val ? ' ' + emitE(s.val) : '') + ';';
    if (s.kind === 'Print') return pad + 'console.log(' + s.args.map(emitE).join(', ') + ');';
    if (s.kind === 'Break') return pad + 'break;';
    if (s.kind === 'Continue') return pad + 'continue;';
    if (s.kind === 'Throw') return pad + 'throw ' + emitE(s.val) + ';';
    if (s.kind === 'Try') {
      let out = pad + 'try {\\n' + transpile(s.tryBody, lvl + 1, false) + '\\n' + pad + '}';
      if (s.catchBody) {
        const errV = s.catchVar || '__kovrent_e';
        const guard = '  '.repeat(lvl + 1) + 'if (' + errV + ' && ' + errV + '.__kovrent_prop) throw ' + errV + ';\\n';
        out += ' catch (' + errV + ') {\\n' + guard + transpile(s.catchBody, lvl + 1, false) + '\\n' + pad + '}';
      }
      if (s.finallyBody) out += ' finally {\\n' + transpile(s.finallyBody, lvl + 1, false) + '\\n' + pad + '}';
      return out;
    }
    if (s.kind === 'Import') return pad + '// import ' + JSON.stringify(s.path);
    return pad + emitE(s.expr) + ';';
  }).join('\\n');
}

const loadedModules = new Set();
const loadingModules = new Set();

function parseAndRun(source, globalEnv = createRuntime(), baseDir = process.cwd()) {
  const stmts = parseProgram(source);
  const lookup = (env, name) => {
    for (let c = env; c; c = c.__parent) if (c.has(name)) return c.get(name);
    throw new Error(\`Unknown name "\${name}"\`);
  };
  const defVar = (env, name, val, isConst = false) => {
    env.set(name, val);
    if (isConst) {
      if (!env.__consts) env.__consts = new Set();
      env.__consts.add(name);
    } else if (env.__consts) {
      env.__consts.delete(name);
    }
  };
  const assign = (env, name, val) => {
    for (let c = env; c; c = c.__parent) {
      if (c.has(name)) {
        if (c.__consts && c.__consts.has(name)) throw new Error(\`Cannot reassign immutable const "\${name}".\`);
        c.set(name, val);
        return;
      }
    }
    throw new Error(\`Cannot assign undeclared "\${name}"\`);
  };
  const applyOp = (cur, op, rhs) => op === '+=' ? cur + rhs : op === '-=' ? cur - rhs : op === '*=' ? cur * rhs : op === '/=' ? cur / rhs : op === '**=' ? Math.pow(Number(cur), Number(rhs)) : op === '??=' ? (cur === null || cur === undefined ? rhs : cur) : rhs;
  const deferStacks = [[]];
  const bindPattern = (pat, val, targetEnv, isConst = false) => {
    if (pat.kind === 'ListPat') {
      if (!Array.isArray(val)) throw new Error(\`Cannot array-destructure value of type "\${typeof val}".\`);
      pat.names.forEach((n, i) => { if (n !== '_') defVar(targetEnv, n, i < val.length ? val[i] : null, isConst); });
      return;
    }
    if (!val || typeof val !== 'object' || Array.isArray(val)) throw new Error(\`Cannot map-destructure value of type "\${typeof val}".\`);
    pat.keys.forEach((k) => { if (k !== '_') defVar(targetEnv, k, Object.prototype.hasOwnProperty.call(val, k) ? val[k] : null, isConst); });
  };

  const makeFn = (params, body, env, selfObj, returnType, fnName = 'fn', requires = null, ensures = null) => (...args) => {
    const local = new Map(); local.__parent = env;
    if (selfObj) local.set('__this__', selfObj);
    params.forEach((p, idx) => {
      const pname = typeof p === 'string' ? p : p.name;
      const ptype = typeof p === 'string' ? null : p.typeAnn;
      const pdef = typeof p === 'string' ? null : p.defaultValue;
      const pRest = typeof p !== 'string' && Boolean(p.isRest);
      const val = pRest ? args.slice(idx) : (idx < args.length && args[idx] !== undefined) ? args[idx] : (pdef ? evalE(pdef, local) : null);
      checkType(val, ptype, \`parameter "\${pname}" of \${fnName}()\`);
      local.set(pname, val);
    });
    if (requires && !evalE(requires, local)) {
      throw new Error(\`Precondition (requires) failed for \${fnName}().\`);
    }
    const checkPost = (retVal) => {
      if (!ensures) return;
      const pe = new Map(); pe.__parent = local; pe.set('result', retVal);
      if (!evalE(ensures, pe)) throw new Error(\`Postcondition (ensures) failed for \${fnName}() with result \${JSON.stringify(retVal)}.\`);
    };
    const fnDefers = [];
    deferStacks.push(fnDefers);
    let retVal = null, hasRet = false, caughtErr = null, hasErr = false;
    try {
      for (const b of body) evalS(b, local);
    } catch (sig) {
      if (sig instanceof ReturnSig) { retVal = sig.value; hasRet = true; }
      else { caughtErr = sig; hasErr = true; }
    } finally {
      try { while (fnDefers.length > 0) fnDefers.pop()(); }
      finally { deferStacks.pop(); }
    }
    if (hasErr) throw caughtErr;
    if (hasRet) {
      checkType(retVal, returnType, \`return value of \${fnName}()\`);
      checkPost(retVal);
      return retVal;
    }
    if (returnType && returnType !== 'void' && returnType !== 'any' && returnType !== 'null') {
      checkType(null, returnType, \`return value of \${fnName}()\`);
    }
    checkPost(null);
    return null;
  };

  function evalS(s, env) {
    if (s.kind === 'Let') {
      const v = evalE(s.init, env);
      checkType(v, s.typeAnn, \`variable "\${s.name}"\`);
      defVar(env, s.name, v, Boolean(s.isConst));
      return v;
    }
    if (s.kind === 'DestructLet') {
      const v = evalE(s.init, env);
      bindPattern(s.pattern, v, env, Boolean(s.isConst));
      return v;
    }
    if (s.kind === 'Defer') {
      deferStacks[deferStacks.length - 1].push(() => { evalS(s.body, env); });
      return null;
    }
    if (s.kind === 'Assign') {
      if (s.target.kind === 'Id') {
        if (s.op === '??=') {
          const cur = lookup(env, s.target.name);
          if (cur !== null && cur !== undefined) return cur;
          const rhs = evalE(s.val, env);
          assign(env, s.target.name, rhs);
          return rhs;
        }
        const rhs = evalE(s.val, env);
        const next = s.op === '=' ? rhs : applyOp(lookup(env, s.target.name), s.op, rhs);
        assign(env, s.target.name, next);
        return next;
      }
      if (s.target.kind === 'Idx') {
        const t = evalE(s.target.tgt, env), k = evalE(s.target.idx, env);
        if (s.op === '??=' && t[k] !== null && t[k] !== undefined) return t[k];
        const rhs = evalE(s.val, env);
        t[k] = s.op === '=' ? rhs : applyOp(t[k], s.op, rhs);
        return t[k];
      }
      if (s.target.kind === 'Mem') {
        const t = evalE(s.target.tgt, env);
        if (s.op === '??=' && t[s.target.prop] !== null && t[s.target.prop] !== undefined) return t[s.target.prop];
        const rhs = evalE(s.val, env);
        t[s.target.prop] = s.op === '=' ? rhs : applyOp(t[s.target.prop], s.op, rhs);
        return t[s.target.prop];
      }
      return null;
    }
    if (s.kind === 'Fn') {
      const fn = makeFn(s.params, s.body, env, null, s.returnType, s.name, s.requires, s.ensures);
      try {
        const ps = (s.params || []).map((p) => (typeof p === 'string' ? p : p.name)).join(', ');
        fn.__kovrentJsSource = \`function (\${ps}) {\\n\${transpile(s.body, 1, false)}\\n}\`;
      } catch { /* non-transpilable closure */ }
      env.set(s.name, fn);
      return fn;
    }
    if (s.kind === 'Class') {
      const methodMap = new Map(s.methods.map((m) => [m.name, m]));
      const ctor = (...args) => {
        const inst = {};
        Object.defineProperty(inst, '__className', { value: s.name, enumerable: false });
        for (const [mn, m] of methodMap) {
          if (mn !== 'init') Object.defineProperty(inst, mn, { value: makeFn(m.params, m.body, env, inst, m.returnType, mn, m.requires, m.ensures), enumerable: false });
        }
        const init = methodMap.get('init');
        if (init) makeFn(init.params, init.body, env, inst, init.returnType, 'init')(...args);
        return inst;
      };
      env.set(s.name, ctor); return ctor;
    }
    if (s.kind === 'If') {
      for (const br of s.branches) if (evalE(br.test, env)) { for (const b of br.body) evalS(b, env); return null; }
      if (s.elseBody) for (const b of s.elseBody) evalS(b, env);
      return null;
    }
    if (s.kind === 'For') {
      const loopEnv = new Map(); loopEnv.__parent = env;
      for (const item of evalE(s.iter, env)) {
        if (s.pattern) bindPattern(s.pattern, item, loopEnv);
        else loopEnv.set(s.v, item);
        try { for (const b of s.body) evalS(b, loopEnv); } catch (sig) { if (sig instanceof BreakSig) break; if (sig instanceof ContSig) continue; throw sig; }
      }
      return null;
    }
    if (s.kind === 'While') {
      while (evalE(s.test, env)) {
        try { for (const b of s.body) evalS(b, env); } catch (sig) { if (sig instanceof BreakSig) break; if (sig instanceof ContSig) continue; throw sig; }
      }
      return null;
    }
    if (s.kind === 'Return') throw new ReturnSig(s.val ? evalE(s.val, env) : null);
    if (s.kind === 'Print') { console.log(...s.args.map((a) => evalE(a, env))); return null; }
    if (s.kind === 'Break') throw new BreakSig();
    if (s.kind === 'Continue') throw new ContSig();
    if (s.kind === 'Throw') throw new ThrowSig(evalE(s.val, env));
    if (s.kind === 'Try') {
      try {
        for (const b of s.tryBody) evalS(b, env);
      } catch (sig) {
        if (sig instanceof ReturnSig || sig instanceof BreakSig || sig instanceof ContSig) throw sig;
        if (!s.catchBody) throw sig;
        const ce = new Map(); ce.__parent = env;
        if (s.catchVar) ce.set(s.catchVar, sig instanceof ThrowSig ? sig.value : sig instanceof Error ? sig.message : String(sig));
        for (const b of s.catchBody) evalS(b, ce);
      } finally {
        if (s.finallyBody) for (const b of s.finallyBody) evalS(b, env);
      }
      return null;
    }
    if (s.kind === 'Import') {
      if (s.path.startsWith('npm:')) {
        const pkgName = s.path.slice(4);
        const SAFE_PKG = /^(@[a-z0-9._-]+\\/)?[a-z0-9._-]+$/;
        if (!SAFE_PKG.test(pkgName)) throw new Error(\`Invalid npm package name "\${pkgName}"\`);
        const req = createRequire(path.join(baseDir, 'package.json'));
        const loaded = req(pkgName);
        const alias = pkgName.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '_');
        env.set(alias, loaded);
        return loaded;
      }
      const target = s.path.endsWith('.' + CONFIG.extension) ? s.path : s.path + '.' + CONFIG.extension;
      const fullMod = path.resolve(baseDir, target);
      if (!fs.existsSync(fullMod)) throw new Error(\`Cannot find module "\${s.path}" (looked at \${fullMod})\`);
      if (loadedModules.has(fullMod)) return null;
      if (loadingModules.has(fullMod)) throw new Error(\`Circular import detected for "\${s.path}"\`);
      loadingModules.add(fullMod);
      try {
        parseAndRun(fs.readFileSync(fullMod, 'utf8'), env, path.dirname(fullMod));
        loadedModules.add(fullMod);
      } finally {
        loadingModules.delete(fullMod);
      }
      return null;
    }
    return evalE(s.expr, env);
  }

  function evalE(e, env) {
    if (e.kind === 'Lit') return e.v;
    if (e.kind === 'Str') {
      if (CONFIG.stringInterpolation && e.v.includes('{')) {
        return e.v.replace(/\\{([^}]+)\\}/g, (m, inner) => {
          try {
            const stmts = parseProgram(inner);
            if (stmts.length === 1 && stmts[0].kind === 'Expr') return String(parseAndRun(inner, env));
          } catch { /* keep literal braces (e.g. JSON strings) */ }
          return m;
        });
      }
      return e.v;
    }
    if (e.kind === 'This') return lookup(env, '__this__');
    if (e.kind === 'Id') return lookup(env, e.name);
    if (e.kind === 'FnExpr') {
      const fn = makeFn(e.params, e.body, env);
      try {
        const ps = (e.params || []).map((p) => (typeof p === 'string' ? p : p.name)).join(', ');
        fn.__kovrentJsSource = \`function (\${ps}) {\\n\${transpile(e.body, 1)}\\n}\`;
      } catch { /* non-transpilable closure */ }
      return fn;
    }
    if (e.kind === 'List') {
      const out = [];
      for (const x of e.els) {
        if (x && x.kind === 'Spread') {
          const v = evalE(x.arg, env);
          if (!Array.isArray(v)) throw new Error('Spread element (...) requires a list.');
          out.push(...v);
        } else out.push(evalE(x, env));
      }
      return out;
    }
    if (e.kind === 'Map') {
      const obj = {};
      for (const [k, v, sp] of e.ents) {
        if (sp) {
          const mv = evalE(v, env);
          if (mv && typeof mv === 'object' && !Array.isArray(mv)) Object.assign(obj, mv);
          else if (mv !== null && mv !== undefined) throw new Error('Spread property (...) requires a map.');
        } else obj[k] = evalE(v, env);
      }
      return obj;
    }
    if (e.kind === 'Spread') throw new Error('Spread syntax (...) can only be used inside lists, maps, or calls.');
    if (e.kind === 'Un') return e.op === '-' ? -evalE(e.x, env) : !evalE(e.x, env);
    if (e.kind === 'Ternary') return evalE(e.test, env) ? evalE(e.consequent, env) : evalE(e.alternate, env);
    if (e.kind === 'TryProp') {
      const val = evalE(e.operand, env);
      if (val && typeof val === 'object') {
        if (val.__tag === 'Ok' || val.__tag === 'Some') return val.value;
        if (val.__tag === 'Err' || val.__tag === 'None') throw new ReturnSig(val);
      }
      throw new Error('The "?" operator requires a Result (ok/err) or Option (some/none) value.');
    }
    if (e.kind === 'Pipe') {
      const val = evalE(e.l, env);
      if (e.r.kind === 'Call') return evalE(e.r.fn, env)(val, ...e.r.args.map((a) => evalE(a, env)));
      return evalE(e.r, env)(val);
    }
    if (e.kind === 'Bin') {
      if (e.op === 'and') return evalE(e.l, env) && evalE(e.r, env);
      if (e.op === 'or') return evalE(e.l, env) || evalE(e.r, env);
      if (e.op === '??') { const lv = evalE(e.l, env); return lv === null || lv === undefined ? evalE(e.r, env) : lv; }
      if (e.op === '..' || e.op === '..=') {
        const lo = Math.trunc(Number(evalE(e.l, env))), hi = Math.trunc(Number(evalE(e.r, env))), inc = e.op === '..=';
        const out = [];
        if (lo <= hi) { for (let x = lo; inc ? x <= hi : x < hi; x++) out.push(x); }
        else { for (let x = lo; inc ? x >= hi : x > hi; x--) out.push(x); }
        return out;
      }
      const l = evalE(e.l, env), r = evalE(e.r, env);
      if (e.op === '**') return Math.pow(l, r);
      return { '+': l + r, '-': l - r, '*': l * r, '/': l / r, '%': l % r, '==': l === r, '!=': l !== r, '<': l < r, '<=': l <= r, '>': l > r, '>=': l >= r }[e.op];
    }
    if (e.kind === 'Call') {
      const args = [];
      for (const a of e.args) {
        if (a && a.kind === 'Spread') {
          const v = evalE(a.arg, env);
          if (!Array.isArray(v)) throw new Error('Spread argument (...) requires a list.');
          args.push(...v);
        } else args.push(evalE(a, env));
      }
      return evalE(e.fn, env)(...args);
    }
    if (e.kind === 'Idx') { const t = evalE(e.tgt, env); if (e.optional && (t === null || t === undefined)) return null; const v = t[evalE(e.idx, env)]; return e.optional && v === undefined ? null : v; }
    if (e.kind === 'Mem') {
      const t = evalE(e.tgt, env);
      if (e.optional && (t === null || t === undefined)) return null;
      if (typeof t === 'string') {
        if (e.prop === 'upper') return () => t.toUpperCase();
        if (e.prop === 'lower') return () => t.toLowerCase();
        if (e.prop === 'trim') return () => t.trim();
        if (e.prop === 'split') return (sep = ' ') => t.split(sep);
      }
      if (Array.isArray(t) && e.prop === 'push') return (v) => { t.push(v); return t; };
      if (Array.isArray(t) && e.prop === 'pop') return () => t.pop() ?? null;
      if (Array.isArray(t) && e.prop === 'join') return (sep = ', ') => t.join(sep);
      if (t === null || t === undefined) return null;
      return t[e.prop];
    }
    if (e.kind === 'Match') {
      const subj = evalE(e.subject, env);
      const matchP = (pat, val) => {
        if (pat.kind === 'Wild') return {};
        if (pat.kind === 'Lit') return val === pat.value ? {} : null;
        if (pat.kind === 'Range') return (typeof val === 'number' && val >= pat.start && (pat.inclusive ? val <= pat.end : val < pat.end)) ? {} : null;
        if (pat.kind === 'Or') { for (const sub of pat.patterns) { const m = matchP(sub, val); if (m) return m; } return null; }
        if (pat.kind === 'Tag') {
          if (val && typeof val === 'object' && val.__tag === pat.tag) {
            const b = {};
            if (pat.binding) b[pat.binding] = pat.tag === 'Err' ? val.error : val.value;
            return b;
          }
          return null;
        }
        return { [pat.name]: val };
      };
      for (const arm of e.arms) {
        const binds = matchP(arm.pattern, subj);
        if (!binds) continue;
        const armEnv = new Map(); armEnv.__parent = env;
        for (const [k, v] of Object.entries(binds)) defVar(armEnv, k, v, true);
        if (arm.guard && !evalE(arm.guard, armEnv)) continue;
        if (arm.isBlock) {
          let last = null;
          for (const st of arm.body) last = evalS(st, armEnv);
          return last;
        }
        return evalE(arm.body, armEnv);
      }
      throw new Error(\`Non-exhaustive match: no arm matched value \${JSON.stringify(subj)}.\`);
    }
    return null;
  }

  let last = null;
  try {
    for (const s of stmts) last = evalS(s, globalEnv);
  } catch (err) {
    if (err instanceof ReturnSig) throw new Error('The "?" operator can only be used inside a function.');
    throw err;
  } finally {
    while (deferStacks[0].length > 0) deferStacks[0].pop()();
  }
  return last;
}

// --- Built-in Zero-Dependency Language Server Protocol (LSP) over stdio ---
function startLspServer() {
  const docs = new Map();
  const send = (msg) => {
    const body = Buffer.from(JSON.stringify(msg), 'utf8');
    process.stdout.write(\`Content-Length: \${body.length}\\r\\n\\r\\n\`);
    process.stdout.write(body);
  };
  const extractSyms = (text) => {
    const syms = [];
    const lines = text.split(/\\r?\\n/);
    const fnRe = new RegExp('^\\\\s*' + CONFIG.keywords.fn + '\\\\s+([a-zA-Z_][a-zA-Z0-9_]*)');
    const clsRe = new RegExp('^\\\\s*' + CONFIG.keywords.class + '\\\\s+([a-zA-Z_][a-zA-Z0-9_]*)');
    const letRe = new RegExp('^\\\\s*' + CONFIG.keywords.let + '\\\\s+([a-zA-Z_][a-zA-Z0-9_]*)');
    lines.forEach((line, idx) => {
      let m = line.match(fnRe);
      if (m) { syms.push({ name: m[1], kind: 12, line: idx }); return; }
      m = line.match(clsRe);
      if (m) { syms.push({ name: m[1], kind: 5, line: idx }); return; }
      m = line.match(letRe);
      if (m) { syms.push({ name: m[1], kind: 13, line: idx }); }
    });
    return syms;
  };
  const publishDiag = (uri, text) => {
    const diagnostics = [];
    try {
      parseProgram(text);
    } catch (err) {
      const msg = err?.message || String(err);
      const lm = msg.match(/Line (\\d+)/i) || msg.match(/at (\\d+):/);
      const ln = lm ? Math.max(0, Number(lm[1]) - 1) : 0;
      diagnostics.push({
        range: { start: { line: ln, character: 0 }, end: { line: ln, character: 80 } },
        severity: 1,
        source: CONFIG.name,
        message: msg,
      });
    }
    send({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: { uri, diagnostics } });
  };
  const wordAt = (text, pos) => {
    const line = (text.split(/\\r?\\n/)[pos.line] || '');
    let s = pos.character, e = pos.character;
    while (s > 0 && /[a-zA-Z0-9_]/.test(line[s - 1])) s--;
    while (e < line.length && /[a-zA-Z0-9_]/.test(line[e])) e++;
    return line.slice(s, e);
  };
  const handle = (msg) => {
    const { id, method, params } = msg;
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          capabilities: {
            textDocumentSync: 1,
            completionProvider: { triggerCharacters: ['.'] },
            hoverProvider: true,
            documentSymbolProvider: true,
          },
          serverInfo: { name: CONFIG.name + ' Language Server', version: CONFIG.version },
        },
      });
    } else if (method === 'textDocument/didOpen') {
      docs.set(params.textDocument.uri, params.textDocument.text);
      publishDiag(params.textDocument.uri, params.textDocument.text);
    } else if (method === 'textDocument/didChange') {
      const txt = params.contentChanges?.[0]?.text ?? '';
      docs.set(params.textDocument.uri, txt);
      publishDiag(params.textDocument.uri, txt);
    } else if (method === 'textDocument/completion') {
      const txt = docs.get(params.textDocument.uri) || '';
      const items = [
        ...Object.values(CONFIG.keywords).filter(Boolean).map((kw) => ({ label: kw, kind: 14, detail: 'keyword' })),
        ...STDLIB_DOCS.map((d) => ({ label: d.name, kind: 3, detail: d.sig, documentation: d.desc })),
        ...extractSyms(txt).map((s) => ({ label: s.name, kind: s.kind === 12 ? 3 : s.kind === 5 ? 7 : 6, detail: 'symbol' })),
      ];
      send({ jsonrpc: '2.0', id, result: items });
    } else if (method === 'textDocument/hover') {
      const txt = docs.get(params.textDocument.uri) || '';
      const w = wordAt(txt, params.position);
      const doc = STDLIB_DOCS.find((d) => d.name === w);
      send({
        jsonrpc: '2.0',
        id,
        result: doc ? { contents: { kind: 'markdown', value: \`**\\\`\${doc.sig}\\\`**\\n\\n\${doc.desc}\` } } : null,
      });
    } else if (method === 'textDocument/documentSymbol') {
      const txt = docs.get(params.textDocument.uri) || '';
      const syms = extractSyms(txt).map((s) => ({
        name: s.name,
        kind: s.kind,
        location: { uri: params.textDocument.uri, range: { start: { line: s.line, character: 0 }, end: { line: s.line, character: s.name.length } } },
      }));
      send({ jsonrpc: '2.0', id, result: syms });
    } else if (method === 'shutdown') {
      send({ jsonrpc: '2.0', id, result: null });
    } else if (method === 'exit') {
      process.exit(0);
    }
  };
  let buf = Buffer.alloc(0);
  process.stdin.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (true) {
      const idx = buf.indexOf('\\r\\n\\r\\n');
      if (idx === -1) break;
      const hdr = buf.slice(0, idx).toString('ascii');
      const m = hdr.match(/Content-Length:\\s*(\\d+)/i);
      if (!m) break;
      const len = Number(m[1]);
      if (buf.length < idx + 4 + len) break;
      const body = buf.slice(idx + 4, idx + 4 + len).toString('utf8');
      buf = buf.slice(idx + 4 + len);
      try { handle(JSON.parse(body)); } catch {}
    }
  });
}

// --- Static Effect Analyzer (Blood-inspired capability tracking) ---
function analyzeEffectsCli(stmts) {
  const EFF_MAP = {
    print: 'io', input: 'io', read_line: 'io',
    read_file: 'fs', write_file: 'fs', append_file: 'fs', file_exists: 'fs', list_dir: 'fs',
    http_get: 'net', http_post: 'net', parallel_get: 'net', serve_http: 'net',
    db_open: 'db', db_set: 'db', db_get: 'db', db_del: 'db', db_keys: 'db', db_all: 'db',
    time: 'time', date_iso: 'time', now: 'time', sleep: 'time', clock: 'time',
    random: 'rand', rand_int: 'rand', uuid: 'rand', prop_test: 'rand',
    use_npm: 'io', dbg: 'io',
  };
  EFF_MAP[CONFIG.keywords.print] = 'io';
  const ORDER = ['io', 'fs', 'net', 'db', 'time', 'rand'];
  const fnDefs = [];
  const fnEffs = new Map();
  const fnCalls = new Map();
  const scanE = (e, effs, calls) => {
    if (!e || typeof e !== 'object') return;
    if (e.kind === 'Call') {
      if (e.fn?.kind === 'Id') {
        if (EFF_MAP[e.fn.name]) effs.add(EFF_MAP[e.fn.name]);
        else calls.add(e.fn.name);
      } else scanE(e.fn, effs, calls);
      (e.args || []).forEach((a) => scanE(a, effs, calls));
    } else if (e.kind === 'Bin') { scanE(e.l, effs, calls); scanE(e.r, effs, calls); }
    else if (e.kind === 'Un') scanE(e.x, effs, calls);
    else if (e.kind === 'Idx') { scanE(e.tgt, effs, calls); scanE(e.idx, effs, calls); }
    else if (e.kind === 'Mem') scanE(e.tgt, effs, calls);
    else if (e.kind === 'Ternary') { scanE(e.test, effs, calls); scanE(e.consequent, effs, calls); scanE(e.alternate, effs, calls); }
    else if (e.kind === 'TryProp') scanE(e.operand, effs, calls);
    else if (e.kind === 'Pipe') { scanE(e.l, effs, calls); scanE(e.r, effs, calls); }
    else if (e.kind === 'List') (e.els || []).forEach((x) => scanE(x, effs, calls));
    else if (e.kind === 'Map') (e.ents || []).forEach(([, v]) => scanE(v, effs, calls));
    else if (e.kind === 'Spread') scanE(e.arg, effs, calls);
    else if (e.kind === 'Match') {
      scanE(e.subject, effs, calls);
      (e.arms || []).forEach((arm) => {
        if (arm.guard) scanE(arm.guard, effs, calls);
        if (arm.isBlock) (arm.body || []).forEach((s) => scanS(s, effs, calls));
        else scanE(arm.body, effs, calls);
      });
    }
    else if (e.kind === 'FnExpr') {
      (e.params || []).forEach((p) => { if (p && p.defaultValue) scanE(p.defaultValue, effs, calls); });
      (e.body || []).forEach((s) => scanS(s, effs, calls));
    }
  };
  const scanS = (s, effs, calls) => {
    if (!s || typeof s !== 'object') return;
    if (s.kind === 'Print') { effs.add('io'); (s.args || []).forEach((a) => scanE(a, effs, calls)); }
    else if (s.kind === 'Let' || s.kind === 'DestructLet') scanE(s.init, effs, calls);
    else if (s.kind === 'Defer') scanS(s.body, effs, calls);
    else if (s.kind === 'Assign') { scanE(s.target, effs, calls); scanE(s.val, effs, calls); }
    else if (s.kind === 'Return' && s.val) scanE(s.val, effs, calls);
    else if (s.kind === 'Throw') scanE(s.val, effs, calls);
    else if (s.kind === 'If') {
      (s.branches || []).forEach((b) => { scanE(b.test, effs, calls); (b.body || []).forEach((st) => scanS(st, effs, calls)); });
      (s.elseBody || []).forEach((st) => scanS(st, effs, calls));
    } else if (s.kind === 'For') { scanE(s.iter, effs, calls); (s.body || []).forEach((st) => scanS(st, effs, calls)); }
    else if (s.kind === 'While') { scanE(s.test, effs, calls); (s.body || []).forEach((st) => scanS(st, effs, calls)); }
    else if (s.kind === 'Try') {
      (s.tryBody || []).forEach((st) => scanS(st, effs, calls));
      (s.catchBody || []).forEach((st) => scanS(st, effs, calls));
      (s.finallyBody || []).forEach((st) => scanS(st, effs, calls));
    } else if (s.kind === 'Fn') fnDefs.push({ name: s.name, params: s.params || [], returnType: s.returnType || null, declaredEffects: s.declaredEffects === undefined ? null : s.declaredEffects, requires: s.requires || null, ensures: s.ensures || null, body: s.body || [] });
    else if (s.kind === 'Class') (s.methods || []).forEach((m) => fnDefs.push({ name: s.name + '.' + m.name, params: m.params || [], returnType: m.returnType || null, declaredEffects: m.declaredEffects === undefined ? null : m.declaredEffects, requires: m.requires || null, ensures: m.ensures || null, body: m.body || [] }));
    else if (s.expr) scanE(s.expr, effs, calls);
  };
  const progEffs = new Set(), progCalls = new Set();
  stmts.forEach((st) => scanS(st, progEffs, progCalls));
  for (const fn of fnDefs) {
    const fe = new Set(), fc = new Set();
    (fn.params || []).forEach((p) => { if (p && p.defaultValue) scanE(p.defaultValue, fe, fc); });
    fn.body.forEach((st) => scanS(st, fe, fc));
    fnEffs.set(fn.name, fe); fnCalls.set(fn.name, fc);
  }
  let changed = true, guard = 0;
  while (changed && guard++ < 20) {
    changed = false;
    for (const [n, calls] of fnCalls.entries()) {
      const effs = fnEffs.get(n);
      for (const c of calls) {
        const ce = fnEffs.get(c);
        if (!ce) continue;
        for (const k of ce) if (!effs.has(k)) { effs.add(k); changed = true; }
      }
    }
  }
  for (const c of progCalls) {
    const ce = fnEffs.get(c);
    if (ce) for (const k of ce) progEffs.add(k);
  }
  const fnv1a = (str) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  const known = new Set(fnDefs.map((f) => f.name));
  const ownH = new Map(fnDefs.map((f) => [f.name, fnv1a(JSON.stringify({ params: f.params, returnType: f.returnType, declaredEffects: f.declaredEffects, requires: f.requires, ensures: f.ensures, body: f.body }))]));
  const defHash = (name, seen = new Set()) => {
    const base = ownH.get(name) || '00000000';
    if (seen.has(name)) return base;
    seen.add(name);
    const deps = Array.from(fnCalls.get(name) || []).filter((d) => known.has(d) && d !== name).sort();
    if (deps.length === 0) return base;
    return fnv1a(base + '|' + deps.map((d) => d + ':' + defHash(d, seen)).join(','));
  };
  const sortEff = (s) => ORDER.filter((k) => s.has(k));
  return {
    program: sortEff(progEffs),
    functions: fnDefs.map((fn) => {
      const e = sortEff(fnEffs.get(fn.name) || new Set());
      const declared = fn.declaredEffects;
      const violations = declared === null ? [] : e.filter((k) => !declared.includes(k));
      const deps = Array.from(fnCalls.get(fn.name) || []).filter((d) => known.has(d) && d !== fn.name).sort();
      return { name: fn.name, effects: e, pure: e.length === 0, declared, violations, hash: defHash(fn.name), deps };
    }),
  };
}

// --- Built-in Package Manager (${cli}.json) ---
const SAFE_PKG_SPEC = /^(@[a-z0-9._-]+\\/)?[a-z0-9._-]+(@[a-z0-9._^~-]+)?$/;
const manifestPath = path.resolve(process.cwd(), '${cli}.json');
function readManifest() {
  if (!fs.existsSync(manifestPath)) throw new Error('No ${cli}.json found. Run "${cli} init" first.');
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
}

const args = process.argv.slice(2);
if (args[0] === '--version' || args[0] === '-v') {
  console.log(\`\${CONFIG.name} \${CONFIG.version}\`);
} else if (args[0] === 'lsp') {
  startLspServer();
} else if (args[0] === 'init') {
  const pkg = {
    name: path.basename(process.cwd()).toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'my-app',
    version: '0.1.0',
    main: 'main.${ext}',
    dependencies: {},
  };
  if (!fs.existsSync(manifestPath)) fs.writeFileSync(manifestPath, JSON.stringify(pkg, null, 2), 'utf8');
  const mainPath = path.resolve(process.cwd(), 'main.${ext}');
  if (!fs.existsSync(mainPath)) fs.writeFileSync(mainPath, \`${config.keywords.print}("Hello from \${pkg.name}!")\\n\`, 'utf8');
  console.log(\`Initialized \${pkg.name} (${cli}.json + main.${ext}).\`);
} else if (args[0] === 'add') {
  const spec = args[1];
  if (!spec || !SAFE_PKG_SPEC.test(spec)) {
    console.error('Usage: ${cli} add <package-name[@version]>');
    process.exit(1);
  }
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { name: path.basename(process.cwd()), version: '0.1.0', main: 'main.${ext}', dependencies: {} };
  execFileSync('npm', ['install', '--no-audit', '--no-fund', spec], { stdio: 'inherit', cwd: process.cwd() });
  manifest.dependencies = manifest.dependencies || {};
  manifest.dependencies[spec.replace(/(?!^)@.+$/, '')] = spec.includes('@') && !spec.startsWith('@') ? spec.split('@')[1] : 'latest';
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(\`Added \${spec} to ${cli}.json. Import it with: import "npm:\${spec.replace(/(?!^)@.+$/, '')}"\`);
} else if (args[0] === 'install') {
  const manifest = readManifest();
  const deps = Object.entries(manifest.dependencies || {});
  if (deps.length === 0) { console.log('No dependencies to install.'); }
  else {
    const specs = deps.map(([name, ver]) => {
      const s = ver && ver !== 'latest' ? name + '@' + ver : name;
      if (!SAFE_PKG_SPEC.test(s)) throw new Error('Invalid dependency spec: ' + s);
      return s;
    });
    execFileSync('npm', ['install', '--no-audit', '--no-fund', ...specs], { stdio: 'inherit', cwd: process.cwd() });
    console.log(\`Installed \${specs.length} dependency(ies).\`);
  }
} else if (args[0] === 'list') {
  const manifest = readManifest();
  const deps = Object.entries(manifest.dependencies || {});
  if (deps.length === 0) console.log('No dependencies installed.');
  else deps.forEach(([k, v]) => console.log(\`\${k}@\${v}\`));
} else if (args[0] === 'test') {
  const targets = args[1]
    ? [path.resolve(process.cwd(), args[1])]
    : fs.readdirSync(process.cwd())
        .filter((f) => (f.endsWith('_test.${ext}') || f.startsWith('test_')) && f.endsWith('.${ext}'))
        .map((f) => path.resolve(process.cwd(), f));
  if (targets.length === 0) { console.log('No test files (*_test.${ext} or test_*.${ext}) found.'); process.exit(0); }
  let totalPass = 0, totalFail = 0;
  for (const fp of targets) {
    console.log('\\nRunning ' + path.basename(fp) + '...');
    const runtime = createRuntime();
    try {
      parseAndRun(fs.readFileSync(fp, 'utf8'), runtime, path.dirname(fp));
      const s = runtime.__getTestStats();
      totalPass += s.passed; totalFail += s.failed;
    } catch (err) {
      totalFail++;
      console.error('FAIL: ' + (err?.message || String(err)));
    }
  }
  console.log(\`\\nSummary: \${totalPass} passed, \${totalFail} failed\`);
  if (totalFail > 0) process.exit(1);
} else if (args[0] === '--bench') {
  if (!args[1]) { console.error('Usage: ${cli} --bench <file.${ext}>'); process.exit(1); }
  const fullPath = path.resolve(process.cwd(), args[1]);
  const src = fs.readFileSync(fullPath, 'utf8');
  const origLog = console.log;
  let interpMs = 0;
  let jsMs = 0;
  console.log = () => {};
  try {
    const t0 = performance.now();
    parseAndRun(src, createRuntime(), path.dirname(fullPath));
    interpMs = performance.now() - t0;
    const compiledJs = transpile(parseProgram(src));
    const rt = createRuntime();
    const jsReserved = new Set(['break','case','catch','class','const','continue','debugger','default','delete','do','else','enum','export','extends','false','finally','for','function','if','import','in','instanceof','let','new','null','return','super','switch','this','throw','true','try','typeof','var','void','while','with','yield']);
    const keys = Array.from(rt.keys()).filter((k) => /^[a-zA-Z_]\\w*$/.test(k) && !jsReserved.has(k));
    const vals = keys.map((k) => rt.get(k));
    const jsRunner = new Function('env', ...keys, compiledJs);
    const t1 = performance.now();
    jsRunner(rt, ...vals);
    jsMs = performance.now() - t1;
  } finally {
    console.log = origLog;
  }
  console.log(\`Interpreted: \${interpMs.toFixed(2)} ms | Compiled JS (V8): \${jsMs.toFixed(2)} ms | Speedup: \${(interpMs / Math.max(0.001, jsMs)).toFixed(1)}x\`);
} else if (args[0] === '--effects') {
  if (!args[1]) { console.error('Usage: ${cli} --effects <file.${ext}>'); process.exit(1); }
  const fullPath = path.resolve(process.cwd(), args[1]);
  const stmts = parseProgram(fs.readFileSync(fullPath, 'utf8'));
  const report = analyzeEffectsCli(stmts);
  console.log(\`Program effects: \${report.program.length ? report.program.join(', ') : 'pure'}\`);
  for (const fn of report.functions) {
    const decl = fn.declared === null ? '' : \` [needs \${fn.declared.length ? fn.declared.join(', ') : 'pure'}]\`;
    const viol = fn.violations && fn.violations.length ? \`  VIOLATION: undeclared \${fn.violations.join(', ')}\` : '';
    console.log(\`  \${fn.name}() #\${fn.hash} -> \${fn.pure ? 'pure' : fn.effects.join(', ')}\${decl}\${viol}\`);
  }
  if (report.functions.some((f) => f.violations && f.violations.length)) process.exit(1);
} else if (args[0] === '--check') {
  const jsonMode = args.includes('--json');
  const fileArg = args.slice(1).find((a) => !a.startsWith('-'));
  if (!fileArg) { console.error('Usage: ${cli} --check [--json] <file.${ext}>'); process.exit(1); }
  const fullPath = path.resolve(process.cwd(), fileArg);
  try {
    const stmts = parseProgram(fs.readFileSync(fullPath, 'utf8'));
    const effects = analyzeEffectsCli(stmts);
    const badFn = effects.functions.find((f) => f.violations && f.violations.length);
    if (badFn) {
      const declLabel = badFn.declared && badFn.declared.length ? 'needs ' + badFn.declared.join(', ') : 'needs pure';
      const msg = \`Effect contract violation in \${badFn.name}(): declared "\${declLabel}", but uses undeclared effect(s): \${badFn.violations.join(', ')}.\`;
      if (jsonMode) console.log(JSON.stringify({ ok: false, file: fileArg, error: { phase: 'effect', line: 1, message: msg }, effects }, null, 2));
      else console.error(msg);
      process.exit(1);
    }
    if (jsonMode) console.log(JSON.stringify({ ok: true, file: fileArg, error: null, effects }, null, 2));
    else console.log(\`OK: \${fileArg} parsed cleanly. (effects: \${effects.program.length ? effects.program.join(', ') : 'pure'})\`);
  } catch (err) {
    const msg = err?.message || String(err);
    const lm = msg.match(/Line (\\d+)/i);
    if (jsonMode) {
      console.log(JSON.stringify({ ok: false, file: fileArg, error: { phase: 'parse', line: lm ? Number(lm[1]) : 1, message: msg }, effects: null }, null, 2));
    } else {
      console.error(msg);
    }
    process.exit(1);
  }
} else if (args[0] === '--record') {
  const outArg = args[1], fileArg = args[2];
  if (!outArg || !fileArg) { console.error('Usage: ${cli} --record <out.replay.json> <file.${ext}>'); process.exit(1); }
  const fullPath = path.resolve(process.cwd(), fileArg);
  const rt = createRuntime();
  let ok = true, errMsg = null;
  try {
    parseAndRun(fs.readFileSync(fullPath, 'utf8'), rt, path.dirname(fullPath));
  } catch (err) {
    ok = false;
    errMsg = err instanceof ThrowSig ? String(err.value) : (err?.message || String(err));
    console.error(errMsg);
  }
  const capsule = rt.__getReplayCapsule(ok, errMsg);
  fs.writeFileSync(path.resolve(process.cwd(), outArg), JSON.stringify(capsule, null, 2), 'utf8');
  console.log(\`Recorded \${capsule.effects.length} capability event(s) to \${outArg}\`);
  if (!ok) process.exit(1);
} else if (args[0] === '--replay') {
  const repArg = args[1], fileArg = args[2];
  if (!repArg || !fileArg) { console.error('Usage: ${cli} --replay <capsule.replay.json> <file.${ext}>'); process.exit(1); }
  const capsule = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), repArg), 'utf8'));
  const fullPath = path.resolve(process.cwd(), fileArg);
  const rt = createRuntime();
  rt.__setReplay(capsule);
  try {
    parseAndRun(fs.readFileSync(fullPath, 'utf8'), rt, path.dirname(fullPath));
  } catch (err) {
    console.error(err instanceof ThrowSig ? String(err.value) : (err?.message || String(err)));
    process.exit(1);
  }
} else if (args[0] === '--wasm') {
  const fileArg = args[1];
  const oIdx = args.indexOf('-o');
  const outArg = oIdx > -1 && args[oIdx + 1] ? args[oIdx + 1] : (fileArg ? fileArg.replace(/\\.[^.]+$/, '') + '.wasm' : 'out.wasm');
  if (!fileArg) { console.error('Usage: ${cli} --wasm <file.${ext}> [-o out.wasm]'); process.exit(1); }
  const { compileCliAstToWasm } = await import('./wasm-compiler.mjs');
  const stmts = parseProgram(fs.readFileSync(path.resolve(process.cwd(), fileArg), 'utf8'));
  const res = compileCliAstToWasm(stmts);
  fs.writeFileSync(path.resolve(process.cwd(), outArg), res.bytes);
  console.log(\`Compiled \${outArg} (\${res.bytes.length} bytes) — exports: \${res.exports.join(', ')}\`);
} else if (args[0] === '--run-wasm') {
  const wasmArg = args[1], fnName = args[2], numArgs = args.slice(3).map(Number);
  if (!wasmArg) { console.error('Usage: ${cli} --run-wasm <file.wasm> [fn] [args...]'); process.exit(1); }
  const bytes = fs.readFileSync(path.resolve(process.cwd(), wasmArg));
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const exports = instance.exports;
  const target = fnName || Object.keys(exports).find((k) => typeof exports[k] === 'function');
  if (!target || typeof exports[target] !== 'function') { console.error('No exported function found in WASM module.'); process.exit(1); }
  console.log(exports[target](...numArgs));
} else if (args[0] === '--compile' || args[0] === '-c') {
  if (!args[1]) { console.error('Usage: ${cli} --compile <file.${ext}>'); process.exit(1); }
  const src = fs.readFileSync(path.resolve(process.cwd(), args[1]), 'utf8');
  console.log(\`// Compiled from \${CONFIG.name} v\${CONFIG.version}\\n\` + transpile(parseProgram(src)));
} else if (args[0] === 'build' || args[0] === '--build') {
  const fileArg = args[1];
  const oIdx = args.indexOf('-o');
  const outArg = oIdx > -1 && args[oIdx + 1] ? args[oIdx + 1] : (fileArg ? fileArg.replace(/\\.[^.]+$/, '') + '.mjs' : 'bundle.mjs');
  if (!fileArg) { console.error('Usage: ${cli} build <file.${ext}> [-o out.mjs]'); process.exit(1); }
  const visited = new Set();
  const chunks = [];
  const bundleFile = (fp) => {
    const abs = path.resolve(fp);
    if (visited.has(abs)) return;
    visited.add(abs);
    const stmts = parseProgram(fs.readFileSync(abs, 'utf8'));
    const dir = path.dirname(abs);
    for (const s of stmts) {
      if (s.kind === 'Import' && !s.path.startsWith('npm:')) {
        const target = s.path.endsWith('.' + CONFIG.extension) ? s.path : s.path + '.' + CONFIG.extension;
        bundleFile(path.resolve(dir, target));
      }
    }
    chunks.push(\`// --- module: \${path.basename(abs)} ---\\n\` + transpile(stmts));
  };
  bundleFile(path.resolve(process.cwd(), fileArg));
  const prelude = \`#!/usr/bin/env node
// Bundled by \${CONFIG.name} v\${CONFIG.version} (standalone single-file ES2022 executable)
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { MessageChannel, receiveMessageOnPort, Worker } from 'node:worker_threads';
${CRYPTO_JS_SOURCE.replace(/\n/g, '\n')}
${BACKEND_JS_SOURCE.replace(/\n/g, '\n')}
const print = (...a) => { console.log(...a); return null; };
const len = (v) => Array.isArray(v) || typeof v === 'string' ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0);
const range = (a, b, step = 1) => { const start = b === undefined ? 0 : a, end = b === undefined ? a : b, out = []; for (let i = start; step > 0 ? i < end : i > end; i += step) out.push(i); return out; };
const str = (v) => String(v);
const num = (v) => Number(v);
const int = (v) => Math.trunc(Number(v));
const float = (v) => Number(v);
const type = (v) => v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v === 'object' ? 'map' : typeof v === 'function' ? 'fn' : typeof v;
const abs = Math.abs, min = (...a) => Math.min(...(Array.isArray(a[0]) ? a[0] : a)), max = (...a) => Math.max(...(Array.isArray(a[0]) ? a[0] : a));
const floor = Math.floor, ceil = Math.ceil, sqrt = Math.sqrt, pow = Math.pow;
const round = (n, d = 0) => { const p = 10 ** d; return Math.round(n * p) / p; };
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const avg = (xs) => xs.length ? sum(xs) / xs.length : 0;
const upper = (s) => String(s).toUpperCase(), lower = (s) => String(s).toLowerCase(), trim = (s) => String(s).trim();
const split = (s, sep) => String(s).split(sep), join = (xs, sep) => xs.join(sep), replace = (s, t, r) => String(s).split(t).join(r);
const starts_with = (s, p) => String(s).startsWith(p), ends_with = (s, p) => String(s).endsWith(p);
const contains = (c, x) => Array.isArray(c) || typeof c === 'string' ? c.includes(x) : Boolean(c && typeof c === 'object' && Object.prototype.hasOwnProperty.call(c, String(x)));
const pad_start = (s, w, f = ' ') => String(s).padStart(w, f || ' '), pad_end = (s, w, f = ' ') => String(s).padEnd(w, f || ' ');
const slice = (v, a, b) => v.slice(a, b), keys = (m) => Object.keys(m), values = (m) => Object.values(m);
const entries = (m) => (m && typeof m === 'object' && !Array.isArray(m)) ? Object.entries(m) : [], from_entries = (xs) => Object.fromEntries(xs || []);
const deep_merge = (a, b) => { const m = (x, y) => { const o = { ...x }; for (const [k, v] of Object.entries(y || {})) o[k] = (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? m(o[k], v) : v; return o; }; return m(a || {}, b || {}); };
const push = (xs, v) => { xs.push(v); return xs; }, pop = (xs) => xs.pop() ?? null, reverse = (v) => Array.isArray(v) ? [...v].reverse() : String(v).split('').reverse().join('');
const sort = (xs) => [...xs].sort((a, b) => typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)));
const map = (xs, fn) => xs.map(fn), filter = (xs, fn) => xs.filter(fn), reduce = (xs, fn, init) => xs.reduce(fn, init);
const zip = (a, b) => Array.from({ length: Math.min(a.length, b.length) }, (_, i) => [a[i], b[i]]);
const flatten = (xs) => xs.flat(1);
const group_by = (xs, fn) => xs.reduce((acc, it) => { const k = String(fn(it)); (acc[k] ||= []).push(it); return acc; }, {});
const sort_by = (xs, fn) => [...xs].sort((a, b) => { const ka = fn(a), kb = fn(b); return typeof ka === 'number' && typeof kb === 'number' ? ka - kb : String(ka).localeCompare(String(kb)); });
const unique = (xs) => Array.from(new Set(xs));
const json_parse = JSON.parse, json_stringify = (v, indent) => JSON.stringify(v, null, indent);
const sha256 = (t) => __sha256Hex(t ?? ''), hmac_sha256 = (k, t) => __hmacSha256Hex(k ?? '', t ?? ''), hmac_verify = (k, p, s) => __hmacVerifyHex(k ?? '', p ?? '', s ?? '');
const jwt_sign = (p, s, ttl) => __jwtSign(p, s ?? '', ttl), jwt_verify = (t, s) => __jwtVerify(t ?? '', s ?? '');
const router = () => __createRouter(), route = (r, m, p, h) => __addRoute(r, m, p, h), use = (r, h) => __addMiddleware(r, h), group = (r, p, fn) => __createGroup(r, p, fn, (f, g) => { if (typeof f === 'function') f(g); });
const json_response = (st, d, h) => __jsonResponse(st, d, h), text_response = (st, t, h) => __textResponse(st, t, h), html_response = (st, t, h) => __htmlResponse(st, t, h);
const validate = (d, s) => __validatePayload(d, s), url_encode = (t) => __urlEncode(t), url_decode = (t) => __urlDecode(t), query_parse = (q) => __queryParse(q), query_stringify = (o) => __queryStringify(o);
const ok = (v) => __ok(v), err = (e) => __err(e), some = (v) => __some(v), none = () => __none(), is_ok = (v) => __isOk(v), is_err = (v) => __isErr(v), unwrap_or = (v, fb) => __unwrapOr(v, fb), result_unwrap = (v) => __resultUnwrap(v);
const result_map = (v, fn) => { if (typeof fn !== 'function') throw new Error('result_map() expects a function.'); if (v && typeof v === 'object' && v.__tag === 'Ok') return __ok(fn(v.value)); if (v && typeof v === 'object' && v.__tag === 'Some') return __some(fn(v.value)); return v; };
const try_call = (fn) => { if (typeof fn !== 'function') throw new Error('try_call() expects a function.'); try { return __ok(fn()); } catch (e) { return __err(e && e.message ? e.message : String(e)); } };
const rate_limiter = (m, w) => __rateLimiter(m, w), allow_request = (l, k, n) => __allowRequest(l, k, n);
const event_bus = () => __eventBus(), on_event = (b, t, h) => __onEvent(b, t, h), emit_event = (b, t, p) => __emitEvent(b, t, p, (fn, pl) => fn(pl));
const percentile = (xs, p) => __percentile(xs, p), freq = (xs) => __freq(xs), take = (xs, n) => __take(xs, n), drop = (xs, n) => __drop(xs, n);
const escape_html = (t) => __escapeHtml(t), template = (s, v) => __template(s, v), path_join = (...ps) => __pathJoin(ps), semver_compare = (a, b) => __semverCompare(a, b), duration_ms = (s) => __durationMs(s), bytes_format = (n) => __bytesFormat(n), glob_match = (p, t) => __globMatch(p, t);
const freeze = (v) => __deepFreeze(v), is_frozen = (v) => __isFrozen(v), clone = (v) => __deepClone(v), deep_equal = (a, b) => __deepEqual(a, b), option_from = (v) => __optionFrom(v);
const dbg = (...vals) => { if (vals.length >= 2) { console.log('[dbg] ' + String(vals[0]) + ' = ' + (typeof vals[1] === 'string' ? vals[1] : JSON.stringify(vals[1]))); return vals[1]; } console.log('[dbg] ' + (typeof vals[0] === 'string' ? vals[0] : JSON.stringify(vals[0]))); return vals[0]; };
const tap = (val, fn) => { if (typeof fn === 'function') fn(val); return val; };
const result_and_then = (r, fn) => { if (typeof fn !== 'function') throw new Error('result_and_then() expects (result, function).'); if (r && typeof r === 'object' && (r.__tag === 'Ok' || r.__tag === 'Some')) return fn(r.value); return r; };
const result_or_else = (r, fn) => { if (typeof fn !== 'function') throw new Error('result_or_else() expects (result, function).'); if (r && typeof r === 'object' && r.__tag === 'Err') return fn(r.error); if (r && typeof r === 'object' && r.__tag === 'None') return fn(null); return r; };
const pipe_result = (initial, fns) => { let cur = initial; const list = Array.isArray(fns) ? fns : []; if (cur && typeof cur === 'object' && (cur.__tag === 'Err' || cur.__tag === 'None')) return cur; if (cur && typeof cur === 'object' && (cur.__tag === 'Ok' || cur.__tag === 'Some')) cur = cur.value; for (const fn of list) { if (typeof fn !== 'function') throw new Error('pipe_result() expects a list of functions as its second argument.'); const next = fn(cur); if (next && typeof next === 'object' && (next.__tag === 'Err' || next.__tag === 'None')) return next; if (next && typeof next === 'object' && (next.__tag === 'Ok' || next.__tag === 'Some')) cur = next.value; else cur = next; } return __ok(cur); };
const table_create = (n, c) => __tableCreate(n, c), table_insert = (t, r) => __tableInsert(t, r), table_select = (t, o) => __tableSelect(t, o), table_update = (t, w, p) => __tableUpdate(t, w, p), table_delete = (t, w) => __tableDelete(t, w), table_join = (l, r, lk, rk, k) => __tableJoin(l, r, lk, rk, k);
const html_el = (t, a, c) => __htmlEl(t, a, c), html_raw = (h) => __htmlRaw(h), html_doc = (t, b, o) => __htmlDoc(t, b, o), markdown_to_html = (m) => __markdownToHtml(m), css_rule = (s, p) => __cssRule(s, p);
const csv_stringify = (r, h) => __csvStringify(r, h), chunk = (l, n) => __chunk(l, n), pivot_sum = (r, g, v) => __pivotSum(r, g, v), pluck = (r, k) => __pluck(r, k), flatten_deep = (l) => __flattenDeep(l);
const slugify = (t) => __slugify(t), cron_parse = (e) => __cronParse(e), cron_matches = (e, t) => __cronMatches(e, t), diff_lines = (a, b) => __diffLines(a, b);
const graph_new = (d) => __graphNew(d), graph_add_edge = (g, u, v, w) => __graphAddEdge(g, u, v, w), graph_bfs = (g, s) => __graphBfs(g, s), graph_shortest_path = (g, s, t) => __graphShortestPath(g, s, t), graph_topo_sort = (g) => __graphTopoSort(g);
const fsm_create = (i, tr) => __fsmCreate(i, tr), fsm_can = (f, e) => __fsmCan(f, e), fsm_send = (f, e) => __fsmSend(f, e);
const cache_create = (cap) => __cacheCreate(cap), cache_set = (c, k, v) => __cacheSet(c, k, v), cache_get = (c, k) => __cacheGet(c, k);
const levenshtein = (a, b) => __levenshtein(a, b), fuzzy_search = (items, q, key) => __fuzzySearch(items, q, key), tokenize_words = (t) => __tokenizeWords(t), bm25_search = (docs, q, lim) => __bm25Search(docs, q, lim);
const mat_mul = (a, b) => __matMul(a, b), mat_transpose = (m) => __matTranspose(m), rle_encode = (t) => __rleEncode(t), rle_decode = (e) => __rleDecode(e), histogram = (nums, bins) => __histogram(nums, bins);
const color_rgb = (r, g, b) => __colorRgb(r, g, b), color_hex = (hex) => __colorHex(hex), matrix_det = (m) => __matrixDet(m), matrix_inv = (m) => __matrixInv(m), t_test = (s1, s2) => __studentTTest(s1, s2), anova = (g) => __oneWayAnova(g), cron_next = (e, f) => __cronNextRun(e, f), vector_dist = (v1, v2, m) => __vectorDist(v1, v2, m), kmeans = (p, k, i) => __kmeansCluster(p, k, i), bezier_point = (p0, p1, p2, p3, t) => __cubicBezierPoint(p0, p1, p2, p3, t), hash_murmur3 = (t) => __murmur3Hash(t), base45_encode = (t) => __base45Encode(t), base45_decode = (e) => __base45Decode(e), tree_flatten = (n, k) => __treeFlatten(n, k), schema_validate = (d, s) => __schemaValidate(d, s), bloom_create = (n, r) => __bloomFilterCreate(n, r), solve_euler = (y0, t0, t1, s) => __solveEulerOde(y0, t0, t1, s), fft_mag = (s) => __fftMagnitude(s), matrix_add = (m1, m2) => __matrixAdd(m1, m2), tree_map = (n, k) => __treeMap(n, k);
const dispatch = (r, a, b, c) => __dispatchRouter(r, (typeof a === 'string' && typeof b === 'string') ? Object.assign({}, (c && typeof c === 'object') ? c : {}, { method: a, url: b, path: b }) : a, (fn, rq, nextFn) => (nextFn ? fn(rq, nextFn) : fn(rq)));
const retry = (n, fn) => { const maxTry = Math.max(1, Math.min(20, Math.trunc(Number(n) || 1))); let err; for (let i = 1; i <= maxTry; i++) { try { return fn(i); } catch (e) { err = e; } } throw err; };
const time = () => Date.now(), date_iso = (ms) => new Date(ms ?? Date.now()).toISOString();
const random = () => Math.random(), rand_int = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const read_file = (p) => fs.readFileSync(p, 'utf8'), write_file = (p, c) => { fs.writeFileSync(p, String(c), 'utf8'); return true; }, file_exists = (p) => fs.existsSync(p);
const args = () => process.argv.slice(2), env = (k, fb = null) => process.env[k] ?? fb;
const parse_args = (a, d) => Array.isArray(a) ? __parseArgs(a, d) : __parseArgs(process.argv.slice(2), a);
const serve = (port, handler) => { const srv = http.createServer((req, res) => { let body = ''; req.on('data', (c) => body += c); req.on('end', () => { try { const url = new URL(req.url || '/', 'http://localhost:' + port); const rq = { method: req.method || 'GET', path: url.pathname, url: req.url || '/', headers: req.headers, body }; const out = handler && handler.__kovrent_router ? __dispatchRouter(handler, rq, (fn, q, nextFn) => (nextFn ? fn(q, nextFn) : fn(q))) : handler(rq); if (out && typeof out === 'object') { const h = { ...(out.headers || {}) }; if (!h['Content-Type']) h['Content-Type'] = String(out.type || 'text/plain; charset=utf-8'); res.writeHead(Number(out.status || 200), h); res.end(typeof out.body === 'string' ? out.body : JSON.stringify(out.body ?? '')); } else { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(String(out ?? '')); } } catch (e) { res.writeHead(500); res.end(String(e && e.message || e)); } }); }); srv.listen(Number(port)); return srv; };
const cpu_count = () => Math.max(1, (os.cpus() || []).length);
const use_npm = (spec) => createRequire(path.join(process.cwd(), 'package.json'))(String(spec));
const parallel_map = (list, fn) => {
  if (list.length <= 1) return list.map((it, idx) => fn(it, idx));
  const maxW = Math.min(list.length, Math.max(1, Math.min(cpu_count(), 8)));
  const buckets = Array.from({ length: maxW }, () => []);
  list.forEach((item, idx) => buckets[idx % maxW].push({ item, idx }));
  const done = new Int32Array(new SharedArrayBuffer(4));
  const fnSrc = fn.toString();
  const wCode = "const { workerData } = require('node:worker_threads'); const f = (new Function('return (' + workerData.fnSrc + ')'))(); try { workerData.port.postMessage({ ok: true, out: workerData.chunk.map(({ item, idx }) => ({ idx, value: f(item, idx) })) }); } catch (e) { workerData.port.postMessage({ ok: false, error: String(e && e.message || e) }); } finally { Atomics.add(workerData.done, 0, 1); Atomics.notify(workerData.done, 0); workerData.port.close(); }";
  const ports = [], workers = [];
  for (let w = 0; w < maxW; w++) {
    const { port1, port2 } = new MessageChannel();
    ports.push(port1);
    workers.push(new Worker(wCode, { eval: true, workerData: { fnSrc, chunk: buckets[w], port: port2, done }, transferList: [port2] }));
  }
  while (true) { const c = Atomics.load(done, 0); if (c >= maxW) break; Atomics.wait(done, 0, c); }
  const out = new Array(list.length); let err = null;
  for (let w = 0; w < maxW; w++) {
    const msg = receiveMessageOnPort(ports[w]); ports[w].close(); workers[w].terminate();
    if (!msg || !msg.message || !msg.message.ok) { err = msg?.message?.error || 'worker error'; continue; }
    for (const e of msg.message.out) out[e.idx] = e.value;
  }
  if (err) return list.map((it, idx) => fn(it, idx));
  return out;
};
\`;
  const bundleOut = prelude + '\\n' + chunks.join('\\n\\n') + '\\n';
  const outPath = path.resolve(process.cwd(), outArg);
  fs.writeFileSync(outPath, bundleOut, 'utf8');
  try { fs.chmodSync(outPath, 0o755); } catch { /* ignore on non-posix */ }
  console.log(\`Built standalone executable \${outArg} (\${bundleOut.length} bytes, \${visited.size} module(s))\`);
} else if (args[0] === '--eval' || args[0] === '-e') {
  parseAndRun(args.slice(1).join(' '));
} else if (args[0]) {
  const fullPath = path.resolve(process.cwd(), args[0]);
  try {
    parseAndRun(fs.readFileSync(fullPath, 'utf8'), createRuntime(), path.dirname(fullPath));
  } catch (err) {
    console.error(err instanceof ThrowSig ? \`Uncaught error: \${err.value}\` : (err?.message || String(err)));
    process.exit(1);
  }
} else {
  const env = createRuntime();
  console.log(\`\${CONFIG.name} \${CONFIG.version} interactive shell (type "exit" to quit)\`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: '${cli}> ' });
  rl.prompt();
  rl.on('line', (line) => {
    if (line.trim() === 'exit') { rl.close(); return; }
    try {
      const res = parseAndRun(line, env);
      if (res !== null && res !== undefined) console.log(res);
    } catch (err) {
      console.error(err.message);
    }
    rl.prompt();
  });
}
`;
}

export function buildLanguageSpec(config: LanguageConfig): string {
  const k = config.keywords;
  const kwRows = KEYWORD_META.map((m) => `| \`${k[m.key]}\` | ${m.label} |`).join('\n');
  const stdRows = STDLIB_ENTRIES.map((s) => `| \`${s.signature}\` | ${s.category} | ${s.description} |`).join('\n');
  const blockDesc =
    config.blockStyle === 'braces'
      ? 'Curly braces (`{ ... }`)'
      : config.blockStyle === 'indent'
      ? 'Colon + indentation (`:` followed by indented lines)'
      : `Keyword-delimited blocks closed with \`${k.end}\``;

  return `# ${config.name} Language Specification (v${config.version})

${config.tagline}

- **File extension:** \`.${sanitizeExtension(config.extension)}\`
- **CLI command:** \`${sanitizeCli(config.cliCommand)}\`
- **Block style:** ${blockDesc}
- **Comments:** ${config.commentStyle === 'hash' ? '`# line comment`' : '`// line comment` and `/* block comment */`'}
- **Semicolons:** ${config.requireSemicolons ? 'Required at statement end' : 'Optional'}
- **Pipe operator (\`|>\`):** ${config.pipeOperator ? 'Enabled' : 'Disabled'}
- **Optional type annotations:** ${config.typeAnnotations ? 'Enabled (`: type`, `-> returnType`)' : 'Disabled'}
- **String interpolation:** ${config.stringInterpolation ? 'Enabled (`"Hello, {name}"`)' : 'Disabled'}

## Keywords

| Keyword | Purpose |
| --- | --- |
${kwRows}

## Core Grammar (EBNF)

\`\`\`ebnf
program     = { statement } EOF ;
statement   = var_decl | destruct_decl | fn_decl | class_decl | if_stmt
            | for_stmt | while_stmt | defer_stmt | return_stmt | print_stmt
            | break_stmt | continue_stmt | assign_stmt | expr_stmt ;

var_decl      = "${k.let}" IDENT [ ":" type ] "=" expr ;
destruct_decl = "${k.let}" ( "[" id_list "]" | "{" id_list "}" ) "=" expr ;
fn_decl       = "${k.fn}" IDENT "(" [ params ] ")" [ "->" type ] block ;
if_stmt       = "${k.if}" expr block { "${k.elif}" expr block } [ "${k.else}" block ] ;
for_stmt      = "${k.for}" ( IDENT | "[" id_list "]" | "{" id_list "}" ) "${k.in}" expr block ;
while_stmt    = "${k.while}" expr block ;
defer_stmt    = "defer" ( print_stmt | assign_stmt | expr_stmt ) ;
return_stmt   = "${k.return}" [ expr ] ;
print_stmt    = "${k.print}" ( "(" args ")" | args ) ;
expr          = pipe ;
pipe          = ternary { "|>" ternary } ;
ternary       = coalesce [ "?" expr ":" ternary ] ;
coalesce      = or_expr { "??" or_expr } ;
range         = add_expr [ ( ".." | "..=" ) add_expr ] ;
optional      = postfix "?." IDENT ;
\`\`\`

## Standard Library

| Signature | Category | Description |
| --- | --- | --- |
${stdRows}
`;
}

export function buildReadme(config: LanguageConfig, positioning: PositioningState): string {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const api = buildBackendApiExample(config);
  const v35 = buildModernV35Example(config);
  const v36 = buildPolyglotV36Example(config);
  const v37 = buildRustSafetyV37Example(config);
  const v38 = buildFullstackV38Example(config);

  return `# ${config.name} v${config.version}

> ${positioning.pitch || config.tagline}

Built for **${positioning.audience}**. ${positioning.differentiator}

- **Embedded Relational Tables (v3.8):** \`table_create()\`, \`table_insert()\`, \`table_select()\` (where map or predicate fn, \`order_by\`, \`limit\`, \`offset\`, column projection), \`table_update()\`, \`table_delete()\`, and \`table_join()\` (\`inner\` / \`left\`).
- **SSR HTML, CSS & Markdown (v3.8):** XSS-safe \`html_el()\`, \`html_raw()\`, \`html_doc()\`, \`markdown_to_html()\`, \`css_rule()\`, and \`slugify()\`.
- **ETL, CSV, Cron & Diff (v3.8):** \`csv_stringify()\`, \`pivot_sum()\`, \`chunk()\`, \`pluck()\`, \`flatten_deep()\`, UTC \`cron_parse()\`/\`cron_matches()\`, and LCS \`diff_lines()\`.
- **Rust-Grade Safety, Zero Borrow-Checker Friction:** Postfix \`?\` error propagation (unwraps \`Ok\`/\`Some\`, returns \`Err\`/\`None\` early with LIFO \`defer\` cleanup and never swallowed by \`try/catch\`), expression-level \`match\`, immutable \`const\`, deep \`freeze()\`, \`is_frozen()\`, \`clone()\`, \`deep_equal()\`, \`dbg()\` (tracked as \`io\`), \`tap()\`, \`option_from()\`, \`result_and_then()\`, \`result_or_else()\`, and railway \`pipe_result()\`.
- **Backend, Events & Rate Limiting:** \`router()\`, \`use()\` middleware, \`group()\`, \`validate()\`, HS256 \`jwt_sign\`/\`jwt_verify\`, \`hmac_verify()\`, sliding-window \`rate_limiter()\`, and pub/sub \`event_bus()\`.
- **Data, Stats, Web & DevOps:** \`percentile()\`, \`freq()\`, \`take()\`/\`drop()\`, \`template()\`, \`escape_html()\`, \`path_join()\`, \`glob_match()\`, \`semver_compare()\`, \`duration_ms()\`, and \`bytes_format()\`.
- **Concurrent Workers, Effects & WASM:** \`parallel_map()\`, \`defer\`, \`needs pure\`, \`requires\`/\`ensures\`, \`with_mock()\`, \`--record\`/\`--replay\`, ES2022 JS (\`--compile\`), \`.wasm\` (\`--wasm\`), and LSP.
- **${STDLIB_ENTRIES.length} built-ins** with zero external dependencies. (Kovrent runs on V8/Node.js and WebAssembly rather than replacing Rust/C++ for bare-metal manual memory management or PostgreSQL for massive multi-user ACID clusters.)

## Get started

Requires **Node.js 18+** with zero external dependencies:

\`\`\`bash
npm install -g ${cli}
# or run directly from this folder:
node ./bin/${cli}.mjs examples/fullstack_v38.${ext}
node ./bin/${cli}.mjs examples/rust_safety_v37.${ext}
node ./bin/${cli}.mjs examples/polyglot_v36.${ext}
node ./bin/${cli}.mjs examples/backend_api.${ext}
node ./bin/${cli}.mjs examples/modern_v35.${ext}
npm test
\`\`\`

## Full-Stack Tables, SSR HTML/Markdown, ETL & Cron (\`fullstack_v38.${ext}\`)

\`\`\`${ext}
${v38}
\`\`\`

## Safety & \`?\` Error Propagation (\`rust_safety_v37.${ext}\`)

\`\`\`${ext}
${v37}
\`\`\`

## Polyglot Power (\`polyglot_v36.${ext}\`)

\`\`\`${ext}
${v36}
\`\`\`

## Backend API, Middleware & Validation (\`backend_api.${ext}\`)

\`\`\`${ext}
${api}
\`\`\`

## Modern Syntax (\`modern_v35.${ext}\`)

\`\`\`${ext}
${v35}
\`\`\`

## CLI Commands

| Command | Purpose |
| --- | --- |
| \`${cli}\` | Start interactive \`${cli}>\` REPL |
| \`${cli} <file.${ext}>\` | Run a \`.${ext}\` service or CLI script |
| \`${cli} test [file.${ext}]\` | Run unit & property tests |
| \`${cli} --compile <file.${ext}>\` | Emit ES2022 JavaScript |
| \`${cli} build <file.${ext}> -o service.mjs\` | Bundle multi-file service into one executable JS file |
| \`${cli} --wasm <file.${ext}> -o out.wasm\` | Compile pure numeric functions to WebAssembly |
| \`${cli} --check --json <file.${ext}>\` | Machine-readable syntax, effect, and contract check |
| \`${cli} --bench <file.${ext}>\` | Benchmark interpreted vs V8 speed |
| \`${cli} lsp\` | Start stdio Language Server |

## License

${config.license} © ${config.author}
`;
}

export function buildPublishingGuide(config: LanguageConfig): string {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  return `# Complete Publishing Guide for ${config.name} (v${config.version})

Everything in this folder is a zero-dependency Node.js package ready to publish globally to GitHub and npm.

## Step 1 — Verify locally (Node.js 18+)

\`\`\`bash
# Run all built-in examples
npm test

# Syntax-check a file without running it
node ./bin/${cli}.mjs --check examples/tic_tac_toe.${ext}

# Compile a .${ext} file to ES2022 JavaScript
node ./bin/${cli}.mjs --compile examples/hello.${ext}

# Start the real HTTP server example
node ./bin/${cli}.mjs examples/server.${ext}
\`\`\`

## Step 2 — Test the global CLI command on your computer

\`\`\`bash
npm link
${cli} --version
${cli} examples/hello.${ext}
${cli} examples/modules_demo.${ext}
${cli}   # starts the interactive ${cli}> shell
\`\`\`

## Step 3 — Check your package name is free on npm

1. Open https://www.npmjs.com/package/${cli}
2. If the name is already taken, rename \`"name"\` in \`package.json\` (for example \`"@your-username/${cli}"\`).
3. Keep \`"bin"\` set to \`"${cli}": "./bin/${cli}.mjs"\` so users still type \`${cli}\`.

## Step 4 — Push to GitHub

\`\`\`bash
git init
git add .
git commit -m "Release ${config.name} v${config.version}"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/${cli}.git
git push -u origin main
git tag v${config.version}
git push --tags
\`\`\`

Add a simple GitHub Actions workflow at \`.github/workflows/ci.yml\`:

\`\`\`yaml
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
\`\`\`

## Step 5 — Publish to npm

\`\`\`bash
npm login
npm publish --dry-run
npm publish --access public
\`\`\`

After publishing, anyone in the world can install and run ${config.name}:

\`\`\`bash
npm install -g ${cli}
${cli} my_script.${ext}
\`\`\`

## Step 6 — Shipping updates later

\`\`\`bash
# Bug fix (1.0.0 -> 1.0.1)
npm version patch && npm publish

# New feature (1.0.0 -> 1.1.0)
npm version minor && npm publish
git push --follow-tags
\`\`\`

## Step 7 — Promote and grow adoption

- Put a live Playground link right at the top of your README so developers can try ${config.name} in 1 click.
- Share one short, concrete example (like Tic-Tac-Toe or the 15-line HTTP server) on Show HN, Reddit (\`r/ProgrammingLanguages\`), Discord, and X/Bluesky.
- Document every breaking change in GitHub Releases and ask early testers what error message or stdlib function confused them first.
- Add a VS Code TextMate syntax grammar for \`.${ext}\` files once your syntax stabilizes.
`;
}

export function buildVsCodeExtensionFiles(config: LanguageConfig): PackageFile[] {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const publisher =
    (config.author || '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || cli;
  const kwPattern = `\\b(${Object.values(config.keywords).filter(Boolean).join('|')})\\b`;
  const builtinPattern = `\\b(${STDLIB_ENTRIES.map((e) => e.name).join('|')})\\b`;

  const repoUrl = config.repoUrl && /^https?:\/\//i.test(config.repoUrl) ? config.repoUrl.replace(/\/+$/, '') : undefined;

  const pkgJson = JSON.stringify(
    {
      name: `${cli}-vscode`,
      displayName: config.name,
      publisher,
      description: `Syntax highlighting, autocomplete, hover docs, and diagnostics for ${config.name} (.${ext})`,
      version: config.version || '1.0.0',
      license: config.license || 'MIT',
      icon: 'icon.png',
      galleryBanner: {
        color: '#0f172a',
        theme: 'dark',
      },
      keywords: [cli, ext, 'programming language', 'syntax highlighting', 'lsp', 'autocomplete'],
      repository: repoUrl ? { type: 'git', url: repoUrl } : undefined,
      bugs: repoUrl ? { url: `${repoUrl}/issues` } : undefined,
      homepage: repoUrl,
      engines: { vscode: '^1.80.0' },
      categories: ['Programming Languages'],
      main: './extension.js',
      activationEvents: [`onLanguage:${cli}`],
      contributes: {
        languages: [
          {
            id: cli,
            aliases: [config.name, cli],
            extensions: [`.${ext}`],
            configuration: './language-configuration.json',
          },
        ],
        grammars: [
          {
            language: cli,
            scopeName: `source.${ext}`,
            path: `./syntaxes/${cli}.tmLanguage.json`,
          },
        ],
      },
    },
    null,
    2
  );

  const langCfg = JSON.stringify(
    {
      comments: { lineComment: config.commentStyle === 'hash' ? '#' : '//' },
      brackets: [['{', '}'], ['[', ']'], ['(', ')']],
      autoClosingPairs: [
        { open: '{', close: '}' },
        { open: '[', close: ']' },
        { open: '(', close: ')' },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
      ],
    },
    null,
    2
  );

  const grammar = JSON.stringify(
    {
      scopeName: `source.${ext}`,
      patterns: [
        { name: 'comment.line', match: config.commentStyle === 'hash' ? '#.*$' : '//.*$' },
        { name: 'string.quoted.double', begin: '"', end: '"', patterns: [{ name: 'constant.character.escape', match: '\\\\.' }] },
        { name: 'constant.numeric', match: '\\b\\d+(\\.\\d+)?\\b' },
        { name: 'keyword.control', match: kwPattern },
        { name: 'support.function.builtin', match: builtinPattern },
      ],
    },
    null,
    2
  );

  const extensionJs = `// Zero-dependency VS Code extension wired to "${cli} lsp"
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');

let lspProc = null;
let seq = 1;
const pending = new Map();
let buf = Buffer.alloc(0);

function send(msg) {
  if (!lspProc) return;
  const body = Buffer.from(JSON.stringify(msg), 'utf8');
  lspProc.stdin.write(\`Content-Length: \${body.length}\\r\\n\\r\\n\`);
  lspProc.stdin.write(body);
}

function request(method, params) {
  const id = seq++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    send({ jsonrpc: '2.0', id, method, params });
  });
}

function activate(context) {
  const diags = vscode.languages.createDiagnosticCollection('${cli}');
  const bundledBin = path.resolve(__dirname, 'bin/${cli}.mjs');
  const binPath = fs.existsSync(bundledBin) ? bundledBin : path.resolve(__dirname, '../../bin/${cli}.mjs');
  lspProc = spawn(process.execPath, [binPath, 'lsp'], { stdio: ['pipe', 'pipe', 'pipe'] });

  lspProc.stdout.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (true) {
      const idx = buf.indexOf('\\r\\n\\r\\n');
      if (idx === -1) break;
      const m = buf.slice(0, idx).toString('ascii').match(/Content-Length:\\s*(\\d+)/i);
      if (!m) break;
      const len = Number(m[1]);
      if (buf.length < idx + 4 + len) break;
      const msg = JSON.parse(buf.slice(idx + 4, idx + 4 + len).toString('utf8'));
      buf = buf.slice(idx + 4 + len);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg.result);
        pending.delete(msg.id);
      } else if (msg.method === 'textDocument/publishDiagnostics') {
        const uri = vscode.Uri.parse(msg.params.uri);
        diags.set(uri, msg.params.diagnostics.map((d) => new vscode.Diagnostic(
          new vscode.Range(d.range.start.line, d.range.start.character, d.range.end.line, d.range.end.character),
          d.message,
          vscode.DiagnosticSeverity.Error
        )));
      }
    }
  });

  request('initialize', { capabilities: {} });

  context.subscriptions.push(
    diags,
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (doc.languageId === '${cli}') send({ jsonrpc: '2.0', method: 'textDocument/didOpen', params: { textDocument: { uri: doc.uri.toString(), languageId: '${cli}', version: doc.version, text: doc.getText() } } });
    }),
    vscode.workspace.onDidChangeTextDocument((ev) => {
      if (ev.document.languageId === '${cli}') send({ jsonrpc: '2.0', method: 'textDocument/didChange', params: { textDocument: { uri: ev.document.uri.toString(), version: ev.document.version }, contentChanges: [{ text: ev.document.getText() }] } });
    }),
    vscode.languages.registerCompletionItemProvider('${cli}', {
      async provideCompletionItems(doc, pos) {
        const res = await request('textDocument/completion', { textDocument: { uri: doc.uri.toString() }, position: { line: pos.line, character: pos.character } });
        return (res || []).map((it) => {
          const ci = new vscode.CompletionItem(it.label, it.kind === 14 ? vscode.CompletionItemKind.Keyword : vscode.CompletionItemKind.Function);
          ci.detail = it.detail;
          if (it.documentation) ci.documentation = it.documentation;
          return ci;
        });
      },
    }),
    vscode.languages.registerHoverProvider('${cli}', {
      async provideHover(doc, pos) {
        const res = await request('textDocument/hover', { textDocument: { uri: doc.uri.toString() }, position: { line: pos.line, character: pos.character } });
        return res ? new vscode.Hover(new vscode.MarkdownString(res.contents.value)) : null;
      },
    })
  );
}

function deactivate() {
  if (lspProc) { send({ jsonrpc: '2.0', method: 'exit' }); lspProc = null; }
}

module.exports = { activate, deactivate };
`;

  const readme = `# ${config.name} for VS Code

Official VS Code extension for **${config.name}** (\`.${ext}\`) with syntax highlighting, auto-closing brackets, live diagnostics, autocomplete, and hover documentation powered by the bundled \`${cli} lsp\` server.

## Features
- TextMate syntax highlighting for keywords, strings, numbers, comments, and **${STDLIB_ENTRIES.length} standard library built-ins**
- Bracket matching and auto-closing pairs
- Live parse & effect diagnostics via \`${cli} lsp\`
- Autocomplete and hover documentation for built-ins and user symbols

## Install
- **From VS Code Marketplace:** Search for \`${config.name}\` in the Extensions panel, or run \`ext install ${publisher}.${cli}-vscode\`.
- **From local \`.vsix\`:** Run \`code --install-extension ${cli}-vscode-${config.version || '1.0.0'}.vsix\`.
- **From folder:** Copy \`editors/vscode\` into \`~/.vscode/extensions/${cli}-vscode\` and reload VS Code.

## Requirements
- Node.js 18+ (required to run the bundled LSP server)
`;

  const changelog = `# Changelog

## [${config.version || '1.0.0'}]
- Initial Marketplace-ready VS Code release for ${config.name} (\`.${ext}\`).
- Includes syntax highlighting for ${STDLIB_ENTRIES.length} built-ins, bracket configuration, and bundled \`${cli} lsp\` support.
`;

  const licenseText = `${config.license || 'MIT'} License

Copyright (c) ${new Date().getFullYear()} ${config.author || config.name}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

  const vscodeIgnore = `.vscode/**
.vscode-test/**
**/*.map
.DS_Store
*.vsix
`;

  return [
    { path: 'editors/vscode/package.json', content: pkgJson, language: 'json' },
    { path: 'editors/vscode/language-configuration.json', content: langCfg, language: 'json' },
    { path: `editors/vscode/syntaxes/${cli}.tmLanguage.json`, content: grammar, language: 'json' },
    { path: 'editors/vscode/extension.js', content: extensionJs, language: 'js' },
    { path: 'editors/vscode/README.md', content: readme, language: 'md' },
    { path: 'editors/vscode/CHANGELOG.md', content: changelog, language: 'md' },
    { path: 'editors/vscode/LICENSE', content: licenseText, language: 'md' },
    { path: 'editors/vscode/.vscodeignore', content: vscodeIgnore, language: 'md' },
  ];
}

export function buildWasmCompilerModule(): string {
  return `// Zero-dependency WebAssembly 1.0 binary compiler for pure numeric functions
function uleb128(n) {
  const out = [];
  let v = n >>> 0;
  do {
    let byte = v & 0x7f;
    v >>>= 7;
    if (v !== 0) byte |= 0x80;
    out.push(byte);
  } while (v !== 0);
  return out;
}

function f64Bytes(n) {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, n, true);
  return Array.from(new Uint8Array(buf));
}

function encodeStr(s) {
  const utf8 = new TextEncoder().encode(s);
  return [...uleb128(utf8.length), ...Array.from(utf8)];
}

function section(id, payload) {
  return [id, ...uleb128(payload.length), ...payload];
}

const VALTYPE_F64 = 0x7c;
const VALTYPE_VOID = 0x40;
const OP = {
  block: 0x02, loop: 0x03, if: 0x04, else: 0x05, end: 0x0b,
  br: 0x0c, br_if: 0x0d, return: 0x0f, call: 0x10, drop: 0x1a,
  local_get: 0x20, local_set: 0x21,
  i32_eqz: 0x45, i32_and: 0x71, i32_or: 0x72,
  f64_const: 0x44, f64_eq: 0x61, f64_ne: 0x62, f64_lt: 0x63, f64_gt: 0x64, f64_le: 0x65, f64_ge: 0x66,
  f64_neg: 0x9a, f64_trunc: 0x9d, f64_add: 0xa0, f64_sub: 0xa1, f64_mul: 0xa2, f64_div: 0xa3,
  f64_convert_i32_u: 0xb8,
};

const paramName = (p) => (typeof p === 'string' ? p : p.name);

export function compileCliAstToWasm(stmts) {
  const fns = (stmts || []).filter((s) => s.kind === 'Fn');
  if (fns.length === 0) throw new Error('No top-level functions found to compile to WebAssembly.');

  const skipReasons = [];
  const checkStmts = (list, locals, knownFns) => {
    const checkE = (e) => {
      if (!e) return 'empty expression';
      if (e.kind === 'Lit') return (typeof e.v === 'number' || typeof e.v === 'boolean' || e.v === null) ? null : 'unsupported literal';
      if (e.kind === 'Id') return locals.has(e.name) ? null : \`unknown variable "\${e.name}"\`;
      if (e.kind === 'Un') return checkE(e.x);
      if (e.kind === 'Bin') {
        if (!['+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', 'and', 'or'].includes(e.op)) return \`unsupported operator "\${e.op}"\`;
        return checkE(e.l) ?? checkE(e.r);
      }
      if (e.kind === 'Ternary') return checkE(e.test) ?? checkE(e.consequent) ?? checkE(e.alternate);
      if (e.kind === 'Call') {
        if (!e.fn || e.fn.kind !== 'Id') return 'indirect calls are not supported in WASM yet';
        if (!knownFns.has(e.fn.name)) return \`non-WASM call "\${e.fn.name}()"\`;
        for (const a of (e.args || [])) { const r = checkE(a); if (r) return r; }
        return null;
      }
      return \`unsupported expression "\${e.kind}"\`;
    };
    for (const s of (list || [])) {
      if (s.kind === 'Let') { const r = checkE(s.init); if (r) return r; locals.add(s.name); }
      else if (s.kind === 'Assign') {
        if (!s.target || s.target.kind !== 'Id' || !locals.has(s.target.name)) return 'only local variable assignment is supported';
        const r = checkE(s.val); if (r) return r;
      } else if (s.kind === 'Return') { if (s.val) { const r = checkE(s.val); if (r) return r; } }
      else if (s.kind === 'If') {
        for (const br of (s.branches || [])) {
          const tr = checkE(br.test); if (tr) return tr;
          const brR = checkStmts(br.body, locals, knownFns); if (brR) return brR;
        }
        if (s.elseBody) { const er = checkStmts(s.elseBody, locals, knownFns); if (er) return er; }
      } else if (s.kind === 'While') {
        const tr = checkE(s.test); if (tr) return tr;
        const wr = checkStmts(s.body, locals, knownFns); if (wr) return wr;
      } else if (s.kind === 'Break' || s.kind === 'Continue') {
        // valid inside loops
      } else if (s.kind === 'Expr' && s.expr) {
        const r = checkE(s.expr); if (r) return r;
      } else {
        return \`unsupported statement "\${s.kind}"\`;
      }
    }
    return null;
  };

  let filtered = [...fns];
  let pruned = true;
  while (pruned) {
    pruned = false;
    const known = new Set(filtered.map((f) => f.name));
    const next = [];
    for (const f of filtered) {
      const locals = new Set((f.params || []).map(paramName));
      const reason = checkStmts(f.body, locals, known);
      if (reason) { skipReasons.push(\`\${f.name}(): \${reason}\`); pruned = true; }
      else next.push(f);
    }
    filtered = next;
  }
  if (filtered.length === 0) {
    throw new Error(\`No pure numeric functions can compile to WASM yet. (\${skipReasons.join('; ')})\`);
  }

  const fnIndex = new Map(filtered.map((f, i) => [f.name, i]));
  const typeEntries = filtered.map((f) => [0x60, ...uleb128(f.params.length), ...f.params.map(() => VALTYPE_F64), 1, VALTYPE_F64]);
  const typeSec = section(1, [...uleb128(typeEntries.length), ...typeEntries.flat()]);
  const funcSec = section(3, [...uleb128(filtered.length), ...filtered.map((_, i) => uleb128(i)).flat()]);
  const exportEntries = filtered.map((f, i) => [...encodeStr(f.name), 0x00, ...uleb128(i)]);
  const exportSec = section(7, [...uleb128(exportEntries.length), ...exportEntries.flat()]);

  const bodies = [];
  for (const fn of filtered) {
    const locals = new Map();
    fn.params.forEach((p, idx) => locals.set(paramName(p), idx));
    const collect = (list) => {
      for (const s of (list || [])) {
        if (s.kind === 'Let' && !locals.has(s.name)) locals.set(s.name, locals.size);
        else if (s.kind === 'If') { (s.branches || []).forEach((b) => collect(b.body)); if (s.elseBody) collect(s.elseBody); }
        else if (s.kind === 'While') collect(s.body);
      }
    };
    collect(fn.body);

    const tmpA = locals.size;
    const tmpB = locals.size + 1;
    const totalExtra = (locals.size - fn.params.length) + 2;
    const code = [];
    const loopStack = [];
    let ctrlDepth = 0;

    const cmpOps = { '==': OP.f64_eq, '!=': OP.f64_ne, '<': OP.f64_lt, '<=': OP.f64_le, '>': OP.f64_gt, '>=': OP.f64_ge };
    const emitBool = (e) => {
      if (e.kind === 'Bin' && cmpOps[e.op]) { emitF64(e.l); emitF64(e.r); code.push(cmpOps[e.op]); return; }
      if (e.kind === 'Bin' && e.op === 'and') { emitBool(e.l); emitBool(e.r); code.push(OP.i32_and); return; }
      if (e.kind === 'Bin' && e.op === 'or') { emitBool(e.l); emitBool(e.r); code.push(OP.i32_or); return; }
      if (e.kind === 'Un' && (e.op === 'not' || e.op === '!')) { emitBool(e.x); code.push(OP.i32_eqz); return; }
      emitF64(e);
      code.push(OP.f64_const, ...f64Bytes(0), OP.f64_ne);
    };

    const emitF64 = (e) => {
      if (e.kind === 'Lit') {
        const num = typeof e.v === 'number' ? e.v : e.v === true ? 1 : 0;
        code.push(OP.f64_const, ...f64Bytes(num));
      } else if (e.kind === 'Id') {
        code.push(OP.local_get, ...uleb128(locals.get(e.name)));
      } else if (e.kind === 'Un') {
        if (e.op === '-') { emitF64(e.x); code.push(OP.f64_neg); }
        else { emitBool(e.x); code.push(OP.i32_eqz, OP.f64_convert_i32_u); }
      } else if (e.kind === 'Bin') {
        if (cmpOps[e.op]) { emitF64(e.l); emitF64(e.r); code.push(cmpOps[e.op], OP.f64_convert_i32_u); return; }
        if (e.op === 'and' || e.op === 'or') { emitBool(e); code.push(OP.f64_convert_i32_u); return; }
        if (e.op === '%') {
          emitF64(e.l); code.push(OP.local_set, ...uleb128(tmpA));
          emitF64(e.r); code.push(OP.local_set, ...uleb128(tmpB));
          code.push(OP.local_get, ...uleb128(tmpA), OP.local_get, ...uleb128(tmpA), OP.local_get, ...uleb128(tmpB), OP.f64_div, OP.f64_trunc, OP.local_get, ...uleb128(tmpB), OP.f64_mul, OP.f64_sub);
          return;
        }
        emitF64(e.l); emitF64(e.r);
        if (e.op === '+') code.push(OP.f64_add);
        else if (e.op === '-') code.push(OP.f64_sub);
        else if (e.op === '*') code.push(OP.f64_mul);
        else if (e.op === '/') code.push(OP.f64_div);
      } else if (e.kind === 'Ternary') {
        emitBool(e.test);
        code.push(OP.if, VALTYPE_F64);
        emitF64(e.consequent);
        code.push(OP.else);
        emitF64(e.alternate);
        code.push(OP.end);
      } else if (e.kind === 'Call' && e.fn && e.fn.kind === 'Id') {
        (e.args || []).forEach(emitF64);
        code.push(OP.call, ...uleb128(fnIndex.get(e.fn.name)));
      } else {
        code.push(OP.f64_const, ...f64Bytes(0));
      }
    };

    const emitStmts = (list) => {
      for (const s of (list || [])) {
        if (s.kind === 'Let') { emitF64(s.init); code.push(OP.local_set, ...uleb128(locals.get(s.name))); }
        else if (s.kind === 'Assign') {
          const idx = locals.get(s.target.name);
          if (s.op === '=') emitF64(s.val);
          else {
            code.push(OP.local_get, ...uleb128(idx));
            emitF64(s.val);
            if (s.op === '+=') code.push(OP.f64_add);
            else if (s.op === '-=') code.push(OP.f64_sub);
            else if (s.op === '*=') code.push(OP.f64_mul);
            else if (s.op === '/=') code.push(OP.f64_div);
          }
          code.push(OP.local_set, ...uleb128(idx));
        } else if (s.kind === 'Return') {
          if (s.val) emitF64(s.val); else code.push(OP.f64_const, ...f64Bytes(0));
          code.push(OP.return);
        } else if (s.kind === 'If') {
          const emitBr = (i) => {
            const br = s.branches[i];
            emitBool(br.test);
            code.push(OP.if, VALTYPE_VOID);
            ctrlDepth++;
            emitStmts(br.body);
            if (i + 1 < s.branches.length) { code.push(OP.else); emitBr(i + 1); }
            else if (s.elseBody) { code.push(OP.else); emitStmts(s.elseBody); }
            ctrlDepth--;
            code.push(OP.end);
          };
          emitBr(0);
        } else if (s.kind === 'While') {
          code.push(OP.block, VALTYPE_VOID);
          const breakTarget = ctrlDepth++;
          code.push(OP.loop, VALTYPE_VOID);
          const continueTarget = ctrlDepth++;
          loopStack.push({ breakDepth: breakTarget, continueDepth: continueTarget });
          emitBool(s.test);
          code.push(OP.i32_eqz, OP.br_if, ...uleb128(1));
          emitStmts(s.body);
          code.push(OP.br, ...uleb128(0));
          loopStack.pop();
          ctrlDepth -= 2;
          code.push(OP.end, OP.end);
        } else if (s.kind === 'Break') {
          const top = loopStack[loopStack.length - 1];
          if (top) code.push(OP.br, ...uleb128(ctrlDepth - top.breakDepth - 1));
        } else if (s.kind === 'Continue') {
          const top = loopStack[loopStack.length - 1];
          if (top) code.push(OP.br, ...uleb128(ctrlDepth - top.continueDepth - 1));
        } else if (s.kind === 'Expr' && s.expr) {
          emitF64(s.expr);
          code.push(OP.drop);
        }
      }
    };

    emitStmts(fn.body);
    code.push(OP.f64_const, ...f64Bytes(0), OP.end);
    const localDecls = totalExtra > 0 ? [...uleb128(1), ...uleb128(totalExtra), VALTYPE_F64] : [0];
    const fnBody = [...localDecls, ...code];
    bodies.push([...uleb128(fnBody.length), ...fnBody]);
  }

  const codeSec = section(10, [...uleb128(bodies.length), ...bodies.flat()]);
  const bytes = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, ...typeSec, ...funcSec, ...exportSec, ...codeSec]);
  const exports = filtered.map((f) => f.name);
  const watPreview = ['(module', ...filtered.map((f, i) => \`  (func $\${f.name} (export "\${f.name}") \${f.params.map((p) => \`(param $\${paramName(p)} f64)\`).join(' ')} (result f64) ;; #\${i})\`), ')'].join('\\n');
  return { bytes, exports, watPreview };
}
`;
}

export function buildPackageFiles(config: LanguageConfig, positioning: PositioningState): PackageFile[] {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  return [
    { path: 'package.json', content: buildPackageJson(config), language: 'json' },
    { path: `bin/${cli}.mjs`, content: buildStandaloneCLI(config), language: 'js' },
    { path: 'bin/wasm-compiler.mjs', content: buildWasmCompilerModule(), language: 'js' },
    { path: 'README.md', content: buildReadme(config, positioning), language: 'md' },
    { path: 'LANGUAGE_SPEC.md', content: buildLanguageSpec(config), language: 'md' },
    { path: 'PUBLISHING_GUIDE.md', content: buildPublishingGuide(config), language: 'md' },
    { path: 'AGENTS.md', content: buildAgentsMd(config), language: 'md' },
    { path: `examples/power_v41.${ext}`, content: buildPowerV41Example(config), language: 'code' },
    { path: `examples/power_v40.${ext}`, content: buildPowerV40Example(config), language: 'code' },
    { path: `examples/fullstack_v38.${ext}`, content: buildFullstackV38Example(config), language: 'code' },
    { path: `examples/rust_safety_v37.${ext}`, content: buildRustSafetyV37Example(config), language: 'code' },
    { path: `examples/polyglot_v36.${ext}`, content: buildPolyglotV36Example(config), language: 'code' },
    { path: `examples/backend_api.${ext}`, content: buildBackendApiExample(config), language: 'code' },
    { path: `examples/modern_v35.${ext}`, content: buildModernV35Example(config), language: 'code' },
    { path: `examples/hello.${ext}`, content: buildHelloExample(config), language: 'code' },
    { path: `examples/fibonacci.${ext}`, content: buildFibonacciExample(config), language: 'code' },
    { path: `examples/tic_tac_toe.${ext}`, content: buildTicTacToeExample(config), language: 'code' },
    { path: `examples/data_ai.${ext}`, content: buildDataAndAiExample(config), language: 'code' },
    { path: `examples/unit_tests.${ext}`, content: buildTestingExample(config), language: 'code' },
    { path: `examples/effects_and_props.${ext}`, content: buildEffectsAndPropsExample(config), language: 'code' },
    { path: `examples/replay_mocks.${ext}`, content: buildReplayMocksExample(config), language: 'code' },
    { path: `examples/ecosystem_threads.${ext}`, content: buildEcosystemThreadsExample(config), language: 'code' },
    { path: `examples/errors_and_types.${ext}`, content: buildErrorsAndTypesExample(config), language: 'code' },
    { path: `examples/math_utils.${ext}`, content: buildMathUtilsModule(config), language: 'code' },
    { path: `examples/modules_demo.${ext}`, content: buildModulesDemoExample(config), language: 'code' },
    { path: `examples/server.${ext}`, content: buildWebServerExample(config), language: 'code' },
    ...buildVsCodeExtensionFiles(config),
  ];
}

export function buildAgentsMd(config: LanguageConfig): string {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const k = config.keywords;
  return `# AGENTS.md — Writing & Verifying ${config.name} (\`.${ext}\`) Code

This guide helps AI coding agents write, check, and verify ${config.name} programs quickly with structured feedback.

## Fast Verification Loop
- Syntax + static effects + contracts as JSON: \`node ./bin/${cli}.mjs --check --json path/to/file.${ext}\`
- Inspect pure vs side-effecting functions & definition hashes: \`node ./bin/${cli}.mjs --effects path/to/file.${ext}\`
- Record deterministic capability capsule: \`node ./bin/${cli}.mjs --record out.replay.json path/to/file.${ext}\`
- Replay crash/run offline from capsule: \`node ./bin/${cli}.mjs --replay out.replay.json path/to/file.${ext}\`
- Compile pure numeric functions to WebAssembly binary: \`node ./bin/${cli}.mjs --wasm path/to/file.${ext} -o out.wasm\`
- Run exported WebAssembly function: \`node ./bin/${cli}.mjs --run-wasm out.wasm fib 10\`
- Run unit & property tests: \`node ./bin/${cli}.mjs test path/to/file_test.${ext}\`
- Compare interpreted vs V8 JS speed: \`node ./bin/${cli}.mjs --bench path/to/file.${ext}\`

## Core Syntax
- Variables: \`${k.let} x: int = 10\`
- Functions with effects & contracts: \`${k.fn} discount(price: num, pct: num) needs pure requires price >= 0 ensures result >= 0 { ${k.return} price * (1 - pct) }\`
- Capability mocking sandbox: \`with_mock({ db: {...}, net: {...}, time: 1700000000000, rand: [0.5], io: ["yes"] }, ${k.fn}() { ... })\`
- Functions: \`${k.fn} add(a: int, b: int) -> int { ${k.return} a + b }\`
- Arrow functions: \`${k.fn} double(x) => x * 2\`
- Pipelines: \`[1, 2, 3] |> map_fn |> sum\`
- Default parameters & destructuring: \`${k.fn} connect(host, port = 5432)\`, \`${k.let} [a, _] = pair\`, \`${k.let} { ok, errors } = res\`, \`${k.for} [k, v] ${k.in} entries(m)\`
- Resource cleanup: \`defer cleanup_fn()\` runs LIFO when enclosing scope exits (function return, throw, or script end)
- Assertions: \`expect(actual, expected, message?)\`
- Isolated tests: \`test_case("name", test_fn)\`
- Property tests with automatic shrinking: \`prop_test("name", "int"|"nat"|"str"|"list_int", predicate_fn, runs?)\`

## Backend Services & CLI Built-ins
- Routing, middleware & responses: \`router()\`, \`use(app, fn(req, next))\`, \`group(app, prefix, fn(sub))\`, \`route(app, method, pattern, handler)\`, \`dispatch(app, method, url, opts?)\`, \`json_response(status, data, headers?)\`, \`text_response(status, text, headers?)\`, \`html_response(status, html, headers?)\`, \`serve(port, app)\`
- Validation & URLs: \`validate(data, schema)\`, \`url_encode(s)\`, \`url_decode(s)\`, \`query_parse(q)\`, \`query_stringify(map)\`
- Auth & webhooks: \`jwt_sign(claims, secret, ttl_secs?)\`, \`jwt_verify(token, secret)\`, \`hmac_verify(secret, payload, sig_hex)\`
- CLI & resilience: \`parse_args(args?)\`, \`parallel_map(items, worker_fn)\`, \`retry(attempts, fn)\`

## Safety, Pattern Matching & Polyglot Built-ins (v3.6)
- Immutable bindings: \`const x = 10\`, \`const [a, b] = pair\`, \`const { k } = map\`
- Pattern matching: \`match expr { 200..=299 => "ok", "GET" | "HEAD" => "read", Ok(v) => v, Err(e) => e, Some(v) => v, None => null, x if x > 10 => "hi", _ => "other" }\`
- Result & Option: \`ok(v)\`, \`err(e)\`, \`some(v)\`, \`none()\`, \`is_ok(r)\`, \`is_err(r)\`, \`unwrap_or(r, fb)\`, \`result_unwrap(r)\`, \`result_map(r, fn)\`, \`try_call(fn)\`
- Backend resilience & events: \`rate_limiter(max, window_ms)\`, \`allow_request(lim, key, now_ms?)\`, \`event_bus()\`, \`on_event(bus, topic, fn)\`, \`emit_event(bus, topic, payload?)\`
- Data, stats & pipelines: \`percentile(list, p)\`, \`freq(list)\`, \`take(xs, n)\`, \`drop(xs, n)\`
- Web & DevOps CLI helpers: \`template(str, vars)\`, \`escape_html(text)\`, \`path_join(...parts)\`, \`glob_match(pattern, text)\`, \`semver_compare(a, b)\`, \`duration_ms(spec)\`, \`bytes_format(n)\`

## Safety & \`?\` Error Propagation (v3.7)
- Postfix \`?\` operator: unwraps \`Ok(v)\`/\`Some(v)\`, returns \`Err(e)\`/\`None\` early from enclosing function (runs \`defer\` LIFO; never swallowed by \`try/catch\`)
- Immutability, cloning & inspection: \`freeze(val)\`, \`is_frozen(val)\`, \`clone(val)\`, \`deep_equal(a, b)\`, \`dbg(valOrLabel, val?)\`, \`tap(val, fn)\`
- Railway combinators: \`option_from(val)\`, \`result_and_then(res, fn)\`, \`result_or_else(res, fn)\`, \`pipe_result(initial, fns)\`

## Full-Stack Tables, SSR HTML/CSS/Markdown, ETL & Cron (v3.8)
- Relational tables: \`table_create(name, cols)\`, \`table_insert(tbl, row)\`, \`table_select(tbl, { where, order_by, desc, offset, limit, columns })\`, \`table_update(tbl, where, patch)\`, \`table_delete(tbl, where)\`, \`table_join(left, right, leftKey, rightKey?, "inner"|"left")\`
- SSR & docs: \`html_el(tag, attrs, children)\`, \`html_raw(html)\`, \`html_doc(title, body, opts?)\`, \`markdown_to_html(md)\`, \`css_rule(sel, props)\`, \`slugify(text)\`
- ETL & automation: \`csv_stringify(rows, headers?)\`, \`pivot_sum(rows, groupKey, valueKey)\`, \`chunk(list, size)\`, \`pluck(rows, key)\`, \`flatten_deep(list)\`, \`cron_parse(expr)\`, \`cron_matches(expr, isoOrMs)\`, \`diff_lines(oldText, newText)\`

## Spread/Rest Syntax, Graphs, FSM, Cache & Search (v4.0)
- Modern syntax: \`[...xs, y]\`, \`{ ...base, name, role }\`, \`fn(...args)\`, rest params \`${k.fn} f(a, ...rest)\`, nullish assign \`x ??= fallback\`, power assign \`x **= 2\`
- Graphs: \`graph_new(directed?)\`, \`graph_add_edge(g, from, to, weight?)\`, \`graph_bfs(g, start)\`, \`graph_shortest_path(g, start, goal)\`, \`graph_topo_sort(g)\`
- FSM & LRU cache: \`fsm_create(initial, transitions)\`, \`fsm_can(fsm, event)\`, \`fsm_send(fsm, event)\`, \`cache_create(capacity)\`, \`cache_set(c, key, val)\`, \`cache_get(c, key)\`
- Search, matrix & compression: \`levenshtein(a, b)\`, \`fuzzy_search(items, query, key?)\`, \`tokenize_words(text)\`, \`bm25_search(docs, query, limit?)\`, \`mat_mul(a, b)\`, \`mat_transpose(m)\`, \`rle_encode(text)\`, \`rle_decode(enc)\`, \`histogram(nums, bins?)\`

## Color, Matrix Math, AI Stats, Base45 & 220 Built-ins (v4.1)
- Color: \`color_rgb(r, g, b)\`, \`color_hex(hexStr)\`
- Matrix algebra: \`matrix_det(m)\`, \`matrix_inv(m)\`, \`matrix_add(m1, m2)\`
- Statistics & AI: \`t_test(sample1, sample2)\`, \`anova(groups)\`, \`kmeans(points, k, maxIter?)\`, \`fft_mag(signal)\`
- Curves & Numerical: \`bezier_point(p0, p1, p2, p3, t)\`, \`solve_euler(y0, t0, t1, steps)\`, \`vector_dist(v1, v2, metric?)\`
- Encoding & Hashing: \`base45_encode(text)\`, \`base45_decode(encoded)\`, \`hash_murmur3(text)\`
- Data structures & DevOps: \`tree_flatten(node, childrenKey?)\`, \`tree_map(node, childrenKey?)\`, \`bloom_create(expectedItems, falsePositiveRate?)\`, \`cron_next(expr, fromEpochMs?)\`, \`schema_validate(data, schema)\`

## Effect Kinds
\`--effects\` and \`--check --json\` report reachable capabilities for every function:
- \`pure\` — no observable side effects
- \`io\` — \`print\`, \`input\`, \`read_line\`, \`dbg\`
- \`fs\` — \`read_file\`, \`write_file\`, \`append_file\`, \`file_exists\`, \`list_dir\`
- \`net\` — \`http_get\`, \`http_post\`, \`parallel_get\`, \`serve\`, \`serve_http\`
- \`db\` — \`db_open\`, \`db_set\`, \`db_get\`, \`db_del\`, \`db_keys\`, \`db_all\`
- \`time\` — \`now\`, \`sleep\`, \`clock\`, \`time\`, \`jwt_sign\`, \`jwt_verify\`
- \`rand\` — \`random\`, \`rand_int\`, \`uuid\`, \`prop_test\`
`;
}

export function buildLaunchDrafts(config: LanguageConfig, positioning: PositioningState) {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const snippet = buildHelloExample(config);
  const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

  const showHn = `Show HN: ${config.name} – ${positioning.pitch || config.tagline}

Hi HN,

I built ${config.name}, a small programming language designed for ${lowerFirst(positioning.audience)}.

What makes it different:
${positioning.differentiator}

Here is what it looks like:

${snippet}

It ships with a zero-dependency Node CLI (\`${cli} hello.${ext}\`), an interactive REPL, readable JavaScript transpilation, and line-exact compiler errors with fix hints.

Try it or check out the spec: ${config.repoUrl || 'https://github.com/your-org/' + cli}

I would love honest feedback on the syntax choices, error messages, and what standard library helpers you would expect in v0.2.`;

  const reddit = `Title: I designed ${config.name} (v${config.version}) — a ${lowerFirst(positioning.niche)} language with a working CLI and JS transpiler

I started building ${config.name} because I wanted a language that feels natural for ${lowerFirst(positioning.audience)} without sacrificing clean tooling.

Key design choices:
- Block style: ${config.blockStyle}
- Comments: ${config.commentStyle === 'hash' ? '#' : '//'}
- Pipe operator (|>): ${config.pipeOperator ? 'Yes' : 'No'}
- Optional type annotations: ${config.typeAnnotations ? 'Yes' : 'No'}
- Target: Zero-dependency interpreter + ES2022 JS transpiler

Sample program (\`hello.${ext}\`):

\`\`\`
${snippet}
\`\`\`

Feedback welcome — especially around naming, edge cases in the grammar, and docs clarity!`;

  const social = `Introducing ${config.name} v${config.version} — ${positioning.pitch || config.tagline}

- .${ext} files with clean ${config.blockStyle} syntax
- Zero-dependency CLI: npm i -g ${cli}
- Compiles straight to readable JavaScript
- Built-in REPL & friendly error hints

Repo & docs: ${config.repoUrl || 'https://github.com/your-org/' + cli}`;

  const releaseNotes = `## ${config.name} v${config.version} — Initial Public Release

### Highlights
- Complete lexer, recursive-descent parser, interpreter, and JS transpiler
- Standalone CLI runner (\`${cli}\`) with interactive REPL support
- ${STDLIB_ENTRIES.length} built-in standard library functions across Core, Math, Strings, and Collections
- Formal language specification (\`LANGUAGE_SPEC.md\`) and runnable examples

### Quick Start
\`\`\`bash
npm install -g ${cli}
${cli} examples/hello.${ext}
\`\`\`

### Next Up (v0.2 Roadmap)
- Module imports across multiple \`.${ext}\` files
- VS Code syntax highlighting extension
- Package manager & community cookbook`;

  return { showHn, reddit, social, releaseNotes };
}

// Pure-TS uncompressed ZIP builder with CRC32 (zero external dependencies)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export interface ZipInputFile {
  path: string;
  content: string | Uint8Array;
}

export interface VsixMeta {
  id?: string;
  publisher?: string;
  version?: string;
  displayName?: string;
  description?: string;
  categories?: string[];
  tags?: string[];
  vscodeEngine?: string;
}

function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeVsixToken(value: string, fallback: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || fallback
  );
}

const OPC_CONTENT_TYPES: Record<string, string> = {
  '.json': 'application/json',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.cjs': 'application/javascript',
  '.ts': 'text/plain',
  '.tsx': 'text/plain',
  '.jsx': 'text/plain',
  '.css': 'text/css',
  '.html': 'text/html',
  '.md': 'text/markdown',
  '.txt': 'text/plain',
  '.xml': 'text/xml',
  '.vsixmanifest': 'text/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.wasm': 'application/wasm',
};

export function createZipBytes(files: ZipInputFile[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const normalizedPath = file.path.replace(/\\/g, '/').replace(/^\/+/, '');
    const nameBytes = encoder.encode(normalizedPath);
    const dataBytes = typeof file.content === 'string' ? encoder.encode(file.content) : file.content;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // stored (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + endRecord.length;
  const result = new Uint8Array(totalLen);
  let cursor = 0;
  for (const p of localParts) {
    result.set(p, cursor);
    cursor += p.length;
  }
  for (const p of centralParts) {
    result.set(p, cursor);
    cursor += p.length;
  }
  result.set(endRecord, cursor);
  return result;
}

export function createVsixBytes(inputFiles: ZipInputFile[], meta: VsixMeta = {}): Uint8Array {
  const decoder = new TextDecoder();
  const normalized: ZipInputFile[] = inputFiles.map((f) => ({
    path: f.path.replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/^\/+/, '').replace(/^extension\//, ''),
    content: f.content,
  }));

  let pkgData: Record<string, unknown> | null = null;
  const pkgFile = normalized.find((f) => f.path === 'package.json');
  if (pkgFile) {
    try {
      const raw = typeof pkgFile.content === 'string' ? pkgFile.content : decoder.decode(pkgFile.content);
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') pkgData = parsed as Record<string, unknown>;
    } catch {
      pkgData = null;
    }
  }

  const id = sanitizeVsixToken(
    meta.id || (typeof pkgData?.name === 'string' ? pkgData.name : '') || 'custom-extension',
    'custom-extension'
  );
  const publisher = sanitizeVsixToken(
    meta.publisher || (typeof pkgData?.publisher === 'string' ? pkgData.publisher : '') || 'local-dev',
    'local-dev'
  );
  const version = String(
    meta.version || (typeof pkgData?.version === 'string' ? pkgData.version : '') || '1.0.0'
  ).trim();
  const displayName = String(
    meta.displayName || (typeof pkgData?.displayName === 'string' ? pkgData.displayName : '') || id
  ).trim();
  const description = String(
    meta.description ||
      (typeof pkgData?.description === 'string' ? pkgData.description : '') ||
      `Packaged VS Code extension containing ${normalized.length} file(s).`
  ).trim();
  const vscodeEngine = String(
    meta.vscodeEngine ||
      (pkgData?.engines && typeof (pkgData.engines as Record<string, unknown>).vscode === 'string'
        ? (pkgData.engines as Record<string, unknown>).vscode
        : '') ||
      '^1.80.0'
  ).trim();
  const categories =
    meta.categories && meta.categories.length > 0
      ? meta.categories
      : Array.isArray(pkgData?.categories)
        ? (pkgData.categories as unknown[]).map(String)
        : ['Other'];
  const tags = meta.tags && meta.tags.length > 0 ? meta.tags : [];

  const extEntries: ZipInputFile[] = normalized.map((f) => ({
    path: `extension/${f.path}`,
    content: f.content,
  }));

  if (!pkgFile) {
    const synthesizedPkg = {
      name: id,
      displayName,
      publisher,
      description,
      version,
      engines: { vscode: vscodeEngine },
      categories,
    };
    extEntries.unshift({
      path: 'extension/package.json',
      content: JSON.stringify(synthesizedPkg, null, 2),
    });
  } else if (pkgData && typeof pkgData.publisher !== 'string') {
    const patched = { ...pkgData, publisher };
    const idx = extEntries.findIndex((f) => f.path === 'extension/package.json');
    if (idx >= 0) {
      extEntries[idx] = { path: 'extension/package.json', content: JSON.stringify(patched, null, 2) };
    }
  }

  const hasReadme = extEntries.some((f) => f.path.toLowerCase() === 'extension/readme.md');
  if (!hasReadme) {
    const fileList = normalized.map((f) => `- \`${f.path}\``).join('\n');
    extEntries.push({
      path: 'extension/README.md',
      content: `# ${displayName}\n\n${description}\n\n## Packaged Files\n\n${fileList}\n`,
    });
  }

  const hasLicense = extEntries.some((f) => /^extension\/license(\..+)?$/i.test(f.path));
  const hasChangelog = extEntries.some((f) => /^extension\/changelog\.md$/i.test(f.path));
  const iconRel = typeof pkgData?.icon === 'string' ? pkgData.icon.replace(/^\.\//, '') : 'icon.png';
  const iconEntry = extEntries.find((f) => f.path.toLowerCase() === `extension/${iconRel.toLowerCase()}`);

  const seenExts = new Set<string>(['vsixmanifest', 'json', 'md']);
  const overrides: string[] = [];
  for (const f of extEntries) {
    const slash = f.path.lastIndexOf('/');
    const base = f.path.slice(slash + 1);
    const dot = base.lastIndexOf('.');
    if (dot > 0) {
      seenExts.add(base.slice(dot + 1).toLowerCase());
    } else if (/^license$/i.test(base)) {
      overrides.push(`  <Override PartName="/${escapeXml(f.path)}" ContentType="text/plain" />`);
    }
  }

  const contentTypeDefaults = Array.from(seenExts)
    .sort()
    .map((ext) => {
      const mime = OPC_CONTENT_TYPES[`.${ext}`] || 'application/octet-stream';
      return `  <Default Extension="${escapeXml(ext)}" ContentType="${escapeXml(mime)}" />`;
    })
    .join('\n');

  const contentTypesXml = `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
${contentTypeDefaults}
${overrides.join('\n')}${overrides.length > 0 ? '\n' : ''}</Types>
`;

  const assetLines = [
    '    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />',
    '    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />',
  ];
  if (hasChangelog) {
    const cl = extEntries.find((f) => /^extension\/changelog\.md$/i.test(f.path))!;
    assetLines.push(
      `    <Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="${escapeXml(cl.path)}" Addressable="true" />`
    );
  }
  if (hasLicense) {
    const lic = extEntries.find((f) => /^extension\/license(\..+)?$/i.test(f.path))!;
    assetLines.push(
      `    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="${escapeXml(lic.path)}" Addressable="true" />`
    );
  }
  if (iconEntry) {
    assetLines.push(
      `    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="${escapeXml(iconEntry.path)}" Addressable="true" />`
    );
  }

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${escapeXml(id)}" Version="${escapeXml(version)}" Publisher="${escapeXml(publisher)}" />
    <DisplayName>${escapeXml(displayName)}</DisplayName>
    <Description xml:space="preserve">${escapeXml(description)}</Description>
    <Tags>${escapeXml(tags.join(','))}</Tags>
    <Categories>${escapeXml(categories.join(','))}</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${escapeXml(vscodeEngine)}" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace" />
      <Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.EnabledApiProposals" Value="" />
    </Properties>
    ${hasLicense ? `<License>${escapeXml(extEntries.find((f) => /^extension\/license(\..+)?$/i.test(f.path))!.path)}</License>` : ''}
    ${iconEntry ? `<Icon>${escapeXml(iconEntry.path)}</Icon>` : ''}
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
${assetLines.join('\n')}
  </Assets>
</PackageManifest>
`;

  return createZipBytes([
    { path: '[Content_Types].xml', content: contentTypesXml },
    { path: 'extension.vsixmanifest', content: manifestXml },
    ...extEntries,
  ]);
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcInput = out.subarray(4, 8 + data.length);
  view.setUint32(8 + data.length, crc32(crcInput), false);
  return out;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function zlibStore(raw: Uint8Array): Uint8Array {
  const blocks: Uint8Array[] = [];
  const maxBlock = 65535;
  for (let offset = 0; offset < raw.length; offset += maxBlock) {
    const end = Math.min(offset + maxBlock, raw.length);
    const len = end - offset;
    const isFinal = end === raw.length ? 1 : 0;
    const hdr = new Uint8Array(5);
    hdr[0] = isFinal;
    hdr[1] = len & 0xff;
    hdr[2] = (len >>> 8) & 0xff;
    const nlen = ~len & 0xffff;
    hdr[3] = nlen & 0xff;
    hdr[4] = (nlen >>> 8) & 0xff;
    blocks.push(hdr, raw.subarray(offset, end));
  }
  const totalPayload = blocks.reduce((s, b) => s + b.length, 0);
  const out = new Uint8Array(2 + totalPayload + 4);
  out[0] = 0x78;
  out[1] = 0x01;
  let cursor = 2;
  for (const b of blocks) {
    out.set(b, cursor);
    cursor += b.length;
  }
  new DataView(out.buffer).setUint32(cursor, adler32(raw), false);
  return out;
}

export function buildExtensionIconPng(): Uint8Array {
  const size = 128;
  const stride = 1 + size * 4;
  const raw = new Uint8Array(stride * size);

  const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  };

  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const idx = y * stride + 1 + x * 4;
      // Rounded square mask (radius 24)
      const cx = Math.max(24, Math.min(size - 25, x));
      const cy = Math.max(24, Math.min(size - 25, y));
      const cornerDist = Math.hypot(x - cx, y - cy);
      if (cornerDist > 24.5) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }
      const alpha = cornerDist > 23.5 ? Math.round((24.5 - cornerDist) * 255) : 255;

      // Deep slate-to-indigo diagonal gradient
      const g = (x + y) / (2 * size);
      let r = Math.round(15 + g * 18);
      let gr = Math.round(23 + g * 45);
      let b = Math.round(42 + g * 115);

      // Subtle inner border ring
      if (cornerDist > 20.5 && cornerDist <= 23.5) {
        r = Math.min(255, r + 40);
        gr = Math.min(255, gr + 70);
        b = Math.min(255, b + 115);
      }

      // Crisp white geometric "K" glyph
      const dStem = distToSegment(x, y, 42, 32, 42, 96);
      const dTop = distToSegment(x, y, 48, 64, 86, 32);
      const dBot = distToSegment(x, y, 48, 64, 86, 96);
      const glyphDist = Math.min(dStem, dTop, dBot);

      if (glyphDist <= 7.8) {
        const blend = glyphDist <= 6.2 ? 1 : (7.8 - glyphDist) / 1.6;
        // Accent sky tint on lower diagonal
        const tr = dBot <= dStem && dBot <= dTop ? 96 : 248;
        const tg = dBot <= dStem && dBot <= dTop ? 165 : 250;
        const tb = dBot <= dStem && dBot <= dTop ? 250 : 252;
        r = Math.round(r * (1 - blend) + tr * blend);
        gr = Math.round(gr * (1 - blend) + tg * blend);
        b = Math.round(b * (1 - blend) + tb * blend);
      }

      raw[idx] = r;
      raw[idx + 1] = gr;
      raw[idx + 2] = b;
      raw[idx + 3] = alpha;
    }
  }

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, size, false);
  iv.setUint32(4, size, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const cIhdr = pngChunk('IHDR', ihdr);
  const cIdat = pngChunk('IDAT', zlibStore(raw));
  const cIend = pngChunk('IEND', new Uint8Array(0));

  const out = new Uint8Array(sig.length + cIhdr.length + cIdat.length + cIend.length);
  let pos = 0;
  for (const part of [sig, cIhdr, cIdat, cIend]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

export function buildVsCodeVsixBytes(config: LanguageConfig, publisherOverride?: string): Uint8Array {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const publisher = sanitizeVsixToken(publisherOverride || config.author || cli, cli);

  const vsFiles: ZipInputFile[] = buildVsCodeExtensionFiles(config).map((f) => {
    const rel = f.path.replace(/^editors\/vscode\//, '');
    if (rel === 'package.json') {
      const parsed = JSON.parse(f.content) as Record<string, unknown>;
      parsed.publisher = publisher;
      return { path: rel, content: JSON.stringify(parsed, null, 2) };
    }
    return { path: rel, content: f.content };
  });

  // Include 128x128 PNG Marketplace icon & bundled standalone CLI for LSP
  vsFiles.push({ path: 'icon.png', content: buildExtensionIconPng() });
  vsFiles.push({ path: `bin/${cli}.mjs`, content: buildStandaloneCLI(config) });

  return createVsixBytes(vsFiles, {
    id: `${cli}-vscode`,
    publisher,
    version: config.version || '1.0.0',
    displayName: config.name,
    description: `Syntax highlighting, autocomplete, hover docs, and diagnostics for ${config.name} (.${ext})`,
    categories: ['Programming Languages'],
    tags: [cli, ext, 'programming language', 'syntax highlighting', 'lsp'],
    vscodeEngine: '^1.80.0',
  });
}

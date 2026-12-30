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
  sanitizeCli,
  sanitizeExtension,
} from './presets';
import { STDLIB_ENTRIES } from './stdlib';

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
      test: `node ./bin/${cli}.mjs examples/hello.${ext} && node ./bin/${cli}.mjs examples/errors_and_types.${ext} && node ./bin/${cli}.mjs examples/modules_demo.${ext}`,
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
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';

const CONFIG = ${cfgJson};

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
      const sl = line, sc = col; let raw = '';
      while (i < src.length && (isDigit(peek()) || peek() === '.')) raw += adv();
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
    if (['==', '!=', '<=', '>=', '&&', '||', '->', '=>', '**', '+=', '-=', '*=', '/='].includes(two) || (CONFIG.pipeOperator && two === '|>')) {
      tokens.push({ kind: 'OP', lexeme: two, line, col }); adv(); adv(); continue;
    }
    if ('+-*/%<>=!'.includes(ch)) { tokens.push({ kind: 'OP', lexeme: adv(), line, col }); continue; }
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
          const out = handler({ method: req.method || 'GET', path: url.pathname, url: req.url || '/', headers: req.headers, body });
          if (out && typeof out === 'object' && !Array.isArray(out)) {
            res.writeHead(Number(out.status || 200), { 'Content-Type': String(out.type || 'text/plain; charset=utf-8') });
            res.end(String(out.body ?? ''));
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
    if (!checkP(')')) { do { const name = adv().lexeme; const typeAnn = skipType(); ps.push({ name, typeAnn }); } while (matchP(',')); }
    expectP(')');
    return ps;
  }

  function parseFnDecl() {
    const name = adv().lexeme; const params = parseParams();
    const returnType = (CONFIG.typeAnnotations && matchOp('->')) ? adv().lexeme : null;
    if (matchOp('=>')) {
      const expr = parseExpr(); matchP(';'); skipNL();
      return { kind: 'Fn', name, params, returnType, body: [{ kind: 'Return', val: expr }] };
    }
    const body = parseBlock();
    if (CONFIG.blockStyle === 'keywords') matchKw('end');
    skipNL();
    return { kind: 'Fn', name, params, returnType, body };
  }

  function parseStmt() {
    skipNL();
    if (matchKw('let')) {
      const name = adv().lexeme; const typeAnn = skipType(); matchOp('=');
      const init = parseExpr(); matchP(';'); skipNL();
      return { kind: 'Let', name, typeAnn, init };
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
      const v = adv().lexeme; matchKw('in');
      const iter = parseExpr(); const body = parseBlock();
      if (CONFIG.blockStyle === 'keywords') matchKw('end');
      skipNL();
      return { kind: 'For', v, iter, body };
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
    const expr = parseExpr();
    if (['=', '+=', '-=', '*=', '/='].some(checkOp)) {
      const op = adv().lexeme;
      const val = parseExpr(); matchP(';'); skipNL();
      return { kind: 'Assign', target: expr, op, val };
    }
    matchP(';'); skipNL();
    return { kind: 'Expr', expr };
  }

  function parseExpr() {
    let e = parseOr();
    while (CONFIG.pipeOperator && matchOp('|>')) e = { kind: 'Pipe', l: e, r: parseOr() };
    return e;
  }
  function parseOr() { let e = parseAnd(); while (checkKw('or') || checkOp('||')) { adv(); e = { kind: 'Bin', op: 'or', l: e, r: parseAnd() }; } return e; }
  function parseAnd() { let e = parseEq(); while (checkKw('and') || checkOp('&&')) { adv(); e = { kind: 'Bin', op: 'and', l: e, r: parseEq() }; } return e; }
  function parseEq() { let e = parseCmp(); while (checkOp('==') || checkOp('!=')) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parseCmp() }; return e; }
  function parseCmp() { let e = parseAdd(); while (['<','<=','>','>='].some(checkOp)) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parseAdd() }; return e; }
  function parseAdd() { let e = parseMul(); while (checkOp('+') || checkOp('-')) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parseMul() }; return e; }
  function parseMul() { let e = parsePow(); while (checkOp('*') || checkOp('/') || checkOp('%')) e = { kind: 'Bin', op: adv().lexeme, l: e, r: parsePow() }; return e; }
  function parsePow() { let e = parseUnary(); if (matchOp('**')) e = { kind: 'Bin', op: '**', l: e, r: parsePow() }; return e; }
  function parseUnary() {
    if (checkOp('-') || checkOp('!') || checkKw('not')) { const o = adv(); return { kind: 'Un', op: o.kind === 'KEYWORD' ? 'not' : o.lexeme, x: parseUnary() }; }
    return parsePost();
  }
  function parsePost() {
    let e = parsePrim();
    while (true) {
      if (matchP('(')) { const args = []; if (!checkP(')')) { do { args.push(parseExpr()); } while (matchP(',')); } expectP(')'); e = { kind: 'Call', fn: e, args }; }
      else if (matchP('[')) { const idx = parseExpr(); expectP(']'); e = { kind: 'Idx', tgt: e, idx }; }
      else if (matchP('.')) { e = { kind: 'Mem', tgt: e, prop: adv().lexeme }; }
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
    if (t.kind === 'IDENT' || (t.kind === 'KEYWORD' && t.value === 'print')) { adv(); return { kind: 'Id', name: t.lexeme }; }
    if (matchP('(')) { const e = parseExpr(); expectP(')'); return e; }
    if (matchP('[')) { const els = []; if (!checkP(']')) { do { if (checkP(']')) break; els.push(parseExpr()); } while (matchP(',')); } expectP(']'); return { kind: 'List', els }; }
    if (matchP('{')) {
      const ents = [];
      if (!checkP('}')) { do { if (checkP('}')) break; const kt = adv(); expectP(':'); ents.push([kt.kind === 'STRING' ? kt.value : kt.lexeme, parseExpr()]); } while (matchP(',')); }
      expectP('}'); return { kind: 'Map', ents };
    }
    throw new Error(\`Line \${t.line}: unexpected token "\${t.lexeme}"\`);
  }

  const body = [];
  skipNL();
  while (peek().kind !== 'EOF') { body.push(parseStmt()); skipNL(); }
  return body;
}

function transpile(stmts, lvl = 0) {
  const pad = '  '.repeat(lvl);
  const emitE = (e) => {
    if (e.kind === 'Lit') return JSON.stringify(e.v);
    if (e.kind === 'Str') return CONFIG.stringInterpolation && e.v.includes('{')
      ? '\`' + e.v.replace(/\\{([^}]+)\\}/g, (_, inner) => '\${' + emitE(parseProgram(inner)[0].expr) + '}') + '\`'
      : JSON.stringify(e.v);
    if (e.kind === 'Id') return e.name;
    if (e.kind === 'This') return 'this';
    if (e.kind === 'List') return '[' + e.els.map(emitE).join(', ') + ']';
    if (e.kind === 'Map') return '{ ' + e.ents.map(([k, v]) => JSON.stringify(k) + ': ' + emitE(v)).join(', ') + ' }';
    if (e.kind === 'Un') return (e.op === 'not' ? '!' : e.op) + emitE(e.x);
    if (e.kind === 'Pipe') return e.r.kind === 'Call'
      ? emitE(e.r.fn) + '(' + [emitE(e.l), ...e.r.args.map(emitE)].join(', ') + ')'
      : emitE(e.r) + '(' + emitE(e.l) + ')';
    if (e.kind === 'Bin') {
      const op = { and: '&&', or: '||', '==': '===', '!=': '!==' }[e.op] ?? e.op;
      return '(' + emitE(e.l) + ' ' + op + ' ' + emitE(e.r) + ')';
    }
    if (e.kind === 'Call') return emitE(e.fn) + '(' + e.args.map(emitE).join(', ') + ')';
    if (e.kind === 'Idx') return emitE(e.tgt) + '[' + emitE(e.idx) + ']';
    if (e.kind === 'Mem') return emitE(e.tgt) + '.' + e.prop;
    if (e.kind === 'FnExpr') return '(' + e.params.map((p) => typeof p === 'string' ? p : p.name).join(', ') + ') => {\\n' + transpile(e.body, lvl + 1) + '\\n' + pad + '}';
    return 'null';
  };
  return stmts.map((s) => {
    if (s.kind === 'Let') return pad + 'let ' + s.name + ' = ' + emitE(s.init) + ';';
    if (s.kind === 'Assign') return pad + emitE(s.target) + ' ' + s.op + ' ' + emitE(s.val) + ';';
    if (s.kind === 'Fn') return pad + 'function ' + s.name + '(' + s.params.map((p) => typeof p === 'string' ? p : p.name).join(', ') + ') {\\n' + transpile(s.body, lvl + 1) + '\\n' + pad + '}';
    if (s.kind === 'Class') {
      const ms = s.methods.map((m) => '  ' + pad + (m.name === 'init' ? 'constructor' : m.name) + '(' + m.params.map((p) => typeof p === 'string' ? p : p.name).join(', ') + ') {\\n' + transpile(m.body, lvl + 2) + '\\n  ' + pad + '}').join('\\n\\n');
      return pad + 'class ' + s.name + ' {\\n' + ms + '\\n' + pad + '}';
    }
    if (s.kind === 'If') {
      const head = s.branches.map((b, idx) => (idx === 0 ? pad + 'if (' : pad + '} else if (') + emitE(b.test) + ') {\\n' + transpile(b.body, lvl + 1)).join('\\n');
      return head + (s.elseBody ? '\\n' + pad + '} else {\\n' + transpile(s.elseBody, lvl + 1) : '') + '\\n' + pad + '}';
    }
    if (s.kind === 'For') return pad + 'for (const ' + s.v + ' of ' + emitE(s.iter) + ') {\\n' + transpile(s.body, lvl + 1) + '\\n' + pad + '}';
    if (s.kind === 'While') return pad + 'while (' + emitE(s.test) + ') {\\n' + transpile(s.body, lvl + 1) + '\\n' + pad + '}';
    if (s.kind === 'Return') return pad + 'return' + (s.val ? ' ' + emitE(s.val) : '') + ';';
    if (s.kind === 'Print') return pad + 'console.log(' + s.args.map(emitE).join(', ') + ');';
    if (s.kind === 'Break') return pad + 'break;';
    if (s.kind === 'Continue') return pad + 'continue;';
    if (s.kind === 'Throw') return pad + 'throw ' + emitE(s.val) + ';';
    if (s.kind === 'Try') {
      let out = pad + 'try {\\n' + transpile(s.tryBody, lvl + 1) + '\\n' + pad + '}';
      if (s.catchBody) out += ' catch' + (s.catchVar ? ' (' + s.catchVar + ')' : '') + ' {\\n' + transpile(s.catchBody, lvl + 1) + '\\n' + pad + '}';
      if (s.finallyBody) out += ' finally {\\n' + transpile(s.finallyBody, lvl + 1) + '\\n' + pad + '}';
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
  const assign = (env, name, val) => {
    for (let c = env; c; c = c.__parent) if (c.has(name)) { c.set(name, val); return; }
    throw new Error(\`Cannot assign undeclared "\${name}"\`);
  };
  const applyOp = (cur, op, rhs) => op === '+=' ? cur + rhs : op === '-=' ? cur - rhs : op === '*=' ? cur * rhs : op === '/=' ? cur / rhs : rhs;

  const makeFn = (params, body, env, selfObj, returnType, fnName = 'fn') => (...args) => {
    const local = new Map(); local.__parent = env;
    if (selfObj) local.set('__this__', selfObj);
    params.forEach((p, idx) => {
      const pname = typeof p === 'string' ? p : p.name;
      const ptype = typeof p === 'string' ? null : p.typeAnn;
      const val = args[idx] ?? null;
      checkType(val, ptype, \`parameter "\${pname}" of \${fnName}()\`);
      local.set(pname, val);
    });
    try { for (const b of body) evalS(b, local); } catch (sig) {
      if (sig instanceof ReturnSig) {
        checkType(sig.value, returnType, \`return value of \${fnName}()\`);
        return sig.value;
      }
      throw sig;
    }
    if (returnType && returnType !== 'void' && returnType !== 'any' && returnType !== 'null') {
      checkType(null, returnType, \`return value of \${fnName}()\`);
    }
    return null;
  };

  function evalS(s, env) {
    if (s.kind === 'Let') {
      const v = evalE(s.init, env);
      checkType(v, s.typeAnn, \`variable "\${s.name}"\`);
      env.set(s.name, v);
      return v;
    }
    if (s.kind === 'Assign') {
      const rhs = evalE(s.val, env);
      if (s.target.kind === 'Id') assign(env, s.target.name, s.op === '=' ? rhs : applyOp(lookup(env, s.target.name), s.op, rhs));
      else if (s.target.kind === 'Idx') {
        const t = evalE(s.target.tgt, env), k = evalE(s.target.idx, env);
        t[k] = s.op === '=' ? rhs : applyOp(t[k], s.op, rhs);
      } else if (s.target.kind === 'Mem') {
        const t = evalE(s.target.tgt, env);
        t[s.target.prop] = s.op === '=' ? rhs : applyOp(t[s.target.prop], s.op, rhs);
      }
      return rhs;
    }
    if (s.kind === 'Fn') { const fn = makeFn(s.params, s.body, env, null, s.returnType, s.name); env.set(s.name, fn); return fn; }
    if (s.kind === 'Class') {
      const methodMap = new Map(s.methods.map((m) => [m.name, m]));
      const ctor = (...args) => {
        const inst = {};
        Object.defineProperty(inst, '__className', { value: s.name, enumerable: false });
        for (const [mn, m] of methodMap) {
          if (mn !== 'init') Object.defineProperty(inst, mn, { value: makeFn(m.params, m.body, env, inst, m.returnType, mn), enumerable: false });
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
      for (const item of evalE(s.iter, env)) {
        env.set(s.v, item);
        try { for (const b of s.body) evalS(b, env); } catch (sig) { if (sig instanceof BreakSig) break; if (sig instanceof ContSig) continue; throw sig; }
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
        return e.v.replace(/\\{([^}]+)\\}/g, (_, inner) => String(parseAndRun(inner, env)));
      }
      return e.v;
    }
    if (e.kind === 'This') return lookup(env, '__this__');
    if (e.kind === 'Id') return lookup(env, e.name);
    if (e.kind === 'FnExpr') return makeFn(e.params, e.body, env);
    if (e.kind === 'List') return e.els.map((x) => evalE(x, env));
    if (e.kind === 'Map') return Object.fromEntries(e.ents.map(([k, v]) => [k, evalE(v, env)]));
    if (e.kind === 'Un') return e.op === '-' ? -evalE(e.x, env) : !evalE(e.x, env);
    if (e.kind === 'Pipe') {
      const val = evalE(e.l, env);
      if (e.r.kind === 'Call') return evalE(e.r.fn, env)(val, ...e.r.args.map((a) => evalE(a, env)));
      return evalE(e.r, env)(val);
    }
    if (e.kind === 'Bin') {
      if (e.op === 'and') return evalE(e.l, env) && evalE(e.r, env);
      if (e.op === 'or') return evalE(e.l, env) || evalE(e.r, env);
      const l = evalE(e.l, env), r = evalE(e.r, env);
      if (e.op === '**') return Math.pow(l, r);
      return { '+': l + r, '-': l - r, '*': l * r, '/': l / r, '%': l % r, '==': l === r, '!=': l !== r, '<': l < r, '<=': l <= r, '>': l > r, '>=': l >= r }[e.op];
    }
    if (e.kind === 'Call') return evalE(e.fn, env)(...e.args.map((a) => evalE(a, env)));
    if (e.kind === 'Idx') return evalE(e.tgt, env)[evalE(e.idx, env)];
    if (e.kind === 'Mem') {
      const t = evalE(e.tgt, env);
      if (typeof t === 'string') {
        if (e.prop === 'upper') return () => t.toUpperCase();
        if (e.prop === 'lower') return () => t.toLowerCase();
        if (e.prop === 'trim') return () => t.trim();
        if (e.prop === 'split') return (sep = ' ') => t.split(sep);
      }
      if (Array.isArray(t) && e.prop === 'push') return (v) => { t.push(v); return t; };
      if (Array.isArray(t) && e.prop === 'pop') return () => t.pop() ?? null;
      if (Array.isArray(t) && e.prop === 'join') return (sep = ', ') => t.join(sep);
      return t[e.prop];
    }
    return null;
  }

  let last = null;
  for (const s of stmts) last = evalS(s, globalEnv);
  return last;
}

const args = process.argv.slice(2);
if (args[0] === '--version' || args[0] === '-v') {
  console.log(\`\${CONFIG.name} \${CONFIG.version}\`);
} else if (args[0] === '--check') {
  if (!args[1]) { console.error('Usage: ${cli} --check <file.${ext}>'); process.exit(1); }
  const fullPath = path.resolve(process.cwd(), args[1]);
  parseProgram(fs.readFileSync(fullPath, 'utf8'));
  console.log(\`OK: \${args[1]} parsed cleanly.\`);
} else if (args[0] === '--compile' || args[0] === '-c') {
  if (!args[1]) { console.error('Usage: ${cli} --compile <file.${ext}>'); process.exit(1); }
  const src = fs.readFileSync(path.resolve(process.cwd(), args[1]), 'utf8');
  console.log(\`// Compiled from \${CONFIG.name} v\${CONFIG.version}\\n\` + transpile(parseProgram(src)));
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
statement   = var_decl | fn_decl | class_decl | if_stmt | for_stmt
            | while_stmt | return_stmt | print_stmt | break_stmt
            | continue_stmt | assign_stmt | expr_stmt ;

var_decl    = "${k.let}" IDENT [ ":" type ] "=" expr ;
fn_decl     = "${k.fn}" IDENT "(" [ params ] ")" [ "->" type ] block ;
if_stmt     = "${k.if}" expr block { "${k.elif}" expr block } [ "${k.else}" block ] ;
for_stmt    = "${k.for}" IDENT "${k.in}" expr block ;
while_stmt  = "${k.while}" expr block ;
return_stmt = "${k.return}" [ expr ] ;
print_stmt  = "${k.print}" ( "(" args ")" | args ) ;
expr        = pipe ;
pipe        = or_expr { "|>" or_expr } ;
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
  const hello = buildHelloExample(config);
  const fib = buildFibonacciExample(config);

  return `# ${config.name}

> ${positioning.pitch || config.tagline}

Built for **${positioning.audience}**. ${positioning.differentiator}

## Install

\`\`\`bash
npm install -g ${cli}
\`\`\`

Or run directly from this repository without installing globally:

\`\`\`bash
node ./bin/${cli}.mjs examples/hello.${ext}
\`\`\`

## Quick Example

Save as \`hello.${ext}\`:

\`\`\`${ext}
${hello}
\`\`\`

Run it:

\`\`\`bash
${cli} hello.${ext}
\`\`\`

## Recursion & Lists

\`\`\`${ext}
${fib}
\`\`\`

## Why ${config.name}?

- **Readable syntax:** Designed around ${config.blockStyle === 'indent' ? 'indentation blocks' : config.blockStyle === 'braces' ? 'clean curly-brace blocks' : `prose-friendly \`${config.keywords.end}\` blocks`} and ${config.commentStyle === 'hash' ? '`#`' : '`//`'} comments.
- **Zero-dependency CLI:** Runs anywhere Node 18+ is installed.
- **JavaScript target:** Transpiles cleanly to readable ES2022 JavaScript.
- **Helpful errors:** Clear line/column diagnostics with plain-English fix hints.

## Publishing to npm

\`\`\`bash
npm login
npm publish --access public
\`\`\`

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

export function buildPackageFiles(config: LanguageConfig, positioning: PositioningState): PackageFile[] {
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  return [
    { path: 'package.json', content: buildPackageJson(config), language: 'json' },
    { path: `bin/${cli}.mjs`, content: buildStandaloneCLI(config), language: 'js' },
    { path: 'README.md', content: buildReadme(config, positioning), language: 'md' },
    { path: 'LANGUAGE_SPEC.md', content: buildLanguageSpec(config), language: 'md' },
    { path: 'PUBLISHING_GUIDE.md', content: buildPublishingGuide(config), language: 'md' },
    { path: `examples/hello.${ext}`, content: buildHelloExample(config), language: 'code' },
    { path: `examples/fibonacci.${ext}`, content: buildFibonacciExample(config), language: 'code' },
    { path: `examples/tic_tac_toe.${ext}`, content: buildTicTacToeExample(config), language: 'code' },
    { path: `examples/errors_and_types.${ext}`, content: buildErrorsAndTypesExample(config), language: 'code' },
    { path: `examples/math_utils.${ext}`, content: buildMathUtilsModule(config), language: 'code' },
    { path: `examples/modules_demo.${ext}`, content: buildModulesDemoExample(config), language: 'code' },
    { path: `examples/server.${ext}`, content: buildWebServerExample(config), language: 'code' },
  ];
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

export function createZipBytes(files: { path: string; content: string }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path);
    const dataBytes = encoder.encode(file.content);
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

#!/usr/bin/env node
/**
 * Kovrent v3.4.0 — Standalone Compiler & Runtime
 * Zero external dependencies.
 * Usage:
 *   node ./bin/kovrent.mjs hello.kvt
 *   node ./bin/kovrent.mjs --compile hello.kvt
 *   node ./bin/kovrent.mjs --eval 'print("Hello")'
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { MessageChannel, receiveMessageOnPort, Worker } from 'node:worker_threads';

const CONFIG = {
  "id": "kovrent",
  "name": "Kovrent",
  "extension": "kvt",
  "cliCommand": "kovrent",
  "version": "3.4.0",
  "author": "Kovrent Contributors",
  "license": "MIT",
  "tagline": "A Go-inspired language for Backend APIs, Concurrent Workers & Zero-Config CLIs — compiles to ES2022 JS and WebAssembly.",
  "repoUrl": "https://github.com/your-org/kovrent",
  "blockStyle": "braces",
  "commentStyle": "slash",
  "requireSemicolons": false,
  "pipeOperator": true,
  "typeAnnotations": true,
  "stringInterpolation": true,
  "keywords": {
    "let": "let",
    "fn": "fn",
    "if": "if",
    "elif": "elif",
    "else": "else",
    "for": "for",
    "in": "in",
    "while": "while",
    "return": "return",
    "print": "print",
    "true": "true",
    "false": "false",
    "null": "null",
    "and": "and",
    "or": "or",
    "not": "not",
    "break": "break",
    "continue": "continue",
    "class": "class",
    "this": "this",
    "end": "end",
    "try": "try",
    "catch": "catch",
    "finally": "finally",
    "throw": "throw",
    "import": "import"
  }
};
const STDLIB_DOCS = [{"name":"print","sig":"print(value, ...)","desc":"Writes one or more formatted values to standard output on a new line."},{"name":"input","sig":"input(prompt?)","desc":"Pauses the program, displays prompt, and returns the line of text typed by the user."},{"name":"len","sig":"len(value)","desc":"Returns the length of a string, list, or number of keys in a map."},{"name":"range","sig":"range(end) | range(start, end, step?)","desc":"Generates a list of integers from start (default 0) up to end (exclusive)."},{"name":"type","sig":"type(value)","desc":"Returns the runtime type name: \"number\", \"string\", \"bool\", \"list\", \"map\", \"fn\", or \"null\"."},{"name":"str","sig":"str(value)","desc":"Converts any value into its readable string representation."},{"name":"num","sig":"num(value)","desc":"Parses a string or boolean into a number, throwing an error if invalid."},{"name":"int","sig":"int(value)","desc":"Truncates a number or numeric string toward zero as an integer."},{"name":"float","sig":"float(value)","desc":"Converts a value into a floating-point number."},{"name":"assert","sig":"assert(condition, message?)","desc":"Halts execution with a clear error message if condition evaluates to false."},{"name":"time","sig":"time()","desc":"Returns the current high-resolution timestamp in milliseconds."},{"name":"abs","sig":"abs(n)","desc":"Returns the absolute magnitude of a number."},{"name":"min","sig":"min(a, b, ...) | min(list)","desc":"Returns the smallest number from arguments or a list."},{"name":"max","sig":"max(a, b, ...) | max(list)","desc":"Returns the largest number from arguments or a list."},{"name":"round","sig":"round(n, decimals?)","desc":"Rounds a number to the nearest integer or given decimal precision."},{"name":"floor","sig":"floor(n)","desc":"Rounds a number down to the greatest integer less than or equal to n."},{"name":"ceil","sig":"ceil(n)","desc":"Rounds a number up to the smallest integer greater than or equal to n."},{"name":"sqrt","sig":"sqrt(n)","desc":"Computes the square root of a non-negative number."},{"name":"pow","sig":"pow(base, exp)","desc":"Raises base to the power of exp."},{"name":"sum","sig":"sum(list)","desc":"Returns the arithmetic total of all numbers in a list."},{"name":"upper","sig":"upper(text)","desc":"Converts a string to uppercase."},{"name":"lower","sig":"lower(text)","desc":"Converts a string to lowercase."},{"name":"trim","sig":"trim(text)","desc":"Strips leading and trailing whitespace from a string."},{"name":"split","sig":"split(text, sep)","desc":"Splits a string into a list of substrings separated by sep."},{"name":"join","sig":"join(list, sep)","desc":"Joins list items into a single string separated by sep."},{"name":"replace","sig":"replace(text, target, replacement)","desc":"Replaces all occurrences of target with replacement inside text."},{"name":"contains","sig":"contains(container, item)","desc":"Checks whether a string contains a substring, a list contains an item, or a map has a key."},{"name":"push","sig":"push(list, value)","desc":"Appends value to the end of list and returns the updated list."},{"name":"pop","sig":"pop(list)","desc":"Removes and returns the last element from list."},{"name":"sort","sig":"sort(list)","desc":"Returns a new list sorted in ascending numeric or alphabetical order."},{"name":"reverse","sig":"reverse(listOrString)","desc":"Returns a reversed copy of a list or string."},{"name":"keys","sig":"keys(map)","desc":"Returns a list of all keys in a map."},{"name":"values","sig":"values(map)","desc":"Returns a list of all values in a map."},{"name":"map","sig":"map(list, fn)","desc":"Transforms each item in list using function fn and returns a new list."},{"name":"filter","sig":"filter(list, fn)","desc":"Returns a new list containing only items where fn(item) is true."},{"name":"clamp","sig":"clamp(n, min, max)","desc":"Constrains a number so it stays between min and max inclusive."},{"name":"avg","sig":"avg(list)","desc":"Returns the arithmetic mean (average) of a non-empty list of numbers."},{"name":"sign","sig":"sign(n)","desc":"Returns -1 for negative numbers, 1 for positive numbers, or 0 for zero."},{"name":"random","sig":"random()","desc":"Returns a pseudo-random floating-point number between 0 (inclusive) and 1 (exclusive)."},{"name":"rand_int","sig":"rand_int(min, max)","desc":"Returns a random whole integer between min and max inclusive."},{"name":"starts_with","sig":"starts_with(text, prefix)","desc":"Returns true if text begins with prefix."},{"name":"ends_with","sig":"ends_with(text, suffix)","desc":"Returns true if text ends with suffix."},{"name":"pad_left","sig":"pad_left(text, width, fill?)","desc":"Pads the start of text with fill (default space) until it reaches width characters."},{"name":"repeat","sig":"repeat(text, count)","desc":"Repeats text count times and returns the combined string."},{"name":"slice","sig":"slice(value, start, end?)","desc":"Returns a shallow copy of a portion of a list or string from start up to end."},{"name":"index_of","sig":"index_of(value, item)","desc":"Returns the first index where item appears in a list or string, or -1 if missing."},{"name":"count","sig":"count(list, valueOrFn)","desc":"Counts how many items equal value, or how many satisfy predicate function fn(item)."},{"name":"any","sig":"any(list, fn)","desc":"Returns true if fn(item) evaluates to true for at least one element in list."},{"name":"all","sig":"all(list, fn)","desc":"Returns true only if fn(item) evaluates to true for every element in list."},{"name":"find","sig":"find(list, fn)","desc":"Returns the first element in list where fn(item) is true, or null if none match."},{"name":"reduce","sig":"reduce(list, fn, initial)","desc":"Folds list into a single value by calling fn(acc, item, index) from left to right."},{"name":"unique","sig":"unique(list)","desc":"Returns a new list with duplicate values removed while preserving order."},{"name":"chunk","sig":"chunk(list, size)","desc":"Splits list into evenly sized sub-lists (great for grids and game boards)."},{"name":"json_parse","sig":"json_parse(text)","desc":"Parses a valid JSON string into a Kovrent map, list, or primitive value."},{"name":"json_stringify","sig":"json_stringify(value, indent?)","desc":"Serializes a Kovrent value into a JSON string (optionally pretty-printed)."},{"name":"read_file","sig":"read_file(path)","desc":"Reads a UTF-8 text file from disk (standalone Node.js CLI)."},{"name":"write_file","sig":"write_file(path, content)","desc":"Writes text content to a file on disk (standalone Node.js CLI)."},{"name":"file_exists","sig":"file_exists(path)","desc":"Returns true if a file exists at path (standalone Node.js CLI)."},{"name":"args","sig":"args()","desc":"Returns the list of command-line arguments passed after the script filename (CLI)."},{"name":"env","sig":"env(name, fallback?)","desc":"Reads an environment variable with an optional fallback value (CLI)."},{"name":"serve","sig":"serve(port, handlerFn)","desc":"Starts an HTTP server calling handlerFn(req) for every request (standalone CLI)."},{"name":"csv_parse","sig":"csv_parse(text)","desc":"Parses CSV text (supporting quoted fields) into a list of row lists."},{"name":"csv_stringify","sig":"csv_stringify(rows)","desc":"Formats a list of row lists into valid CSV text with safe quoting."},{"name":"regex_match","sig":"regex_match(text, pattern, flags?)","desc":"Returns a list of substrings matching regular expression pattern (global by default)."},{"name":"regex_replace","sig":"regex_replace(text, pattern, replacement, flags?)","desc":"Replaces matches of regular expression pattern with replacement."},{"name":"base64_encode","sig":"base64_encode(text)","desc":"Encodes a UTF-8 string as Base64."},{"name":"base64_decode","sig":"base64_decode(encoded)","desc":"Decodes a Base64 string back into UTF-8 text."},{"name":"hash","sig":"hash(text)","desc":"Computes a fast deterministic hexadecimal FNV-1a digest of text."},{"name":"db_open","sig":"db_open(name)","desc":"Opens a persistent key-value store (localStorage in browser, .kovrent-db/<name>.json in CLI)."},{"name":"db_set","sig":"db_set(store, key, value)","desc":"Stores any JSON-serializable value under key and persists it immediately."},{"name":"db_get","sig":"db_get(store, key, fallback?)","desc":"Reads the stored value for key, or returns fallback (default null) if missing."},{"name":"db_del","sig":"db_del(store, key)","desc":"Deletes key from the store and returns true if it existed."},{"name":"db_keys","sig":"db_keys(store)","desc":"Returns a list of all keys currently saved in store."},{"name":"db_all","sig":"db_all(store)","desc":"Returns a map containing all key-value pairs stored in store."},{"name":"mean","sig":"mean(list)","desc":"Returns the arithmetic mean of a non-empty list of numbers."},{"name":"median","sig":"median(list)","desc":"Returns the median value of a non-empty list of numbers."},{"name":"variance","sig":"variance(list)","desc":"Computes population variance across a non-empty list of numbers."},{"name":"std_dev","sig":"std_dev(list)","desc":"Computes population standard deviation across a list of numbers."},{"name":"dot","sig":"dot(vecA, vecB)","desc":"Computes the dot product of two equal-length numeric vectors."},{"name":"cosine_sim","sig":"cosine_sim(vecA, vecB)","desc":"Computes cosine similarity (-1 to 1) between two numeric embedding vectors."},{"name":"normalize","sig":"normalize(list)","desc":"Min-max scales a list of numbers into the [0, 1] range."},{"name":"linear_regression","sig":"linear_regression(xs, ys)","desc":"Fits an ordinary least-squares line and returns { slope, intercept, predict }."},{"name":"http_get","sig":"http_get(url)","desc":"Performs a live HTTP/HTTPS GET request and returns { ok, status, body, json } (CLI)."},{"name":"http_post","sig":"http_post(url, body, headers?)","desc":"Performs a live HTTP/HTTPS POST request returning { ok, status, body, json } (CLI)."},{"name":"parallel_get","sig":"parallel_get(urls)","desc":"Fetches multiple HTTP/HTTPS URLs concurrently via Promise.all and returns results in order (CLI)."},{"name":"sleep","sig":"sleep(ms)","desc":"Pauses execution for ms milliseconds (up to 60s, standalone Node.js CLI)."},{"name":"expect","sig":"expect(actual, expected, message?)","desc":"Asserts deep equality between actual and expected with a clear diff message on failure."},{"name":"test_case","sig":"test_case(name, fn)","desc":"Runs an isolated unit test, prints PASS/FAIL with timing, and returns true if it passed."},{"name":"prop_test","sig":"prop_test(name, generator, fn, runs?)","desc":"Property-based test over generated \"int\", \"nat\", \"str\", or \"list_int\" inputs with automatic counterexample shrinking."},{"name":"with_mock","sig":"with_mock(mocks, fn)","desc":"Runs fn() inside an isolated capability sandbox overriding db, net, time, rand, or io effects without touching real state."},{"name":"date_iso","sig":"date_iso(ms?)","desc":"Formats a millisecond timestamp (or current time() when omitted) as an ISO-8601 date string."},{"name":"uuid","sig":"uuid()","desc":"Generates a unique RFC-4122-style v4 identifier string (deterministic under with_mock or replay)."},{"name":"zip","sig":"zip(listA, listB)","desc":"Pairs elements from two lists into [a, b] tuples up to the shorter list length."},{"name":"flatten","sig":"flatten(list)","desc":"Flattens one level of nested lists into a single flat list."},{"name":"group_by","sig":"group_by(list, keyFn)","desc":"Groups items from list into a map keyed by str(keyFn(item))."},{"name":"sort_by","sig":"sort_by(list, keyFn)","desc":"Returns a new list sorted stably in ascending order by keyFn(item)."},{"name":"sha256","sig":"sha256(text)","desc":"Computes a FIPS 180-4 cryptographic SHA-256 hex digest (identical in browser and CLI)."},{"name":"hmac_sha256","sig":"hmac_sha256(key, text)","desc":"Computes an RFC 2104 HMAC-SHA256 hex signature (great for webhooks and API auth)."},{"name":"cpu_count","sig":"cpu_count()","desc":"Returns the number of logical CPU cores available for parallel_map() worker threads."},{"name":"parallel_map","sig":"parallel_map(list, fn)","desc":"Maps fn(item) across list using real multi-core Node.js worker_threads in the CLI (and deterministic fallback in browser)."},{"name":"use_npm","sig":"use_npm(packageOrNodeBuiltin)","desc":"Loads any Node.js built-in (e.g. \"node:path\") or installed npm package inside the standalone CLI."},{"name":"entries","sig":"entries(map)","desc":"Returns a list of [key, value] pairs for every entry in map."},{"name":"from_entries","sig":"from_entries(pairs)","desc":"Constructs a new map from a list of [key, value] pairs."},{"name":"deep_merge","sig":"deep_merge(baseMap, overrideMap)","desc":"Recursively merges two maps into a new map without mutating either input."},{"name":"pad_start","sig":"pad_start(text, width, fill?)","desc":"Pads the start of text with fill (default space) until it reaches width characters."},{"name":"pad_end","sig":"pad_end(text, width, fill?)","desc":"Pads the end of text with fill (default space) until it reaches width characters."},{"name":"retry","sig":"retry(attempts, fn)","desc":"Calls fn(attemptIndex) up to attempts times until it succeeds without throwing, or rethrows the last error."},{"name":"router","sig":"router()","desc":"Creates a lightweight HTTP route table compatible with route(), dispatch(), and serve(port, app)."},{"name":"route","sig":"route(app, method, pattern, handlerFn)","desc":"Registers a method + URL pattern (supports :params and * wildcards) on an HTTP router."},{"name":"dispatch","sig":"dispatch(app, reqOrMethod, path?)","desc":"Dispatches a request map, path string, or (method, path) pair through an HTTP router in-memory (great for serverless handlers and unit tests)."},{"name":"json_response","sig":"json_response(status, data, headers?)","desc":"Builds an HTTP response map with Content-Type: application/json and serialized JSON body."},{"name":"parse_args","sig":"parse_args(argvOrDefaults?, defaults?)","desc":"Parses CLI flags (--port=8080, --verbose, --no-cache) and positional subcommands into { command, args, flags }."},{"name":"jwt_sign","sig":"jwt_sign(payload, secret, ttlSecs?)","desc":"Signs a standard HS256 JSON Web Token using HMAC-SHA256 with optional expiration in seconds."},{"name":"jwt_verify","sig":"jwt_verify(token, secret)","desc":"Verifies an HS256 JWT signature and expiration; returns decoded claims or null if invalid/expired."},{"name":"hmac_verify","sig":"hmac_verify(secret, payload, signatureHex)","desc":"Constant-time HMAC-SHA256 hex digest verification for incoming webhook signatures."}];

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
  const src = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  let i = 0, line = 1, col = 1, depth = 0, atStart = true;
  const indents = [0];
  const adv = () => { const c = src[i++]; if (c === '\n') { line++; col = 1; } else col++; return c; };
  const peek = (o = 0) => src[i + o] ?? '';

  while (i < src.length) {
    if (atStart && CONFIG.blockStyle === 'indent' && depth === 0) {
      let sp = 0;
      while (i < src.length && (peek() === ' ' || peek() === '\t')) { sp += peek() === '\t' ? 2 : 1; adv(); }
      if (peek() === '\n') { adv(); continue; }
      if ((CONFIG.commentStyle === 'hash' && peek() === '#') || (CONFIG.commentStyle === 'slash' && peek() === '/' && peek(1) === '/')) {
        while (i < src.length && peek() !== '\n') adv();
        if (peek() === '\n') adv();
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
    if (ch === ' ' || ch === '\t') { adv(); continue; }
    if (ch === '\n') {
      if (depth === 0) {
        if (tokens.length && tokens[tokens.length - 1].kind !== 'NEWLINE') tokens.push({ kind: 'NEWLINE', lexeme: '\n', line, col });
        atStart = true;
      }
      adv(); continue;
    }
    if ((CONFIG.commentStyle === 'hash' && ch === '#') || (CONFIG.commentStyle === 'slash' && ch === '/' && peek(1) === '/')) {
      while (i < src.length && peek() !== '\n') adv();
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = adv(), sl = line, sc = col;
      let str = '';
      while (i < src.length && peek() !== q) {
        if (peek() === '\\') {
          adv();
          const e = adv();
          str += e === 'n' ? '\n' : e === 't' ? '\t' : e;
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
      if (peek() === '=') { adv(); tokens.push({ kind: 'OP', lexeme: '..=', line: sl, col: sc }); }
      else tokens.push({ kind: 'OP', lexeme: '..', line: sl, col: sc });
      continue;
    }
    if (['==', '!=', '<=', '>=', '&&', '||', '->', '=>', '**', '+=', '-=', '*=', '/=', '??', '?.'].includes(two) || (CONFIG.pipeOperator && two === '|>')) {
      tokens.push({ kind: 'OP', lexeme: two, line, col }); adv(); adv(); continue;
    }
    if ('+-*/%<>=!?'.includes(ch)) { tokens.push({ kind: 'OP', lexeme: adv(), line, col }); continue; }
    if ('(){}[],.:;'.includes(ch)) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch) && depth > 0) depth--;
      tokens.push({ kind: 'PUNCT', lexeme: adv(), line, col }); continue;
    }
    throw new Error(`Syntax error at ${line}:${col}: unexpected character "${ch}"`);
  }
  if (tokens.length && tokens[tokens.length - 1].kind !== 'NEWLINE') tokens.push({ kind: 'NEWLINE', lexeme: '\n', line, col });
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
  if (!ok) throw new Error(`Type error: ${label} expected "${ann}", got "${descType(v)}"`);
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
  env.set('num', (v) => { const n = Number(v); if (Number.isNaN(n)) throw new Error(`Cannot convert "${v}" to a number.`); return n; });
  env.set('int', (v) => { const n = Number(v); if (Number.isNaN(n)) throw new Error(`Cannot convert "${v}" to an integer.`); return Math.trunc(n); });
  env.set('float', (v) => { const n = Number(v); if (Number.isNaN(n)) throw new Error(`Cannot convert "${v}" to a float.`); return n; });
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
    const text = String(raw ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (!text.length) return [];
    const rows = []; let row = []; let field = ''; let inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
        else field += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n') { row.push(field); field = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
      else field += ch;
    }
    row.push(field);
    if (row.length > 1 || row[0] !== '') rows.push(row);
    return rows;
  });
  env.set('csv_stringify', (rows) => rows.map((r) => (Array.isArray(r) ? r : [r]).map((c) => {
    const s = c === null || c === undefined ? '' : String(c);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\n'));
  env.set('regex_match', (s, pat, flags = 'g') => String(s ?? '').match(new RegExp(String(pat ?? ''), String(flags).includes('g') ? String(flags) : String(flags) + 'g')) ?? []);
  env.set('regex_replace', (s, pat, rep, flags = 'g') => String(s ?? '').replace(new RegExp(String(pat ?? ''), String(flags)), String(rep ?? '')));
  env.set('base64_encode', (s) => Buffer.from(String(s ?? ''), 'utf8').toString('base64'));
  env.set('base64_decode', (s) => Buffer.from(String(s ?? ''), 'base64').toString('utf8'));
  env.set('hash', (s) => {
    const str = String(s ?? ''); let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0');
  });

  // Persistent JSON key-value store on disk (.kovrent-db/<name>.json)
  const dbDir = path.resolve(process.cwd(), '.kovrent-db');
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
    const script = `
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
    `;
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
          const url = new URL(req.url || '/', `http://localhost:${port}`);
          const reqObj = { method: req.method || 'GET', path: url.pathname, url: req.url || '/', headers: req.headers, body };
          const out = handler && handler.__kovrent_router
            ? __dispatchRouter(handler, reqObj, (fn, rq) => fn(rq))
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
      console.log(`${CONFIG.name} server listening on http://localhost:${port}`);
    });
    return server;
  });
  env.set('expect', (actual, expected, msg = '') => {
    const eq = actual === expected || (() => { try { return JSON.stringify(actual) === JSON.stringify(expected); } catch { return false; } })();
    if (!eq) throw new Error(`${msg ? msg + ': ' : ''}Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}.`);
    return true;
  });
  let __testStats = { passed: 0, failed: 0 };
  env.set('test_case', (name, fn) => {
    const t0 = performance.now();
    try {
      fn();
      __testStats.passed++;
      console.log(`PASS: ${name} (${(performance.now() - t0).toFixed(2)} ms)`);
      return true;
    } catch (err) {
      __testStats.failed++;
      console.log(`FAIL: ${name} — ${err instanceof ThrowSig ? err.value : (err?.message || String(err))}`);
      return false;
    }
  });
  env.set('prop_test', (name, gen, fn, runs = 50) => {
    const count = Math.max(1, Math.min(500, Math.floor(Number(runs) || 50)));
    const valid = new Set(['int', 'nat', 'str', 'list_int']);
    if (!valid.has(gen)) throw new Error(`Unknown prop_test() generator "${gen}"`);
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
        const note = steps > 0 ? ` (shrunk from ${JSON.stringify(sample)} in ${steps} step${steps === 1 ? '' : 's'})` : '';
        console.log(`FAIL (prop): ${name} — counterexample: ${JSON.stringify(best)}${note} [${reason}]`);
        return false;
      }
    }
    __testStats.passed++;
    console.log(`PASS (prop): ${name} (${count} cases, ${(performance.now() - t0).toFixed(2)} ms)`);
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
  function __sha256Bytes(bytes) {
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    const ror = (x, n) => (x >>> n) | (x << (32 - n));
    const msg = new Uint8Array(bytes.length + 1 + ((55 - (bytes.length % 64) + 64) % 64) + 8);
    msg.set(bytes);
    msg[bytes.length] = 0x80;
    const bitLen = bytes.length * 8;
    const dv = new DataView(msg.buffer);
    dv.setUint32(msg.length - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(msg.length - 4, bitLen >>> 0, false);
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);
    for (let i = 0; i < msg.length; i += 64) {
      for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
      for (let j = 16; j < 64; j++) {
        const s0 = ror(w[j - 15], 7) ^ ror(w[j - 15], 18) ^ (w[j - 15] >>> 3);
        const s1 = ror(w[j - 2], 17) ^ ror(w[j - 2], 19) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let j = 0; j < 64; j++) {
        const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
        const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    const out = new Uint8Array(32);
    const odv = new DataView(out.buffer);
    [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, idx) => odv.setUint32(idx * 4, v, false));
    return out;
  }
  function __toHex(bytes) { return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(''); }
  function __sha256Hex(text) { return __toHex(__sha256Bytes(new TextEncoder().encode(String(text)))); }
  function __hmacSha256Bytes(key, text) {
    const enc = new TextEncoder();
    let kb = enc.encode(String(key));
    if (kb.length > 64) kb = __sha256Bytes(kb);
    const ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (let i = 0; i < 64; i++) { const b = kb[i] || 0; ipad[i] = b ^ 0x36; opad[i] = b ^ 0x5c; }
    const mb = enc.encode(String(text));
    const inner = new Uint8Array(64 + mb.length); inner.set(ipad); inner.set(mb, 64);
    const ih = __sha256Bytes(inner);
    const outer = new Uint8Array(96); outer.set(opad); outer.set(ih, 64);
    return __sha256Bytes(outer);
  }
  function __hmacSha256Hex(key, text) { return __toHex(__hmacSha256Bytes(key, text)); }
  function __b64UrlEncBytes(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    let b64 = btoa(bin).split('+').join('-').split('/').join('_');
    while (b64.endsWith('=')) b64 = b64.slice(0, -1);
    return b64;
  }
  function __b64UrlEncStr(str) { return __b64UrlEncBytes(new TextEncoder().encode(String(str))); }
  function __b64UrlDecStr(str) {
    const pad = '==='.slice((str.length + 3) % 4);
    const bin = atob(String(str).replace(/-/g, '+').replace(/_/g, '/') + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function __constTimeEq(a, b) {
    const sa = String(a ?? ''), sb = String(b ?? '');
    let diff = sa.length ^ sb.length;
    const n = Math.max(sa.length, sb.length);
    for (let i = 0; i < n; i++) diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
    return diff === 0;
  }
  function __hmacVerifyHex(secret, payload, sig) {
    return __constTimeEq(__hmacSha256Hex(secret, payload), String(sig ?? '').toLowerCase());
  }
  function __jwtSign(payload, secret, ttlSecs, nowMs) {
    const header = __b64UrlEncStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
    const claims = Object.assign({ iat: nowS }, (payload && typeof payload === 'object' && !Array.isArray(payload)) ? payload : { sub: payload });
    if (ttlSecs !== undefined && ttlSecs !== null) claims.exp = nowS + Math.trunc(Number(ttlSecs));
    const body = __b64UrlEncStr(JSON.stringify(claims));
    const sig = __b64UrlEncBytes(__hmacSha256Bytes(secret, header + '.' + body));
    return header + '.' + body + '.' + sig;
  }
  function __jwtVerify(token, secret, nowMs) {
    try {
      const parts = String(token ?? '').split('.');
      if (parts.length !== 3) return null;
      const expected = __b64UrlEncBytes(__hmacSha256Bytes(secret, parts[0] + '.' + parts[1]));
      if (!__constTimeEq(expected, parts[2])) return null;
      const hdr = JSON.parse(__b64UrlDecStr(parts[0]));
      if (hdr.alg !== 'HS256') return null;
      const claims = JSON.parse(__b64UrlDecStr(parts[1]));
      if (typeof claims.exp === 'number') {
        const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
        if (nowS >= claims.exp) return null;
      }
      return claims;
    } catch { return null; }
  }
  function __coerceFlagVal(v) {
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (/^-?[0-9]+([.][0-9]+)?$/.test(v)) return Number(v);
    return v;
  }
  function __parseArgs(rawList, defaults) {
    const argv = Array.isArray(rawList) ? rawList.map(String) : [];
    const flags = (defaults && typeof defaults === 'object' && !Array.isArray(defaults)) ? { ...defaults } : {};
    const positional = [];
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i];
      if (a === '--') { positional.push(...argv.slice(i + 1)); break; }
      if (a.startsWith('--no-') && a.length > 5) { flags[a.slice(5)] = false; continue; }
      if (a.startsWith('--')) {
        const eq = a.indexOf('=');
        if (eq !== -1) { flags[a.slice(2, eq)] = __coerceFlagVal(a.slice(eq + 1)); }
        else {
          const key = a.slice(2), nxt = argv[i + 1];
          if (nxt !== undefined && !nxt.startsWith('-')) { flags[key] = __coerceFlagVal(nxt); i++; }
          else flags[key] = true;
        }
        continue;
      }
      if (a.startsWith('-') && a.length > 1) {
        const key = a.slice(1), nxt = argv[i + 1];
        if (key.length === 1 && nxt !== undefined && !nxt.startsWith('-')) { flags[key] = __coerceFlagVal(nxt); i++; }
        else flags[key] = true;
        continue;
      }
      positional.push(a);
    }
    return { command: positional[0] ?? null, args: positional, flags };
  }
  function __jsonResponse(status, data, extraHeaders) {
    const headers = Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
    return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: JSON.stringify(data), json: data };
  }
  function __createRouter() { return { __kovrent_router: true, routes: [] }; }
  function __addRoute(r, method, pattern, handler) {
    if (!r || !r.__kovrent_router || !Array.isArray(r.routes)) throw new Error('route() expects a router created by router().');
    r.routes.push({ method: String(method || 'GET').toUpperCase(), pattern: String(pattern || '/'), handler });
    return r;
  }
  function __matchPath(pattern, actual) {
    const pSegs = pattern.split('/').filter(Boolean);
    const aSegs = actual.split('/').filter(Boolean);
    const params = {};
    for (let i = 0; i < pSegs.length; i++) {
      const p = pSegs[i];
      if (p === '*') { params['*'] = aSegs.slice(i).join('/'); return params; }
      if (i >= aSegs.length) return null;
      if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(aSegs[i]);
      else if (p !== aSegs[i]) return null;
    }
    return pSegs.length === aSegs.length ? params : null;
  }
  function __dispatchRouter(r, reqInput, callFn) {
    if (!r || !r.__kovrent_router || !Array.isArray(r.routes)) throw new Error('dispatch() expects a router created by router().');
    const raw = typeof reqInput === 'string' ? { method: 'GET', path: reqInput } : (reqInput && typeof reqInput === 'object' ? { ...reqInput } : { method: 'GET', path: '/' });
    const rawUrl = String(raw.url || raw.path || '/');
    const qIdx = rawUrl.indexOf('?');
    const cleanPath = qIdx === -1 ? (raw.path || rawUrl) : rawUrl.slice(0, qIdx);
    const query = { ...(raw.query && typeof raw.query === 'object' ? raw.query : {}) };
    if (qIdx !== -1) {
      const usp = new URLSearchParams(rawUrl.slice(qIdx + 1));
      usp.forEach((v, k) => { query[k] = v; });
    }
    const method = String(raw.method || 'GET').toUpperCase();
    let parsedJson = raw.json ?? null;
    if (parsedJson === null && typeof raw.body === 'string') {
      const trimmed = raw.body.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) { try { parsedJson = JSON.parse(trimmed); } catch { /* ignore */ } }
    }
    for (const rt of r.routes) {
      if (rt.method !== '*' && rt.method !== method) continue;
      const params = __matchPath(rt.pattern, cleanPath);
      if (!params) continue;
      const req = { method, path: cleanPath, url: rawUrl, params, query, headers: raw.headers || {}, body: raw.body ?? '', json: parsedJson };
      const out = callFn(rt.handler, req);
      if (out && typeof out === 'object' && !Array.isArray(out) && ('status' in out || 'body' in out)) {
        const headers = out.headers && typeof out.headers === 'object' ? { ...out.headers } : {};
        const ctype = String(out.type || headers['Content-Type'] || 'application/json; charset=utf-8');
        if (!headers['Content-Type']) headers['Content-Type'] = ctype;
        const bodyStr = typeof out.body === 'string' ? out.body : JSON.stringify(out.body ?? '');
        let resJson = out.json !== undefined ? out.json : null;
        if (resJson === null && typeof bodyStr === 'string' && (bodyStr.startsWith('{') || bodyStr.startsWith('['))) {
          try { resJson = JSON.parse(bodyStr); } catch { /* ignore */ }
        }
        return { status: Number(out.status || 200), type: ctype, headers, body: bodyStr, json: resJson };
      }
      if (out && typeof out === 'object') return __jsonResponse(200, out);
      return { status: 200, type: 'text/plain; charset=utf-8', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: String(out ?? ''), json: null };
    }
    return __jsonResponse(404, { error: 'Not Found', method, path: cleanPath });
  }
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
  env.set('json_response', (status, data, headers) => __jsonResponse(status, data, headers));
  env.set('dispatch', (r, a, b, c) => {
    const req = typeof a === 'string' && typeof b === 'string'
      ? Object.assign({}, (c && typeof c === 'object') ? c : {}, { method: a, url: b, path: b })
      : a;
    return __dispatchRouter(r, req, (fn, rq) => fn(rq));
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
    const workerSrc = `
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
    `;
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
    const SAFE_SPEC = /^(node:[a-z0-9_/-]+|(@[a-z0-9._-]+\/)?[a-z0-9._-]+(\/[a-z0-9._/-]+)?)$/;
    if (!SAFE_SPEC.test(pkgName)) throw new Error(`Invalid module or npm package name "${pkgName}"`);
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
    if (!checkP(p)) throw new Error(`Line ${peek().line}: expected "${p}", got "${peek().lexeme}"`);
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

  function parseNeedsClause() {
    if (peek().kind !== 'IDENT' || peek().lexeme !== 'needs') return null;
    adv();
    const valid = new Set(['io', 'fs', 'net', 'db', 'time', 'rand']);
    if (peek().kind === 'IDENT' && peek().lexeme === 'pure') { adv(); return []; }
    const list = [];
    while (true) {
      const tok = adv();
      if (tok.lexeme === 'pure') {
        if (list.length > 0) throw new Error(`Line ${tok.line}: Cannot combine "pure" with other effects in needs clause.`);
        return [];
      }
      if (!valid.has(tok.lexeme)) throw new Error(`Line ${tok.line}: Unknown effect capability "${tok.lexeme}".`);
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
      if (p.kind !== 'STRING') throw new Error(`Line ${p.line}: expected quoted module path after import`);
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
  function parsePost() {
    let e = parsePrim();
    while (true) {
      if (matchP('(')) { const args = []; if (!checkP(')')) { do { args.push(parseExpr()); } while (matchP(',')); } expectP(')'); e = { kind: 'Call', fn: e, args }; }
      else if (matchP('[')) { const idx = parseExpr(); expectP(']'); e = { kind: 'Idx', tgt: e, idx }; }
      else if (matchP('.')) { e = { kind: 'Mem', tgt: e, prop: adv().lexeme, optional: false }; }
      else if (matchOp('?.')) { e = { kind: 'Mem', tgt: e, prop: adv().lexeme, optional: true }; }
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
    throw new Error(`Line ${t.line}: unexpected token "${t.lexeme}"`);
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
      ? '`' + e.v.replace(/\{([^}]+)\}/g, (m, inner) => {
          try {
            const stmts = parseProgram(inner);
            if (stmts.length === 1 && stmts[0].kind === 'Expr') return '${' + emitE(stmts[0].expr) + '}';
          } catch { /* keep literal braces (e.g. JSON strings) */ }
          return m;
        }) + '`'
      : JSON.stringify(e.v);
    if (e.kind === 'Id') return e.name;
    if (e.kind === 'This') return 'this';
    if (e.kind === 'List') return '[' + e.els.map(emitE).join(', ') + ']';
    if (e.kind === 'Map') return '{ ' + e.ents.map(([k, v]) => JSON.stringify(k) + ': ' + emitE(v)).join(', ') + ' }';
    if (e.kind === 'Un') return (e.op === 'not' ? '!' : e.op) + emitE(e.x);
    if (e.kind === 'Ternary') return '(' + emitE(e.test) + ' ? ' + emitE(e.consequent) + ' : ' + emitE(e.alternate) + ')';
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
    if (e.kind === 'Idx') return emitE(e.tgt) + '[' + emitE(e.idx) + ']';
    if (e.kind === 'Mem') return e.optional ? '(' + emitE(e.tgt) + '?.' + e.prop + ' ?? null)' : emitE(e.tgt) + '.' + e.prop;
    if (e.kind === 'FnExpr') return '(' + e.params.map((p) => typeof p === 'string' ? p : p.name).join(', ') + ') => {\n' + transpile(e.body, lvl + 1) + '\n' + pad + '}';
    return 'null';
  };
  return stmts.map((s) => {
    if (s.kind === 'Let') return pad + 'let ' + s.name + ' = ' + emitE(s.init) + ';';
    if (s.kind === 'Assign') return pad + emitE(s.target) + ' ' + s.op + ' ' + emitE(s.val) + ';';
    if (s.kind === 'Fn') return pad + 'function ' + s.name + '(' + s.params.map((p) => typeof p === 'string' ? p : p.name).join(', ') + ') {\n' + transpile(s.body, lvl + 1) + '\n' + pad + '}';
    if (s.kind === 'Class') {
      const ms = s.methods.map((m) => '  ' + pad + (m.name === 'init' ? 'constructor' : m.name) + '(' + m.params.map((p) => typeof p === 'string' ? p : p.name).join(', ') + ') {\n' + transpile(m.body, lvl + 2) + '\n  ' + pad + '}').join('\n\n');
      return pad + 'class ' + s.name + ' {\n' + ms + '\n' + pad + '}';
    }
    if (s.kind === 'If') {
      const head = s.branches.map((b, idx) => (idx === 0 ? pad + 'if (' : pad + '} else if (') + emitE(b.test) + ') {\n' + transpile(b.body, lvl + 1)).join('\n');
      return head + (s.elseBody ? '\n' + pad + '} else {\n' + transpile(s.elseBody, lvl + 1) : '') + '\n' + pad + '}';
    }
    if (s.kind === 'For') return pad + 'for (const ' + s.v + ' of ' + emitE(s.iter) + ') {\n' + transpile(s.body, lvl + 1) + '\n' + pad + '}';
    if (s.kind === 'While') return pad + 'while (' + emitE(s.test) + ') {\n' + transpile(s.body, lvl + 1) + '\n' + pad + '}';
    if (s.kind === 'Return') return pad + 'return' + (s.val ? ' ' + emitE(s.val) : '') + ';';
    if (s.kind === 'Print') return pad + 'console.log(' + s.args.map(emitE).join(', ') + ');';
    if (s.kind === 'Break') return pad + 'break;';
    if (s.kind === 'Continue') return pad + 'continue;';
    if (s.kind === 'Throw') return pad + 'throw ' + emitE(s.val) + ';';
    if (s.kind === 'Try') {
      let out = pad + 'try {\n' + transpile(s.tryBody, lvl + 1) + '\n' + pad + '}';
      if (s.catchBody) out += ' catch' + (s.catchVar ? ' (' + s.catchVar + ')' : '') + ' {\n' + transpile(s.catchBody, lvl + 1) + '\n' + pad + '}';
      if (s.finallyBody) out += ' finally {\n' + transpile(s.finallyBody, lvl + 1) + '\n' + pad + '}';
      return out;
    }
    if (s.kind === 'Import') return pad + '// import ' + JSON.stringify(s.path);
    return pad + emitE(s.expr) + ';';
  }).join('\n');
}

const loadedModules = new Set();
const loadingModules = new Set();

function parseAndRun(source, globalEnv = createRuntime(), baseDir = process.cwd()) {
  const stmts = parseProgram(source);
  const lookup = (env, name) => {
    for (let c = env; c; c = c.__parent) if (c.has(name)) return c.get(name);
    throw new Error(`Unknown name "${name}"`);
  };
  const assign = (env, name, val) => {
    for (let c = env; c; c = c.__parent) if (c.has(name)) { c.set(name, val); return; }
    throw new Error(`Cannot assign undeclared "${name}"`);
  };
  const applyOp = (cur, op, rhs) => op === '+=' ? cur + rhs : op === '-=' ? cur - rhs : op === '*=' ? cur * rhs : op === '/=' ? cur / rhs : rhs;

  const makeFn = (params, body, env, selfObj, returnType, fnName = 'fn', requires = null, ensures = null) => (...args) => {
    const local = new Map(); local.__parent = env;
    if (selfObj) local.set('__this__', selfObj);
    params.forEach((p, idx) => {
      const pname = typeof p === 'string' ? p : p.name;
      const ptype = typeof p === 'string' ? null : p.typeAnn;
      const val = args[idx] ?? null;
      checkType(val, ptype, `parameter "${pname}" of ${fnName}()`);
      local.set(pname, val);
    });
    if (requires && !evalE(requires, local)) {
      throw new Error(`Precondition (requires) failed for ${fnName}().`);
    }
    const checkPost = (retVal) => {
      if (!ensures) return;
      const pe = new Map(); pe.__parent = local; pe.set('result', retVal);
      if (!evalE(ensures, pe)) throw new Error(`Postcondition (ensures) failed for ${fnName}() with result ${JSON.stringify(retVal)}.`);
    };
    try { for (const b of body) evalS(b, local); } catch (sig) {
      if (sig instanceof ReturnSig) {
        checkType(sig.value, returnType, `return value of ${fnName}()`);
        checkPost(sig.value);
        return sig.value;
      }
      throw sig;
    }
    if (returnType && returnType !== 'void' && returnType !== 'any' && returnType !== 'null') {
      checkType(null, returnType, `return value of ${fnName}()`);
    }
    checkPost(null);
    return null;
  };

  function evalS(s, env) {
    if (s.kind === 'Let') {
      const v = evalE(s.init, env);
      checkType(v, s.typeAnn, `variable "${s.name}"`);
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
    if (s.kind === 'Fn') {
      const fn = makeFn(s.params, s.body, env, null, s.returnType, s.name, s.requires, s.ensures);
      try {
        const ps = (s.params || []).map((p) => (typeof p === 'string' ? p : p.name)).join(', ');
        fn.__kovrentJsSource = `function (${ps}) {\n${transpile(s.body, 1)}\n}`;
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
      if (s.path.startsWith('npm:')) {
        const pkgName = s.path.slice(4);
        const SAFE_PKG = /^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/;
        if (!SAFE_PKG.test(pkgName)) throw new Error(`Invalid npm package name "${pkgName}"`);
        const req = createRequire(path.join(baseDir, 'package.json'));
        const loaded = req(pkgName);
        const alias = pkgName.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '_');
        env.set(alias, loaded);
        return loaded;
      }
      const target = s.path.endsWith('.' + CONFIG.extension) ? s.path : s.path + '.' + CONFIG.extension;
      const fullMod = path.resolve(baseDir, target);
      if (!fs.existsSync(fullMod)) throw new Error(`Cannot find module "${s.path}" (looked at ${fullMod})`);
      if (loadedModules.has(fullMod)) return null;
      if (loadingModules.has(fullMod)) throw new Error(`Circular import detected for "${s.path}"`);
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
        return e.v.replace(/\{([^}]+)\}/g, (m, inner) => {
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
        fn.__kovrentJsSource = `function (${ps}) {\n${transpile(e.body, 1)}\n}`;
      } catch { /* non-transpilable closure */ }
      return fn;
    }
    if (e.kind === 'List') return e.els.map((x) => evalE(x, env));
    if (e.kind === 'Map') return Object.fromEntries(e.ents.map(([k, v]) => [k, evalE(v, env)]));
    if (e.kind === 'Un') return e.op === '-' ? -evalE(e.x, env) : !evalE(e.x, env);
    if (e.kind === 'Ternary') return evalE(e.test, env) ? evalE(e.consequent, env) : evalE(e.alternate, env);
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
    if (e.kind === 'Call') return evalE(e.fn, env)(...e.args.map((a) => evalE(a, env)));
    if (e.kind === 'Idx') return evalE(e.tgt, env)[evalE(e.idx, env)];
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
    return null;
  }

  let last = null;
  for (const s of stmts) last = evalS(s, globalEnv);
  return last;
}

// --- Built-in Zero-Dependency Language Server Protocol (LSP) over stdio ---
function startLspServer() {
  const docs = new Map();
  const send = (msg) => {
    const body = Buffer.from(JSON.stringify(msg), 'utf8');
    process.stdout.write(`Content-Length: ${body.length}\r\n\r\n`);
    process.stdout.write(body);
  };
  const extractSyms = (text) => {
    const syms = [];
    const lines = text.split(/\r?\n/);
    const fnRe = new RegExp('^\\s*' + CONFIG.keywords.fn + '\\s+([a-zA-Z_][a-zA-Z0-9_]*)');
    const clsRe = new RegExp('^\\s*' + CONFIG.keywords.class + '\\s+([a-zA-Z_][a-zA-Z0-9_]*)');
    const letRe = new RegExp('^\\s*' + CONFIG.keywords.let + '\\s+([a-zA-Z_][a-zA-Z0-9_]*)');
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
      const lm = msg.match(/Line (\d+)/i) || msg.match(/at (\d+):/);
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
    const line = (text.split(/\r?\n/)[pos.line] || '');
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
        result: doc ? { contents: { kind: 'markdown', value: `**\`${doc.sig}\`**\n\n${doc.desc}` } } : null,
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
      const idx = buf.indexOf('\r\n\r\n');
      if (idx === -1) break;
      const hdr = buf.slice(0, idx).toString('ascii');
      const m = hdr.match(/Content-Length:\s*(\d+)/i);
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
    use_npm: 'io',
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
    else if (e.kind === 'Pipe') { scanE(e.l, effs, calls); scanE(e.r, effs, calls); }
    else if (e.kind === 'List') (e.els || []).forEach((x) => scanE(x, effs, calls));
    else if (e.kind === 'Map') (e.ents || []).forEach(([, v]) => scanE(v, effs, calls));
    else if (e.kind === 'FnExpr') (e.body || []).forEach((s) => scanS(s, effs, calls));
  };
  const scanS = (s, effs, calls) => {
    if (!s || typeof s !== 'object') return;
    if (s.kind === 'Print') { effs.add('io'); (s.args || []).forEach((a) => scanE(a, effs, calls)); }
    else if (s.kind === 'Let') scanE(s.init, effs, calls);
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

// --- Built-in Package Manager (kovrent.json) ---
const SAFE_PKG_SPEC = /^(@[a-z0-9._-]+\/)?[a-z0-9._-]+(@[a-z0-9._^~-]+)?$/;
const manifestPath = path.resolve(process.cwd(), 'kovrent.json');
function readManifest() {
  if (!fs.existsSync(manifestPath)) throw new Error('No kovrent.json found. Run "kovrent init" first.');
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
}

const args = process.argv.slice(2);
if (args[0] === '--version' || args[0] === '-v') {
  console.log(`${CONFIG.name} ${CONFIG.version}`);
} else if (args[0] === 'lsp') {
  startLspServer();
} else if (args[0] === 'init') {
  const pkg = {
    name: path.basename(process.cwd()).toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'my-app',
    version: '0.1.0',
    main: 'main.kvt',
    dependencies: {},
  };
  if (!fs.existsSync(manifestPath)) fs.writeFileSync(manifestPath, JSON.stringify(pkg, null, 2), 'utf8');
  const mainPath = path.resolve(process.cwd(), 'main.kvt');
  if (!fs.existsSync(mainPath)) fs.writeFileSync(mainPath, `print("Hello from ${pkg.name}!")\n`, 'utf8');
  console.log(`Initialized ${pkg.name} (kovrent.json + main.kvt).`);
} else if (args[0] === 'add') {
  const spec = args[1];
  if (!spec || !SAFE_PKG_SPEC.test(spec)) {
    console.error('Usage: kovrent add <package-name[@version]>');
    process.exit(1);
  }
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { name: path.basename(process.cwd()), version: '0.1.0', main: 'main.kvt', dependencies: {} };
  execFileSync('npm', ['install', '--no-audit', '--no-fund', spec], { stdio: 'inherit', cwd: process.cwd() });
  manifest.dependencies = manifest.dependencies || {};
  manifest.dependencies[spec.replace(/(?!^)@.+$/, '')] = spec.includes('@') && !spec.startsWith('@') ? spec.split('@')[1] : 'latest';
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Added ${spec} to kovrent.json. Import it with: import "npm:${spec.replace(/(?!^)@.+$/, '')}"`);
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
    console.log(`Installed ${specs.length} dependency(ies).`);
  }
} else if (args[0] === 'list') {
  const manifest = readManifest();
  const deps = Object.entries(manifest.dependencies || {});
  if (deps.length === 0) console.log('No dependencies installed.');
  else deps.forEach(([k, v]) => console.log(`${k}@${v}`));
} else if (args[0] === 'test') {
  const targets = args[1]
    ? [path.resolve(process.cwd(), args[1])]
    : fs.readdirSync(process.cwd())
        .filter((f) => (f.endsWith('_test.kvt') || f.startsWith('test_')) && f.endsWith('.kvt'))
        .map((f) => path.resolve(process.cwd(), f));
  if (targets.length === 0) { console.log('No test files (*_test.kvt or test_*.kvt) found.'); process.exit(0); }
  let totalPass = 0, totalFail = 0;
  for (const fp of targets) {
    console.log('\nRunning ' + path.basename(fp) + '...');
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
  console.log(`\nSummary: ${totalPass} passed, ${totalFail} failed`);
  if (totalFail > 0) process.exit(1);
} else if (args[0] === '--bench') {
  if (!args[1]) { console.error('Usage: kovrent --bench <file.kvt>'); process.exit(1); }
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
    const keys = Array.from(rt.keys()).filter((k) => /^[a-zA-Z_]\w*$/.test(k) && !jsReserved.has(k));
    const vals = keys.map((k) => rt.get(k));
    const jsRunner = new Function('env', ...keys, compiledJs);
    const t1 = performance.now();
    jsRunner(rt, ...vals);
    jsMs = performance.now() - t1;
  } finally {
    console.log = origLog;
  }
  console.log(`Interpreted: ${interpMs.toFixed(2)} ms | Compiled JS (V8): ${jsMs.toFixed(2)} ms | Speedup: ${(interpMs / Math.max(0.001, jsMs)).toFixed(1)}x`);
} else if (args[0] === '--effects') {
  if (!args[1]) { console.error('Usage: kovrent --effects <file.kvt>'); process.exit(1); }
  const fullPath = path.resolve(process.cwd(), args[1]);
  const stmts = parseProgram(fs.readFileSync(fullPath, 'utf8'));
  const report = analyzeEffectsCli(stmts);
  console.log(`Program effects: ${report.program.length ? report.program.join(', ') : 'pure'}`);
  for (const fn of report.functions) {
    const decl = fn.declared === null ? '' : ` [needs ${fn.declared.length ? fn.declared.join(', ') : 'pure'}]`;
    const viol = fn.violations && fn.violations.length ? `  VIOLATION: undeclared ${fn.violations.join(', ')}` : '';
    console.log(`  ${fn.name}() #${fn.hash} -> ${fn.pure ? 'pure' : fn.effects.join(', ')}${decl}${viol}`);
  }
  if (report.functions.some((f) => f.violations && f.violations.length)) process.exit(1);
} else if (args[0] === '--check') {
  const jsonMode = args.includes('--json');
  const fileArg = args.slice(1).find((a) => !a.startsWith('-'));
  if (!fileArg) { console.error('Usage: kovrent --check [--json] <file.kvt>'); process.exit(1); }
  const fullPath = path.resolve(process.cwd(), fileArg);
  try {
    const stmts = parseProgram(fs.readFileSync(fullPath, 'utf8'));
    const effects = analyzeEffectsCli(stmts);
    const badFn = effects.functions.find((f) => f.violations && f.violations.length);
    if (badFn) {
      const declLabel = badFn.declared && badFn.declared.length ? 'needs ' + badFn.declared.join(', ') : 'needs pure';
      const msg = `Effect contract violation in ${badFn.name}(): declared "${declLabel}", but uses undeclared effect(s): ${badFn.violations.join(', ')}.`;
      if (jsonMode) console.log(JSON.stringify({ ok: false, file: fileArg, error: { phase: 'effect', line: 1, message: msg }, effects }, null, 2));
      else console.error(msg);
      process.exit(1);
    }
    if (jsonMode) console.log(JSON.stringify({ ok: true, file: fileArg, error: null, effects }, null, 2));
    else console.log(`OK: ${fileArg} parsed cleanly. (effects: ${effects.program.length ? effects.program.join(', ') : 'pure'})`);
  } catch (err) {
    const msg = err?.message || String(err);
    const lm = msg.match(/Line (\d+)/i);
    if (jsonMode) {
      console.log(JSON.stringify({ ok: false, file: fileArg, error: { phase: 'parse', line: lm ? Number(lm[1]) : 1, message: msg }, effects: null }, null, 2));
    } else {
      console.error(msg);
    }
    process.exit(1);
  }
} else if (args[0] === '--record') {
  const outArg = args[1], fileArg = args[2];
  if (!outArg || !fileArg) { console.error('Usage: kovrent --record <out.replay.json> <file.kvt>'); process.exit(1); }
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
  console.log(`Recorded ${capsule.effects.length} capability event(s) to ${outArg}`);
  if (!ok) process.exit(1);
} else if (args[0] === '--replay') {
  const repArg = args[1], fileArg = args[2];
  if (!repArg || !fileArg) { console.error('Usage: kovrent --replay <capsule.replay.json> <file.kvt>'); process.exit(1); }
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
  const outArg = oIdx > -1 && args[oIdx + 1] ? args[oIdx + 1] : (fileArg ? fileArg.replace(/\.[^.]+$/, '') + '.wasm' : 'out.wasm');
  if (!fileArg) { console.error('Usage: kovrent --wasm <file.kvt> [-o out.wasm]'); process.exit(1); }
  const { compileCliAstToWasm } = await import('./wasm-compiler.mjs');
  const stmts = parseProgram(fs.readFileSync(path.resolve(process.cwd(), fileArg), 'utf8'));
  const res = compileCliAstToWasm(stmts);
  fs.writeFileSync(path.resolve(process.cwd(), outArg), res.bytes);
  console.log(`Compiled ${outArg} (${res.bytes.length} bytes) — exports: ${res.exports.join(', ')}`);
} else if (args[0] === '--run-wasm') {
  const wasmArg = args[1], fnName = args[2], numArgs = args.slice(3).map(Number);
  if (!wasmArg) { console.error('Usage: kovrent --run-wasm <file.wasm> [fn] [args...]'); process.exit(1); }
  const bytes = fs.readFileSync(path.resolve(process.cwd(), wasmArg));
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const exports = instance.exports;
  const target = fnName || Object.keys(exports).find((k) => typeof exports[k] === 'function');
  if (!target || typeof exports[target] !== 'function') { console.error('No exported function found in WASM module.'); process.exit(1); }
  console.log(exports[target](...numArgs));
} else if (args[0] === '--compile' || args[0] === '-c') {
  if (!args[1]) { console.error('Usage: kovrent --compile <file.kvt>'); process.exit(1); }
  const src = fs.readFileSync(path.resolve(process.cwd(), args[1]), 'utf8');
  console.log(`// Compiled from ${CONFIG.name} v${CONFIG.version}\n` + transpile(parseProgram(src)));
} else if (args[0] === 'build' || args[0] === '--build') {
  const fileArg = args[1];
  const oIdx = args.indexOf('-o');
  const outArg = oIdx > -1 && args[oIdx + 1] ? args[oIdx + 1] : (fileArg ? fileArg.replace(/\.[^.]+$/, '') + '.mjs' : 'bundle.mjs');
  if (!fileArg) { console.error('Usage: kovrent build <file.kvt> [-o out.mjs]'); process.exit(1); }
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
    chunks.push(`// --- module: ${path.basename(abs)} ---\n` + transpile(stmts));
  };
  bundleFile(path.resolve(process.cwd(), fileArg));
  const prelude = `#!/usr/bin/env node
// Bundled by ${CONFIG.name} v${CONFIG.version} (standalone single-file ES2022 executable)
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { MessageChannel, receiveMessageOnPort, Worker } from 'node:worker_threads';
function __sha256Bytes(bytes) {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  const ror = (x, n) => (x >>> n) | (x << (32 - n));
  const msg = new Uint8Array(bytes.length + 1 + ((55 - (bytes.length % 64) + 64) % 64) + 8);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const bitLen = bytes.length * 8;
  const dv = new DataView(msg.buffer);
  dv.setUint32(msg.length - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(msg.length - 4, bitLen >>> 0, false);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let i = 0; i < msg.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = ror(w[j - 15], 7) ^ ror(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = ror(w[j - 2], 17) ^ ror(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, idx) => odv.setUint32(idx * 4, v, false));
  return out;
}
function __toHex(bytes) { return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(''); }
function __sha256Hex(text) { return __toHex(__sha256Bytes(new TextEncoder().encode(String(text)))); }
function __hmacSha256Bytes(key, text) {
  const enc = new TextEncoder();
  let kb = enc.encode(String(key));
  if (kb.length > 64) kb = __sha256Bytes(kb);
  const ipad = new Uint8Array(64), opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) { const b = kb[i] || 0; ipad[i] = b ^ 0x36; opad[i] = b ^ 0x5c; }
  const mb = enc.encode(String(text));
  const inner = new Uint8Array(64 + mb.length); inner.set(ipad); inner.set(mb, 64);
  const ih = __sha256Bytes(inner);
  const outer = new Uint8Array(96); outer.set(opad); outer.set(ih, 64);
  return __sha256Bytes(outer);
}
function __hmacSha256Hex(key, text) { return __toHex(__hmacSha256Bytes(key, text)); }
function __b64UrlEncBytes(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  let b64 = btoa(bin).split('+').join('-').split('/').join('_');
  while (b64.endsWith('=')) b64 = b64.slice(0, -1);
  return b64;
}
function __b64UrlEncStr(str) { return __b64UrlEncBytes(new TextEncoder().encode(String(str))); }
function __b64UrlDecStr(str) {
  const pad = '==='.slice((str.length + 3) % 4);
  const bin = atob(String(str).replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function __constTimeEq(a, b) {
  const sa = String(a ?? ''), sb = String(b ?? '');
  let diff = sa.length ^ sb.length;
  const n = Math.max(sa.length, sb.length);
  for (let i = 0; i < n; i++) diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  return diff === 0;
}
function __hmacVerifyHex(secret, payload, sig) {
  return __constTimeEq(__hmacSha256Hex(secret, payload), String(sig ?? '').toLowerCase());
}
function __jwtSign(payload, secret, ttlSecs, nowMs) {
  const header = __b64UrlEncStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
  const claims = Object.assign({ iat: nowS }, (payload && typeof payload === 'object' && !Array.isArray(payload)) ? payload : { sub: payload });
  if (ttlSecs !== undefined && ttlSecs !== null) claims.exp = nowS + Math.trunc(Number(ttlSecs));
  const body = __b64UrlEncStr(JSON.stringify(claims));
  const sig = __b64UrlEncBytes(__hmacSha256Bytes(secret, header + '.' + body));
  return header + '.' + body + '.' + sig;
}
function __jwtVerify(token, secret, nowMs) {
  try {
    const parts = String(token ?? '').split('.');
    if (parts.length !== 3) return null;
    const expected = __b64UrlEncBytes(__hmacSha256Bytes(secret, parts[0] + '.' + parts[1]));
    if (!__constTimeEq(expected, parts[2])) return null;
    const hdr = JSON.parse(__b64UrlDecStr(parts[0]));
    if (hdr.alg !== 'HS256') return null;
    const claims = JSON.parse(__b64UrlDecStr(parts[1]));
    if (typeof claims.exp === 'number') {
      const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
      if (nowS >= claims.exp) return null;
    }
    return claims;
  } catch { return null; }
}
function __coerceFlagVal(v) {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?[0-9]+([.][0-9]+)?$/.test(v)) return Number(v);
  return v;
}
function __parseArgs(rawList, defaults) {
  const argv = Array.isArray(rawList) ? rawList.map(String) : [];
  const flags = (defaults && typeof defaults === 'object' && !Array.isArray(defaults)) ? { ...defaults } : {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { positional.push(...argv.slice(i + 1)); break; }
    if (a.startsWith('--no-') && a.length > 5) { flags[a.slice(5)] = false; continue; }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) { flags[a.slice(2, eq)] = __coerceFlagVal(a.slice(eq + 1)); }
      else {
        const key = a.slice(2), nxt = argv[i + 1];
        if (nxt !== undefined && !nxt.startsWith('-')) { flags[key] = __coerceFlagVal(nxt); i++; }
        else flags[key] = true;
      }
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      const key = a.slice(1), nxt = argv[i + 1];
      if (key.length === 1 && nxt !== undefined && !nxt.startsWith('-')) { flags[key] = __coerceFlagVal(nxt); i++; }
      else flags[key] = true;
      continue;
    }
    positional.push(a);
  }
  return { command: positional[0] ?? null, args: positional, flags };
}
function __jsonResponse(status, data, extraHeaders) {
  const headers = Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
  return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: JSON.stringify(data), json: data };
}
function __createRouter() { return { __kovrent_router: true, routes: [] }; }
function __addRoute(r, method, pattern, handler) {
  if (!r || !r.__kovrent_router || !Array.isArray(r.routes)) throw new Error('route() expects a router created by router().');
  r.routes.push({ method: String(method || 'GET').toUpperCase(), pattern: String(pattern || '/'), handler });
  return r;
}
function __matchPath(pattern, actual) {
  const pSegs = pattern.split('/').filter(Boolean);
  const aSegs = actual.split('/').filter(Boolean);
  const params = {};
  for (let i = 0; i < pSegs.length; i++) {
    const p = pSegs[i];
    if (p === '*') { params['*'] = aSegs.slice(i).join('/'); return params; }
    if (i >= aSegs.length) return null;
    if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(aSegs[i]);
    else if (p !== aSegs[i]) return null;
  }
  return pSegs.length === aSegs.length ? params : null;
}
function __dispatchRouter(r, reqInput, callFn) {
  if (!r || !r.__kovrent_router || !Array.isArray(r.routes)) throw new Error('dispatch() expects a router created by router().');
  const raw = typeof reqInput === 'string' ? { method: 'GET', path: reqInput } : (reqInput && typeof reqInput === 'object' ? { ...reqInput } : { method: 'GET', path: '/' });
  const rawUrl = String(raw.url || raw.path || '/');
  const qIdx = rawUrl.indexOf('?');
  const cleanPath = qIdx === -1 ? (raw.path || rawUrl) : rawUrl.slice(0, qIdx);
  const query = { ...(raw.query && typeof raw.query === 'object' ? raw.query : {}) };
  if (qIdx !== -1) {
    const usp = new URLSearchParams(rawUrl.slice(qIdx + 1));
    usp.forEach((v, k) => { query[k] = v; });
  }
  const method = String(raw.method || 'GET').toUpperCase();
  let parsedJson = raw.json ?? null;
  if (parsedJson === null && typeof raw.body === 'string') {
    const trimmed = raw.body.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) { try { parsedJson = JSON.parse(trimmed); } catch { /* ignore */ } }
  }
  for (const rt of r.routes) {
    if (rt.method !== '*' && rt.method !== method) continue;
    const params = __matchPath(rt.pattern, cleanPath);
    if (!params) continue;
    const req = { method, path: cleanPath, url: rawUrl, params, query, headers: raw.headers || {}, body: raw.body ?? '', json: parsedJson };
    const out = callFn(rt.handler, req);
    if (out && typeof out === 'object' && !Array.isArray(out) && ('status' in out || 'body' in out)) {
      const headers = out.headers && typeof out.headers === 'object' ? { ...out.headers } : {};
      const ctype = String(out.type || headers['Content-Type'] || 'application/json; charset=utf-8');
      if (!headers['Content-Type']) headers['Content-Type'] = ctype;
      const bodyStr = typeof out.body === 'string' ? out.body : JSON.stringify(out.body ?? '');
      let resJson = out.json !== undefined ? out.json : null;
      if (resJson === null && typeof bodyStr === 'string' && (bodyStr.startsWith('{') || bodyStr.startsWith('['))) {
        try { resJson = JSON.parse(bodyStr); } catch { /* ignore */ }
      }
      return { status: Number(out.status || 200), type: ctype, headers, body: bodyStr, json: resJson };
    }
    if (out && typeof out === 'object') return __jsonResponse(200, out);
    return { status: 200, type: 'text/plain; charset=utf-8', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: String(out ?? ''), json: null };
  }
  return __jsonResponse(404, { error: 'Not Found', method, path: cleanPath });
}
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
const router = () => __createRouter(), route = (r, m, p, h) => __addRoute(r, m, p, h), json_response = (st, d, h) => __jsonResponse(st, d, h), dispatch = (r, a, b, c) => __dispatchRouter(r, (typeof a === 'string' && typeof b === 'string') ? Object.assign({}, (c && typeof c === 'object') ? c : {}, { method: a, url: b, path: b }) : a, (fn, rq) => fn(rq));
const retry = (n, fn) => { const maxTry = Math.max(1, Math.min(20, Math.trunc(Number(n) || 1))); let err; for (let i = 1; i <= maxTry; i++) { try { return fn(i); } catch (e) { err = e; } } throw err; };
const time = () => Date.now(), date_iso = (ms) => new Date(ms ?? Date.now()).toISOString();
const random = () => Math.random(), rand_int = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const read_file = (p) => fs.readFileSync(p, 'utf8'), write_file = (p, c) => { fs.writeFileSync(p, String(c), 'utf8'); return true; }, file_exists = (p) => fs.existsSync(p);
const args = () => process.argv.slice(2), env = (k, fb = null) => process.env[k] ?? fb;
const parse_args = (a, d) => Array.isArray(a) ? __parseArgs(a, d) : __parseArgs(process.argv.slice(2), a);
const serve = (port, handler) => { const srv = http.createServer((req, res) => { let body = ''; req.on('data', (c) => body += c); req.on('end', () => { try { const url = new URL(req.url || '/', 'http://localhost:' + port); const rq = { method: req.method || 'GET', path: url.pathname, url: req.url || '/', headers: req.headers, body }; const out = handler && handler.__kovrent_router ? __dispatchRouter(handler, rq, (fn, q) => fn(q)) : handler(rq); if (out && typeof out === 'object') { const h = { ...(out.headers || {}) }; if (!h['Content-Type']) h['Content-Type'] = String(out.type || 'text/plain; charset=utf-8'); res.writeHead(Number(out.status || 200), h); res.end(typeof out.body === 'string' ? out.body : JSON.stringify(out.body ?? '')); } else { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(String(out ?? '')); } } catch (e) { res.writeHead(500); res.end(String(e && e.message || e)); } }); }); srv.listen(Number(port)); return srv; };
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
`;
  const bundleOut = prelude + '\n' + chunks.join('\n\n') + '\n';
  const outPath = path.resolve(process.cwd(), outArg);
  fs.writeFileSync(outPath, bundleOut, 'utf8');
  try { fs.chmodSync(outPath, 0o755); } catch { /* ignore on non-posix */ }
  console.log(`Built standalone executable ${outArg} (${bundleOut.length} bytes, ${visited.size} module(s))`);
} else if (args[0] === '--eval' || args[0] === '-e') {
  parseAndRun(args.slice(1).join(' '));
} else if (args[0]) {
  const fullPath = path.resolve(process.cwd(), args[0]);
  try {
    parseAndRun(fs.readFileSync(fullPath, 'utf8'), createRuntime(), path.dirname(fullPath));
  } catch (err) {
    console.error(err instanceof ThrowSig ? `Uncaught error: ${err.value}` : (err?.message || String(err)));
    process.exit(1);
  }
} else {
  const env = createRuntime();
  console.log(`${CONFIG.name} ${CONFIG.version} interactive shell (type "exit" to quit)`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'kovrent> ' });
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

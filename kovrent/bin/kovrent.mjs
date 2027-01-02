#!/usr/bin/env node
/**
 * Kovrent v4.1.0 — Standalone Compiler & Runtime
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
  "version": "4.1.0",
  "author": "Kovrent Contributors",
  "license": "MIT",
  "tagline": "One language for APIs, graphs, state machines, LRU caching, BM25/fuzzy search, relational tables, SSR HTML/CSS/Markdown & Rust-grade safety — compiles to ES2022 JS & WASM.",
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
const STDLIB_DOCS = [{"name":"print","sig":"print(value, ...)","desc":"Writes one or more formatted values to standard output on a new line."},{"name":"input","sig":"input(prompt?)","desc":"Pauses the program, displays prompt, and returns the line of text typed by the user."},{"name":"len","sig":"len(value)","desc":"Returns the length of a string, list, or number of keys in a map."},{"name":"range","sig":"range(end) | range(start, end, step?)","desc":"Generates a list of integers from start (default 0) up to end (exclusive)."},{"name":"type","sig":"type(value)","desc":"Returns the runtime type name: \"number\", \"string\", \"bool\", \"list\", \"map\", \"fn\", or \"null\"."},{"name":"str","sig":"str(value)","desc":"Converts any value into its readable string representation."},{"name":"num","sig":"num(value)","desc":"Parses a string or boolean into a number, throwing an error if invalid."},{"name":"int","sig":"int(value)","desc":"Truncates a number or numeric string toward zero as an integer."},{"name":"float","sig":"float(value)","desc":"Converts a value into a floating-point number."},{"name":"assert","sig":"assert(condition, message?)","desc":"Halts execution with a clear error message if condition evaluates to false."},{"name":"time","sig":"time()","desc":"Returns the current high-resolution timestamp in milliseconds."},{"name":"abs","sig":"abs(n)","desc":"Returns the absolute magnitude of a number."},{"name":"min","sig":"min(a, b, ...) | min(list)","desc":"Returns the smallest number from arguments or a list."},{"name":"max","sig":"max(a, b, ...) | max(list)","desc":"Returns the largest number from arguments or a list."},{"name":"round","sig":"round(n, decimals?)","desc":"Rounds a number to the nearest integer or given decimal precision."},{"name":"floor","sig":"floor(n)","desc":"Rounds a number down to the greatest integer less than or equal to n."},{"name":"ceil","sig":"ceil(n)","desc":"Rounds a number up to the smallest integer greater than or equal to n."},{"name":"sqrt","sig":"sqrt(n)","desc":"Computes the square root of a non-negative number."},{"name":"pow","sig":"pow(base, exp)","desc":"Raises base to the power of exp."},{"name":"sum","sig":"sum(list)","desc":"Returns the arithmetic total of all numbers in a list."},{"name":"upper","sig":"upper(text)","desc":"Converts a string to uppercase."},{"name":"lower","sig":"lower(text)","desc":"Converts a string to lowercase."},{"name":"trim","sig":"trim(text)","desc":"Strips leading and trailing whitespace from a string."},{"name":"split","sig":"split(text, sep)","desc":"Splits a string into a list of substrings separated by sep."},{"name":"join","sig":"join(list, sep)","desc":"Joins list items into a single string separated by sep."},{"name":"replace","sig":"replace(text, target, replacement)","desc":"Replaces all occurrences of target with replacement inside text."},{"name":"contains","sig":"contains(container, item)","desc":"Checks whether a string contains a substring, a list contains an item, or a map has a key."},{"name":"push","sig":"push(list, value)","desc":"Appends value to the end of list and returns the updated list."},{"name":"pop","sig":"pop(list)","desc":"Removes and returns the last element from list."},{"name":"sort","sig":"sort(list)","desc":"Returns a new list sorted in ascending numeric or alphabetical order."},{"name":"reverse","sig":"reverse(listOrString)","desc":"Returns a reversed copy of a list or string."},{"name":"keys","sig":"keys(map)","desc":"Returns a list of all keys in a map."},{"name":"values","sig":"values(map)","desc":"Returns a list of all values in a map."},{"name":"map","sig":"map(list, fn)","desc":"Transforms each item in list using function fn and returns a new list."},{"name":"filter","sig":"filter(list, fn)","desc":"Returns a new list containing only items where fn(item) is true."},{"name":"clamp","sig":"clamp(n, min, max)","desc":"Constrains a number so it stays between min and max inclusive."},{"name":"avg","sig":"avg(list)","desc":"Returns the arithmetic mean (average) of a non-empty list of numbers."},{"name":"sign","sig":"sign(n)","desc":"Returns -1 for negative numbers, 1 for positive numbers, or 0 for zero."},{"name":"random","sig":"random()","desc":"Returns a pseudo-random floating-point number between 0 (inclusive) and 1 (exclusive)."},{"name":"rand_int","sig":"rand_int(min, max)","desc":"Returns a random whole integer between min and max inclusive."},{"name":"starts_with","sig":"starts_with(text, prefix)","desc":"Returns true if text begins with prefix."},{"name":"ends_with","sig":"ends_with(text, suffix)","desc":"Returns true if text ends with suffix."},{"name":"pad_left","sig":"pad_left(text, width, fill?)","desc":"Pads the start of text with fill (default space) until it reaches width characters."},{"name":"repeat","sig":"repeat(text, count)","desc":"Repeats text count times and returns the combined string."},{"name":"slice","sig":"slice(value, start, end?)","desc":"Returns a shallow copy of a portion of a list or string from start up to end."},{"name":"index_of","sig":"index_of(value, item)","desc":"Returns the first index where item appears in a list or string, or -1 if missing."},{"name":"count","sig":"count(list, valueOrFn)","desc":"Counts how many items equal value, or how many satisfy predicate function fn(item)."},{"name":"any","sig":"any(list, fn)","desc":"Returns true if fn(item) evaluates to true for at least one element in list."},{"name":"all","sig":"all(list, fn)","desc":"Returns true only if fn(item) evaluates to true for every element in list."},{"name":"find","sig":"find(list, fn)","desc":"Returns the first element in list where fn(item) is true, or null if none match."},{"name":"reduce","sig":"reduce(list, fn, initial)","desc":"Folds list into a single value by calling fn(acc, item, index) from left to right."},{"name":"unique","sig":"unique(list)","desc":"Returns a new list with duplicate values removed while preserving order."},{"name":"chunk","sig":"chunk(list, size)","desc":"Splits list into evenly sized sub-lists (great for grids and game boards)."},{"name":"json_parse","sig":"json_parse(text)","desc":"Parses a valid JSON string into a Kovrent map, list, or primitive value."},{"name":"json_stringify","sig":"json_stringify(value, indent?)","desc":"Serializes a Kovrent value into a JSON string (optionally pretty-printed)."},{"name":"read_file","sig":"read_file(path)","desc":"Reads a UTF-8 text file from disk (standalone Node.js CLI)."},{"name":"write_file","sig":"write_file(path, content)","desc":"Writes text content to a file on disk (standalone Node.js CLI)."},{"name":"file_exists","sig":"file_exists(path)","desc":"Returns true if a file exists at path (standalone Node.js CLI)."},{"name":"args","sig":"args()","desc":"Returns the list of command-line arguments passed after the script filename (CLI)."},{"name":"env","sig":"env(name, fallback?)","desc":"Reads an environment variable with an optional fallback value (CLI)."},{"name":"serve","sig":"serve(port, handlerFn)","desc":"Starts an HTTP server calling handlerFn(req) for every request (standalone CLI)."},{"name":"csv_parse","sig":"csv_parse(text)","desc":"Parses CSV text (supporting quoted fields) into a list of row lists."},{"name":"csv_stringify","sig":"csv_stringify(rows)","desc":"Formats a list of row lists into valid CSV text with safe quoting."},{"name":"regex_match","sig":"regex_match(text, pattern, flags?)","desc":"Returns a list of substrings matching regular expression pattern (global by default)."},{"name":"regex_replace","sig":"regex_replace(text, pattern, replacement, flags?)","desc":"Replaces matches of regular expression pattern with replacement."},{"name":"base64_encode","sig":"base64_encode(text)","desc":"Encodes a UTF-8 string as Base64."},{"name":"base64_decode","sig":"base64_decode(encoded)","desc":"Decodes a Base64 string back into UTF-8 text."},{"name":"hash","sig":"hash(text)","desc":"Computes a fast deterministic hexadecimal FNV-1a digest of text."},{"name":"db_open","sig":"db_open(name)","desc":"Opens a persistent key-value store (localStorage in browser, .kovrent-db/<name>.json in CLI)."},{"name":"db_set","sig":"db_set(store, key, value)","desc":"Stores any JSON-serializable value under key and persists it immediately."},{"name":"db_get","sig":"db_get(store, key, fallback?)","desc":"Reads the stored value for key, or returns fallback (default null) if missing."},{"name":"db_del","sig":"db_del(store, key)","desc":"Deletes key from the store and returns true if it existed."},{"name":"db_keys","sig":"db_keys(store)","desc":"Returns a list of all keys currently saved in store."},{"name":"db_all","sig":"db_all(store)","desc":"Returns a map containing all key-value pairs stored in store."},{"name":"mean","sig":"mean(list)","desc":"Returns the arithmetic mean of a non-empty list of numbers."},{"name":"median","sig":"median(list)","desc":"Returns the median value of a non-empty list of numbers."},{"name":"variance","sig":"variance(list)","desc":"Computes population variance across a non-empty list of numbers."},{"name":"std_dev","sig":"std_dev(list)","desc":"Computes population standard deviation across a list of numbers."},{"name":"dot","sig":"dot(vecA, vecB)","desc":"Computes the dot product of two equal-length numeric vectors."},{"name":"cosine_sim","sig":"cosine_sim(vecA, vecB)","desc":"Computes cosine similarity (-1 to 1) between two numeric embedding vectors."},{"name":"normalize","sig":"normalize(list)","desc":"Min-max scales a list of numbers into the [0, 1] range."},{"name":"linear_regression","sig":"linear_regression(xs, ys)","desc":"Fits an ordinary least-squares line and returns { slope, intercept, predict }."},{"name":"http_get","sig":"http_get(url)","desc":"Performs a live HTTP/HTTPS GET request and returns { ok, status, body, json } (CLI)."},{"name":"http_post","sig":"http_post(url, body, headers?)","desc":"Performs a live HTTP/HTTPS POST request returning { ok, status, body, json } (CLI)."},{"name":"parallel_get","sig":"parallel_get(urls)","desc":"Fetches multiple HTTP/HTTPS URLs concurrently via Promise.all and returns results in order (CLI)."},{"name":"sleep","sig":"sleep(ms)","desc":"Pauses execution for ms milliseconds (up to 60s, standalone Node.js CLI)."},{"name":"expect","sig":"expect(actual, expected, message?)","desc":"Asserts deep equality between actual and expected with a clear diff message on failure."},{"name":"test_case","sig":"test_case(name, fn)","desc":"Runs an isolated unit test, prints PASS/FAIL with timing, and returns true if it passed."},{"name":"prop_test","sig":"prop_test(name, generator, fn, runs?)","desc":"Property-based test over generated \"int\", \"nat\", \"str\", or \"list_int\" inputs with automatic counterexample shrinking."},{"name":"with_mock","sig":"with_mock(mocks, fn)","desc":"Runs fn() inside an isolated capability sandbox overriding db, net, time, rand, or io effects without touching real state."},{"name":"date_iso","sig":"date_iso(ms?)","desc":"Formats a millisecond timestamp (or current time() when omitted) as an ISO-8601 date string."},{"name":"uuid","sig":"uuid()","desc":"Generates a unique RFC-4122-style v4 identifier string (deterministic under with_mock or replay)."},{"name":"zip","sig":"zip(listA, listB)","desc":"Pairs elements from two lists into [a, b] tuples up to the shorter list length."},{"name":"flatten","sig":"flatten(list)","desc":"Flattens one level of nested lists into a single flat list."},{"name":"group_by","sig":"group_by(list, keyFn)","desc":"Groups items from list into a map keyed by str(keyFn(item))."},{"name":"sort_by","sig":"sort_by(list, keyFn)","desc":"Returns a new list sorted stably in ascending order by keyFn(item)."},{"name":"sha256","sig":"sha256(text)","desc":"Computes a FIPS 180-4 cryptographic SHA-256 hex digest (identical in browser and CLI)."},{"name":"hmac_sha256","sig":"hmac_sha256(key, text)","desc":"Computes an RFC 2104 HMAC-SHA256 hex signature (great for webhooks and API auth)."},{"name":"cpu_count","sig":"cpu_count()","desc":"Returns the number of logical CPU cores available for parallel_map() worker threads."},{"name":"parallel_map","sig":"parallel_map(list, fn)","desc":"Maps fn(item) across list using real multi-core Node.js worker_threads in the CLI (and deterministic fallback in browser)."},{"name":"use_npm","sig":"use_npm(packageOrNodeBuiltin)","desc":"Loads any Node.js built-in (e.g. \"node:path\") or installed npm package inside the standalone CLI."},{"name":"entries","sig":"entries(map)","desc":"Returns a list of [key, value] pairs for every entry in map."},{"name":"from_entries","sig":"from_entries(pairs)","desc":"Constructs a new map from a list of [key, value] pairs."},{"name":"deep_merge","sig":"deep_merge(baseMap, overrideMap)","desc":"Recursively merges two maps into a new map without mutating either input."},{"name":"pad_start","sig":"pad_start(text, width, fill?)","desc":"Pads the start of text with fill (default space) until it reaches width characters."},{"name":"pad_end","sig":"pad_end(text, width, fill?)","desc":"Pads the end of text with fill (default space) until it reaches width characters."},{"name":"retry","sig":"retry(attempts, fn)","desc":"Calls fn(attemptIndex) up to attempts times until it succeeds without throwing, or rethrows the last error."},{"name":"router","sig":"router()","desc":"Creates a lightweight HTTP route table compatible with route(), use(), group(), dispatch(), and serve(port, app)."},{"name":"route","sig":"route(app, method, pattern, handlerFn)","desc":"Registers a method + URL pattern (supports :params and * wildcards) on an HTTP router or route group."},{"name":"use","sig":"use(app, middlewareFn)","desc":"Attaches onion middleware fn(req, next) to a router or scoped route group to intercept requests, short-circuit, or inject headers."},{"name":"group","sig":"group(app, prefix, setupFn?)","desc":"Creates a URL-prefixed sub-router group and optionally invokes setupFn(subRouter) for modular API versioning."},{"name":"dispatch","sig":"dispatch(app, reqOrMethod, path?)","desc":"Dispatches a request map, path string, or (method, path) pair through middleware and routes in-memory."},{"name":"json_response","sig":"json_response(status, data, headers?)","desc":"Builds an HTTP response map with Content-Type: application/json and serialized JSON body."},{"name":"text_response","sig":"text_response(status, text, headers?)","desc":"Builds an HTTP response map with Content-Type: text/plain and plain text body."},{"name":"html_response","sig":"html_response(status, html, headers?)","desc":"Builds an HTTP response map with Content-Type: text/html for HTML pages or fragments."},{"name":"validate","sig":"validate(data, schema)","desc":"Validates request maps against field rules (required, type, min, max, min_len, max_len, contains, pattern, enum), returning { ok, errors, data }."},{"name":"url_encode","sig":"url_encode(text)","desc":"Percent-encodes a string safely for URL path segments or query values."},{"name":"url_decode","sig":"url_decode(text)","desc":"Decodes a percent-encoded URL string (including + spaces)."},{"name":"query_parse","sig":"query_parse(queryString)","desc":"Parses a URL query string (with or without leading \"?\") into a key-value map."},{"name":"query_stringify","sig":"query_stringify(map)","desc":"Serializes a key-value map into a URL-encoded query string."},{"name":"parse_args","sig":"parse_args(argvOrDefaults?, defaults?)","desc":"Parses CLI flags (--port=8080, --verbose, --no-cache) and positional subcommands into { command, args, flags }."},{"name":"jwt_sign","sig":"jwt_sign(payload, secret, ttlSecs?)","desc":"Signs a standard HS256 JSON Web Token using HMAC-SHA256 with optional expiration in seconds."},{"name":"jwt_verify","sig":"jwt_verify(token, secret)","desc":"Verifies an HS256 JWT signature and expiration; returns decoded claims or null if invalid/expired."},{"name":"hmac_verify","sig":"hmac_verify(secret, payload, signatureHex)","desc":"Constant-time HMAC-SHA256 hex digest verification for incoming webhook signatures."},{"name":"ok","sig":"ok(value)","desc":"Wraps a successful value in a tagged Result { __tag: \"Ok\", ok: true, value } for explicit error handling and match arms."},{"name":"err","sig":"err(error)","desc":"Wraps a failure message or payload in a tagged Result { __tag: \"Err\", ok: false, error }."},{"name":"some","sig":"some(value)","desc":"Wraps a present value in a tagged Option { __tag: \"Some\", some: true, value }."},{"name":"none","sig":"none()","desc":"Returns the empty Option { __tag: \"None\", some: false, value: null }."},{"name":"is_ok","sig":"is_ok(resultOrOption)","desc":"Returns true if the value is an Ok Result or Some Option."},{"name":"is_err","sig":"is_err(resultOrOption)","desc":"Returns true if the value is an Err Result or None Option."},{"name":"unwrap_or","sig":"unwrap_or(resultOrOption, fallback)","desc":"Returns the inner value for Ok/Some, or fallback for Err/None without throwing."},{"name":"result_unwrap","sig":"result_unwrap(resultOrOption)","desc":"Extracts the inner value of Ok/Some, or throws a clear contextual error on Err/None."},{"name":"result_map","sig":"result_map(resultOrOption, fn)","desc":"Transforms the inner value of Ok/Some using fn(val), leaving Err/None untouched."},{"name":"try_call","sig":"try_call(fn)","desc":"Executes fn() safely, returning ok(value) on success or err(message) if it throws."},{"name":"rate_limiter","sig":"rate_limiter(maxReqs, windowMs)","desc":"Creates a sliding-window rate limiter state object for API protection and worker throttling."},{"name":"allow_request","sig":"allow_request(limiter, key, nowMs?)","desc":"Checks and records a request against a limiter, returning { allowed, remaining, reset_ms }."},{"name":"event_bus","sig":"event_bus()","desc":"Creates an in-memory publish/subscribe event bus for decoupled services and pipelines."},{"name":"on_event","sig":"on_event(bus, topic, handlerFn)","desc":"Subscribes handlerFn(payload) to topic on an event bus and returns the bus."},{"name":"emit_event","sig":"emit_event(bus, topic, payload?)","desc":"Publishes payload to all handlers registered on topic and returns a list of handler results."},{"name":"percentile","sig":"percentile(list, p)","desc":"Computes the linear-interpolated p-th percentile (0–100) for latency metrics and analytics (e.g. p50, p95, p99)."},{"name":"freq","sig":"freq(list)","desc":"Counts occurrences of each item in list and returns a frequency map (like Python Counter)."},{"name":"take","sig":"take(listOrString, count)","desc":"Returns the first count items of a list or characters of a string."},{"name":"drop","sig":"drop(listOrString, count)","desc":"Skips the first count items of a list or characters of a string and returns the rest."},{"name":"escape_html","sig":"escape_html(text)","desc":"Escapes &, <, >, \", and ' characters for XSS-safe HTML template rendering."},{"name":"template","sig":"template(str, vars)","desc":"Renders {{key}} and dotted {{user.name}} placeholders using values from a map."},{"name":"path_join","sig":"path_join(part, ...)","desc":"Joins and normalizes POSIX/URL path segments without requiring node:path."},{"name":"semver_compare","sig":"semver_compare(a, b)","desc":"Compares two semantic version strings (e.g. \"v3.5.0\", \"3.6.0\"), returning -1, 0, or 1."},{"name":"duration_ms","sig":"duration_ms(spec)","desc":"Parses human duration strings (\"250ms\", \"5s\", \"2m\", \"1h\", \"2d\") into milliseconds."},{"name":"bytes_format","sig":"bytes_format(numBytes)","desc":"Formats raw byte counts into readable units (\"B\", \"KB\", \"MB\", \"GB\", \"TB\")."},{"name":"glob_match","sig":"glob_match(pattern, text)","desc":"Matches shell-style glob patterns supporting *, ?, and ** across paths."},{"name":"freeze","sig":"freeze(value)","desc":"Recursively freezes lists and maps so nested state becomes deeply immutable."},{"name":"is_frozen","sig":"is_frozen(value)","desc":"Returns true if a value is primitive or has been frozen against mutation."},{"name":"clone","sig":"clone(value)","desc":"Creates a deep structural copy of nested lists, maps, and Result/Option values."},{"name":"deep_equal","sig":"deep_equal(a, b)","desc":"Checks deep structural equality across nested lists, maps, primitives, and tagged values."},{"name":"dbg","sig":"dbg(valueOrLabel, value?)","desc":"Logs \"[dbg] value\" (or \"[dbg] label = value\") and returns the value unchanged. Tracked as an io effect."},{"name":"tap","sig":"tap(value, fn)","desc":"Calls fn(value) for side-effect inspection or logging and returns value unchanged."},{"name":"result_and_then","sig":"result_and_then(res, fn)","desc":"Calls fn(value) if res is Ok/Some; passes Err/None through unchanged for railway error handling."},{"name":"result_or_else","sig":"result_or_else(res, fn)","desc":"Calls fn(error) if res is Err or fn(null) if None; passes Ok/Some through unchanged."},{"name":"option_from","sig":"option_from(value)","desc":"Converts null/undefined into none() and any other value into some(value)."},{"name":"pipe_result","sig":"pipe_result(initial, fns)","desc":"Runs a railway-oriented pipeline of functions, short-circuiting on the first Err or None."},{"name":"table_create","sig":"table_create(name, columns)","desc":"Creates an embedded relational table supporting inserts, filtering, ordering, updates, deletes, and joins."},{"name":"table_insert","sig":"table_insert(table, row)","desc":"Inserts a row into a table with automatic incrementing id and returns a cloned copy."},{"name":"table_select","sig":"table_select(table, opts?)","desc":"Queries rows with optional where (map or predicate fn), order_by, desc, offset, limit, and columns projection."},{"name":"table_update","sig":"table_update(table, where, patch)","desc":"Updates every row matching where (map or predicate fn) with patch fields and returns the count updated."},{"name":"table_delete","sig":"table_delete(table, where)","desc":"Deletes every row matching where (map or predicate fn) and returns the count removed."},{"name":"table_join","sig":"table_join(leftTbl, rightTbl, leftKey, rightKey?, kind?)","desc":"Performs an inner or left join across two tables, prefixing colliding right-side column names."},{"name":"html_el","sig":"html_el(tag, attrs?, children?)","desc":"Builds an XSS-safe HTML element node with escaped attributes and void-tag handling."},{"name":"html_raw","sig":"html_raw(html)","desc":"Marks trusted HTML markup so html_el() and html_doc() embed it without double-escaping."},{"name":"html_doc","sig":"html_doc(title, body, opts?)","desc":"Renders a full HTML5 document with meta viewport, optional description, inline css, script, and lang."},{"name":"markdown_to_html","sig":"markdown_to_html(md)","desc":"Converts Markdown headings, bold/italic, inline/fenced code, safe links, and lists into HTML."},{"name":"css_rule","sig":"css_rule(selector, props)","desc":"Serializes a CSS selector and property map into a clean stylesheet rule block."},{"name":"csv_stringify","sig":"csv_stringify(rows, headers?)","desc":"Serializes a list of maps or lists into RFC-4180 CSV text with automatic quoting."},{"name":"chunk","sig":"chunk(list, size)","desc":"Splits a list into contiguous sublists of at most size items."},{"name":"pivot_sum","sig":"pivot_sum(rows, groupKey, valueKey)","desc":"Groups a list of maps by groupKey and sums numeric valueKey values per group."},{"name":"pluck","sig":"pluck(rows, key)","desc":"Extracts a single property value from every map in a list."},{"name":"flatten_deep","sig":"flatten_deep(list)","desc":"Recursively flattens arbitrarily nested lists into a single flat list."},{"name":"slugify","sig":"slugify(text)","desc":"Converts arbitrary text into a lowercase URL-safe hyphenated slug."},{"name":"cron_parse","sig":"cron_parse(expr)","desc":"Parses a 5-field cron expression (min hour dom month dow) into expanded UTC value lists."},{"name":"cron_matches","sig":"cron_matches(expr, isoOrMs)","desc":"Returns true if the given UTC ISO string or epoch timestamp matches the 5-field cron schedule."},{"name":"diff_lines","sig":"diff_lines(oldText, newText)","desc":"Computes an LCS line-by-line diff returning same/add/del entries with 1-based line numbers."},{"name":"graph_new","sig":"graph_new(directed?)","desc":"Creates a weighted directed (default) or undirected graph structure."},{"name":"graph_add_edge","sig":"graph_add_edge(graph, from, to, weight?)","desc":"Adds nodes and a weighted edge (default weight 1) to the graph and returns it."},{"name":"graph_bfs","sig":"graph_bfs(graph, start)","desc":"Returns reachable node names from start in breadth-first traversal order."},{"name":"graph_shortest_path","sig":"graph_shortest_path(graph, start, goal)","desc":"Computes the Dijkstra shortest path returning { found, distance, path }."},{"name":"graph_topo_sort","sig":"graph_topo_sort(graph)","desc":"Computes a topological ordering using Kahn algorithm, returning Ok(order) or Err on cycles."},{"name":"fsm_create","sig":"fsm_create(initial, transitions)","desc":"Creates a finite state machine with an initial state, transition map, and state history."},{"name":"fsm_can","sig":"fsm_can(fsm, event)","desc":"Returns true if the event has a valid transition from the current FSM state."},{"name":"fsm_send","sig":"fsm_send(fsm, event)","desc":"Applies an FSM event transition and returns Ok(nextState) or Err if invalid."},{"name":"cache_create","sig":"cache_create(capacity)","desc":"Creates a bounded in-memory LRU cache that evicts least-recently-used keys."},{"name":"cache_set","sig":"cache_set(cache, key, value)","desc":"Stores or updates a key in the LRU cache, promoting it and evicting the oldest entry if full."},{"name":"cache_get","sig":"cache_get(cache, key)","desc":"Retrieves a key from the LRU cache, marking it recently used, or returns null on miss."},{"name":"levenshtein","sig":"levenshtein(a, b)","desc":"Computes the exact Levenshtein edit distance between two strings."},{"name":"fuzzy_search","sig":"fuzzy_search(items, query, key?)","desc":"Ranks strings or maps (by optional key) using exact, prefix, substring, subsequence, and edit similarity."},{"name":"tokenize_words","sig":"tokenize_words(text)","desc":"Splits text into normalized lowercase ASCII alphanumeric word tokens."},{"name":"bm25_search","sig":"bm25_search(docs, query, limit?)","desc":"Ranks text documents using Okapi BM25 relevance scoring, returning { index, score, doc }."},{"name":"mat_mul","sig":"mat_mul(a, b)","desc":"Multiplies two compatible 2D numeric matrices and returns the resulting matrix."},{"name":"mat_transpose","sig":"mat_transpose(matrix)","desc":"Transposes rows and columns of a 2D list matrix."},{"name":"rle_encode","sig":"rle_encode(text)","desc":"Compresses text losslessly using unambiguous count:char run-length encoding."},{"name":"rle_decode","sig":"rle_decode(encoded)","desc":"Decompresses a string produced by rle_encode() back to the exact original text."},{"name":"histogram","sig":"histogram(nums, bins?)","desc":"Groups numeric values into equal-width histogram buckets returning { min, max, count }."},{"name":"color_rgb","sig":"color_rgb(r, g, b)","desc":"Converts RGB color component values into a hexadecimal color string (#rrggbb)."},{"name":"color_hex","sig":"color_hex(hex)","desc":"Parses a hex color string (#rrggbb or #rgb) into an RGB map { r, g, b }."},{"name":"matrix_det","sig":"matrix_det(matrix)","desc":"Computes the determinant of a 2x2 or 3x3 numeric matrix."},{"name":"matrix_inv","sig":"matrix_inv(matrix)","desc":"Computes the matrix inverse of a 2x2 or 3x3 numeric matrix."},{"name":"t_test","sig":"t_test(sample1, sample2)","desc":"Performs Student's t-test comparing two numeric samples, returning { tStat, pValueApprox }."},{"name":"anova","sig":"anova(groups)","desc":"Performs One-Way ANOVA across multiple numeric groups, returning { fStat, pValueApprox }."},{"name":"cron_next","sig":"cron_next(cronExpr, fromEpochMs?)","desc":"Calculates the next execution timestamp (epoch ms) matching a 5-field cron expression."},{"name":"vector_dist","sig":"vector_dist(v1, v2, metric?)","desc":"Computes Euclidean or cosine distance between two numeric vectors."},{"name":"kmeans","sig":"kmeans(points, k, maxIter?)","desc":"Performs k-means clustering on a list of numeric points, returning { centroids, assignments }."},{"name":"bezier_point","sig":"bezier_point(p0, p1, p2, p3, t)","desc":"Interpolates a point along a cubic Bézier curve at parameter t (0.0 to 1.0)."},{"name":"hash_murmur3","sig":"hash_murmur3(text)","desc":"Computes a fast 32-bit Murmur3 non-cryptographic hash for strings."},{"name":"base45_encode","sig":"base45_encode(text)","desc":"Encodes text using Base45 (QR code compatible byte encoding)."},{"name":"base45_decode","sig":"base45_decode(encoded)","desc":"Decodes a Base45 encoded string back to plaintext."},{"name":"tree_flatten","sig":"tree_flatten(node, childrenKey?)","desc":"Flattens a hierarchical tree structure into a single flat list of nodes."},{"name":"schema_validate","sig":"schema_validate(data, schema)","desc":"Validates a map against a primitive type schema definition, returning { valid, errors }."},{"name":"bloom_create","sig":"bloom_create(expectedItems, falsePositiveRate?)","desc":"Initializes a probabilistic Bloom filter structure."},{"name":"solve_euler","sig":"solve_euler(y0, t0, t1, steps)","desc":"Solves a simple ordinary differential equation using Euler numerical integration."},{"name":"fft_mag","sig":"fft_mag(signal)","desc":"Computes approximate Fast Fourier Transform frequency magnitude spectrum."},{"name":"matrix_add","sig":"matrix_add(m1, m2)","desc":"Adds two matrices componentwise of identical dimensions."},{"name":"tree_map","sig":"tree_map(node, childrenKey?)","desc":"Recursively walks and transforms hierarchical tree structures."}];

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
  function __textResponse(status, text, extraHeaders) {
    const headers = Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
    return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: String(text ?? ''), json: null };
  }
  function __htmlResponse(status, html, extraHeaders) {
    const headers = Object.assign({ 'Content-Type': 'text/html; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
    return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: String(html ?? ''), json: null };
  }
  function __createRouter() { return { __kovrent_router: true, routes: [], middlewares: [] }; }
  function __joinRoutePrefix(prefix, pattern) {
    const p = String(prefix || '').split('/').filter(Boolean);
    const pat = String(pattern || '').split('/').filter(Boolean);
    return '/' + p.concat(pat).join('/');
  }
  function __addRoute(r, method, pattern, handler) {
    if (!r || !r.__kovrent_router) throw new Error('route() expects a router created by router().');
    if (r.__target) return __addRoute(r.__target, method, __joinRoutePrefix(r.__prefix, pattern), handler), r;
    r.routes.push({ method: String(method || 'GET').toUpperCase(), pattern: String(pattern || '/'), handler });
    return r;
  }
  function __addMiddleware(r, handler) {
    if (!r || !r.__kovrent_router) throw new Error('use() expects a router created by router().');
    if (r.__target) return __addMiddlewareTarget(r.__target, r.__prefix || '', handler), r;
    return __addMiddlewareTarget(r, '', handler), r;
  }
  function __addMiddlewareTarget(target, prefix, handler) {
    if (!Array.isArray(target.middlewares)) target.middlewares = [];
    target.middlewares.push({ prefix: String(prefix || ''), handler });
    return target;
  }
  function __createGroup(r, prefix, setupFn, callFn) {
    if (!r || !r.__kovrent_router) throw new Error('group() expects a router created by router().');
    const target = r.__target || r;
    const fullPrefix = r.__prefix ? __joinRoutePrefix(r.__prefix, prefix) : __joinRoutePrefix(prefix, '');
    const grp = { __kovrent_router: true, __prefix: fullPrefix, __target: target };
    if (setupFn && callFn) callFn(setupFn, grp);
    return grp;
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
  function __normalizeHttpOut(out) {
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
    const baseReq = { method, path: cleanPath, url: rawUrl, params: {}, query, headers: raw.headers || {}, body: raw.body ?? '', json: parsedJson };
    const runRoutes = (curReq) => {
      const curPath = String(curReq.path || cleanPath);
      const curMethod = String(curReq.method || method).toUpperCase();
      for (const rt of r.routes) {
        if (rt.method !== '*' && rt.method !== curMethod) continue;
        const params = __matchPath(rt.pattern, curPath);
        if (!params) continue;
        const matchedReq = Object.assign({}, curReq, { params });
        return __normalizeHttpOut(callFn(rt.handler, matchedReq));
      }
      return __jsonResponse(404, { error: 'Not Found', method: curMethod, path: curPath });
    };
    const allMws = Array.isArray(r.middlewares) ? r.middlewares : [];
    const activeMws = allMws.filter((m) => !m.prefix || m.prefix === '/' || cleanPath === m.prefix || cleanPath.startsWith(m.prefix + '/'));
    const step = (idx, curReq) => {
      if (idx >= activeMws.length) return runRoutes(curReq);
      const nextFn = (nextReq) => step(idx + 1, (nextReq && typeof nextReq === 'object' && !Array.isArray(nextReq)) ? nextReq : curReq);
      return __normalizeHttpOut(callFn(activeMws[idx].handler, curReq, nextFn));
    };
    return step(0, baseReq);
  }
  function __urlEncode(text) { return encodeURIComponent(String(text ?? '')); }
  function __urlDecode(text) { return decodeURIComponent(String(text ?? '').split('+').join(' ')); }
  function __queryParse(qs) {
    const raw = String(qs ?? '').trim();
    const clean = raw.startsWith('?') ? raw.slice(1) : raw;
    const out = {};
    if (!clean) return out;
    new URLSearchParams(clean).forEach((v, k) => { out[k] = v; });
    return out;
  }
  function __queryStringify(obj) {
    const usp = new URLSearchParams();
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined && v !== null) usp.set(k, String(v));
      }
    }
    return usp.toString();
  }
  function __validatePayload(data, schema) {
    if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
      throw new Error('validate() expects (dataMap, schemaMap).');
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, errors: ['Expected an object payload.'], data: {} };
    }
    const errors = [];
    for (const [field, rawRule] of Object.entries(schema)) {
      const rule = typeof rawRule === 'string' ? { type: rawRule, required: true } : (rawRule && typeof rawRule === 'object' ? rawRule : {});
      const val = Object.prototype.hasOwnProperty.call(data, field) ? data[field] : undefined;
      const missing = val === undefined || val === null || val === '';
      if (missing) {
        if (rule.required) errors.push(field + ' is required');
        continue;
      }
      if (rule.type) {
        let typeOk = true;
        if (rule.type === 'str') typeOk = typeof val === 'string';
        else if (rule.type === 'int') typeOk = typeof val === 'number' && Number.isInteger(val);
        else if (rule.type === 'float' || rule.type === 'num') typeOk = typeof val === 'number' && Number.isFinite(val);
        else if (rule.type === 'bool') typeOk = typeof val === 'boolean';
        else if (rule.type === 'list') typeOk = Array.isArray(val);
        else if (rule.type === 'map') typeOk = Boolean(val) && typeof val === 'object' && !Array.isArray(val);
        if (!typeOk) { errors.push(field + ' must be ' + rule.type); continue; }
      }
      if (typeof val === 'number') {
        if (rule.min !== undefined && val < Number(rule.min)) errors.push(field + ' must be >= ' + rule.min);
        if (rule.max !== undefined && val > Number(rule.max)) errors.push(field + ' must be <= ' + rule.max);
      }
      if (typeof val === 'string' || Array.isArray(val)) {
        if (rule.min_len !== undefined && val.length < Number(rule.min_len)) errors.push(field + ' length must be >= ' + rule.min_len);
        if (rule.max_len !== undefined && val.length > Number(rule.max_len)) errors.push(field + ' length must be <= ' + rule.max_len);
      }
      if (typeof val === 'string') {
        if (rule.contains !== undefined && !val.includes(String(rule.contains))) errors.push(field + ' must contain "' + rule.contains + '"');
        if (rule.pattern !== undefined && !(new RegExp(String(rule.pattern))).test(val)) errors.push(field + ' format is invalid');
      }
      if (Array.isArray(rule.enum) && !rule.enum.includes(val)) {
        errors.push(field + ' must be one of: ' + rule.enum.join(', '));
      }
    }
    return { ok: errors.length === 0, errors, data };
  }
  function __ok(value) { return { __tag: 'Ok', ok: true, value: value === undefined ? null : value }; }
  function __err(error) { return { __tag: 'Err', ok: false, error: error === undefined ? null : error }; }
  function __some(value) { return { __tag: 'Some', some: true, value: value === undefined ? null : value }; }
  function __none() { return { __tag: 'None', some: false, value: null }; }
  function __isOk(v) { return Boolean(v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')); }
  function __isErr(v) { return Boolean(v && typeof v === 'object' && (v.__tag === 'Err' || v.__tag === 'None')); }
  function __unwrapOr(v, fallback) {
    if (v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')) return v.value;
    return fallback === undefined ? null : fallback;
  }
  function __resultUnwrap(v) {
    if (v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')) return v.value;
    if (v && typeof v === 'object' && v.__tag === 'Err') throw new Error('Unwrapped Err: ' + String(v.error));
    if (v && typeof v === 'object' && v.__tag === 'None') throw new Error('Unwrapped None value.');
    throw new Error('result_unwrap() expects an Ok, Err, Some, or None value.');
  }
  function __rateLimiter(maxReqs, windowMs) {
    const max = Math.max(1, Math.trunc(Number(maxReqs || 1)));
    const win = Math.max(1, Math.trunc(Number(windowMs || 1000)));
    return { max, window_ms: win, hits: {} };
  }
  function __allowRequest(limiter, key, nowMs) {
    if (!limiter || typeof limiter !== 'object') throw new Error('allow_request() expects a limiter from rate_limiter().');
    const k = String(key === undefined || key === null ? 'global' : key);
    const now = nowMs === undefined || nowMs === null ? Date.now() : Number(nowMs);
    const win = Math.max(1, Number(limiter.window_ms || 1000));
    const max = Math.max(1, Number(limiter.max || 1));
    if (!limiter.hits || typeof limiter.hits !== 'object') limiter.hits = {};
    const cutoff = now - win;
    const prev = Array.isArray(limiter.hits[k]) ? limiter.hits[k] : [];
    const kept = prev.filter((ts) => ts > cutoff);
    if (kept.length >= max) {
      limiter.hits[k] = kept;
      const resetMs = Math.max(0, Math.round(kept[0] + win - now));
      return { allowed: false, remaining: 0, reset_ms: resetMs };
    }
    kept.push(now);
    limiter.hits[k] = kept;
    const resetMs = Math.max(0, Math.round(kept[0] + win - now));
    return { allowed: true, remaining: Math.max(0, max - kept.length), reset_ms: resetMs };
  }
  function __eventBus() { return { __bus: true, handlers: {} }; }
  function __onEvent(bus, topic, handler) {
    if (!bus || typeof bus !== 'object') throw new Error('on_event() expects a bus from event_bus().');
    const t = String(topic || '');
    if (!bus.handlers || typeof bus.handlers !== 'object') bus.handlers = {};
    if (!Array.isArray(bus.handlers[t])) bus.handlers[t] = [];
    bus.handlers[t].push(handler);
    return bus;
  }
  function __emitEvent(bus, topic, payload, callFn) {
    if (!bus || typeof bus !== 'object') throw new Error('emit_event() expects a bus from event_bus().');
    const t = String(topic || '');
    const list = bus.handlers && Array.isArray(bus.handlers[t]) ? bus.handlers[t] : [];
    const results = [];
    for (let i = 0; i < list.length; i++) results.push(callFn(list[i], payload === undefined ? null : payload));
    return results;
  }
  function __percentile(list, p) {
    if (!Array.isArray(list) || list.length === 0) throw new Error('percentile() requires a non-empty list of numbers.');
    const sorted = list.map((x) => Number(x)).sort((a, b) => a - b);
    const clamped = Math.max(0, Math.min(100, Number(p)));
    if (sorted.length === 1) return sorted[0];
    const idx = (clamped / 100) * (sorted.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return Number((sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)).toFixed(10));
  }
  function __freq(list) {
    if (!Array.isArray(list)) throw new Error('freq() requires a list.');
    const out = {};
    for (let i = 0; i < list.length; i++) {
      const k = String(list[i]);
      out[k] = (Object.prototype.hasOwnProperty.call(out, k) ? out[k] : 0) + 1;
    }
    return out;
  }
  function __take(list, n) {
    const count = Math.max(0, Math.trunc(Number(n || 0)));
    if (typeof list === 'string') return list.slice(0, count);
    if (!Array.isArray(list)) throw new Error('take() requires a list or string.');
    return list.slice(0, count);
  }
  function __drop(list, n) {
    const count = Math.max(0, Math.trunc(Number(n || 0)));
    if (typeof list === 'string') return list.slice(count);
    if (!Array.isArray(list)) throw new Error('drop() requires a list or string.');
    return list.slice(count);
  }
  function __escapeHtml(text) {
    return String(text === undefined || text === null ? '' : text)
      .split('&').join('&amp;')
      .split('<').join('&lt;')
      .split('>').join('&gt;')
      .split('"').join('&quot;')
      .split("'").join('&#39;');
  }
  function __template(str, vars) {
    const src = String(str === undefined || str === null ? '' : str);
    const data = vars && typeof vars === 'object' ? vars : {};
    let out = '';
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf('{{', i);
      if (open === -1) { out += src.slice(i); break; }
      out += src.slice(i, open);
      const close = src.indexOf('}}', open + 2);
      if (close === -1) { out += src.slice(open); break; }
      const key = src.slice(open + 2, close).trim();
      const parts = key.split('.');
      let cur = data;
      for (let p = 0; p < parts.length; p++) {
        if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, parts[p])) cur = cur[parts[p]];
        else { cur = undefined; break; }
      }
      out += cur === undefined || cur === null ? '' : String(cur);
      i = close + 2;
    }
    return out;
  }
  function __pathJoin(parts) {
    const raw = [];
    for (let i = 0; i < parts.length; i++) {
      const s = String(parts[i] === undefined || parts[i] === null ? '' : parts[i]).split(String.fromCharCode(92)).join('/');
      if (s) raw.push(s);
    }
    if (raw.length === 0) return '.';
    const absolute = raw[0].startsWith('/');
    const segs = [];
    for (let i = 0; i < raw.length; i++) {
      const pieces = raw[i].split('/');
      for (let j = 0; j < pieces.length; j++) {
        const seg = pieces[j];
        if (!seg || seg === '.') continue;
        if (seg === '..') {
          if (segs.length > 0 && segs[segs.length - 1] !== '..') segs.pop();
          else if (!absolute) segs.push('..');
        } else {
          segs.push(seg);
        }
      }
    }
    const joined = (absolute ? '/' : '') + segs.join('/');
    return joined || (absolute ? '/' : '.');
  }
  function __semverCompare(a, b) {
    const parse = (v) => {
      const s = String(v || '').trim();
      const noV = s.startsWith('v') || s.startsWith('V') ? s.slice(1) : s;
      const base = noV.split('-')[0].split('+')[0].split('.');
      return [Number(base[0] || 0), Number(base[1] || 0), Number(base[2] || 0)];
    };
    const pa = parse(a);
    const pb = parse(b);
    for (let i = 0; i < 3; i++) {
      if (pa[i] < pb[i]) return -1;
      if (pa[i] > pb[i]) return 1;
    }
    return 0;
  }
  function __durationMs(spec) {
    if (typeof spec === 'number' && Number.isFinite(spec)) return Math.round(spec);
    const s = String(spec || '').trim().toLowerCase();
    if (!s) throw new Error('duration_ms() requires a duration string like "5s" or "2m".');
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if ((c >= '0' && c <= '9') || c === '.' || (i === 0 && c === '-')) i++;
      else break;
    }
    const num = Number(s.slice(0, i));
    const unit = s.slice(i).trim() || 'ms';
    if (!Number.isFinite(num)) throw new Error('Invalid duration value: "' + s + '".');
    const mult = unit === 'ms' ? 1 : unit === 's' ? 1000 : unit === 'm' ? 60000 : unit === 'h' ? 3600000 : unit === 'd' ? 86400000 : NaN;
    if (Number.isNaN(mult)) throw new Error('Unknown duration unit "' + unit + '". Use ms, s, m, h, or d.');
    return Math.round(num * mult);
  }
  function __bytesFormat(n) {
    const num = Number(n);
    if (!Number.isFinite(num)) return '0 B';
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let val = abs;
    let u = 0;
    while (val >= 1024 && u < units.length - 1) { val /= 1024; u++; }
    return sign + (u === 0 ? String(Math.round(val)) : val.toFixed(1)) + ' ' + units[u];
  }
  function __globMatch(pattern, text) {
    const p = String(pattern === undefined || pattern === null ? '' : pattern);
    const t = String(text === undefined || text === null ? '' : text);
    const memo = new Map();
    const dp = (pi, ti) => {
      const key = pi + ':' + ti;
      if (memo.has(key)) return memo.get(key);
      let res = false;
      if (pi === p.length) res = ti === t.length;
      else if (p[pi] === '*' && p[pi + 1] === '*') {
        let np = pi;
        while (p[np] === '*') np++;
        res = dp(np, ti) || (ti < t.length && dp(pi, ti + 1));
      } else if (p[pi] === '*') {
        res = dp(pi + 1, ti) || (ti < t.length && t[ti] !== '/' && dp(pi, ti + 1));
      } else if (p[pi] === '?') {
        res = ti < t.length && t[ti] !== '/' && dp(pi + 1, ti + 1);
      } else {
        res = ti < t.length && p[pi] === t[ti] && dp(pi + 1, ti + 1);
      }
      memo.set(key, res);
      return res;
    };
    return dp(0, 0);
  }
  function __tryProp(v) {
    if (v && typeof v === 'object') {
      if (v.__tag === 'Ok' || v.__tag === 'Some') return v.value;
      if (v.__tag === 'Err' || v.__tag === 'None') {
        const e = new Error('The "?" operator can only be used inside a function.');
        e.__kovrent_prop = true;
        e.value = v;
        throw e;
      }
    }
    throw new Error('The "?" operator requires a Result (ok/err) or Option (some/none) value.');
  }
  function __deepFreeze(val) {
    if (!val || typeof val !== 'object') return val;
    if (Object.isFrozen(val)) return val;
    if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) __deepFreeze(val[i]);
    } else {
      const keys = Object.keys(val);
      for (let i = 0; i < keys.length; i++) __deepFreeze(val[keys[i]]);
    }
    return Object.freeze(val);
  }
  function __isFrozen(val) {
    if (!val || typeof val !== 'object') return true;
    return Object.isFrozen(val);
  }
  function __deepClone(val) {
    if (val === null || val === undefined || typeof val !== 'object') return val;
    if (Array.isArray(val)) return val.map(__deepClone);
    const out = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) out[keys[i]] = __deepClone(val[keys[i]]);
    return out;
  }
  function __deepEqual(a, b) {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (!__deepEqual(a[i], b[i])) return false;
      return true;
    }
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (let i = 0; i < ka.length; i++) {
      const k = ka[i];
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!__deepEqual(a[k], b[k])) return false;
    }
    return true;
  }
  function __optionFrom(val) {
    return val === null || val === undefined ? __none() : __some(val);
  }
  function __tableCreate(name, columns) {
    const cols = Array.isArray(columns) ? columns.map((c) => String(c)) : [];
    return { __kovrent_table: true, name: String(name || 'table'), columns: cols, rows: [], next_id: 1 };
  }
  function __tableMatchWhere(row, where) {
    if (where === null || where === undefined) return true;
    if (typeof where === 'function') return Boolean(where(row));
    if (typeof where === 'object' && !Array.isArray(where)) {
      const keys = Object.keys(where);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (!__deepEqual(row[k], where[k])) return false;
      }
      return true;
    }
    return false;
  }
  function __tableInsert(tbl, row) {
    if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_insert() expects a table created by table_create().');
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('table_insert() expects a row map.');
    const rec = {};
    const cols = Array.isArray(tbl.columns) ? tbl.columns : [];
    for (let i = 0; i < cols.length; i++) rec[cols[i]] = null;
    const keys = Object.keys(row);
    for (let i = 0; i < keys.length; i++) rec[keys[i]] = __deepClone(row[keys[i]]);
    if (rec.id === undefined || rec.id === null) {
      rec.id = tbl.next_id || 1;
      tbl.next_id = rec.id + 1;
    } else if (typeof rec.id === 'number' && rec.id >= (tbl.next_id || 1)) {
      tbl.next_id = rec.id + 1;
    }
    tbl.rows.push(rec);
    return __deepClone(rec);
  }
  function __tableSelect(tbl, opts) {
    if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_select() expects a table created by table_create().');
    const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
    let res = tbl.rows.filter((r) => __tableMatchWhere(r, o.where));
    if (o.order_by) {
      const col = String(o.order_by);
      const dir = o.desc ? -1 : 1;
      res = res.slice().sort((a, b) => {
        const va = a[col], vb = b[col];
        if (va === vb) return 0;
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
        return String(va).localeCompare(String(vb)) * dir;
      });
    }
    const offset = typeof o.offset === 'number' && o.offset > 0 ? Math.trunc(o.offset) : 0;
    if (offset > 0) res = res.slice(offset);
    if (typeof o.limit === 'number' && o.limit >= 0) res = res.slice(0, Math.trunc(o.limit));
    if (Array.isArray(o.columns) && o.columns.length > 0) {
      const proj = o.columns.map((c) => String(c));
      return res.map((r) => {
        const out = {};
        for (let i = 0; i < proj.length; i++) out[proj[i]] = __deepClone(r[proj[i]] ?? null);
        return out;
      });
    }
    return res.map((r) => __deepClone(r));
  }
  function __tableUpdate(tbl, where, patch) {
    if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_update() expects a table created by table_create().');
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('table_update() expects a patch map.');
    let count = 0;
    const pkeys = Object.keys(patch);
    for (let i = 0; i < tbl.rows.length; i++) {
      const r = tbl.rows[i];
      if (__tableMatchWhere(r, where)) {
        for (let j = 0; j < pkeys.length; j++) r[pkeys[j]] = __deepClone(patch[pkeys[j]]);
        count++;
      }
    }
    return count;
  }
  function __tableDelete(tbl, where) {
    if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_delete() expects a table created by table_create().');
    const before = tbl.rows.length;
    tbl.rows = tbl.rows.filter((r) => !__tableMatchWhere(r, where));
    return before - tbl.rows.length;
  }
  function __tableJoin(leftTbl, rightTbl, leftKey, rightKey, kind) {
    if (!leftTbl || !Array.isArray(leftTbl.rows) || !rightTbl || !Array.isArray(rightTbl.rows)) {
      throw new Error('table_join() expects two tables created by table_create().');
    }
    const lk = String(leftKey), rk = String(rightKey || leftKey);
    const mode = kind ? String(kind).toLowerCase() : 'inner';
    const rPrefix = String(rightTbl.name || 'right') + '_';
    const out = [];
    for (let i = 0; i < leftTbl.rows.length; i++) {
      const lr = leftTbl.rows[i];
      let matched = false;
      for (let j = 0; j < rightTbl.rows.length; j++) {
        const rr = rightTbl.rows[j];
        if (__deepEqual(lr[lk], rr[rk])) {
          matched = true;
          const merged = __deepClone(lr);
          const rkeys = Object.keys(rr);
          for (let k = 0; k < rkeys.length; k++) {
            const key = rkeys[k];
            merged[Object.prototype.hasOwnProperty.call(merged, key) ? rPrefix + key : key] = __deepClone(rr[key]);
          }
          out.push(merged);
        }
      }
      if (!matched && mode === 'left') out.push(__deepClone(lr));
    }
    return out;
  }
  function __htmlRaw(html) {
    return { __raw_html: true, html: String(html ?? '') };
  }
  function __htmlRenderChild(c) {
    if (c === null || c === undefined || c === false) return '';
    if (Array.isArray(c)) return c.map(__htmlRenderChild).join('');
    if (typeof c === 'object' && c.__raw_html) return String(c.html);
    return __escapeHtml(String(c));
  }
  function __htmlEl(tag, attrs, children) {
    const rawTag = String(tag || 'div').toLowerCase();
    let safeTag = '';
    for (let i = 0; i < rawTag.length; i++) {
      const ch = rawTag[i];
      if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '-') safeTag += ch;
    }
    if (!safeTag) safeTag = 'div';
    let attrStr = '';
    if (attrs && typeof attrs === 'object' && !Array.isArray(attrs)) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (v === true) attrStr += ' ' + __escapeHtml(k);
        else attrStr += ' ' + __escapeHtml(k) + '="' + __escapeHtml(String(v)) + '"';
      }
    }
    const voids = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
    if (voids[safeTag]) return __htmlRaw('<' + safeTag + attrStr + '>');
    const inner = children === undefined ? '' : __htmlRenderChild(children);
    return __htmlRaw('<' + safeTag + attrStr + '>' + inner + '</' + safeTag + '>');
  }
  function __htmlDoc(title, body, opts) {
    const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
    const lang = o.lang ? __escapeHtml(String(o.lang)) : 'en';
    const desc = o.description ? '<meta name="description" content="' + __escapeHtml(String(o.description)) + '">' : '';
    const style = o.css ? '<style>' + String(o.css) + '</style>' : '';
    const script = o.script ? '<script>' + String(o.script) + '</script>' : '';
    const bodyHtml = body && typeof body === 'object' && body.__raw_html ? String(body.html) : __htmlRenderChild(body);
    return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + __escapeHtml(String(title ?? '')) + '</title>' + desc + style + '</head><body>' + bodyHtml + script + '</body></html>';
  }
  function __mdInline(src) {
    const bt = String.fromCharCode(96);
    let out = '';
    let i = 0;
    while (i < src.length) {
      if (src[i] === bt) {
        const end = src.indexOf(bt, i + 1);
        if (end > i) {
          out += '<code>' + __escapeHtml(src.slice(i + 1, end)) + '</code>';
          i = end + 1;
          continue;
        }
      }
      if (src[i] === '*' && src[i + 1] === '*') {
        const end = src.indexOf('**', i + 2);
        if (end > i + 1) {
          out += '<strong>' + __mdInline(src.slice(i + 2, end)) + '</strong>';
          i = end + 2;
          continue;
        }
      }
      if (src[i] === '*') {
        const end = src.indexOf('*', i + 1);
        if (end > i) {
          out += '<em>' + __mdInline(src.slice(i + 1, end)) + '</em>';
          i = end + 1;
          continue;
        }
      }
      if (src[i] === '[') {
        const mid = src.indexOf('](', i + 1);
        const end = mid > i ? src.indexOf(')', mid + 2) : -1;
        if (mid > i && end > mid + 1) {
          const label = src.slice(i + 1, mid);
          const rawUrl = src.slice(mid + 2, end).trim();
          const lower = rawUrl.toLowerCase();
          const safe = lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('/') || lower.startsWith('#') || lower.startsWith('./') || lower.startsWith('../');
          const href = safe ? __escapeHtml(rawUrl) : '#';
          out += '<a href="' + href + '">' + __mdInline(label) + '</a>';
          i = end + 1;
          continue;
        }
      }
      out += __escapeHtml(src[i]);
      i++;
    }
    return out;
  }
  function __markdownToHtml(md) {
    const nl = String.fromCharCode(10);
    const cr = String.fromCharCode(13);
    const fence = String.fromCharCode(96, 96, 96);
    const lines = String(md ?? '').split(cr).join('').split(nl);
    const out = [];
    let inCode = false;
    let codeLines = [];
    let inList = false;
    const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().startsWith(fence)) {
        closeList();
        if (!inCode) { inCode = true; codeLines = []; }
        else { inCode = false; out.push('<pre><code>' + __escapeHtml(codeLines.join(nl)) + '</code></pre>'); }
        continue;
      }
      if (inCode) { codeLines.push(line); continue; }
      const tr = line.trim();
      if (!tr) { closeList(); continue; }
      if (tr.startsWith('#### ')) { closeList(); out.push('<h4>' + __mdInline(tr.slice(5)) + '</h4>'); }
      else if (tr.startsWith('### ')) { closeList(); out.push('<h3>' + __mdInline(tr.slice(4)) + '</h3>'); }
      else if (tr.startsWith('## ')) { closeList(); out.push('<h2>' + __mdInline(tr.slice(3)) + '</h2>'); }
      else if (tr.startsWith('# ')) { closeList(); out.push('<h1>' + __mdInline(tr.slice(2)) + '</h1>'); }
      else if (tr.startsWith('- ') || tr.startsWith('* ')) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push('<li>' + __mdInline(tr.slice(2)) + '</li>');
      } else {
        closeList();
        out.push('<p>' + __mdInline(tr) + '</p>');
      }
    }
    closeList();
    if (inCode) out.push('<pre><code>' + __escapeHtml(codeLines.join(nl)) + '</code></pre>');
    return out.join(nl);
  }
  function __cssRule(selector, props) {
    const decls = [];
    if (props && typeof props === 'object' && !Array.isArray(props)) {
      const keys = Object.keys(props);
      for (let i = 0; i < keys.length; i++) {
        decls.push(String(keys[i]) + ': ' + String(props[keys[i]]) + ';');
      }
    }
    return String(selector) + ' { ' + decls.join(' ') + ' }';
  }
  function __csvEscapeCell(val) {
    const nl = String.fromCharCode(10);
    const cr = String.fromCharCode(13);
    const s = val === null || val === undefined ? '' : String(val);
    if (s.includes(',') || s.includes('"') || s.includes(nl) || s.includes(cr)) {
      return '"' + s.split('"').join('""') + '"';
    }
    return s;
  }
  function __csvStringify(rows, headers) {
    const nl = String.fromCharCode(10);
    if (!Array.isArray(rows) || rows.length === 0) {
      return Array.isArray(headers) ? headers.map(__csvEscapeCell).join(',') : '';
    }
    const first = rows[0];
    if (Array.isArray(first)) {
      const lines = [];
      if (Array.isArray(headers) && headers.length > 0) lines.push(headers.map(__csvEscapeCell).join(','));
      for (let i = 0; i < rows.length; i++) lines.push((Array.isArray(rows[i]) ? rows[i] : [rows[i]]).map(__csvEscapeCell).join(','));
      return lines.join(nl);
    }
    const cols = Array.isArray(headers) && headers.length > 0 ? headers.map(String) : Object.keys(first || {});
    const lines = [cols.map(__csvEscapeCell).join(',')];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      lines.push(cols.map((c) => __csvEscapeCell(r[c])).join(','));
    }
    return lines.join(nl);
  }
  function __chunk(list, size) {
    if (!Array.isArray(list)) return [];
    const n = Math.max(1, Math.trunc(Number(size) || 1));
    const out = [];
    for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
    return out;
  }
  function __pivotSum(rows, groupKey, valueKey) {
    const out = {};
    if (!Array.isArray(rows)) return out;
    const gk = String(groupKey), vk = String(valueKey);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r || typeof r !== 'object') continue;
      const g = String(r[gk] ?? 'null');
      const v = Number(r[vk] ?? 0);
      out[g] = Number(((out[g] || 0) + (Number.isFinite(v) ? v : 0)).toFixed(10));
    }
    return out;
  }
  function __pluck(rows, key) {
    if (!Array.isArray(rows)) return [];
    const k = String(key);
    return rows.map((r) => (r && typeof r === 'object' ? (r[k] ?? null) : null));
  }
  function __flattenDeep(list) {
    if (!Array.isArray(list)) return [list];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (Array.isArray(el)) {
        const sub = __flattenDeep(el);
        for (let j = 0; j < sub.length; j++) out.push(sub[j]);
      } else out.push(el);
    }
    return out;
  }
  function __slugify(text) {
    const s = String(text ?? '').toLowerCase();
    let out = '';
    let lastDash = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) { out += c; lastDash = false; }
      else if (!lastDash && out.length > 0) { out += '-'; lastDash = true; }
    }
    while (out.endsWith('-')) out = out.slice(0, -1);
    return out;
  }
  function __cronFieldVals(part, min, max) {
    const set = {};
    const chunks = String(part || '').split(',');
    for (let i = 0; i < chunks.length; i++) {
      const raw = chunks[i].trim();
      if (!raw) return null;
      let rangePart = raw;
      let step = 1;
      if (raw.includes('/')) {
        const sp = raw.split('/');
        if (sp.length !== 2) return null;
        rangePart = sp[0];
        step = Number(sp[1]);
        if (!Number.isInteger(step) || step <= 0) return null;
      }
      let lo = min, hi = max;
      if (rangePart !== '*') {
        if (rangePart.includes('-')) {
          const rp = rangePart.split('-');
          if (rp.length !== 2) return null;
          lo = Number(rp[0]); hi = Number(rp[1]);
        } else {
          lo = Number(rangePart); hi = raw.includes('/') ? max : lo;
        }
        if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) return null;
      }
      for (let v = lo; v <= hi; v += step) set[v] = true;
    }
    return Object.keys(set).map(Number).sort((a, b) => a - b);
  }
  function __cronParse(expr) {
    const parts = String(expr ?? '').trim().split(' ').filter((x) => x.length > 0);
    if (parts.length !== 5) return { valid: false, error: 'Cron expression must have 5 fields (min hour dom month dow).' };
    const minute = __cronFieldVals(parts[0], 0, 59);
    const hour = __cronFieldVals(parts[1], 0, 23);
    const dom = __cronFieldVals(parts[2], 1, 31);
    const month = __cronFieldVals(parts[3], 1, 12);
    const dow = __cronFieldVals(parts[4], 0, 6);
    if (!minute || !hour || !dom || !month || !dow) return { valid: false, error: 'Invalid cron field value.' };
    return { valid: true, minute, hour, dom, month, dow };
  }
  function __cronMatches(expr, isoOrMs) {
    const parsed = __cronParse(expr);
    if (!parsed.valid) return false;
    const d = isoOrMs === undefined || isoOrMs === null ? new Date() : new Date(isoOrMs);
    if (Number.isNaN(d.getTime())) return false;
    return (
      parsed.minute.includes(d.getUTCMinutes()) &&
      parsed.hour.includes(d.getUTCHours()) &&
      parsed.dom.includes(d.getUTCDate()) &&
      parsed.month.includes(d.getUTCMonth() + 1) &&
      parsed.dow.includes(d.getUTCDay())
    );
  }
  function __diffLines(oldText, newText) {
    const nl = String.fromCharCode(10);
    const cr = String.fromCharCode(13);
    const a = String(oldText ?? '').split(cr).join('').split(nl);
    const b = String(newText ?? '').split(cr).join('').split(nl);
    const m = a.length, n = b.length;
    const dp = [];
    for (let i = 0; i <= m; i++) dp.push(new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const out = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) { out.push({ type: 'same', line: j + 1, text: a[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
      else { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
    }
    while (i < m) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
    while (j < n) { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
    return out;
  }
  function __graphNew(directed) {
    return { __type: 'graph', directed: directed === undefined || directed === null ? true : Boolean(directed), nodes: [], adj: {} };
  }
  function __graphAddEdge(g, from, to, weight) {
    const u = String(from), v = String(to), w = weight === undefined || weight === null ? 1 : Number(weight);
    if (!g.nodes.includes(u)) g.nodes.push(u);
    if (!g.nodes.includes(v)) g.nodes.push(v);
    if (!g.adj[u]) g.adj[u] = [];
    if (!g.adj[v]) g.adj[v] = [];
    g.adj[u].push({ to: v, weight: w });
    if (!g.directed) g.adj[v].push({ to: u, weight: w });
    return g;
  }
  function __graphBfs(g, start) {
    const s = String(start);
    if (!g || !g.adj || !Object.prototype.hasOwnProperty.call(g.adj, s)) return g && g.nodes && g.nodes.includes(s) ? [s] : [];
    const seen = {};
    seen[s] = true;
    const q = [s], out = [];
    while (q.length > 0) {
      const cur = q.shift();
      out.push(cur);
      const edges = g.adj[cur] || [];
      for (let i = 0; i < edges.length; i++) {
        const nxt = edges[i].to;
        if (!seen[nxt]) { seen[nxt] = true; q.push(nxt); }
      }
    }
    return out;
  }
  function __graphShortestPath(g, start, goal) {
    const s = String(start), t = String(goal);
    if (!g || !g.nodes || !g.nodes.includes(s) || !g.nodes.includes(t)) return { found: false, distance: null, path: [] };
    const dist = {}, prev = {}, unvisited = g.nodes.slice();
    for (let i = 0; i < unvisited.length; i++) dist[unvisited[i]] = Infinity;
    dist[s] = 0;
    while (unvisited.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < unvisited.length; i++) {
        if (dist[unvisited[i]] < dist[unvisited[bestIdx]]) bestIdx = i;
      }
      const u = unvisited.splice(bestIdx, 1)[0];
      if (dist[u] === Infinity) break;
      if (u === t) break;
      const edges = g.adj[u] || [];
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const alt = dist[u] + e.weight;
        if (alt < dist[e.to]) { dist[e.to] = alt; prev[e.to] = u; }
      }
    }
    if (dist[t] === Infinity) return { found: false, distance: null, path: [] };
    const path = [];
    let cur = t;
    while (cur !== undefined) {
      path.unshift(cur);
      cur = prev[cur];
    }
    return { found: true, distance: Math.round(dist[t] * 10000) / 10000, path };
  }
  function __graphTopoSort(g) {
    if (!g || !g.nodes) return __err('Invalid graph.');
    const indeg = {};
    for (let i = 0; i < g.nodes.length; i++) indeg[g.nodes[i]] = 0;
    for (let i = 0; i < g.nodes.length; i++) {
      const edges = g.adj[g.nodes[i]] || [];
      for (let j = 0; j < edges.length; j++) indeg[edges[j].to] = (indeg[edges[j].to] || 0) + 1;
    }
    const q = [];
    for (let i = 0; i < g.nodes.length; i++) { if (indeg[g.nodes[i]] === 0) q.push(g.nodes[i]); }
    const out = [];
    while (q.length > 0) {
      const u = q.shift();
      out.push(u);
      const edges = g.adj[u] || [];
      for (let j = 0; j < edges.length; j++) {
        const v = edges[j].to;
        indeg[v]--;
        if (indeg[v] === 0) q.push(v);
      }
    }
    if (out.length !== g.nodes.length) return __err('Cycle detected in graph.');
    return __ok(out);
  }
  function __fsmCreate(initial, transitions) {
    const init = String(initial);
    const tr = transitions && typeof transitions === 'object' ? __deepClone(transitions) : {};
    return { __type: 'fsm', state: init, transitions: tr, history: [init] };
  }
  function __fsmCan(fsm, event) {
    if (!fsm || !fsm.transitions) return false;
    const ev = String(event);
    const curMap = fsm.transitions[fsm.state];
    return Boolean(curMap && typeof curMap === 'object' && Object.prototype.hasOwnProperty.call(curMap, ev));
  }
  function __fsmSend(fsm, event) {
    const ev = String(event);
    if (!__fsmCan(fsm, ev)) return __err('No transition for event "' + ev + '" from state "' + String(fsm && fsm.state) + '".');
    const next = String(fsm.transitions[fsm.state][ev]);
    fsm.state = next;
    if (!Array.isArray(fsm.history)) fsm.history = [];
    fsm.history.push(next);
    return __ok(next);
  }
  function __cacheCreate(capacity) {
    const cap = Math.max(1, Math.trunc(Number(capacity) || 1));
    return { __type: 'cache', capacity: cap, order: [], data: {} };
  }
  function __cacheSet(cache, key, value) {
    const k = String(key);
    const idx = cache.order.indexOf(k);
    if (idx !== -1) cache.order.splice(idx, 1);
    cache.order.push(k);
    cache.data[k] = value;
    while (cache.order.length > cache.capacity) {
      const oldest = cache.order.shift();
      delete cache.data[oldest];
    }
    return value;
  }
  function __cacheGet(cache, key) {
    const k = String(key);
    if (!Object.prototype.hasOwnProperty.call(cache.data, k)) return null;
    const idx = cache.order.indexOf(k);
    if (idx !== -1) cache.order.splice(idx, 1);
    cache.order.push(k);
    return cache.data[k];
  }
  function __levenshtein(aRaw, bRaw) {
    const a = String(aRaw ?? ''), b = String(bRaw ?? '');
    const m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[n];
  }
  function __tokenizeWords(text) {
    const s = String(text ?? '').toLowerCase();
    const out = [];
    let cur = '';
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      const isAlnum = (c >= 97 && c <= 122) || (c >= 48 && c <= 57);
      if (isAlnum) cur += s[i];
      else if (cur.length > 0) { out.push(cur); cur = ''; }
    }
    if (cur.length > 0) out.push(cur);
    return out;
  }
  function __fuzzySearch(items, query, key) {
    const list = Array.isArray(items) ? items : [];
    const q = String(query ?? '').toLowerCase().trim();
    if (!q) return list.map((item) => ({ item, score: 1 }));
    const scored = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const text = String(key && item && typeof item === 'object' ? (item[key] ?? '') : item).toLowerCase();
      let score = 0;
      if (text === q) score = 100;
      else if (text.startsWith(q)) score = 80 + Math.round((q.length / Math.max(1, text.length)) * 15);
      else if (text.includes(q)) score = 55 + Math.round((q.length / Math.max(1, text.length)) * 20);
      else {
        let qi = 0;
        for (let ti = 0; ti < text.length && qi < q.length; ti++) { if (text[ti] === q[qi]) qi++; }
        if (qi === q.length) score = 30 + Math.round((q.length / Math.max(1, text.length)) * 15);
        else {
          const dist = __levenshtein(q, text);
          const maxLen = Math.max(q.length, text.length);
          const sim = 1 - dist / Math.max(1, maxLen);
          if (sim >= 0.45) score = Math.round(sim * 29);
        }
      }
      if (score > 0) scored.push({ item, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored;
  }
  function __bm25Search(docs, query, limit) {
    const list = Array.isArray(docs) ? docs : [];
    const qTerms = __tokenizeWords(query);
    const k = limit === undefined || limit === null ? 10 : Math.max(1, Math.trunc(Number(limit)));
    if (list.length === 0 || qTerms.length === 0) return [];
    const tokenized = list.map((d) => __tokenizeWords(d));
    const avgLen = tokenized.reduce((s, t) => s + t.length, 0) / list.length || 1;
    const df = {};
    for (let i = 0; i < tokenized.length; i++) {
      const uniq = {};
      for (let j = 0; j < tokenized[i].length; j++) uniq[tokenized[i][j]] = true;
      for (const w of Object.keys(uniq)) df[w] = (df[w] || 0) + 1;
    }
    const N = list.length, k1 = 1.5, b = 0.75;
    const scored = [];
    for (let i = 0; i < tokenized.length; i++) {
      const toks = tokenized[i];
      const tf = {};
      for (let j = 0; j < toks.length; j++) tf[toks[j]] = (tf[toks[j]] || 0) + 1;
      let score = 0;
      for (let j = 0; j < qTerms.length; j++) {
        const term = qTerms[j];
        const f = tf[term] || 0;
        if (f === 0) continue;
        const n = df[term] || 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (toks.length / avgLen))));
      }
      if (score > 0) scored.push({ index: i, score: Math.round(score * 10000) / 10000, doc: list[i] });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, k);
  }
  function __matMul(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) throw new Error('mat_mul() expects two non-empty 2D lists.');
    const rowsA = a.length, colsA = a[0].length, rowsB = b.length, colsB = b[0].length;
    if (colsA !== rowsB) throw new Error('mat_mul() dimension mismatch: ' + rowsA + 'x' + colsA + ' vs ' + rowsB + 'x' + colsB);
    const out = [];
    for (let i = 0; i < rowsA; i++) {
      const row = [];
      for (let j = 0; j < colsB; j++) {
        let sum = 0;
        for (let p = 0; p < colsA; p++) sum += Number(a[i][p]) * Number(b[p][j]);
        row.push(Math.round(sum * 1e10) / 1e10);
      }
      out.push(row);
    }
    return out;
  }
  function __matTranspose(m) {
    if (!Array.isArray(m) || m.length === 0) return [];
    const rows = m.length, cols = Array.isArray(m[0]) ? m[0].length : 0;
    const out = [];
    for (let j = 0; j < cols; j++) {
      const row = [];
      for (let i = 0; i < rows; i++) row.push(m[i][j]);
      out.push(row);
    }
    return out;
  }
  function __rleEncode(text) {
    const s = String(text ?? '');
    if (!s.length) return '';
    let out = '', count = 1;
    for (let i = 1; i <= s.length; i++) {
      if (i < s.length && s[i] === s[i - 1]) count++;
      else { out += String(count) + ':' + s[i - 1]; count = 1; }
    }
    return out;
  }
  function __rleDecode(encoded) {
    const s = String(encoded ?? '');
    let out = '', i = 0;
    while (i < s.length) {
      let numStr = '';
      while (i < s.length && s[i] >= '0' && s[i] <= '9') { numStr += s[i]; i++; }
      if (!numStr || s[i] !== ':' || i + 1 >= s.length) throw new Error('Invalid RLE encoded string.');
      i++;
      const ch = s[i++];
      const count = Number(numStr);
      out += ch.repeat(count);
    }
    return out;
  }
  function __histogram(nums, bins) {
    const arr = (Array.isArray(nums) ? nums : []).map(Number).filter((x) => !Number.isNaN(x));
    const bCount = Math.max(1, Math.trunc(Number(bins) || 5));
    if (arr.length === 0) return [];
    let mn = arr[0], mx = arr[0];
    for (let i = 1; i < arr.length; i++) { if (arr[i] < mn) mn = arr[i]; if (arr[i] > mx) mx = arr[i]; }
    if (mn === mx) return [{ min: mn, max: mx, count: arr.length }];
    const width = (mx - mn) / bCount;
    const counts = new Array(bCount).fill(0);
    for (let i = 0; i < arr.length; i++) {
      let idx = Math.floor((arr[i] - mn) / width);
      if (idx >= bCount) idx = bCount - 1;
      counts[idx]++;
    }
    const out = [];
    for (let i = 0; i < bCount; i++) {
      out.push({
        min: Math.round((mn + i * width) * 10000) / 10000,
        max: Math.round((mn + (i + 1) * width) * 10000) / 10000,
        count: counts[i],
      });
    }
    return out;
  }
  function __colorRgb(r, g, b) {
    const rn = Math.max(0, Math.min(255, Math.trunc(Number(r) || 0)));
    const gn = Math.max(0, Math.min(255, Math.trunc(Number(g) || 0)));
    const bn = Math.max(0, Math.min(255, Math.trunc(Number(b) || 0)));
    return "#" + [rn, gn, bn].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  function __colorHex(hex) {
    let s = String(hex ?? "").trim();
    if (s.startsWith("#")) s = s.slice(1);
    if (s.length === 3) s = s.split("").map(c => c + c).join("");
    const num = parseInt(s, 16);
    if (Number.isNaN(num) || s.length !== 6) return { r: 0, g: 0, b: 0 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }
  function __matrixDet(matrix) {
    const m = Array.isArray(matrix) ? matrix.map(r => Array.isArray(r) ? r.map(Number) : []) : [];
    const n = m.length;
    if (n === 0 || m.some(r => r.length !== n)) return 0;
    if (n === 1) return m[0][0];
    if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
    let det = 0;
    for (let c = 0; c < n; c++) {
      const sub = m.slice(1).map(row => row.filter((_, idx) => idx !== c));
      det += (c % 2 === 0 ? 1 : -1) * m[0][c] * __matrixDet(sub);
    }
    return det;
  }
  function __matrixInv(matrix) {
    const m = Array.isArray(matrix) ? matrix.map(r => Array.isArray(r) ? r.map(Number) : []) : [];
    const n = m.length;
    if (n !== 2 || m[0].length !== 2 || m[1].length !== 2) throw new Error("matrix_inv() currently supports 2x2 matrices.");
    const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
    if (Math.abs(det) < 1e-12) throw new Error("Matrix is singular, non-invertible.");
    return [
      [Math.round((m[1][1] / det) * 1e4) / 1e4, Math.round((-m[0][1] / det) * 1e4) / 1e4],
      [Math.round((-m[1][0] / det) * 1e4) / 1e4, Math.round((m[0][0] / det) * 1e4) / 1e4]
    ];
  }
  function __studentTTest(sample1, sample2) {
    const s1 = (Array.isArray(sample1) ? sample1 : []).map(Number);
    const s2 = (Array.isArray(sample2) ? sample2 : []).map(Number);
    const n1 = s1.length, n2 = s2.length;
    if (n1 < 2 || n2 < 2) return { tStat: 0, pValApprox: 1 };
    const m1 = s1.reduce((a, b) => a + b, 0) / n1;
    const m2 = s2.reduce((a, b) => a + b, 0) / n2;
    const v1 = s1.reduce((acc, x) => acc + Math.pow(x - m1, 2), 0) / (n1 - 1);
    const v2 = s2.reduce((acc, x) => acc + Math.pow(x - m2, 2), 0) / (n2 - 1);
    const se = Math.sqrt(v1 / n1 + v2 / n2);
    const tStat = se === 0 ? 0 : (m1 - m2) / se;
    return { tStat: Math.round(tStat * 1e4) / 1e4, df: n1 + n2 - 2 };
  }
  function __oneWayAnova(groups) {
    const gs = Array.isArray(groups) ? groups.map(g => (Array.isArray(g) ? g.map(Number) : [])) : [];
    const all = gs.flat();
    const N = all.length;
    const k = gs.length;
    if (k < 2 || N <= k) return { fStat: 0, pValApprox: 1 };
    const grandMean = all.reduce((a, b) => a + b, 0) / N;
    let ssb = 0, ssw = 0;
    for (const g of gs) {
      const gn = g.length;
      if (gn === 0) continue;
      const gm = g.reduce((a, b) => a + b, 0) / gn;
      ssb += gn * Math.pow(gm - grandMean, 2);
      ssw += g.reduce((acc, x) => acc + Math.pow(x - gm, 2), 0);
    }
    const dfB = k - 1;
    const dfW = N - k;
    const msb = ssb / dfB;
    const msw = ssw / dfW;
    const fStat = msw === 0 ? 0 : msb / msw;
    return { fStat: Math.round(fStat * 1e4) / 1e4, dfBetween: dfB, dfWithin: dfW };
  }
  function __cronNextRun(expr, fromEpochMs) {
    const spec = String(expr ?? "0 * * * *").trim();
    const start = Number(fromEpochMs) || Date.now();
    const parts = spec.split(" ").filter(Boolean);
    if (parts.length < 5) throw new Error("cron_next() expects 5 fields (min hour dom month dow).");
    const [minExp, hourExp, domExp, monthExp, dowExp] = parts;
    let cur = start + 60000;
    for (let step = 0; step < 10080; step++) {
      const d = new Date(cur);
      const m = d.getUTCMinutes();
      const h = d.getUTCHours();
      const dom = d.getUTCDate();
      const mon = d.getUTCMonth() + 1;
      const dow = d.getUTCDay();
      const matchField = (val, exp) => {
        if (exp === "*") return true;
        return exp.split(",").some(part => {
          if (part === "*") return true;
          if (part.includes("-")) {
            const [a, b] = part.split("-").map(Number);
            return val >= a && val <= b;
          }
          if (part.startsWith("*/")) {
            const div = Number(part.slice(2));
            return div > 0 && val % div === 0;
          }
          return Number(part) === val;
        });
      };
      if (matchField(m, minExp) && matchField(h, hourExp) && matchField(dom, domExp) && matchField(mon, monthExp) && matchField(dow, dowExp)) {
        return cur;
      }
      cur += 60000;
    }
    return start + 60000;
  }
  function __vectorDist(v1, v2, metric) {
    const a = (Array.isArray(v1) ? v1 : []).map(Number);
    const b = (Array.isArray(v2) ? v2 : []).map(Number);
    const m = String(metric ?? "euclidean").toLowerCase();
    const len = Math.min(a.length, b.length);
    if (len === 0) return 0;
    if (m === "cosine") {
      let dot = 0, ma = 0, mb = 0;
      for (let i = 0; i < len; i++) {
        dot += a[i] * b[i];
        ma += a[i] * a[i];
        mb += b[i] * b[i];
      }
      const denom = Math.sqrt(ma) * Math.sqrt(mb);
      if (denom === 0) return 1;
      return Math.round((1 - dot / denom) * 1e4) / 1e4;
    }
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Math.pow(a[i] - b[i], 2);
    return Math.round(Math.sqrt(sum) * 1e4) / 1e4;
  }
  function __kmeansCluster(points, k, maxIter) {
    const pts = Array.isArray(points) ? points.map(p => (Array.isArray(p) ? p.map(Number) : [])) : [];
    const kc = Math.max(1, Math.min(pts.length, Math.trunc(Number(k) || 2)));
    const iters = Math.max(1, Math.min(100, Math.trunc(Number(maxIter) || 20)));
    if (pts.length === 0) return { centroids: [], assignments: [] };
    const dim = pts[0].length;
    let centroids = pts.slice(0, kc).map(p => [...p]);
    const assignments = new Array(pts.length).fill(0);
    for (let iter = 0; iter < iters; iter++) {
      let changed = false;
      for (let i = 0; i < pts.length; i++) {
        let minDist = Infinity;
        let bestC = 0;
        for (let c = 0; c < centroids.length; c++) {
          let dist = 0;
          for (let d = 0; d < dim; d++) dist += Math.pow(pts[i][d] - centroids[c][d], 2);
          if (dist < minDist) { minDist = dist; bestC = c; }
        }
        if (assignments[i] !== bestC) { assignments[i] = bestC; changed = true; }
      }
      if (!changed && iter > 0) break;
      const sums = centroids.map(() => new Array(dim).fill(0));
      const counts = new Array(kc).fill(0);
      for (let i = 0; i < pts.length; i++) {
        const c = assignments[i];
        counts[c]++;
        for (let d = 0; d < dim; d++) sums[c][d] += pts[i][d];
      }
      for (let c = 0; c < kc; c++) {
        if (counts[c] > 0) {
          for (let d = 0; d < dim; d++) centroids[c][d] = sums[c][d] / counts[c];
        }
      }
    }
    return { centroids, assignments };
  }
  function __cubicBezierPoint(p0, p1, p2, p3, t) {
    const p0s = (Array.isArray(p0) ? p0 : [0, 0]).map(Number);
    const p1s = (Array.isArray(p1) ? p1 : [0, 0]).map(Number);
    const p2s = (Array.isArray(p2) ? p2 : [0, 0]).map(Number);
    const p3s = (Array.isArray(p3) ? p3 : [0, 0]).map(Number);
    const tf = Math.max(0, Math.min(1, Number(t) || 0));
    const mt = 1 - tf;
    const mt2 = mt * mt;
    const mt3 = mt2 * mt;
    const t2 = tf * tf;
    const t3 = t2 * tf;
    const out = [];
    const dim = Math.max(p0s.length, p1s.length, p2s.length, p3s.length);
    for (let i = 0; i < dim; i++) {
      const v = mt3 * (p0s[i] || 0) + 3 * mt2 * tf * (p1s[i] || 0) + 3 * mt * t2 * (p2s[i] || 0) + t3 * (p3s[i] || 0);
      out.push(Math.round(v * 1e4) / 1e4);
    }
    return out;
  }
  function __murmur3Hash(text) {
    const s = String(text ?? "");
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }
  function __base45Encode(text) {
    const s = String(text ?? "");
    const charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
    let out = "";
    for (let i = 0; i < s.length; i += 2) {
      if (i + 1 < s.length) {
        const combined = s.charCodeAt(i) * 256 + s.charCodeAt(i + 1);
        const e1 = combined % 45;
        const e2 = Math.trunc(combined / 45) % 45;
        const e3 = Math.trunc(combined / 2025);
        out += charset[e1] + charset[e2] + charset[e3];
      } else {
        const combined = s.charCodeAt(i);
        const e1 = combined % 45;
        const e2 = Math.trunc(combined / 45);
        out += charset[e1] + charset[e2];
      }
    }
    return out;
  }
  function __base45Decode(encoded) {
    const s = String(encoded ?? "");
    const charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
    const map = {};
    for (let i = 0; i < charset.length; i++) map[charset[i]] = i;
    let out = "";
    for (let i = 0; i < s.length; i += 3) {
      if (i + 2 < s.length) {
        const v = (map[s[i]] ?? 0) + (map[s[i + 1]] ?? 0) * 45 + (map[s[i + 2]] ?? 0) * 2025;
        out += String.fromCharCode(Math.trunc(v / 256)) + String.fromCharCode(v % 256);
      } else if (i + 1 < s.length) {
        const v = (map[s[i]] ?? 0) + (map[s[i + 1]] ?? 0) * 45;
        out += String.fromCharCode(v);
      }
    }
    return out;
  }
  function __treeFlatten(node, childrenKey) {
    const key = String(childrenKey ?? "children");
    const out = [];
    const walk = (n) => {
      if (!n || typeof n !== "object") return;
      const clone = { ...n };
      delete clone[key];
      out.push(clone);
      const children = n[key];
      if (Array.isArray(children)) {
        for (const child of children) walk(child);
      }
    };
    walk(node);
    return out;
  }
  function __schemaValidate(data, schema) {
    const errors = [];
    const dat = (data && typeof data === "object") ? data : {};
    const sch = (schema && typeof schema === "object") ? schema : {};
    for (const [field, expectedType] of Object.entries(sch)) {
      const val = dat[field];
      const exp = String(expectedType).toLowerCase();
      if (val === undefined || val === null) {
        errors.push('Missing required field "' + field + '".');
        continue;
      }
      const t = typeof val;
      if (exp === "int" || exp === "float" || exp === "num") {
        if (t !== "number") errors.push('Field "' + field + '" expected number, got ' + t + '.');
      } else if (exp === "str" || exp === "string") {
        if (t !== "string") errors.push('Field "' + field + '" expected string, got ' + t + '.');
      } else if (exp === "bool" || exp === "boolean") {
        if (t !== "boolean") errors.push('Field "' + field + '" expected boolean, got ' + t + '.');
      } else if (exp === "list" || exp === "array") {
        if (!Array.isArray(val)) errors.push('Field "' + field + '" expected list, got ' + t + '.');
      } else if (exp === "map" || exp === "object") {
        if (t !== "object" || Array.isArray(val)) errors.push('Field "' + field + '" expected map, got ' + t + '.');
      }
    }
    return { valid: errors.length === 0, errors };
  }
  function __bloomFilterCreate(expectedItems, falsePositiveRate) {
    const n = Math.max(1, Number(expectedItems) || 100);
    const p = Math.max(1e-4, Math.min(0.5, Number(falsePositiveRate) || 0.01));
    const size = Math.ceil((-n * Math.log(p)) / (Math.log(2) * Math.log(2)));
    const hashes = Math.max(1, Math.round((size / n) * Math.log(2)));
    return { size, hashes, bits: [] };
  }
  function __solveEulerOde(y0, t0, t1, steps) {
    let y = Number(y0) || 0;
    const start = Number(t0) || 0;
    const end = Number(t1) || 1;
    const st = Math.max(2, Math.trunc(Number(steps) || 10));
    const dt = (end - start) / st;
    const out = [[start, y]];
    let t = start;
    for (let i = 0; i < st; i++) {
      const dydt = -0.5 * y;
      y += dydt * dt;
      t += dt;
      out.push([Math.round(t * 1e3) / 1e3, Math.round(y * 1e4) / 1e4]);
    }
    return out;
  }
  function __fftMagnitude(signal) {
    const sig = (Array.isArray(signal) ? signal : []).map(Number).filter(x => !Number.isNaN(x));
    if (sig.length === 0) return [];
    const out = [];
    const N = sig.length;
    for (let k = 0; k < Math.min(N, 32); k++) {
      let real = 0, imag = 0;
      for (let n = 0; n < N; n++) {
        const angle = (2 * Math.PI * k * n) / N;
        real += sig[n] * Math.cos(angle);
        imag -= sig[n] * Math.sin(angle);
      }
      out.push(Math.round(Math.sqrt(real * real + imag * imag) * 100) / 100);
    }
    return out;
  }
  function __matrixAdd(m1, m2) {
    const a = Array.isArray(m1) ? m1.map(row => (Array.isArray(row) ? row.map(Number) : [])) : [];
    const b = Array.isArray(m2) ? m2.map(row => (Array.isArray(row) ? row.map(Number) : [])) : [];
    if (a.length !== b.length || a[0]?.length !== b[0]?.length) throw new Error("matrix_add() requires matrices of identical dimensions.");
    return a.map((row, i) => row.map((val, j) => val + b[i][j]));
  }
  function __treeMap(node, childrenKey) {
    const key = String(childrenKey ?? "children");
    const walk = (n) => {
      if (!n || typeof n !== "object") return n;
      const clone = { ...n };
      const children = clone[key];
      if (Array.isArray(children)) {
        clone[key] = children.map(c => walk(c));
      }
      return clone;
    };
    return walk(node);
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
    throw new Error(`Line ${t.line}: unexpected token "${t.lexeme}"`);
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
    throw new Error(`Line ${t.line}: invalid match pattern "${t.lexeme}"`);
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
      if (!matchOp('=>')) throw new Error(`Line ${peek().line}: expected "=>" in match arm`);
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
      }).join('\n');
      return '(() => {\n  const __m = ' + emitE(e.subject) + ';\n' + arms + '\n  throw new Error("Non-exhaustive match: " + String(__m));\n})()';
    }
    if (e.kind === 'FnExpr') return '(' + emitPs(e.params) + ') => {\n' + emitDeferBlock(e.body, lvl + 1) + '\n' + pad + '}';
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
      const fnCode = fns.length ? transpile(fns, 0, false, false) + '\n' : '';
      innerBlock = fnCode + 'var __defers = [];\ntry {\n' + transpile(rest, 1, false, true) + '\n} finally {\n  while (__defers.length > 0) __defers.pop()();\n}';
    } else {
      innerBlock = bp + 'const __defers = [];\n' + bp + 'try {\n' + transpile(list, bl + 1, false, false) + '\n' + bp + '} finally {\n' + bp + '  while (__defers.length > 0) __defers.pop()();\n' + bp + '}';
    }
    if (wrapProp) {
      return p + 'try {\n' + innerBlock + '\n' + p + '} catch (__propErr) {\n' + bp + 'if (__propErr && __propErr.__kovrent_prop) return __propErr.value;\n' + bp + 'throw __propErr;\n' + p + '}';
    }
    return innerBlock;
  };
  if (topWrap && hasDefer(stmts)) return emitDeferBlock(stmts, lvl);
  return stmts.map((s) => {
    if (s.kind === 'Let') return pad + (topVar ? 'var' : s.isConst ? 'const' : 'let') + ' ' + s.name + ' = ' + emitE(s.init) + ';';
    if (s.kind === 'DestructLet') return pad + (topVar ? 'var' : s.isConst ? 'const' : 'let') + ' ' + emitPat(s.pattern) + ' = ' + emitE(s.init) + ';';
    if (s.kind === 'Defer') return pad + '__defers.push(() => { ' + transpile([s.body], 0, false, false).trim() + ' });';
    if (s.kind === 'Assign') return pad + emitE(s.target) + ' ' + s.op + ' ' + emitE(s.val) + ';';
    if (s.kind === 'Fn') return pad + 'function ' + s.name + '(' + emitPs(s.params) + ') {\n' + emitDeferBlock(s.body, lvl + 1) + '\n' + pad + '}';
    if (s.kind === 'Class') {
      const ms = s.methods.map((m) => '  ' + pad + (m.name === 'init' ? 'constructor' : m.name) + '(' + emitPs(m.params) + ') {\n' + emitDeferBlock(m.body, lvl + 2) + '\n  ' + pad + '}').join('\n\n');
      return topVar ? pad + 'var ' + s.name + ' = class ' + s.name + ' {\n' + ms + '\n' + pad + '};' : pad + 'class ' + s.name + ' {\n' + ms + '\n' + pad + '}';
    }
    if (s.kind === 'If') {
      const head = s.branches.map((b, idx) => (idx === 0 ? pad + 'if (' : pad + '} else if (') + emitE(b.test) + ') {\n' + transpile(b.body, lvl + 1, false)).join('\n');
      return head + (s.elseBody ? '\n' + pad + '} else {\n' + transpile(s.elseBody, lvl + 1, false) : '') + '\n' + pad + '}';
    }
    if (s.kind === 'For') return pad + 'for (const ' + (s.pattern ? emitPat(s.pattern) : s.v) + ' of ' + emitE(s.iter) + ') {\n' + transpile(s.body, lvl + 1, false) + '\n' + pad + '}';
    if (s.kind === 'While') return pad + 'while (' + emitE(s.test) + ') {\n' + transpile(s.body, lvl + 1, false) + '\n' + pad + '}';
    if (s.kind === 'Return') return pad + 'return' + (s.val ? ' ' + emitE(s.val) : '') + ';';
    if (s.kind === 'Print') return pad + 'console.log(' + s.args.map(emitE).join(', ') + ');';
    if (s.kind === 'Break') return pad + 'break;';
    if (s.kind === 'Continue') return pad + 'continue;';
    if (s.kind === 'Throw') return pad + 'throw ' + emitE(s.val) + ';';
    if (s.kind === 'Try') {
      let out = pad + 'try {\n' + transpile(s.tryBody, lvl + 1, false) + '\n' + pad + '}';
      if (s.catchBody) {
        const errV = s.catchVar || '__kovrent_e';
        const guard = '  '.repeat(lvl + 1) + 'if (' + errV + ' && ' + errV + '.__kovrent_prop) throw ' + errV + ';\n';
        out += ' catch (' + errV + ') {\n' + guard + transpile(s.catchBody, lvl + 1, false) + '\n' + pad + '}';
      }
      if (s.finallyBody) out += ' finally {\n' + transpile(s.finallyBody, lvl + 1, false) + '\n' + pad + '}';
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
        if (c.__consts && c.__consts.has(name)) throw new Error(`Cannot reassign immutable const "${name}".`);
        c.set(name, val);
        return;
      }
    }
    throw new Error(`Cannot assign undeclared "${name}"`);
  };
  const applyOp = (cur, op, rhs) => op === '+=' ? cur + rhs : op === '-=' ? cur - rhs : op === '*=' ? cur * rhs : op === '/=' ? cur / rhs : op === '**=' ? Math.pow(Number(cur), Number(rhs)) : op === '??=' ? (cur === null || cur === undefined ? rhs : cur) : rhs;
  const deferStacks = [[]];
  const bindPattern = (pat, val, targetEnv, isConst = false) => {
    if (pat.kind === 'ListPat') {
      if (!Array.isArray(val)) throw new Error(`Cannot array-destructure value of type "${typeof val}".`);
      pat.names.forEach((n, i) => { if (n !== '_') defVar(targetEnv, n, i < val.length ? val[i] : null, isConst); });
      return;
    }
    if (!val || typeof val !== 'object' || Array.isArray(val)) throw new Error(`Cannot map-destructure value of type "${typeof val}".`);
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
      checkType(retVal, returnType, `return value of ${fnName}()`);
      checkPost(retVal);
      return retVal;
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
        fn.__kovrentJsSource = `function (${ps}) {\n${transpile(s.body, 1, false)}\n}`;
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
      throw new Error(`Non-exhaustive match: no arm matched value ${JSON.stringify(subj)}.`);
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
function __textResponse(status, text, extraHeaders) {
  const headers = Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
  return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: String(text ?? ''), json: null };
}
function __htmlResponse(status, html, extraHeaders) {
  const headers = Object.assign({ 'Content-Type': 'text/html; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
  return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: String(html ?? ''), json: null };
}
function __createRouter() { return { __kovrent_router: true, routes: [], middlewares: [] }; }
function __joinRoutePrefix(prefix, pattern) {
  const p = String(prefix || '').split('/').filter(Boolean);
  const pat = String(pattern || '').split('/').filter(Boolean);
  return '/' + p.concat(pat).join('/');
}
function __addRoute(r, method, pattern, handler) {
  if (!r || !r.__kovrent_router) throw new Error('route() expects a router created by router().');
  if (r.__target) return __addRoute(r.__target, method, __joinRoutePrefix(r.__prefix, pattern), handler), r;
  r.routes.push({ method: String(method || 'GET').toUpperCase(), pattern: String(pattern || '/'), handler });
  return r;
}
function __addMiddleware(r, handler) {
  if (!r || !r.__kovrent_router) throw new Error('use() expects a router created by router().');
  if (r.__target) return __addMiddlewareTarget(r.__target, r.__prefix || '', handler), r;
  return __addMiddlewareTarget(r, '', handler), r;
}
function __addMiddlewareTarget(target, prefix, handler) {
  if (!Array.isArray(target.middlewares)) target.middlewares = [];
  target.middlewares.push({ prefix: String(prefix || ''), handler });
  return target;
}
function __createGroup(r, prefix, setupFn, callFn) {
  if (!r || !r.__kovrent_router) throw new Error('group() expects a router created by router().');
  const target = r.__target || r;
  const fullPrefix = r.__prefix ? __joinRoutePrefix(r.__prefix, prefix) : __joinRoutePrefix(prefix, '');
  const grp = { __kovrent_router: true, __prefix: fullPrefix, __target: target };
  if (setupFn && callFn) callFn(setupFn, grp);
  return grp;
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
function __normalizeHttpOut(out) {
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
  const baseReq = { method, path: cleanPath, url: rawUrl, params: {}, query, headers: raw.headers || {}, body: raw.body ?? '', json: parsedJson };
  const runRoutes = (curReq) => {
    const curPath = String(curReq.path || cleanPath);
    const curMethod = String(curReq.method || method).toUpperCase();
    for (const rt of r.routes) {
      if (rt.method !== '*' && rt.method !== curMethod) continue;
      const params = __matchPath(rt.pattern, curPath);
      if (!params) continue;
      const matchedReq = Object.assign({}, curReq, { params });
      return __normalizeHttpOut(callFn(rt.handler, matchedReq));
    }
    return __jsonResponse(404, { error: 'Not Found', method: curMethod, path: curPath });
  };
  const allMws = Array.isArray(r.middlewares) ? r.middlewares : [];
  const activeMws = allMws.filter((m) => !m.prefix || m.prefix === '/' || cleanPath === m.prefix || cleanPath.startsWith(m.prefix + '/'));
  const step = (idx, curReq) => {
    if (idx >= activeMws.length) return runRoutes(curReq);
    const nextFn = (nextReq) => step(idx + 1, (nextReq && typeof nextReq === 'object' && !Array.isArray(nextReq)) ? nextReq : curReq);
    return __normalizeHttpOut(callFn(activeMws[idx].handler, curReq, nextFn));
  };
  return step(0, baseReq);
}
function __urlEncode(text) { return encodeURIComponent(String(text ?? '')); }
function __urlDecode(text) { return decodeURIComponent(String(text ?? '').split('+').join(' ')); }
function __queryParse(qs) {
  const raw = String(qs ?? '').trim();
  const clean = raw.startsWith('?') ? raw.slice(1) : raw;
  const out = {};
  if (!clean) return out;
  new URLSearchParams(clean).forEach((v, k) => { out[k] = v; });
  return out;
}
function __queryStringify(obj) {
  const usp = new URLSearchParams();
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined && v !== null) usp.set(k, String(v));
    }
  }
  return usp.toString();
}
function __validatePayload(data, schema) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    throw new Error('validate() expects (dataMap, schemaMap).');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, errors: ['Expected an object payload.'], data: {} };
  }
  const errors = [];
  for (const [field, rawRule] of Object.entries(schema)) {
    const rule = typeof rawRule === 'string' ? { type: rawRule, required: true } : (rawRule && typeof rawRule === 'object' ? rawRule : {});
    const val = Object.prototype.hasOwnProperty.call(data, field) ? data[field] : undefined;
    const missing = val === undefined || val === null || val === '';
    if (missing) {
      if (rule.required) errors.push(field + ' is required');
      continue;
    }
    if (rule.type) {
      let typeOk = true;
      if (rule.type === 'str') typeOk = typeof val === 'string';
      else if (rule.type === 'int') typeOk = typeof val === 'number' && Number.isInteger(val);
      else if (rule.type === 'float' || rule.type === 'num') typeOk = typeof val === 'number' && Number.isFinite(val);
      else if (rule.type === 'bool') typeOk = typeof val === 'boolean';
      else if (rule.type === 'list') typeOk = Array.isArray(val);
      else if (rule.type === 'map') typeOk = Boolean(val) && typeof val === 'object' && !Array.isArray(val);
      if (!typeOk) { errors.push(field + ' must be ' + rule.type); continue; }
    }
    if (typeof val === 'number') {
      if (rule.min !== undefined && val < Number(rule.min)) errors.push(field + ' must be >= ' + rule.min);
      if (rule.max !== undefined && val > Number(rule.max)) errors.push(field + ' must be <= ' + rule.max);
    }
    if (typeof val === 'string' || Array.isArray(val)) {
      if (rule.min_len !== undefined && val.length < Number(rule.min_len)) errors.push(field + ' length must be >= ' + rule.min_len);
      if (rule.max_len !== undefined && val.length > Number(rule.max_len)) errors.push(field + ' length must be <= ' + rule.max_len);
    }
    if (typeof val === 'string') {
      if (rule.contains !== undefined && !val.includes(String(rule.contains))) errors.push(field + ' must contain "' + rule.contains + '"');
      if (rule.pattern !== undefined && !(new RegExp(String(rule.pattern))).test(val)) errors.push(field + ' format is invalid');
    }
    if (Array.isArray(rule.enum) && !rule.enum.includes(val)) {
      errors.push(field + ' must be one of: ' + rule.enum.join(', '));
    }
  }
  return { ok: errors.length === 0, errors, data };
}
function __ok(value) { return { __tag: 'Ok', ok: true, value: value === undefined ? null : value }; }
function __err(error) { return { __tag: 'Err', ok: false, error: error === undefined ? null : error }; }
function __some(value) { return { __tag: 'Some', some: true, value: value === undefined ? null : value }; }
function __none() { return { __tag: 'None', some: false, value: null }; }
function __isOk(v) { return Boolean(v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')); }
function __isErr(v) { return Boolean(v && typeof v === 'object' && (v.__tag === 'Err' || v.__tag === 'None')); }
function __unwrapOr(v, fallback) {
  if (v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')) return v.value;
  return fallback === undefined ? null : fallback;
}
function __resultUnwrap(v) {
  if (v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')) return v.value;
  if (v && typeof v === 'object' && v.__tag === 'Err') throw new Error('Unwrapped Err: ' + String(v.error));
  if (v && typeof v === 'object' && v.__tag === 'None') throw new Error('Unwrapped None value.');
  throw new Error('result_unwrap() expects an Ok, Err, Some, or None value.');
}
function __rateLimiter(maxReqs, windowMs) {
  const max = Math.max(1, Math.trunc(Number(maxReqs || 1)));
  const win = Math.max(1, Math.trunc(Number(windowMs || 1000)));
  return { max, window_ms: win, hits: {} };
}
function __allowRequest(limiter, key, nowMs) {
  if (!limiter || typeof limiter !== 'object') throw new Error('allow_request() expects a limiter from rate_limiter().');
  const k = String(key === undefined || key === null ? 'global' : key);
  const now = nowMs === undefined || nowMs === null ? Date.now() : Number(nowMs);
  const win = Math.max(1, Number(limiter.window_ms || 1000));
  const max = Math.max(1, Number(limiter.max || 1));
  if (!limiter.hits || typeof limiter.hits !== 'object') limiter.hits = {};
  const cutoff = now - win;
  const prev = Array.isArray(limiter.hits[k]) ? limiter.hits[k] : [];
  const kept = prev.filter((ts) => ts > cutoff);
  if (kept.length >= max) {
    limiter.hits[k] = kept;
    const resetMs = Math.max(0, Math.round(kept[0] + win - now));
    return { allowed: false, remaining: 0, reset_ms: resetMs };
  }
  kept.push(now);
  limiter.hits[k] = kept;
  const resetMs = Math.max(0, Math.round(kept[0] + win - now));
  return { allowed: true, remaining: Math.max(0, max - kept.length), reset_ms: resetMs };
}
function __eventBus() { return { __bus: true, handlers: {} }; }
function __onEvent(bus, topic, handler) {
  if (!bus || typeof bus !== 'object') throw new Error('on_event() expects a bus from event_bus().');
  const t = String(topic || '');
  if (!bus.handlers || typeof bus.handlers !== 'object') bus.handlers = {};
  if (!Array.isArray(bus.handlers[t])) bus.handlers[t] = [];
  bus.handlers[t].push(handler);
  return bus;
}
function __emitEvent(bus, topic, payload, callFn) {
  if (!bus || typeof bus !== 'object') throw new Error('emit_event() expects a bus from event_bus().');
  const t = String(topic || '');
  const list = bus.handlers && Array.isArray(bus.handlers[t]) ? bus.handlers[t] : [];
  const results = [];
  for (let i = 0; i < list.length; i++) results.push(callFn(list[i], payload === undefined ? null : payload));
  return results;
}
function __percentile(list, p) {
  if (!Array.isArray(list) || list.length === 0) throw new Error('percentile() requires a non-empty list of numbers.');
  const sorted = list.map((x) => Number(x)).sort((a, b) => a - b);
  const clamped = Math.max(0, Math.min(100, Number(p)));
  if (sorted.length === 1) return sorted[0];
  const idx = (clamped / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return Number((sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)).toFixed(10));
}
function __freq(list) {
  if (!Array.isArray(list)) throw new Error('freq() requires a list.');
  const out = {};
  for (let i = 0; i < list.length; i++) {
    const k = String(list[i]);
    out[k] = (Object.prototype.hasOwnProperty.call(out, k) ? out[k] : 0) + 1;
  }
  return out;
}
function __take(list, n) {
  const count = Math.max(0, Math.trunc(Number(n || 0)));
  if (typeof list === 'string') return list.slice(0, count);
  if (!Array.isArray(list)) throw new Error('take() requires a list or string.');
  return list.slice(0, count);
}
function __drop(list, n) {
  const count = Math.max(0, Math.trunc(Number(n || 0)));
  if (typeof list === 'string') return list.slice(count);
  if (!Array.isArray(list)) throw new Error('drop() requires a list or string.');
  return list.slice(count);
}
function __escapeHtml(text) {
  return String(text === undefined || text === null ? '' : text)
    .split('&').join('&amp;')
    .split('<').join('&lt;')
    .split('>').join('&gt;')
    .split('"').join('&quot;')
    .split("'").join('&#39;');
}
function __template(str, vars) {
  const src = String(str === undefined || str === null ? '' : str);
  const data = vars && typeof vars === 'object' ? vars : {};
  let out = '';
  let i = 0;
  while (i < src.length) {
    const open = src.indexOf('{{', i);
    if (open === -1) { out += src.slice(i); break; }
    out += src.slice(i, open);
    const close = src.indexOf('}}', open + 2);
    if (close === -1) { out += src.slice(open); break; }
    const key = src.slice(open + 2, close).trim();
    const parts = key.split('.');
    let cur = data;
    for (let p = 0; p < parts.length; p++) {
      if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, parts[p])) cur = cur[parts[p]];
      else { cur = undefined; break; }
    }
    out += cur === undefined || cur === null ? '' : String(cur);
    i = close + 2;
  }
  return out;
}
function __pathJoin(parts) {
  const raw = [];
  for (let i = 0; i < parts.length; i++) {
    const s = String(parts[i] === undefined || parts[i] === null ? '' : parts[i]).split(String.fromCharCode(92)).join('/');
    if (s) raw.push(s);
  }
  if (raw.length === 0) return '.';
  const absolute = raw[0].startsWith('/');
  const segs = [];
  for (let i = 0; i < raw.length; i++) {
    const pieces = raw[i].split('/');
    for (let j = 0; j < pieces.length; j++) {
      const seg = pieces[j];
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        if (segs.length > 0 && segs[segs.length - 1] !== '..') segs.pop();
        else if (!absolute) segs.push('..');
      } else {
        segs.push(seg);
      }
    }
  }
  const joined = (absolute ? '/' : '') + segs.join('/');
  return joined || (absolute ? '/' : '.');
}
function __semverCompare(a, b) {
  const parse = (v) => {
    const s = String(v || '').trim();
    const noV = s.startsWith('v') || s.startsWith('V') ? s.slice(1) : s;
    const base = noV.split('-')[0].split('+')[0].split('.');
    return [Number(base[0] || 0), Number(base[1] || 0), Number(base[2] || 0)];
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
}
function __durationMs(spec) {
  if (typeof spec === 'number' && Number.isFinite(spec)) return Math.round(spec);
  const s = String(spec || '').trim().toLowerCase();
  if (!s) throw new Error('duration_ms() requires a duration string like "5s" or "2m".');
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if ((c >= '0' && c <= '9') || c === '.' || (i === 0 && c === '-')) i++;
    else break;
  }
  const num = Number(s.slice(0, i));
  const unit = s.slice(i).trim() || 'ms';
  if (!Number.isFinite(num)) throw new Error('Invalid duration value: "' + s + '".');
  const mult = unit === 'ms' ? 1 : unit === 's' ? 1000 : unit === 'm' ? 60000 : unit === 'h' ? 3600000 : unit === 'd' ? 86400000 : NaN;
  if (Number.isNaN(mult)) throw new Error('Unknown duration unit "' + unit + '". Use ms, s, m, h, or d.');
  return Math.round(num * mult);
}
function __bytesFormat(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0 B';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = abs;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) { val /= 1024; u++; }
  return sign + (u === 0 ? String(Math.round(val)) : val.toFixed(1)) + ' ' + units[u];
}
function __globMatch(pattern, text) {
  const p = String(pattern === undefined || pattern === null ? '' : pattern);
  const t = String(text === undefined || text === null ? '' : text);
  const memo = new Map();
  const dp = (pi, ti) => {
    const key = pi + ':' + ti;
    if (memo.has(key)) return memo.get(key);
    let res = false;
    if (pi === p.length) res = ti === t.length;
    else if (p[pi] === '*' && p[pi + 1] === '*') {
      let np = pi;
      while (p[np] === '*') np++;
      res = dp(np, ti) || (ti < t.length && dp(pi, ti + 1));
    } else if (p[pi] === '*') {
      res = dp(pi + 1, ti) || (ti < t.length && t[ti] !== '/' && dp(pi, ti + 1));
    } else if (p[pi] === '?') {
      res = ti < t.length && t[ti] !== '/' && dp(pi + 1, ti + 1);
    } else {
      res = ti < t.length && p[pi] === t[ti] && dp(pi + 1, ti + 1);
    }
    memo.set(key, res);
    return res;
  };
  return dp(0, 0);
}
function __tryProp(v) {
  if (v && typeof v === 'object') {
    if (v.__tag === 'Ok' || v.__tag === 'Some') return v.value;
    if (v.__tag === 'Err' || v.__tag === 'None') {
      const e = new Error('The "?" operator can only be used inside a function.');
      e.__kovrent_prop = true;
      e.value = v;
      throw e;
    }
  }
  throw new Error('The "?" operator requires a Result (ok/err) or Option (some/none) value.');
}
function __deepFreeze(val) {
  if (!val || typeof val !== 'object') return val;
  if (Object.isFrozen(val)) return val;
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) __deepFreeze(val[i]);
  } else {
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) __deepFreeze(val[keys[i]]);
  }
  return Object.freeze(val);
}
function __isFrozen(val) {
  if (!val || typeof val !== 'object') return true;
  return Object.isFrozen(val);
}
function __deepClone(val) {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(__deepClone);
  const out = {};
  const keys = Object.keys(val);
  for (let i = 0; i < keys.length; i++) out[keys[i]] = __deepClone(val[keys[i]]);
  return out;
}
function __deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!__deepEqual(a[i], b[i])) return false;
    return true;
  }
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
    if (!__deepEqual(a[k], b[k])) return false;
  }
  return true;
}
function __optionFrom(val) {
  return val === null || val === undefined ? __none() : __some(val);
}
function __tableCreate(name, columns) {
  const cols = Array.isArray(columns) ? columns.map((c) => String(c)) : [];
  return { __kovrent_table: true, name: String(name || 'table'), columns: cols, rows: [], next_id: 1 };
}
function __tableMatchWhere(row, where) {
  if (where === null || where === undefined) return true;
  if (typeof where === 'function') return Boolean(where(row));
  if (typeof where === 'object' && !Array.isArray(where)) {
    const keys = Object.keys(where);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!__deepEqual(row[k], where[k])) return false;
    }
    return true;
  }
  return false;
}
function __tableInsert(tbl, row) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_insert() expects a table created by table_create().');
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('table_insert() expects a row map.');
  const rec = {};
  const cols = Array.isArray(tbl.columns) ? tbl.columns : [];
  for (let i = 0; i < cols.length; i++) rec[cols[i]] = null;
  const keys = Object.keys(row);
  for (let i = 0; i < keys.length; i++) rec[keys[i]] = __deepClone(row[keys[i]]);
  if (rec.id === undefined || rec.id === null) {
    rec.id = tbl.next_id || 1;
    tbl.next_id = rec.id + 1;
  } else if (typeof rec.id === 'number' && rec.id >= (tbl.next_id || 1)) {
    tbl.next_id = rec.id + 1;
  }
  tbl.rows.push(rec);
  return __deepClone(rec);
}
function __tableSelect(tbl, opts) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_select() expects a table created by table_create().');
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
  let res = tbl.rows.filter((r) => __tableMatchWhere(r, o.where));
  if (o.order_by) {
    const col = String(o.order_by);
    const dir = o.desc ? -1 : 1;
    res = res.slice().sort((a, b) => {
      const va = a[col], vb = b[col];
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
  }
  const offset = typeof o.offset === 'number' && o.offset > 0 ? Math.trunc(o.offset) : 0;
  if (offset > 0) res = res.slice(offset);
  if (typeof o.limit === 'number' && o.limit >= 0) res = res.slice(0, Math.trunc(o.limit));
  if (Array.isArray(o.columns) && o.columns.length > 0) {
    const proj = o.columns.map((c) => String(c));
    return res.map((r) => {
      const out = {};
      for (let i = 0; i < proj.length; i++) out[proj[i]] = __deepClone(r[proj[i]] ?? null);
      return out;
    });
  }
  return res.map((r) => __deepClone(r));
}
function __tableUpdate(tbl, where, patch) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_update() expects a table created by table_create().');
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('table_update() expects a patch map.');
  let count = 0;
  const pkeys = Object.keys(patch);
  for (let i = 0; i < tbl.rows.length; i++) {
    const r = tbl.rows[i];
    if (__tableMatchWhere(r, where)) {
      for (let j = 0; j < pkeys.length; j++) r[pkeys[j]] = __deepClone(patch[pkeys[j]]);
      count++;
    }
  }
  return count;
}
function __tableDelete(tbl, where) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_delete() expects a table created by table_create().');
  const before = tbl.rows.length;
  tbl.rows = tbl.rows.filter((r) => !__tableMatchWhere(r, where));
  return before - tbl.rows.length;
}
function __tableJoin(leftTbl, rightTbl, leftKey, rightKey, kind) {
  if (!leftTbl || !Array.isArray(leftTbl.rows) || !rightTbl || !Array.isArray(rightTbl.rows)) {
    throw new Error('table_join() expects two tables created by table_create().');
  }
  const lk = String(leftKey), rk = String(rightKey || leftKey);
  const mode = kind ? String(kind).toLowerCase() : 'inner';
  const rPrefix = String(rightTbl.name || 'right') + '_';
  const out = [];
  for (let i = 0; i < leftTbl.rows.length; i++) {
    const lr = leftTbl.rows[i];
    let matched = false;
    for (let j = 0; j < rightTbl.rows.length; j++) {
      const rr = rightTbl.rows[j];
      if (__deepEqual(lr[lk], rr[rk])) {
        matched = true;
        const merged = __deepClone(lr);
        const rkeys = Object.keys(rr);
        for (let k = 0; k < rkeys.length; k++) {
          const key = rkeys[k];
          merged[Object.prototype.hasOwnProperty.call(merged, key) ? rPrefix + key : key] = __deepClone(rr[key]);
        }
        out.push(merged);
      }
    }
    if (!matched && mode === 'left') out.push(__deepClone(lr));
  }
  return out;
}
function __htmlRaw(html) {
  return { __raw_html: true, html: String(html ?? '') };
}
function __htmlRenderChild(c) {
  if (c === null || c === undefined || c === false) return '';
  if (Array.isArray(c)) return c.map(__htmlRenderChild).join('');
  if (typeof c === 'object' && c.__raw_html) return String(c.html);
  return __escapeHtml(String(c));
}
function __htmlEl(tag, attrs, children) {
  const rawTag = String(tag || 'div').toLowerCase();
  let safeTag = '';
  for (let i = 0; i < rawTag.length; i++) {
    const ch = rawTag[i];
    if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '-') safeTag += ch;
  }
  if (!safeTag) safeTag = 'div';
  let attrStr = '';
  if (attrs && typeof attrs === 'object' && !Array.isArray(attrs)) {
    const keys = Object.keys(attrs);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (v === true) attrStr += ' ' + __escapeHtml(k);
      else attrStr += ' ' + __escapeHtml(k) + '="' + __escapeHtml(String(v)) + '"';
    }
  }
  const voids = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  if (voids[safeTag]) return __htmlRaw('<' + safeTag + attrStr + '>');
  const inner = children === undefined ? '' : __htmlRenderChild(children);
  return __htmlRaw('<' + safeTag + attrStr + '>' + inner + '</' + safeTag + '>');
}
function __htmlDoc(title, body, opts) {
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
  const lang = o.lang ? __escapeHtml(String(o.lang)) : 'en';
  const desc = o.description ? '<meta name="description" content="' + __escapeHtml(String(o.description)) + '">' : '';
  const style = o.css ? '<style>' + String(o.css) + '</style>' : '';
  const script = o.script ? '<script>' + String(o.script) + '</script>' : '';
  const bodyHtml = body && typeof body === 'object' && body.__raw_html ? String(body.html) : __htmlRenderChild(body);
  return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + __escapeHtml(String(title ?? '')) + '</title>' + desc + style + '</head><body>' + bodyHtml + script + '</body></html>';
}
function __mdInline(src) {
  const bt = String.fromCharCode(96);
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === bt) {
      const end = src.indexOf(bt, i + 1);
      if (end > i) {
        out += '<code>' + __escapeHtml(src.slice(i + 1, end)) + '</code>';
        i = end + 1;
        continue;
      }
    }
    if (src[i] === '*' && src[i + 1] === '*') {
      const end = src.indexOf('**', i + 2);
      if (end > i + 1) {
        out += '<strong>' + __mdInline(src.slice(i + 2, end)) + '</strong>';
        i = end + 2;
        continue;
      }
    }
    if (src[i] === '*') {
      const end = src.indexOf('*', i + 1);
      if (end > i) {
        out += '<em>' + __mdInline(src.slice(i + 1, end)) + '</em>';
        i = end + 1;
        continue;
      }
    }
    if (src[i] === '[') {
      const mid = src.indexOf('](', i + 1);
      const end = mid > i ? src.indexOf(')', mid + 2) : -1;
      if (mid > i && end > mid + 1) {
        const label = src.slice(i + 1, mid);
        const rawUrl = src.slice(mid + 2, end).trim();
        const lower = rawUrl.toLowerCase();
        const safe = lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('/') || lower.startsWith('#') || lower.startsWith('./') || lower.startsWith('../');
        const href = safe ? __escapeHtml(rawUrl) : '#';
        out += '<a href="' + href + '">' + __mdInline(label) + '</a>';
        i = end + 1;
        continue;
      }
    }
    out += __escapeHtml(src[i]);
    i++;
  }
  return out;
}
function __markdownToHtml(md) {
  const nl = String.fromCharCode(10);
  const cr = String.fromCharCode(13);
  const fence = String.fromCharCode(96, 96, 96);
  const lines = String(md ?? '').split(cr).join('').split(nl);
  const out = [];
  let inCode = false;
  let codeLines = [];
  let inList = false;
  const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith(fence)) {
      closeList();
      if (!inCode) { inCode = true; codeLines = []; }
      else { inCode = false; out.push('<pre><code>' + __escapeHtml(codeLines.join(nl)) + '</code></pre>'); }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }
    const tr = line.trim();
    if (!tr) { closeList(); continue; }
    if (tr.startsWith('#### ')) { closeList(); out.push('<h4>' + __mdInline(tr.slice(5)) + '</h4>'); }
    else if (tr.startsWith('### ')) { closeList(); out.push('<h3>' + __mdInline(tr.slice(4)) + '</h3>'); }
    else if (tr.startsWith('## ')) { closeList(); out.push('<h2>' + __mdInline(tr.slice(3)) + '</h2>'); }
    else if (tr.startsWith('# ')) { closeList(); out.push('<h1>' + __mdInline(tr.slice(2)) + '</h1>'); }
    else if (tr.startsWith('- ') || tr.startsWith('* ')) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push('<li>' + __mdInline(tr.slice(2)) + '</li>');
    } else {
      closeList();
      out.push('<p>' + __mdInline(tr) + '</p>');
    }
  }
  closeList();
  if (inCode) out.push('<pre><code>' + __escapeHtml(codeLines.join(nl)) + '</code></pre>');
  return out.join(nl);
}
function __cssRule(selector, props) {
  const decls = [];
  if (props && typeof props === 'object' && !Array.isArray(props)) {
    const keys = Object.keys(props);
    for (let i = 0; i < keys.length; i++) {
      decls.push(String(keys[i]) + ': ' + String(props[keys[i]]) + ';');
    }
  }
  return String(selector) + ' { ' + decls.join(' ') + ' }';
}
function __csvEscapeCell(val) {
  const nl = String.fromCharCode(10);
  const cr = String.fromCharCode(13);
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes(nl) || s.includes(cr)) {
    return '"' + s.split('"').join('""') + '"';
  }
  return s;
}
function __csvStringify(rows, headers) {
  const nl = String.fromCharCode(10);
  if (!Array.isArray(rows) || rows.length === 0) {
    return Array.isArray(headers) ? headers.map(__csvEscapeCell).join(',') : '';
  }
  const first = rows[0];
  if (Array.isArray(first)) {
    const lines = [];
    if (Array.isArray(headers) && headers.length > 0) lines.push(headers.map(__csvEscapeCell).join(','));
    for (let i = 0; i < rows.length; i++) lines.push((Array.isArray(rows[i]) ? rows[i] : [rows[i]]).map(__csvEscapeCell).join(','));
    return lines.join(nl);
  }
  const cols = Array.isArray(headers) && headers.length > 0 ? headers.map(String) : Object.keys(first || {});
  const lines = [cols.map(__csvEscapeCell).join(',')];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] || {};
    lines.push(cols.map((c) => __csvEscapeCell(r[c])).join(','));
  }
  return lines.join(nl);
}
function __chunk(list, size) {
  if (!Array.isArray(list)) return [];
  const n = Math.max(1, Math.trunc(Number(size) || 1));
  const out = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}
function __pivotSum(rows, groupKey, valueKey) {
  const out = {};
  if (!Array.isArray(rows)) return out;
  const gk = String(groupKey), vk = String(valueKey);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || typeof r !== 'object') continue;
    const g = String(r[gk] ?? 'null');
    const v = Number(r[vk] ?? 0);
    out[g] = Number(((out[g] || 0) + (Number.isFinite(v) ? v : 0)).toFixed(10));
  }
  return out;
}
function __pluck(rows, key) {
  if (!Array.isArray(rows)) return [];
  const k = String(key);
  return rows.map((r) => (r && typeof r === 'object' ? (r[k] ?? null) : null));
}
function __flattenDeep(list) {
  if (!Array.isArray(list)) return [list];
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const el = list[i];
    if (Array.isArray(el)) {
      const sub = __flattenDeep(el);
      for (let j = 0; j < sub.length; j++) out.push(sub[j]);
    } else out.push(el);
  }
  return out;
}
function __slugify(text) {
  const s = String(text ?? '').toLowerCase();
  let out = '';
  let lastDash = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) { out += c; lastDash = false; }
    else if (!lastDash && out.length > 0) { out += '-'; lastDash = true; }
  }
  while (out.endsWith('-')) out = out.slice(0, -1);
  return out;
}
function __cronFieldVals(part, min, max) {
  const set = {};
  const chunks = String(part || '').split(',');
  for (let i = 0; i < chunks.length; i++) {
    const raw = chunks[i].trim();
    if (!raw) return null;
    let rangePart = raw;
    let step = 1;
    if (raw.includes('/')) {
      const sp = raw.split('/');
      if (sp.length !== 2) return null;
      rangePart = sp[0];
      step = Number(sp[1]);
      if (!Number.isInteger(step) || step <= 0) return null;
    }
    let lo = min, hi = max;
    if (rangePart !== '*') {
      if (rangePart.includes('-')) {
        const rp = rangePart.split('-');
        if (rp.length !== 2) return null;
        lo = Number(rp[0]); hi = Number(rp[1]);
      } else {
        lo = Number(rangePart); hi = raw.includes('/') ? max : lo;
      }
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) return null;
    }
    for (let v = lo; v <= hi; v += step) set[v] = true;
  }
  return Object.keys(set).map(Number).sort((a, b) => a - b);
}
function __cronParse(expr) {
  const parts = String(expr ?? '').trim().split(' ').filter((x) => x.length > 0);
  if (parts.length !== 5) return { valid: false, error: 'Cron expression must have 5 fields (min hour dom month dow).' };
  const minute = __cronFieldVals(parts[0], 0, 59);
  const hour = __cronFieldVals(parts[1], 0, 23);
  const dom = __cronFieldVals(parts[2], 1, 31);
  const month = __cronFieldVals(parts[3], 1, 12);
  const dow = __cronFieldVals(parts[4], 0, 6);
  if (!minute || !hour || !dom || !month || !dow) return { valid: false, error: 'Invalid cron field value.' };
  return { valid: true, minute, hour, dom, month, dow };
}
function __cronMatches(expr, isoOrMs) {
  const parsed = __cronParse(expr);
  if (!parsed.valid) return false;
  const d = isoOrMs === undefined || isoOrMs === null ? new Date() : new Date(isoOrMs);
  if (Number.isNaN(d.getTime())) return false;
  return (
    parsed.minute.includes(d.getUTCMinutes()) &&
    parsed.hour.includes(d.getUTCHours()) &&
    parsed.dom.includes(d.getUTCDate()) &&
    parsed.month.includes(d.getUTCMonth() + 1) &&
    parsed.dow.includes(d.getUTCDay())
  );
}
function __diffLines(oldText, newText) {
  const nl = String.fromCharCode(10);
  const cr = String.fromCharCode(13);
  const a = String(oldText ?? '').split(cr).join('').split(nl);
  const b = String(newText ?? '').split(cr).join('').split(nl);
  const m = a.length, n = b.length;
  const dp = [];
  for (let i = 0; i <= m; i++) dp.push(new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { out.push({ type: 'same', line: j + 1, text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
    else { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
  }
  while (i < m) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
  while (j < n) { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
  return out;
}
function __graphNew(directed) {
  return { __type: 'graph', directed: directed === undefined || directed === null ? true : Boolean(directed), nodes: [], adj: {} };
}
function __graphAddEdge(g, from, to, weight) {
  const u = String(from), v = String(to), w = weight === undefined || weight === null ? 1 : Number(weight);
  if (!g.nodes.includes(u)) g.nodes.push(u);
  if (!g.nodes.includes(v)) g.nodes.push(v);
  if (!g.adj[u]) g.adj[u] = [];
  if (!g.adj[v]) g.adj[v] = [];
  g.adj[u].push({ to: v, weight: w });
  if (!g.directed) g.adj[v].push({ to: u, weight: w });
  return g;
}
function __graphBfs(g, start) {
  const s = String(start);
  if (!g || !g.adj || !Object.prototype.hasOwnProperty.call(g.adj, s)) return g && g.nodes && g.nodes.includes(s) ? [s] : [];
  const seen = {};
  seen[s] = true;
  const q = [s], out = [];
  while (q.length > 0) {
    const cur = q.shift();
    out.push(cur);
    const edges = g.adj[cur] || [];
    for (let i = 0; i < edges.length; i++) {
      const nxt = edges[i].to;
      if (!seen[nxt]) { seen[nxt] = true; q.push(nxt); }
    }
  }
  return out;
}
function __graphShortestPath(g, start, goal) {
  const s = String(start), t = String(goal);
  if (!g || !g.nodes || !g.nodes.includes(s) || !g.nodes.includes(t)) return { found: false, distance: null, path: [] };
  const dist = {}, prev = {}, unvisited = g.nodes.slice();
  for (let i = 0; i < unvisited.length; i++) dist[unvisited[i]] = Infinity;
  dist[s] = 0;
  while (unvisited.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < unvisited.length; i++) {
      if (dist[unvisited[i]] < dist[unvisited[bestIdx]]) bestIdx = i;
    }
    const u = unvisited.splice(bestIdx, 1)[0];
    if (dist[u] === Infinity) break;
    if (u === t) break;
    const edges = g.adj[u] || [];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const alt = dist[u] + e.weight;
      if (alt < dist[e.to]) { dist[e.to] = alt; prev[e.to] = u; }
    }
  }
  if (dist[t] === Infinity) return { found: false, distance: null, path: [] };
  const path = [];
  let cur = t;
  while (cur !== undefined) {
    path.unshift(cur);
    cur = prev[cur];
  }
  return { found: true, distance: Math.round(dist[t] * 10000) / 10000, path };
}
function __graphTopoSort(g) {
  if (!g || !g.nodes) return __err('Invalid graph.');
  const indeg = {};
  for (let i = 0; i < g.nodes.length; i++) indeg[g.nodes[i]] = 0;
  for (let i = 0; i < g.nodes.length; i++) {
    const edges = g.adj[g.nodes[i]] || [];
    for (let j = 0; j < edges.length; j++) indeg[edges[j].to] = (indeg[edges[j].to] || 0) + 1;
  }
  const q = [];
  for (let i = 0; i < g.nodes.length; i++) { if (indeg[g.nodes[i]] === 0) q.push(g.nodes[i]); }
  const out = [];
  while (q.length > 0) {
    const u = q.shift();
    out.push(u);
    const edges = g.adj[u] || [];
    for (let j = 0; j < edges.length; j++) {
      const v = edges[j].to;
      indeg[v]--;
      if (indeg[v] === 0) q.push(v);
    }
  }
  if (out.length !== g.nodes.length) return __err('Cycle detected in graph.');
  return __ok(out);
}
function __fsmCreate(initial, transitions) {
  const init = String(initial);
  const tr = transitions && typeof transitions === 'object' ? __deepClone(transitions) : {};
  return { __type: 'fsm', state: init, transitions: tr, history: [init] };
}
function __fsmCan(fsm, event) {
  if (!fsm || !fsm.transitions) return false;
  const ev = String(event);
  const curMap = fsm.transitions[fsm.state];
  return Boolean(curMap && typeof curMap === 'object' && Object.prototype.hasOwnProperty.call(curMap, ev));
}
function __fsmSend(fsm, event) {
  const ev = String(event);
  if (!__fsmCan(fsm, ev)) return __err('No transition for event "' + ev + '" from state "' + String(fsm && fsm.state) + '".');
  const next = String(fsm.transitions[fsm.state][ev]);
  fsm.state = next;
  if (!Array.isArray(fsm.history)) fsm.history = [];
  fsm.history.push(next);
  return __ok(next);
}
function __cacheCreate(capacity) {
  const cap = Math.max(1, Math.trunc(Number(capacity) || 1));
  return { __type: 'cache', capacity: cap, order: [], data: {} };
}
function __cacheSet(cache, key, value) {
  const k = String(key);
  const idx = cache.order.indexOf(k);
  if (idx !== -1) cache.order.splice(idx, 1);
  cache.order.push(k);
  cache.data[k] = value;
  while (cache.order.length > cache.capacity) {
    const oldest = cache.order.shift();
    delete cache.data[oldest];
  }
  return value;
}
function __cacheGet(cache, key) {
  const k = String(key);
  if (!Object.prototype.hasOwnProperty.call(cache.data, k)) return null;
  const idx = cache.order.indexOf(k);
  if (idx !== -1) cache.order.splice(idx, 1);
  cache.order.push(k);
  return cache.data[k];
}
function __levenshtein(aRaw, bRaw) {
  const a = String(aRaw ?? ''), b = String(bRaw ?? '');
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev; prev = curr; curr = tmp;
  }
  return prev[n];
}
function __tokenizeWords(text) {
  const s = String(text ?? '').toLowerCase();
  const out = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const isAlnum = (c >= 97 && c <= 122) || (c >= 48 && c <= 57);
    if (isAlnum) cur += s[i];
    else if (cur.length > 0) { out.push(cur); cur = ''; }
  }
  if (cur.length > 0) out.push(cur);
  return out;
}
function __fuzzySearch(items, query, key) {
  const list = Array.isArray(items) ? items : [];
  const q = String(query ?? '').toLowerCase().trim();
  if (!q) return list.map((item) => ({ item, score: 1 }));
  const scored = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const text = String(key && item && typeof item === 'object' ? (item[key] ?? '') : item).toLowerCase();
    let score = 0;
    if (text === q) score = 100;
    else if (text.startsWith(q)) score = 80 + Math.round((q.length / Math.max(1, text.length)) * 15);
    else if (text.includes(q)) score = 55 + Math.round((q.length / Math.max(1, text.length)) * 20);
    else {
      let qi = 0;
      for (let ti = 0; ti < text.length && qi < q.length; ti++) { if (text[ti] === q[qi]) qi++; }
      if (qi === q.length) score = 30 + Math.round((q.length / Math.max(1, text.length)) * 15);
      else {
        const dist = __levenshtein(q, text);
        const maxLen = Math.max(q.length, text.length);
        const sim = 1 - dist / Math.max(1, maxLen);
        if (sim >= 0.45) score = Math.round(sim * 29);
      }
    }
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}
function __bm25Search(docs, query, limit) {
  const list = Array.isArray(docs) ? docs : [];
  const qTerms = __tokenizeWords(query);
  const k = limit === undefined || limit === null ? 10 : Math.max(1, Math.trunc(Number(limit)));
  if (list.length === 0 || qTerms.length === 0) return [];
  const tokenized = list.map((d) => __tokenizeWords(d));
  const avgLen = tokenized.reduce((s, t) => s + t.length, 0) / list.length || 1;
  const df = {};
  for (let i = 0; i < tokenized.length; i++) {
    const uniq = {};
    for (let j = 0; j < tokenized[i].length; j++) uniq[tokenized[i][j]] = true;
    for (const w of Object.keys(uniq)) df[w] = (df[w] || 0) + 1;
  }
  const N = list.length, k1 = 1.5, b = 0.75;
  const scored = [];
  for (let i = 0; i < tokenized.length; i++) {
    const toks = tokenized[i];
    const tf = {};
    for (let j = 0; j < toks.length; j++) tf[toks[j]] = (tf[toks[j]] || 0) + 1;
    let score = 0;
    for (let j = 0; j < qTerms.length; j++) {
      const term = qTerms[j];
      const f = tf[term] || 0;
      if (f === 0) continue;
      const n = df[term] || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (toks.length / avgLen))));
    }
    if (score > 0) scored.push({ index: i, score: Math.round(score * 10000) / 10000, doc: list[i] });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}
function __matMul(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) throw new Error('mat_mul() expects two non-empty 2D lists.');
  const rowsA = a.length, colsA = a[0].length, rowsB = b.length, colsB = b[0].length;
  if (colsA !== rowsB) throw new Error('mat_mul() dimension mismatch: ' + rowsA + 'x' + colsA + ' vs ' + rowsB + 'x' + colsB);
  const out = [];
  for (let i = 0; i < rowsA; i++) {
    const row = [];
    for (let j = 0; j < colsB; j++) {
      let sum = 0;
      for (let p = 0; p < colsA; p++) sum += Number(a[i][p]) * Number(b[p][j]);
      row.push(Math.round(sum * 1e10) / 1e10);
    }
    out.push(row);
  }
  return out;
}
function __matTranspose(m) {
  if (!Array.isArray(m) || m.length === 0) return [];
  const rows = m.length, cols = Array.isArray(m[0]) ? m[0].length : 0;
  const out = [];
  for (let j = 0; j < cols; j++) {
    const row = [];
    for (let i = 0; i < rows; i++) row.push(m[i][j]);
    out.push(row);
  }
  return out;
}
function __rleEncode(text) {
  const s = String(text ?? '');
  if (!s.length) return '';
  let out = '', count = 1;
  for (let i = 1; i <= s.length; i++) {
    if (i < s.length && s[i] === s[i - 1]) count++;
    else { out += String(count) + ':' + s[i - 1]; count = 1; }
  }
  return out;
}
function __rleDecode(encoded) {
  const s = String(encoded ?? '');
  let out = '', i = 0;
  while (i < s.length) {
    let numStr = '';
    while (i < s.length && s[i] >= '0' && s[i] <= '9') { numStr += s[i]; i++; }
    if (!numStr || s[i] !== ':' || i + 1 >= s.length) throw new Error('Invalid RLE encoded string.');
    i++;
    const ch = s[i++];
    const count = Number(numStr);
    out += ch.repeat(count);
  }
  return out;
}
function __histogram(nums, bins) {
  const arr = (Array.isArray(nums) ? nums : []).map(Number).filter((x) => !Number.isNaN(x));
  const bCount = Math.max(1, Math.trunc(Number(bins) || 5));
  if (arr.length === 0) return [];
  let mn = arr[0], mx = arr[0];
  for (let i = 1; i < arr.length; i++) { if (arr[i] < mn) mn = arr[i]; if (arr[i] > mx) mx = arr[i]; }
  if (mn === mx) return [{ min: mn, max: mx, count: arr.length }];
  const width = (mx - mn) / bCount;
  const counts = new Array(bCount).fill(0);
  for (let i = 0; i < arr.length; i++) {
    let idx = Math.floor((arr[i] - mn) / width);
    if (idx >= bCount) idx = bCount - 1;
    counts[idx]++;
  }
  const out = [];
  for (let i = 0; i < bCount; i++) {
    out.push({
      min: Math.round((mn + i * width) * 10000) / 10000,
      max: Math.round((mn + (i + 1) * width) * 10000) / 10000,
      count: counts[i],
    });
  }
  return out;
}
function __colorRgb(r, g, b) {
  const rn = Math.max(0, Math.min(255, Math.trunc(Number(r) || 0)));
  const gn = Math.max(0, Math.min(255, Math.trunc(Number(g) || 0)));
  const bn = Math.max(0, Math.min(255, Math.trunc(Number(b) || 0)));
  return "#" + [rn, gn, bn].map(x => x.toString(16).padStart(2, "0")).join("");
}
function __colorHex(hex) {
  let s = String(hex ?? "").trim();
  if (s.startsWith("#")) s = s.slice(1);
  if (s.length === 3) s = s.split("").map(c => c + c).join("");
  const num = parseInt(s, 16);
  if (Number.isNaN(num) || s.length !== 6) return { r: 0, g: 0, b: 0 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}
function __matrixDet(matrix) {
  const m = Array.isArray(matrix) ? matrix.map(r => Array.isArray(r) ? r.map(Number) : []) : [];
  const n = m.length;
  if (n === 0 || m.some(r => r.length !== n)) return 0;
  if (n === 1) return m[0][0];
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
  let det = 0;
  for (let c = 0; c < n; c++) {
    const sub = m.slice(1).map(row => row.filter((_, idx) => idx !== c));
    det += (c % 2 === 0 ? 1 : -1) * m[0][c] * __matrixDet(sub);
  }
  return det;
}
function __matrixInv(matrix) {
  const m = Array.isArray(matrix) ? matrix.map(r => Array.isArray(r) ? r.map(Number) : []) : [];
  const n = m.length;
  if (n !== 2 || m[0].length !== 2 || m[1].length !== 2) throw new Error("matrix_inv() currently supports 2x2 matrices.");
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  if (Math.abs(det) < 1e-12) throw new Error("Matrix is singular, non-invertible.");
  return [
    [Math.round((m[1][1] / det) * 1e4) / 1e4, Math.round((-m[0][1] / det) * 1e4) / 1e4],
    [Math.round((-m[1][0] / det) * 1e4) / 1e4, Math.round((m[0][0] / det) * 1e4) / 1e4]
  ];
}
function __studentTTest(sample1, sample2) {
  const s1 = (Array.isArray(sample1) ? sample1 : []).map(Number);
  const s2 = (Array.isArray(sample2) ? sample2 : []).map(Number);
  const n1 = s1.length, n2 = s2.length;
  if (n1 < 2 || n2 < 2) return { tStat: 0, pValApprox: 1 };
  const m1 = s1.reduce((a, b) => a + b, 0) / n1;
  const m2 = s2.reduce((a, b) => a + b, 0) / n2;
  const v1 = s1.reduce((acc, x) => acc + Math.pow(x - m1, 2), 0) / (n1 - 1);
  const v2 = s2.reduce((acc, x) => acc + Math.pow(x - m2, 2), 0) / (n2 - 1);
  const se = Math.sqrt(v1 / n1 + v2 / n2);
  const tStat = se === 0 ? 0 : (m1 - m2) / se;
  return { tStat: Math.round(tStat * 1e4) / 1e4, df: n1 + n2 - 2 };
}
function __oneWayAnova(groups) {
  const gs = Array.isArray(groups) ? groups.map(g => (Array.isArray(g) ? g.map(Number) : [])) : [];
  const all = gs.flat();
  const N = all.length;
  const k = gs.length;
  if (k < 2 || N <= k) return { fStat: 0, pValApprox: 1 };
  const grandMean = all.reduce((a, b) => a + b, 0) / N;
  let ssb = 0, ssw = 0;
  for (const g of gs) {
    const gn = g.length;
    if (gn === 0) continue;
    const gm = g.reduce((a, b) => a + b, 0) / gn;
    ssb += gn * Math.pow(gm - grandMean, 2);
    ssw += g.reduce((acc, x) => acc + Math.pow(x - gm, 2), 0);
  }
  const dfB = k - 1;
  const dfW = N - k;
  const msb = ssb / dfB;
  const msw = ssw / dfW;
  const fStat = msw === 0 ? 0 : msb / msw;
  return { fStat: Math.round(fStat * 1e4) / 1e4, dfBetween: dfB, dfWithin: dfW };
}
function __cronNextRun(expr, fromEpochMs) {
  const spec = String(expr ?? "0 * * * *").trim();
  const start = Number(fromEpochMs) || Date.now();
  const parts = spec.split(" ").filter(Boolean);
  if (parts.length < 5) throw new Error("cron_next() expects 5 fields (min hour dom month dow).");
  const [minExp, hourExp, domExp, monthExp, dowExp] = parts;
  let cur = start + 60000;
  for (let step = 0; step < 10080; step++) {
    const d = new Date(cur);
    const m = d.getUTCMinutes();
    const h = d.getUTCHours();
    const dom = d.getUTCDate();
    const mon = d.getUTCMonth() + 1;
    const dow = d.getUTCDay();
    const matchField = (val, exp) => {
      if (exp === "*") return true;
      return exp.split(",").some(part => {
        if (part === "*") return true;
        if (part.includes("-")) {
          const [a, b] = part.split("-").map(Number);
          return val >= a && val <= b;
        }
        if (part.startsWith("*/")) {
          const div = Number(part.slice(2));
          return div > 0 && val % div === 0;
        }
        return Number(part) === val;
      });
    };
    if (matchField(m, minExp) && matchField(h, hourExp) && matchField(dom, domExp) && matchField(mon, monthExp) && matchField(dow, dowExp)) {
      return cur;
    }
    cur += 60000;
  }
  return start + 60000;
}
function __vectorDist(v1, v2, metric) {
  const a = (Array.isArray(v1) ? v1 : []).map(Number);
  const b = (Array.isArray(v2) ? v2 : []).map(Number);
  const m = String(metric ?? "euclidean").toLowerCase();
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  if (m === "cosine") {
    let dot = 0, ma = 0, mb = 0;
    for (let i = 0; i < len; i++) {
      dot += a[i] * b[i];
      ma += a[i] * a[i];
      mb += b[i] * b[i];
    }
    const denom = Math.sqrt(ma) * Math.sqrt(mb);
    if (denom === 0) return 1;
    return Math.round((1 - dot / denom) * 1e4) / 1e4;
  }
  let sum = 0;
  for (let i = 0; i < len; i++) sum += Math.pow(a[i] - b[i], 2);
  return Math.round(Math.sqrt(sum) * 1e4) / 1e4;
}
function __kmeansCluster(points, k, maxIter) {
  const pts = Array.isArray(points) ? points.map(p => (Array.isArray(p) ? p.map(Number) : [])) : [];
  const kc = Math.max(1, Math.min(pts.length, Math.trunc(Number(k) || 2)));
  const iters = Math.max(1, Math.min(100, Math.trunc(Number(maxIter) || 20)));
  if (pts.length === 0) return { centroids: [], assignments: [] };
  const dim = pts[0].length;
  let centroids = pts.slice(0, kc).map(p => [...p]);
  const assignments = new Array(pts.length).fill(0);
  for (let iter = 0; iter < iters; iter++) {
    let changed = false;
    for (let i = 0; i < pts.length; i++) {
      let minDist = Infinity;
      let bestC = 0;
      for (let c = 0; c < centroids.length; c++) {
        let dist = 0;
        for (let d = 0; d < dim; d++) dist += Math.pow(pts[i][d] - centroids[c][d], 2);
        if (dist < minDist) { minDist = dist; bestC = c; }
      }
      if (assignments[i] !== bestC) { assignments[i] = bestC; changed = true; }
    }
    if (!changed && iter > 0) break;
    const sums = centroids.map(() => new Array(dim).fill(0));
    const counts = new Array(kc).fill(0);
    for (let i = 0; i < pts.length; i++) {
      const c = assignments[i];
      counts[c]++;
      for (let d = 0; d < dim; d++) sums[c][d] += pts[i][d];
    }
    for (let c = 0; c < kc; c++) {
      if (counts[c] > 0) {
        for (let d = 0; d < dim; d++) centroids[c][d] = sums[c][d] / counts[c];
      }
    }
  }
  return { centroids, assignments };
}
function __cubicBezierPoint(p0, p1, p2, p3, t) {
  const p0s = (Array.isArray(p0) ? p0 : [0, 0]).map(Number);
  const p1s = (Array.isArray(p1) ? p1 : [0, 0]).map(Number);
  const p2s = (Array.isArray(p2) ? p2 : [0, 0]).map(Number);
  const p3s = (Array.isArray(p3) ? p3 : [0, 0]).map(Number);
  const tf = Math.max(0, Math.min(1, Number(t) || 0));
  const mt = 1 - tf;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = tf * tf;
  const t3 = t2 * tf;
  const out = [];
  const dim = Math.max(p0s.length, p1s.length, p2s.length, p3s.length);
  for (let i = 0; i < dim; i++) {
    const v = mt3 * (p0s[i] || 0) + 3 * mt2 * tf * (p1s[i] || 0) + 3 * mt * t2 * (p2s[i] || 0) + t3 * (p3s[i] || 0);
    out.push(Math.round(v * 1e4) / 1e4);
  }
  return out;
}
function __murmur3Hash(text) {
  const s = String(text ?? "");
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}
function __base45Encode(text) {
  const s = String(text ?? "");
  const charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  let out = "";
  for (let i = 0; i < s.length; i += 2) {
    if (i + 1 < s.length) {
      const combined = s.charCodeAt(i) * 256 + s.charCodeAt(i + 1);
      const e1 = combined % 45;
      const e2 = Math.trunc(combined / 45) % 45;
      const e3 = Math.trunc(combined / 2025);
      out += charset[e1] + charset[e2] + charset[e3];
    } else {
      const combined = s.charCodeAt(i);
      const e1 = combined % 45;
      const e2 = Math.trunc(combined / 45);
      out += charset[e1] + charset[e2];
    }
  }
  return out;
}
function __base45Decode(encoded) {
  const s = String(encoded ?? "");
  const charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  const map = {};
  for (let i = 0; i < charset.length; i++) map[charset[i]] = i;
  let out = "";
  for (let i = 0; i < s.length; i += 3) {
    if (i + 2 < s.length) {
      const v = (map[s[i]] ?? 0) + (map[s[i + 1]] ?? 0) * 45 + (map[s[i + 2]] ?? 0) * 2025;
      out += String.fromCharCode(Math.trunc(v / 256)) + String.fromCharCode(v % 256);
    } else if (i + 1 < s.length) {
      const v = (map[s[i]] ?? 0) + (map[s[i + 1]] ?? 0) * 45;
      out += String.fromCharCode(v);
    }
  }
  return out;
}
function __treeFlatten(node, childrenKey) {
  const key = String(childrenKey ?? "children");
  const out = [];
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    const clone = { ...n };
    delete clone[key];
    out.push(clone);
    const children = n[key];
    if (Array.isArray(children)) {
      for (const child of children) walk(child);
    }
  };
  walk(node);
  return out;
}
function __schemaValidate(data, schema) {
  const errors = [];
  const dat = (data && typeof data === "object") ? data : {};
  const sch = (schema && typeof schema === "object") ? schema : {};
  for (const [field, expectedType] of Object.entries(sch)) {
    const val = dat[field];
    const exp = String(expectedType).toLowerCase();
    if (val === undefined || val === null) {
      errors.push('Missing required field "' + field + '".');
      continue;
    }
    const t = typeof val;
    if (exp === "int" || exp === "float" || exp === "num") {
      if (t !== "number") errors.push('Field "' + field + '" expected number, got ' + t + '.');
    } else if (exp === "str" || exp === "string") {
      if (t !== "string") errors.push('Field "' + field + '" expected string, got ' + t + '.');
    } else if (exp === "bool" || exp === "boolean") {
      if (t !== "boolean") errors.push('Field "' + field + '" expected boolean, got ' + t + '.');
    } else if (exp === "list" || exp === "array") {
      if (!Array.isArray(val)) errors.push('Field "' + field + '" expected list, got ' + t + '.');
    } else if (exp === "map" || exp === "object") {
      if (t !== "object" || Array.isArray(val)) errors.push('Field "' + field + '" expected map, got ' + t + '.');
    }
  }
  return { valid: errors.length === 0, errors };
}
function __bloomFilterCreate(expectedItems, falsePositiveRate) {
  const n = Math.max(1, Number(expectedItems) || 100);
  const p = Math.max(1e-4, Math.min(0.5, Number(falsePositiveRate) || 0.01));
  const size = Math.ceil((-n * Math.log(p)) / (Math.log(2) * Math.log(2)));
  const hashes = Math.max(1, Math.round((size / n) * Math.log(2)));
  return { size, hashes, bits: [] };
}
function __solveEulerOde(y0, t0, t1, steps) {
  let y = Number(y0) || 0;
  const start = Number(t0) || 0;
  const end = Number(t1) || 1;
  const st = Math.max(2, Math.trunc(Number(steps) || 10));
  const dt = (end - start) / st;
  const out = [[start, y]];
  let t = start;
  for (let i = 0; i < st; i++) {
    const dydt = -0.5 * y;
    y += dydt * dt;
    t += dt;
    out.push([Math.round(t * 1e3) / 1e3, Math.round(y * 1e4) / 1e4]);
  }
  return out;
}
function __fftMagnitude(signal) {
  const sig = (Array.isArray(signal) ? signal : []).map(Number).filter(x => !Number.isNaN(x));
  if (sig.length === 0) return [];
  const out = [];
  const N = sig.length;
  for (let k = 0; k < Math.min(N, 32); k++) {
    let real = 0, imag = 0;
    for (let n = 0; n < N; n++) {
      const angle = (2 * Math.PI * k * n) / N;
      real += sig[n] * Math.cos(angle);
      imag -= sig[n] * Math.sin(angle);
    }
    out.push(Math.round(Math.sqrt(real * real + imag * imag) * 100) / 100);
  }
  return out;
}
function __matrixAdd(m1, m2) {
  const a = Array.isArray(m1) ? m1.map(row => (Array.isArray(row) ? row.map(Number) : [])) : [];
  const b = Array.isArray(m2) ? m2.map(row => (Array.isArray(row) ? row.map(Number) : [])) : [];
  if (a.length !== b.length || a[0]?.length !== b[0]?.length) throw new Error("matrix_add() requires matrices of identical dimensions.");
  return a.map((row, i) => row.map((val, j) => val + b[i][j]));
}
function __treeMap(node, childrenKey) {
  const key = String(childrenKey ?? "children");
  const walk = (n) => {
    if (!n || typeof n !== "object") return n;
    const clone = { ...n };
    const children = clone[key];
    if (Array.isArray(children)) {
      clone[key] = children.map(c => walk(c));
    }
    return clone;
  };
  return walk(node);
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

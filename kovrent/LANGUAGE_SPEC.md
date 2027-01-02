# Kovrent Language Specification (v4.1.0)

One language for APIs, graphs, state machines, LRU caching, BM25/fuzzy search, relational tables, SSR HTML/CSS/Markdown & Rust-grade safety — compiles to ES2022 JS & WASM.

- **File extension:** `.kvt`
- **CLI command:** `kovrent`
- **Block style:** Curly braces (`{ ... }`)
- **Comments:** `// line comment` and `/* block comment */`
- **Semicolons:** Optional
- **Pipe operator (`|>`):** Enabled
- **Optional type annotations:** Enabled (`: type`, `-> returnType`)
- **String interpolation:** Enabled (`"Hello, {name}"`)

## Keywords

| Keyword | Purpose |
| --- | --- |
| `let` | Variable declaration |
| `fn` | Function definition |
| `class` | Class / type definition |
| `this` | Instance self reference |
| `if` | Conditional branch |
| `elif` | Else-if branch |
| `else` | Fallback branch |
| `for` | Loop over iterable |
| `in` | Iterable connector |
| `while` | Condition loop |
| `return` | Return from function |
| `break` | Exit loop early |
| `continue` | Skip to next iteration |
| `end` | Close block (keyword mode) |
| `print` | Console output keyword |
| `true` | Boolean true literal |
| `false` | Boolean false literal |
| `null` | Empty / null literal |
| `and` | Logical AND |
| `or` | Logical OR |
| `not` | Logical NOT |
| `try` | Start error-handling block |
| `catch` | Handle raised error |
| `finally` | Always-run cleanup block |
| `throw` | Raise an error value |
| `import` | Load another source module |

## Core Grammar (EBNF)

```ebnf
program     = { statement } EOF ;
statement   = var_decl | destruct_decl | fn_decl | class_decl | if_stmt
            | for_stmt | while_stmt | defer_stmt | return_stmt | print_stmt
            | break_stmt | continue_stmt | assign_stmt | expr_stmt ;

var_decl      = "let" IDENT [ ":" type ] "=" expr ;
destruct_decl = "let" ( "[" id_list "]" | "{" id_list "}" ) "=" expr ;
fn_decl       = "fn" IDENT "(" [ params ] ")" [ "->" type ] block ;
if_stmt       = "if" expr block { "elif" expr block } [ "else" block ] ;
for_stmt      = "for" ( IDENT | "[" id_list "]" | "{" id_list "}" ) "in" expr block ;
while_stmt    = "while" expr block ;
defer_stmt    = "defer" ( print_stmt | assign_stmt | expr_stmt ) ;
return_stmt   = "return" [ expr ] ;
print_stmt    = "print" ( "(" args ")" | args ) ;
expr          = pipe ;
pipe          = ternary { "|>" ternary } ;
ternary       = coalesce [ "?" expr ":" ternary ] ;
coalesce      = or_expr { "??" or_expr } ;
range         = add_expr [ ( ".." | "..=" ) add_expr ] ;
optional      = postfix "?." IDENT ;
```

## Standard Library

| Signature | Category | Description |
| --- | --- | --- |
| `print(value, ...)` | Core | Writes one or more formatted values to standard output on a new line. |
| `input(prompt?)` | Core | Pauses the program, displays prompt, and returns the line of text typed by the user. |
| `len(value)` | Collections | Returns the length of a string, list, or number of keys in a map. |
| `range(end) | range(start, end, step?)` | Collections | Generates a list of integers from start (default 0) up to end (exclusive). |
| `type(value)` | Core | Returns the runtime type name: "number", "string", "bool", "list", "map", "fn", or "null". |
| `str(value)` | Core | Converts any value into its readable string representation. |
| `num(value)` | Core | Parses a string or boolean into a number, throwing an error if invalid. |
| `int(value)` | Core | Truncates a number or numeric string toward zero as an integer. |
| `float(value)` | Core | Converts a value into a floating-point number. |
| `assert(condition, message?)` | Core | Halts execution with a clear error message if condition evaluates to false. |
| `time()` | Core | Returns the current high-resolution timestamp in milliseconds. |
| `abs(n)` | Math | Returns the absolute magnitude of a number. |
| `min(a, b, ...) | min(list)` | Math | Returns the smallest number from arguments or a list. |
| `max(a, b, ...) | max(list)` | Math | Returns the largest number from arguments or a list. |
| `round(n, decimals?)` | Math | Rounds a number to the nearest integer or given decimal precision. |
| `floor(n)` | Math | Rounds a number down to the greatest integer less than or equal to n. |
| `ceil(n)` | Math | Rounds a number up to the smallest integer greater than or equal to n. |
| `sqrt(n)` | Math | Computes the square root of a non-negative number. |
| `pow(base, exp)` | Math | Raises base to the power of exp. |
| `sum(list)` | Math | Returns the arithmetic total of all numbers in a list. |
| `upper(text)` | Strings | Converts a string to uppercase. |
| `lower(text)` | Strings | Converts a string to lowercase. |
| `trim(text)` | Strings | Strips leading and trailing whitespace from a string. |
| `split(text, sep)` | Strings | Splits a string into a list of substrings separated by sep. |
| `join(list, sep)` | Strings | Joins list items into a single string separated by sep. |
| `replace(text, target, replacement)` | Strings | Replaces all occurrences of target with replacement inside text. |
| `contains(container, item)` | Collections | Checks whether a string contains a substring, a list contains an item, or a map has a key. |
| `push(list, value)` | Collections | Appends value to the end of list and returns the updated list. |
| `pop(list)` | Collections | Removes and returns the last element from list. |
| `sort(list)` | Collections | Returns a new list sorted in ascending numeric or alphabetical order. |
| `reverse(listOrString)` | Collections | Returns a reversed copy of a list or string. |
| `keys(map)` | Collections | Returns a list of all keys in a map. |
| `values(map)` | Collections | Returns a list of all values in a map. |
| `map(list, fn)` | Collections | Transforms each item in list using function fn and returns a new list. |
| `filter(list, fn)` | Collections | Returns a new list containing only items where fn(item) is true. |
| `clamp(n, min, max)` | Math | Constrains a number so it stays between min and max inclusive. |
| `avg(list)` | Math | Returns the arithmetic mean (average) of a non-empty list of numbers. |
| `sign(n)` | Math | Returns -1 for negative numbers, 1 for positive numbers, or 0 for zero. |
| `random()` | Math | Returns a pseudo-random floating-point number between 0 (inclusive) and 1 (exclusive). |
| `rand_int(min, max)` | Math | Returns a random whole integer between min and max inclusive. |
| `starts_with(text, prefix)` | Strings | Returns true if text begins with prefix. |
| `ends_with(text, suffix)` | Strings | Returns true if text ends with suffix. |
| `pad_left(text, width, fill?)` | Strings | Pads the start of text with fill (default space) until it reaches width characters. |
| `repeat(text, count)` | Strings | Repeats text count times and returns the combined string. |
| `slice(value, start, end?)` | Collections | Returns a shallow copy of a portion of a list or string from start up to end. |
| `index_of(value, item)` | Collections | Returns the first index where item appears in a list or string, or -1 if missing. |
| `count(list, valueOrFn)` | Collections | Counts how many items equal value, or how many satisfy predicate function fn(item). |
| `any(list, fn)` | Collections | Returns true if fn(item) evaluates to true for at least one element in list. |
| `all(list, fn)` | Collections | Returns true only if fn(item) evaluates to true for every element in list. |
| `find(list, fn)` | Collections | Returns the first element in list where fn(item) is true, or null if none match. |
| `reduce(list, fn, initial)` | Collections | Folds list into a single value by calling fn(acc, item, index) from left to right. |
| `unique(list)` | Collections | Returns a new list with duplicate values removed while preserving order. |
| `chunk(list, size)` | Collections | Splits list into evenly sized sub-lists (great for grids and game boards). |
| `json_parse(text)` | System | Parses a valid JSON string into a Kovrent map, list, or primitive value. |
| `json_stringify(value, indent?)` | System | Serializes a Kovrent value into a JSON string (optionally pretty-printed). |
| `read_file(path)` | System | Reads a UTF-8 text file from disk (standalone Node.js CLI). |
| `write_file(path, content)` | System | Writes text content to a file on disk (standalone Node.js CLI). |
| `file_exists(path)` | System | Returns true if a file exists at path (standalone Node.js CLI). |
| `args()` | System | Returns the list of command-line arguments passed after the script filename (CLI). |
| `env(name, fallback?)` | System | Reads an environment variable with an optional fallback value (CLI). |
| `serve(port, handlerFn)` | System | Starts an HTTP server calling handlerFn(req) for every request (standalone CLI). |
| `csv_parse(text)` | Data | Parses CSV text (supporting quoted fields) into a list of row lists. |
| `csv_stringify(rows)` | Data | Formats a list of row lists into valid CSV text with safe quoting. |
| `regex_match(text, pattern, flags?)` | Data | Returns a list of substrings matching regular expression pattern (global by default). |
| `regex_replace(text, pattern, replacement, flags?)` | Data | Replaces matches of regular expression pattern with replacement. |
| `base64_encode(text)` | Data | Encodes a UTF-8 string as Base64. |
| `base64_decode(encoded)` | Data | Decodes a Base64 string back into UTF-8 text. |
| `hash(text)` | Data | Computes a fast deterministic hexadecimal FNV-1a digest of text. |
| `db_open(name)` | Data | Opens a persistent key-value store (localStorage in browser, .kovrent-db/<name>.json in CLI). |
| `db_set(store, key, value)` | Data | Stores any JSON-serializable value under key and persists it immediately. |
| `db_get(store, key, fallback?)` | Data | Reads the stored value for key, or returns fallback (default null) if missing. |
| `db_del(store, key)` | Data | Deletes key from the store and returns true if it existed. |
| `db_keys(store)` | Data | Returns a list of all keys currently saved in store. |
| `db_all(store)` | Data | Returns a map containing all key-value pairs stored in store. |
| `mean(list)` | AI & Stats | Returns the arithmetic mean of a non-empty list of numbers. |
| `median(list)` | AI & Stats | Returns the median value of a non-empty list of numbers. |
| `variance(list)` | AI & Stats | Computes population variance across a non-empty list of numbers. |
| `std_dev(list)` | AI & Stats | Computes population standard deviation across a list of numbers. |
| `dot(vecA, vecB)` | AI & Stats | Computes the dot product of two equal-length numeric vectors. |
| `cosine_sim(vecA, vecB)` | AI & Stats | Computes cosine similarity (-1 to 1) between two numeric embedding vectors. |
| `normalize(list)` | AI & Stats | Min-max scales a list of numbers into the [0, 1] range. |
| `linear_regression(xs, ys)` | AI & Stats | Fits an ordinary least-squares line and returns { slope, intercept, predict }. |
| `http_get(url)` | System | Performs a live HTTP/HTTPS GET request and returns { ok, status, body, json } (CLI). |
| `http_post(url, body, headers?)` | System | Performs a live HTTP/HTTPS POST request returning { ok, status, body, json } (CLI). |
| `parallel_get(urls)` | System | Fetches multiple HTTP/HTTPS URLs concurrently via Promise.all and returns results in order (CLI). |
| `sleep(ms)` | System | Pauses execution for ms milliseconds (up to 60s, standalone Node.js CLI). |
| `expect(actual, expected, message?)` | Core | Asserts deep equality between actual and expected with a clear diff message on failure. |
| `test_case(name, fn)` | Core | Runs an isolated unit test, prints PASS/FAIL with timing, and returns true if it passed. |
| `prop_test(name, generator, fn, runs?)` | Core | Property-based test over generated "int", "nat", "str", or "list_int" inputs with automatic counterexample shrinking. |
| `with_mock(mocks, fn)` | Core | Runs fn() inside an isolated capability sandbox overriding db, net, time, rand, or io effects without touching real state. |
| `date_iso(ms?)` | System | Formats a millisecond timestamp (or current time() when omitted) as an ISO-8601 date string. |
| `uuid()` | System | Generates a unique RFC-4122-style v4 identifier string (deterministic under with_mock or replay). |
| `zip(listA, listB)` | Collections | Pairs elements from two lists into [a, b] tuples up to the shorter list length. |
| `flatten(list)` | Collections | Flattens one level of nested lists into a single flat list. |
| `group_by(list, keyFn)` | Collections | Groups items from list into a map keyed by str(keyFn(item)). |
| `sort_by(list, keyFn)` | Collections | Returns a new list sorted stably in ascending order by keyFn(item). |
| `sha256(text)` | Data | Computes a FIPS 180-4 cryptographic SHA-256 hex digest (identical in browser and CLI). |
| `hmac_sha256(key, text)` | Data | Computes an RFC 2104 HMAC-SHA256 hex signature (great for webhooks and API auth). |
| `cpu_count()` | System | Returns the number of logical CPU cores available for parallel_map() worker threads. |
| `parallel_map(list, fn)` | System | Maps fn(item) across list using real multi-core Node.js worker_threads in the CLI (and deterministic fallback in browser). |
| `use_npm(packageOrNodeBuiltin)` | System | Loads any Node.js built-in (e.g. "node:path") or installed npm package inside the standalone CLI. |
| `entries(map)` | Collections | Returns a list of [key, value] pairs for every entry in map. |
| `from_entries(pairs)` | Collections | Constructs a new map from a list of [key, value] pairs. |
| `deep_merge(baseMap, overrideMap)` | Collections | Recursively merges two maps into a new map without mutating either input. |
| `pad_start(text, width, fill?)` | Strings | Pads the start of text with fill (default space) until it reaches width characters. |
| `pad_end(text, width, fill?)` | Strings | Pads the end of text with fill (default space) until it reaches width characters. |
| `retry(attempts, fn)` | Core | Calls fn(attemptIndex) up to attempts times until it succeeds without throwing, or rethrows the last error. |
| `router()` | System | Creates a lightweight HTTP route table compatible with route(), use(), group(), dispatch(), and serve(port, app). |
| `route(app, method, pattern, handlerFn)` | System | Registers a method + URL pattern (supports :params and * wildcards) on an HTTP router or route group. |
| `use(app, middlewareFn)` | System | Attaches onion middleware fn(req, next) to a router or scoped route group to intercept requests, short-circuit, or inject headers. |
| `group(app, prefix, setupFn?)` | System | Creates a URL-prefixed sub-router group and optionally invokes setupFn(subRouter) for modular API versioning. |
| `dispatch(app, reqOrMethod, path?)` | System | Dispatches a request map, path string, or (method, path) pair through middleware and routes in-memory. |
| `json_response(status, data, headers?)` | System | Builds an HTTP response map with Content-Type: application/json and serialized JSON body. |
| `text_response(status, text, headers?)` | System | Builds an HTTP response map with Content-Type: text/plain and plain text body. |
| `html_response(status, html, headers?)` | System | Builds an HTTP response map with Content-Type: text/html for HTML pages or fragments. |
| `validate(data, schema)` | Data | Validates request maps against field rules (required, type, min, max, min_len, max_len, contains, pattern, enum), returning { ok, errors, data }. |
| `url_encode(text)` | Strings | Percent-encodes a string safely for URL path segments or query values. |
| `url_decode(text)` | Strings | Decodes a percent-encoded URL string (including + spaces). |
| `query_parse(queryString)` | Data | Parses a URL query string (with or without leading "?") into a key-value map. |
| `query_stringify(map)` | Data | Serializes a key-value map into a URL-encoded query string. |
| `parse_args(argvOrDefaults?, defaults?)` | System | Parses CLI flags (--port=8080, --verbose, --no-cache) and positional subcommands into { command, args, flags }. |
| `jwt_sign(payload, secret, ttlSecs?)` | Data | Signs a standard HS256 JSON Web Token using HMAC-SHA256 with optional expiration in seconds. |
| `jwt_verify(token, secret)` | Data | Verifies an HS256 JWT signature and expiration; returns decoded claims or null if invalid/expired. |
| `hmac_verify(secret, payload, signatureHex)` | Data | Constant-time HMAC-SHA256 hex digest verification for incoming webhook signatures. |
| `ok(value)` | Core | Wraps a successful value in a tagged Result { __tag: "Ok", ok: true, value } for explicit error handling and match arms. |
| `err(error)` | Core | Wraps a failure message or payload in a tagged Result { __tag: "Err", ok: false, error }. |
| `some(value)` | Core | Wraps a present value in a tagged Option { __tag: "Some", some: true, value }. |
| `none()` | Core | Returns the empty Option { __tag: "None", some: false, value: null }. |
| `is_ok(resultOrOption)` | Core | Returns true if the value is an Ok Result or Some Option. |
| `is_err(resultOrOption)` | Core | Returns true if the value is an Err Result or None Option. |
| `unwrap_or(resultOrOption, fallback)` | Core | Returns the inner value for Ok/Some, or fallback for Err/None without throwing. |
| `result_unwrap(resultOrOption)` | Core | Extracts the inner value of Ok/Some, or throws a clear contextual error on Err/None. |
| `result_map(resultOrOption, fn)` | Core | Transforms the inner value of Ok/Some using fn(val), leaving Err/None untouched. |
| `try_call(fn)` | Core | Executes fn() safely, returning ok(value) on success or err(message) if it throws. |
| `rate_limiter(maxReqs, windowMs)` | System | Creates a sliding-window rate limiter state object for API protection and worker throttling. |
| `allow_request(limiter, key, nowMs?)` | System | Checks and records a request against a limiter, returning { allowed, remaining, reset_ms }. |
| `event_bus()` | System | Creates an in-memory publish/subscribe event bus for decoupled services and pipelines. |
| `on_event(bus, topic, handlerFn)` | System | Subscribes handlerFn(payload) to topic on an event bus and returns the bus. |
| `emit_event(bus, topic, payload?)` | System | Publishes payload to all handlers registered on topic and returns a list of handler results. |
| `percentile(list, p)` | AI & Stats | Computes the linear-interpolated p-th percentile (0–100) for latency metrics and analytics (e.g. p50, p95, p99). |
| `freq(list)` | Collections | Counts occurrences of each item in list and returns a frequency map (like Python Counter). |
| `take(listOrString, count)` | Collections | Returns the first count items of a list or characters of a string. |
| `drop(listOrString, count)` | Collections | Skips the first count items of a list or characters of a string and returns the rest. |
| `escape_html(text)` | Strings | Escapes &, <, >, ", and ' characters for XSS-safe HTML template rendering. |
| `template(str, vars)` | Strings | Renders {{key}} and dotted {{user.name}} placeholders using values from a map. |
| `path_join(part, ...)` | System | Joins and normalizes POSIX/URL path segments without requiring node:path. |
| `semver_compare(a, b)` | Strings | Compares two semantic version strings (e.g. "v3.5.0", "3.6.0"), returning -1, 0, or 1. |
| `duration_ms(spec)` | Data | Parses human duration strings ("250ms", "5s", "2m", "1h", "2d") into milliseconds. |
| `bytes_format(numBytes)` | Strings | Formats raw byte counts into readable units ("B", "KB", "MB", "GB", "TB"). |
| `glob_match(pattern, text)` | Strings | Matches shell-style glob patterns supporting *, ?, and ** across paths. |
| `freeze(value)` | Data | Recursively freezes lists and maps so nested state becomes deeply immutable. |
| `is_frozen(value)` | Data | Returns true if a value is primitive or has been frozen against mutation. |
| `clone(value)` | Data | Creates a deep structural copy of nested lists, maps, and Result/Option values. |
| `deep_equal(a, b)` | Data | Checks deep structural equality across nested lists, maps, primitives, and tagged values. |
| `dbg(valueOrLabel, value?)` | System | Logs "[dbg] value" (or "[dbg] label = value") and returns the value unchanged. Tracked as an io effect. |
| `tap(value, fn)` | Data | Calls fn(value) for side-effect inspection or logging and returns value unchanged. |
| `result_and_then(res, fn)` | Safety | Calls fn(value) if res is Ok/Some; passes Err/None through unchanged for railway error handling. |
| `result_or_else(res, fn)` | Safety | Calls fn(error) if res is Err or fn(null) if None; passes Ok/Some through unchanged. |
| `option_from(value)` | Safety | Converts null/undefined into none() and any other value into some(value). |
| `pipe_result(initial, fns)` | Safety | Runs a railway-oriented pipeline of functions, short-circuiting on the first Err or None. |
| `table_create(name, columns)` | Data | Creates an embedded relational table supporting inserts, filtering, ordering, updates, deletes, and joins. |
| `table_insert(table, row)` | Data | Inserts a row into a table with automatic incrementing id and returns a cloned copy. |
| `table_select(table, opts?)` | Data | Queries rows with optional where (map or predicate fn), order_by, desc, offset, limit, and columns projection. |
| `table_update(table, where, patch)` | Data | Updates every row matching where (map or predicate fn) with patch fields and returns the count updated. |
| `table_delete(table, where)` | Data | Deletes every row matching where (map or predicate fn) and returns the count removed. |
| `table_join(leftTbl, rightTbl, leftKey, rightKey?, kind?)` | Data | Performs an inner or left join across two tables, prefixing colliding right-side column names. |
| `html_el(tag, attrs?, children?)` | Strings | Builds an XSS-safe HTML element node with escaped attributes and void-tag handling. |
| `html_raw(html)` | Strings | Marks trusted HTML markup so html_el() and html_doc() embed it without double-escaping. |
| `html_doc(title, body, opts?)` | Strings | Renders a full HTML5 document with meta viewport, optional description, inline css, script, and lang. |
| `markdown_to_html(md)` | Strings | Converts Markdown headings, bold/italic, inline/fenced code, safe links, and lists into HTML. |
| `css_rule(selector, props)` | Strings | Serializes a CSS selector and property map into a clean stylesheet rule block. |
| `csv_stringify(rows, headers?)` | Data | Serializes a list of maps or lists into RFC-4180 CSV text with automatic quoting. |
| `chunk(list, size)` | Collections | Splits a list into contiguous sublists of at most size items. |
| `pivot_sum(rows, groupKey, valueKey)` | AI & Stats | Groups a list of maps by groupKey and sums numeric valueKey values per group. |
| `pluck(rows, key)` | Collections | Extracts a single property value from every map in a list. |
| `flatten_deep(list)` | Collections | Recursively flattens arbitrarily nested lists into a single flat list. |
| `slugify(text)` | Strings | Converts arbitrary text into a lowercase URL-safe hyphenated slug. |
| `cron_parse(expr)` | System | Parses a 5-field cron expression (min hour dom month dow) into expanded UTC value lists. |
| `cron_matches(expr, isoOrMs)` | System | Returns true if the given UTC ISO string or epoch timestamp matches the 5-field cron schedule. |
| `diff_lines(oldText, newText)` | System | Computes an LCS line-by-line diff returning same/add/del entries with 1-based line numbers. |
| `graph_new(directed?)` | Data | Creates a weighted directed (default) or undirected graph structure. |
| `graph_add_edge(graph, from, to, weight?)` | Data | Adds nodes and a weighted edge (default weight 1) to the graph and returns it. |
| `graph_bfs(graph, start)` | Data | Returns reachable node names from start in breadth-first traversal order. |
| `graph_shortest_path(graph, start, goal)` | Data | Computes the Dijkstra shortest path returning { found, distance, path }. |
| `graph_topo_sort(graph)` | Data | Computes a topological ordering using Kahn algorithm, returning Ok(order) or Err on cycles. |
| `fsm_create(initial, transitions)` | Safety | Creates a finite state machine with an initial state, transition map, and state history. |
| `fsm_can(fsm, event)` | Safety | Returns true if the event has a valid transition from the current FSM state. |
| `fsm_send(fsm, event)` | Safety | Applies an FSM event transition and returns Ok(nextState) or Err if invalid. |
| `cache_create(capacity)` | System | Creates a bounded in-memory LRU cache that evicts least-recently-used keys. |
| `cache_set(cache, key, value)` | System | Stores or updates a key in the LRU cache, promoting it and evicting the oldest entry if full. |
| `cache_get(cache, key)` | System | Retrieves a key from the LRU cache, marking it recently used, or returns null on miss. |
| `levenshtein(a, b)` | Strings | Computes the exact Levenshtein edit distance between two strings. |
| `fuzzy_search(items, query, key?)` | AI & Stats | Ranks strings or maps (by optional key) using exact, prefix, substring, subsequence, and edit similarity. |
| `tokenize_words(text)` | Strings | Splits text into normalized lowercase ASCII alphanumeric word tokens. |
| `bm25_search(docs, query, limit?)` | AI & Stats | Ranks text documents using Okapi BM25 relevance scoring, returning { index, score, doc }. |
| `mat_mul(a, b)` | Math | Multiplies two compatible 2D numeric matrices and returns the resulting matrix. |
| `mat_transpose(matrix)` | Math | Transposes rows and columns of a 2D list matrix. |
| `rle_encode(text)` | Strings | Compresses text losslessly using unambiguous count:char run-length encoding. |
| `rle_decode(encoded)` | Strings | Decompresses a string produced by rle_encode() back to the exact original text. |
| `histogram(nums, bins?)` | AI & Stats | Groups numeric values into equal-width histogram buckets returning { min, max, count }. |
| `color_rgb(r, g, b)` | Strings | Converts RGB color component values into a hexadecimal color string (#rrggbb). |
| `color_hex(hex)` | Strings | Parses a hex color string (#rrggbb or #rgb) into an RGB map { r, g, b }. |
| `matrix_det(matrix)` | Math | Computes the determinant of a 2x2 or 3x3 numeric matrix. |
| `matrix_inv(matrix)` | Math | Computes the matrix inverse of a 2x2 or 3x3 numeric matrix. |
| `t_test(sample1, sample2)` | AI & Stats | Performs Student's t-test comparing two numeric samples, returning { tStat, pValueApprox }. |
| `anova(groups)` | AI & Stats | Performs One-Way ANOVA across multiple numeric groups, returning { fStat, pValueApprox }. |
| `cron_next(cronExpr, fromEpochMs?)` | System | Calculates the next execution timestamp (epoch ms) matching a 5-field cron expression. |
| `vector_dist(v1, v2, metric?)` | Math | Computes Euclidean or cosine distance between two numeric vectors. |
| `kmeans(points, k, maxIter?)` | AI & Stats | Performs k-means clustering on a list of numeric points, returning { centroids, assignments }. |
| `bezier_point(p0, p1, p2, p3, t)` | Math | Interpolates a point along a cubic Bézier curve at parameter t (0.0 to 1.0). |
| `hash_murmur3(text)` | Data | Computes a fast 32-bit Murmur3 non-cryptographic hash for strings. |
| `base45_encode(text)` | Strings | Encodes text using Base45 (QR code compatible byte encoding). |
| `base45_decode(encoded)` | Strings | Decodes a Base45 encoded string back to plaintext. |
| `tree_flatten(node, childrenKey?)` | Collections | Flattens a hierarchical tree structure into a single flat list of nodes. |
| `schema_validate(data, schema)` | System | Validates a map against a primitive type schema definition, returning { valid, errors }. |
| `bloom_create(expectedItems, falsePositiveRate?)` | Collections | Initializes a probabilistic Bloom filter structure. |
| `solve_euler(y0, t0, t1, steps)` | Math | Solves a simple ordinary differential equation using Euler numerical integration. |
| `fft_mag(signal)` | AI & Stats | Computes approximate Fast Fourier Transform frequency magnitude spectrum. |
| `matrix_add(m1, m2)` | Math | Adds two matrices componentwise of identical dimensions. |
| `tree_map(node, childrenKey?)` | Collections | Recursively walks and transforms hierarchical tree structures. |

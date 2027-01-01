# Kestrel Language Specification (v3.4.0)

A Go-inspired language for Backend APIs, Concurrent Workers & Zero-Config CLIs — compiles to ES2022 JS and WebAssembly.

- **File extension:** `.kst`
- **CLI command:** `kestrel`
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
statement   = var_decl | fn_decl | class_decl | if_stmt | for_stmt
            | while_stmt | return_stmt | print_stmt | break_stmt
            | continue_stmt | assign_stmt | expr_stmt ;

var_decl    = "let" IDENT [ ":" type ] "=" expr ;
fn_decl     = "fn" IDENT "(" [ params ] ")" [ "->" type ] block ;
if_stmt     = "if" expr block { "elif" expr block } [ "else" block ] ;
for_stmt    = "for" IDENT "in" expr block ;
while_stmt  = "while" expr block ;
return_stmt = "return" [ expr ] ;
print_stmt  = "print" ( "(" args ")" | args ) ;
expr        = pipe ;
pipe        = ternary { "|>" ternary } ;
ternary     = coalesce [ "?" expr ":" ternary ] ;
coalesce    = or_expr { "??" or_expr } ;
range       = add_expr [ ( ".." | "..=" ) add_expr ] ;
optional    = postfix "?." IDENT ;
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
| `json_parse(text)` | System | Parses a valid JSON string into a Kestrel map, list, or primitive value. |
| `json_stringify(value, indent?)` | System | Serializes a Kestrel value into a JSON string (optionally pretty-printed). |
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
| `db_open(name)` | Data | Opens a persistent key-value store (localStorage in browser, .kestrel-db/<name>.json in CLI). |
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
| `router()` | System | Creates a lightweight HTTP route table compatible with route(), dispatch(), and serve(port, app). |
| `route(app, method, pattern, handlerFn)` | System | Registers a method + URL pattern (supports :params and * wildcards) on an HTTP router. |
| `dispatch(app, reqOrMethod, path?)` | System | Dispatches a request map, path string, or (method, path) pair through an HTTP router in-memory (great for serverless handlers and unit tests). |
| `json_response(status, data, headers?)` | System | Builds an HTTP response map with Content-Type: application/json and serialized JSON body. |
| `parse_args(argvOrDefaults?, defaults?)` | System | Parses CLI flags (--port=8080, --verbose, --no-cache) and positional subcommands into { command, args, flags }. |
| `jwt_sign(payload, secret, ttlSecs?)` | Data | Signs a standard HS256 JSON Web Token using HMAC-SHA256 with optional expiration in seconds. |
| `jwt_verify(token, secret)` | Data | Verifies an HS256 JWT signature and expiration; returns decoded claims or null if invalid/expired. |
| `hmac_verify(secret, payload, signatureHex)` | Data | Constant-time HMAC-SHA256 hex digest verification for incoming webhook signatures. |

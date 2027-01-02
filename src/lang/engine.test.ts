import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { execFileSync, spawn } from 'node:child_process';
import { execute, formatCode } from './engine';
import {
  DEFAULT_LANGUAGE,
  EXAMPLE_PROGRAMS,
  LANGUAGE_PRESETS,
  buildHelloExample,
  validateKeywords,
} from './presets';
import { buildPackageFiles, buildStandaloneCLI, buildVsCodeVsixBytes, buildWasmCompilerModule, createVsixBytes, createZipBytes } from './exporter';
import { compileToWasm } from './wasm';
import { STDLIB_ENTRIES } from './stdlib';
import type { PositioningState } from './types';

const TEST_POS: PositioningState = {
  niche: 'Developer Automation',
  audience: 'Builders who want clear syntax',
  differentiator: 'Zero-dependency CLI with readable JS output.',
  pitch: 'A clean coding language for everyday software.',
};

test('all presets execute all runnable example programs cleanly', () => {
  for (const preset of LANGUAGE_PRESETS) {
    for (const ex of EXAMPLE_PROGRAMS) {
      if (ex.id === 'error-demo') continue;
      const code = ex.build(preset);
      const { result } = execute(code, preset);
      assert.equal(
        result.ok,
        true,
        `Preset "${preset.name}" failed example "${ex.id}": ${result.error?.message} (line ${result.error?.line}: ${result.error?.sourceLine})`
      );
      assert.ok(result.output.length > 0, `Preset "${preset.name}" example "${ex.id}" produced no output`);
      // Verify generated JS parses cleanly with Node's Function constructor
      assert.doesNotThrow(
        () => new Function(result.jsCode),
        `Generated JS syntax error for ${preset.name}/${ex.id}:\n${result.jsCode}`
      );
    }
  }
});

test('v4.1 advanced color, matrix, stats, cron, vectors, and 220 built-ins maintain parity', () => {
  assert.ok(STDLIB_ENTRIES.length >= 220, `Expected >= 220 stdlib entries, got ${STDLIB_ENTRIES.length}`);

  const src = `
print(color_rgb(255, 128, 0))
print(json_stringify(color_hex("#ff8000")))
print(matrix_det([[4, 7], [2, 6]]))
print(json_stringify(matrix_inv([[4, 7], [2, 6]])[0]))
print(t_test([10, 12, 14, 15], [18, 20, 22, 25]).tStat)
print(anova([[10, 12], [14, 15], [18, 20]]).fStat)
print(vector_dist([1, 2, 3], [4, 5, 6], "cosine"))
print(base45_encode("KOVRENT"))
print(base45_decode("JN93-ACY8*1"))
print(hash_murmur3("kovrent_v41"))
print(schema_validate({ "name": "Ada", "age": 36 }, { "name": "string", "age": "int" }).valid)
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message ?? 'engine failed');
  assert.equal(eng.output[0], '#ff8000');
  assert.equal(eng.output[1], '{"r":255,"g":128,"b":0}');
  assert.equal(eng.output[2], '10');
  assert.equal(eng.output[3], '[0.6,-0.7]');
  assert.equal(eng.output[4], '-4.5707');
  assert.equal(eng.output[5], '21.4444');
  assert.equal(eng.output[6], '0.0254');
  assert.equal(eng.output[7], 'JN93-ACY8*1');
  assert.equal(eng.output[8], 'KOVRENT');
  assert.equal(eng.output[9], '1650062591');
  assert.equal(eng.output[10], 'true');
});


test('fibonacci example computes expected sequence and sum', () => {
  const fibEx = EXAMPLE_PROGRAMS.find((e) => e.id === 'fibonacci')!;
  const { result } = execute(fibEx.build(DEFAULT_LANGUAGE), DEFAULT_LANGUAGE);
  assert.equal(result.ok, true);
  assert.equal(result.output[0], 'First 10 numbers: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34');
  assert.equal(result.output[1], 'Total sum: 88');
});

test('pipeline example computes sum of squared evens correctly', () => {
  const pipeEx = EXAMPLE_PROGRAMS.find((e) => e.id === 'pipeline')!;
  const { result } = execute(pipeEx.build(DEFAULT_LANGUAGE), DEFAULT_LANGUAGE);
  assert.equal(result.ok, true);
  assert.equal(result.output[0], 'Sum of squared evens: 120');
});

test('custom keyword renaming works end-to-end', () => {
  const custom = {
    ...DEFAULT_LANGUAGE,
    name: 'Spark',
    keywords: {
      ...DEFAULT_LANGUAGE.keywords,
      let: 'hold',
      fn: 'make',
      print: 'shout',
      return: 'send',
      if: 'when',
    },
  };
  const src = `
hold x = 10
make double(n) {
  send n * 2
}
when x == 10 {
  shout(double(x))
}
`;
  const { result } = execute(src, custom);
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.output, ['20']);
});

test('error diagnostics report accurate line numbers and helpful hints', () => {
  const errEx = EXAMPLE_PROGRAMS.find((e) => e.id === 'error-demo')!;
  const { result } = execute(errEx.build(DEFAULT_LANGUAGE), DEFAULT_LANGUAGE);
  assert.equal(result.ok, false);
  assert.ok(result.error);
  assert.equal(result.error!.phase, 'runtime');
  assert.equal(result.error!.line, 3);
  assert.match(result.error!.message, /unknown_bonus/);
  assert.ok(result.error!.hint.length > 5);
});

test('infinite loop guard stops runaway execution cleanly', () => {
  const src = `
let i = 0
while true {
  i = i + 1
}
`;
  const { result } = execute(src, DEFAULT_LANGUAGE);
  assert.equal(result.ok, false);
  assert.match(result.error?.message ?? '', /stopped after/i);
});

test('REPL environment retains variables and functions across runs', () => {
  const first = execute('let count = 5\nfn add(n) { return n + count }', DEFAULT_LANGUAGE);
  assert.equal(first.result.ok, true);
  const second = execute('add(7)', DEFAULT_LANGUAGE, first.env);
  assert.equal(second.result.ok, true);
  assert.equal(second.result.lastValue, '12');
});

test('keyword validation flags duplicates and invalid identifiers', () => {
  const dup = { ...DEFAULT_LANGUAGE.keywords, let: 'fn' };
  const issues = validateKeywords(dup);
  assert.ok(issues.some((i) => i.key === 'fn' || i.key === 'let'));

  const bad = { ...DEFAULT_LANGUAGE.keywords, print: '123bad' };
  const badIssues = validateKeywords(bad);
  assert.ok(badIssues.some((i) => i.key === 'print'));
});

test('formatter indents brace-style code cleanly', () => {
  const messy = 'fn test() {\nlet x = 1\nif x == 1 {\nprint(x)\n}\n}';
  const formatted = formatCode(messy, DEFAULT_LANGUAGE);
  assert.equal(formatted, 'fn test() {\n  let x = 1\n  if x == 1 {\n    print(x)\n  }\n}');
});

test('standalone exported CLI actually executes programs under Node for every preset', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'foundry-cli-test-'));
  try {
    for (const preset of LANGUAGE_PRESETS) {
      const cliCode = buildStandaloneCLI(preset);
      const cliPath = path.join(tmpDir, `${preset.cliCommand}.mjs`);
      const progPath = path.join(tmpDir, `hello.${preset.extension}`);
      fs.writeFileSync(cliPath, cliCode, 'utf8');
      fs.writeFileSync(progPath, buildHelloExample(preset), 'utf8');
      const stdout = execFileSync(process.execPath, [cliPath, progPath], { encoding: 'utf8' });
      assert.match(stdout, new RegExp(`Hello, Builder! Welcome to ${preset.name}`));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('arrow functions and standalone CLI compile/class execution work cleanly', () => {
  const src = `
fn add(a, b) => a + b
let doubled = map([1, 2, 3], fn(x) => x * 2)
print(add(10, 5), join(doubled, ","))
`;
  const { result } = execute(src, DEFAULT_LANGUAGE);
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.output, ['15 2,4,6']);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-arrow-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'arrow.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    const out = execFileSync(process.execPath, [cliPath, progPath], { encoding: 'utf8' });
    assert.match(out, /15 2,4,6/);
    const compiled = execFileSync(process.execPath, [cliPath, '--compile', progPath], { encoding: 'utf8' });
    assert.doesNotThrow(() => new Function(compiled));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('ZIP archive builder emits valid PK zip header and end record', () => {
  const files = buildPackageFiles(DEFAULT_LANGUAGE, TEST_POS);
  const bytes = createZipBytes(files);
  assert.ok(bytes.length > 500);
  // PK\x03\x04 local file header signature
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
  // End of central directory signature at len - 22
  const eocdOffset = bytes.length - 22;
  assert.equal(bytes[eocdOffset], 0x50);
  assert.equal(bytes[eocdOffset + 1], 0x4b);
  assert.equal(bytes[eocdOffset + 2], 0x05);
  assert.equal(bytes[eocdOffset + 3], 0x06);
});

test('VSIX packager wraps VS Code extension and arbitrary code files into valid OPC archive', () => {
  const readEntries = (buf: Uint8Array) => {
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const dec = new TextDecoder();
    const out = new Map<string, Uint8Array>();
    let offset = 0;
    while (offset < buf.length && view.getUint32(offset, true) === 0x04034b50) {
      const nameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const size = view.getUint32(offset + 18, true);
      const name = dec.decode(buf.subarray(offset + 30, offset + 30 + nameLen));
      out.set(name, buf.subarray(offset + 30 + nameLen + extraLen, offset + 30 + nameLen + extraLen + size));
      offset += 30 + nameLen + extraLen + size;
    }
    return out;
  };

  const vsix = buildVsCodeVsixBytes(DEFAULT_LANGUAGE, 'my-pub');
  assert.equal(vsix[0], 0x50);
  assert.equal(vsix[1], 0x4b);
  const map = readEntries(vsix);
  const dec = new TextDecoder();
  for (const req of [
    '[Content_Types].xml',
    'extension.vsixmanifest',
    'extension/package.json',
    'extension/extension.js',
    'extension/README.md',
    'extension/CHANGELOG.md',
    'extension/LICENSE',
    'extension/icon.png',
    'extension/bin/kovrent.mjs',
  ]) {
    assert.ok(map.has(req), `Missing VSIX entry: ${req}`);
  }
  const ctXml = dec.decode(map.get('[Content_Types].xml')!);
  assert.ok(!ctXml.includes('Extension=".'), 'OPC Content_Types.xml must not use leading dots in Extension');
  assert.ok(ctXml.includes('PartName="/extension/LICENSE"'));

  const manifestXml = dec.decode(map.get('extension.vsixmanifest')!);
  assert.ok(manifestXml.includes('Publisher="my-pub"'));
  assert.ok(manifestXml.includes('Microsoft.VisualStudio.Services.Icons.Default'));
  assert.ok(manifestXml.includes('Microsoft.VisualStudio.Services.Content.License'));
  assert.ok(manifestXml.includes('Microsoft.VisualStudio.Services.Content.Changelog'));

  const pkg = JSON.parse(dec.decode(map.get('extension/package.json')!));
  assert.equal(pkg.publisher, 'my-pub');
  assert.equal(pkg.icon, 'icon.png');

  const png = map.get('extension/icon.png')!;
  assert.deepEqual(Array.from(png.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);

  const custom = createVsixBytes(
    [{ path: 'snippets/demo.kvt', content: 'print("hi")' }, { path: 'helper.ts', content: 'export const x = 1;' }],
    { id: 'demo-pack', publisher: 'tester', version: '0.1.0' }
  );
  const customMap = readEntries(custom);
  assert.ok(customMap.has('[Content_Types].xml'));
  assert.ok(customMap.has('extension.vsixmanifest'));
  assert.ok(customMap.has('extension/package.json'));
  assert.ok(customMap.has('extension/snippets/demo.kvt'));
  assert.ok(customMap.has('extension/helper.ts'));
});

test('expanded standard library functions work identically in browser engine and standalone CLI', () => {
  const src = `
print(clamp(14, 0, 10), clamp(-5, 0, 10), avg([10, 20, 30, 40]), sign(-42), sign(0), sign(9))
print(starts_with("kovrent.kvt", "kovrent"), ends_with("game.kvt", ".kvt"), pad_left("7", 3, "0"), repeat("-", 4))
print(join(slice([10, 20, 30, 40, 50], 1, 4), ","), index_of(["X", "O", "X"], "O"))
print(count(["X", " ", "O", "X"], "X"), count([1, 2, 3, 4], fn(n) => n % 2 == 0))
print(any([1, 3, 4], fn(n) => n % 2 == 0), all([2, 4, 6], fn(n) => n % 2 == 0), find([3, 8, 12], fn(n) => n > 10))
print(reduce([1, 2, 3, 4], fn(acc, n) => acc + n, 0), join(unique([1, 2, 2, 3, 1]), ","))
print(len(chunk([1, 2, 3, 4, 5, 6, 7, 8, 9], 3)))
let r = rand_int(1, 6)
assert(r >= 1 and r <= 6, "rand_int out of bounds")
let f = random()
assert(f >= 0 and f < 1, "random out of bounds")
`;
  const expected = [
    '10 0 25 -1 0 1',
    'true true 007 ----',
    '20,30,40 1',
    '2 2',
    'true true 12',
    '10 1,2,3',
    '3',
  ];

  const { result } = execute(src, DEFAULT_LANGUAGE);
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.output, expected);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-stdlib-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'stdlib_test.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    const out = execFileSync(process.execPath, [cliPath, progPath], { encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(out, expected);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('interactive input() pauses cleanly and Tic-Tac-Toe plays turn-by-turn in engine and CLI', () => {
  const tttEx = EXAMPLE_PROGRAMS.find((e) => e.id === 'tic_tac_toe')!;
  const code = tttEx.build(DEFAULT_LANGUAGE);

  // 1) Initial run prints numbered board and waits for user move instead of ending immediately
  const initial = execute(code, DEFAULT_LANGUAGE, undefined, undefined, { inputs: [] }).result;
  assert.equal(initial.ok, true, initial.error?.message);
  assert.equal(initial.waitingForInput, 'Your move (1-9, or q to quit): ');
  assert.ok(initial.output.some((l) => l.includes('=== Tic-Tac-Toe ===')));
  assert.ok(initial.output.some((l) => l.includes('1 | 2 | 3')));

  // 2) Full interactive game with invalid input, occupied square, win, and exit on "n"
  const full = execute(code, DEFAULT_LANGUAGE, undefined, undefined, {
    inputs: ['1', 'abc', '99', '1', '9', '7', '8', 'n'],
  }).result;
  assert.equal(full.ok, true, full.error?.message);
  assert.equal(full.waitingForInput, null);
  assert.ok(full.output.some((l) => l.includes('Invalid input')));
  assert.ok(full.output.some((l) => l.includes('whole number from 1 to 9')));
  assert.ok(full.output.some((l) => l.includes('already taken')));
  assert.ok(full.output.some((l) => l.includes('You win!')));
  assert.ok(full.output.some((l) => l.includes('Thanks for playing!')));

  // 3) Quitting mid-game with "q" exits cleanly
  const quitRes = execute(code, DEFAULT_LANGUAGE, undefined, undefined, { inputs: ['q'] }).result;
  assert.equal(quitRes.ok, true, quitRes.error?.message);
  assert.equal(quitRes.waitingForInput, null);
  assert.ok(quitRes.output.some((l) => l.includes('Game ended.')));
  assert.ok(quitRes.output.some((l) => l.includes('Thanks for playing!')));

  // 4) Standalone Node CLI handles piped interactive stdin identically
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-ttt-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'tic_tac_toe.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, code, 'utf8');
    const out = execFileSync(process.execPath, [cliPath, progPath], {
      encoding: 'utf8',
      input: '1\nabc\n99\n1\n9\n7\n8\nn\n',
    });
    assert.match(out, /Invalid input/);
    assert.match(out, /whole number from 1 to 9/);
    assert.match(out, /already taken/);
    assert.match(out, /You win!/);
    assert.match(out, /Thanks for playing!/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('try/catch/finally/throw and runtime type checking work in browser engine and CLI', () => {
  const src = `
fn safe_div(a: int, b: int) -> int {
  if b == 0 {
    throw "zero division"
  }
  return int(a / b)
}
try {
  print(safe_div(10, 2))
  print(safe_div(10, 0))
} catch err {
  print("caught:", err)
} finally {
  print("done")
}
try {
  let x: int = "not_an_int"
} catch err {
  print("type_caught:", contains(err, "Type error"))
}
let obj = json_parse(json_stringify({ "ok": true, "v": 1 }))
print(obj["ok"], obj["v"])
`;
  const expected = ['5', 'caught: zero division', 'done', 'type_caught: true', 'true 1'];
  const { result } = execute(src, DEFAULT_LANGUAGE);
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.output, expected);
  assert.doesNotThrow(() => new Function(result.jsCode));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v1-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'v1.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    const checkOut = execFileSync(process.execPath, [cliPath, '--check', progPath], { encoding: 'utf8' });
    assert.match(checkOut, /OK:/);
    const out = execFileSync(process.execPath, [cliPath, progPath], { encoding: 'utf8' }).trim().split('\n');
    assert.deepEqual(out, expected);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('multi-file module imports and CLI file I/O work cleanly', () => {
  const modCode = 'fn square(n: int) -> int { return n * n }';
  const mainCode = 'import "./math_utils.kvt"\nprint(square(9))';

  const browserRes = execute(mainCode, DEFAULT_LANGUAGE, undefined, { 'math_utils.kvt': modCode }).result;
  assert.equal(browserRes.ok, true, browserRes.error?.message);
  assert.deepEqual(browserRes.output, ['81']);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-mod-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const modPath = path.join(tmpDir, 'math_utils.kvt');
    const mainPath = path.join(tmpDir, 'main.kvt');
    const outTxt = path.join(tmpDir, 'saved.txt');
    const fileProg = `
import "./math_utils.kvt"
let val = str(square(9))
write_file(${JSON.stringify(outTxt)}, val)
print(val, file_exists(${JSON.stringify(outTxt)}), read_file(${JSON.stringify(outTxt)}))
`;
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(modPath, modCode, 'utf8');
    fs.writeFileSync(mainPath, fileProg, 'utf8');
    const out = execFileSync(process.execPath, [cliPath, mainPath], { encoding: 'utf8' }).trim();
    assert.equal(out, '81 true 81');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Data, persistent KV DB, and AI/stats stdlib work identically in browser engine and CLI', () => {
  const src = `
let rows = csv_parse("city,note\\nAustin,\\"warm, sunny\\"\\nSeattle,rain")
print(len(rows), rows[1][1])
print(join(regex_match("v1.1 and v2.0", "v\\\\d+\\\\.\\\\d+"), ","))
print(base64_decode(base64_encode("Kovrent!")), len(hash("kovrent")))
let db = db_open("unit_store")
db_set(db, "k", {"n": 7})
print(db_get(db, "k")["n"], join(db_keys(db), ","))
print(db_del(db, "k"), len(db_keys(db)))
print(mean([10, 20, 30]), median([9, 1, 5]), round(std_dev([2, 4, 4, 4, 5, 5, 7, 9]), 2))
print(dot([1, 2, 3], [4, 5, 6]), round(cosine_sim([1, 2, 3], [2, 4, 6]), 4))
let m = linear_regression([1, 2, 3, 4], [3, 5, 7, 9])
print(m["slope"], m["intercept"], m["predict"](10))
`;
  const expected = [
    '3 warm, sunny',
    'v1.1,v2.0',
    'Kovrent! 8',
    '7 k',
    'true 0',
    '20 5 2',
    '32 1',
    '2 1 21',
  ];

  const { result } = execute(src, DEFAULT_LANGUAGE);
  assert.equal(result.ok, true, result.error?.message);
  assert.deepEqual(result.output, expected);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-data-ai-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'data_ai.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    const out = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(out, expected);
    // Verify disk-backed JSON DB file was created cleanly
    assert.ok(fs.existsSync(path.join(tmpDir, '.kovrent-db', 'unit_store.json')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('autocomplete and hover helpers return stdlib docs and user symbols', async () => {
  const { getCompletions, getHoverInfo } = await import('./completions');
  const src = 'fn greet_user(name) {\n  return name\n}\nlet score = 10\n';
  const fnItems = getCompletions(src, 'gr', DEFAULT_LANGUAGE);
  assert.ok(fnItems.some((i) => i.label === 'greet_user'));
  const cosItems = getCompletions(src, 'cos', DEFAULT_LANGUAGE);
  assert.ok(cosItems.some((i) => i.label === 'cosine_sim'));
  const hover = getHoverInfo('linear_regression', DEFAULT_LANGUAGE);
  assert.ok(hover && hover.detail.includes('linear_regression'));
});

test('CLI package manager init/list/validation, live HTTP/parallel_get, and stdio LSP work', async () => {
  const http = await import('node:http');
  const { spawn } = await import('node:child_process');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v11-'));
  const server = http.createServer((req, res) => {
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ echoed: JSON.parse(body) }));
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ path: req.url }));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as { port: number }).port;

  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');

    // 1) Package manager init + list + safe rejection of shell-unsafe names
    const initOut = execFileSync(process.execPath, [cliPath, 'init'], { cwd: tmpDir, encoding: 'utf8' });
    assert.match(initOut, /Initialized/);
    assert.ok(fs.existsSync(path.join(tmpDir, 'kovrent.json')));
    const listOut = execFileSync(process.execPath, [cliPath, 'list'], { cwd: tmpDir, encoding: 'utf8' });
    assert.match(listOut, /No dependencies installed/);
    assert.throws(() => {
      execFileSync(process.execPath, [cliPath, 'add', 'bad;rm -rf /'], { cwd: tmpDir, encoding: 'utf8', stdio: 'pipe' });
    });

    // 2) Live HTTP GET, POST, and parallel_get against local server (async spawn so test server loop stays free)
    const { execFile } = await import('node:child_process');
    const httpProg = path.join(tmpDir, 'http_test.kvt');
    fs.writeFileSync(httpProg, `
let r1 = http_get("http://127.0.0.1:${port}/hello")
let r2 = http_post("http://127.0.0.1:${port}/echo", {"ok": true})
let batch = parallel_get(["http://127.0.0.1:${port}/a", "http://127.0.0.1:${port}/b"])
print(r1["status"], r1["json"]["path"])
print(r2["json"]["echoed"]["ok"])
print(len(batch), batch[0]["json"]["path"], batch[1]["json"]["path"])
`, 'utf8');
    const httpOut = await new Promise<string[]>((resolve, reject) => {
      execFile(process.execPath, [cliPath, httpProg], { cwd: tmpDir, encoding: 'utf8' }, (err, stdout) => {
        if (err) reject(err);
        else resolve(stdout.trim().split('\n'));
      });
    });
    assert.deepEqual(httpOut, ['200 /hello', 'true', '2 /a /b']);

    // 3) Stdio LSP server handshake: initialize -> didOpen -> completion -> hover -> shutdown
    const sendLsp = (proc: ReturnType<typeof spawn>, obj: unknown) => {
      const body = Buffer.from(JSON.stringify(obj), 'utf8');
      proc.stdin!.write(`Content-Length: ${body.length}\r\n\r\n`);
      proc.stdin!.write(body);
    };
    const messages = await new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
      const proc = spawn(process.execPath, [cliPath, 'lsp'], { stdio: ['pipe', 'pipe', 'pipe'] });
      let buf = Buffer.alloc(0);
      const out: Array<Record<string, unknown>> = [];
      const timer = setTimeout(() => { proc.kill(); reject(new Error('LSP timed out')); }, 5000);
      proc.stdout.on('data', (chunk: Buffer) => {
        buf = Buffer.concat([buf, chunk]);
        while (true) {
          const idx = buf.indexOf('\r\n\r\n');
          if (idx === -1) break;
          const m = buf.slice(0, idx).toString('ascii').match(/Content-Length:\s*(\d+)/i);
          if (!m) break;
          const len = Number(m[1]);
          if (buf.length < idx + 4 + len) break;
          const msg = JSON.parse(buf.slice(idx + 4, idx + 4 + len).toString('utf8'));
          buf = buf.slice(idx + 4 + len);
          out.push(msg);
          if (msg.id === 4) {
            clearTimeout(timer);
            sendLsp(proc, { jsonrpc: '2.0', method: 'exit' });
            resolve(out);
          }
        }
      });
      sendLsp(proc, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { capabilities: {} } });
      sendLsp(proc, { jsonrpc: '2.0', method: 'textDocument/didOpen', params: { textDocument: { uri: 'file:///test.kvt', languageId: 'kovrent', version: 1, text: 'fn helper() {}\nprint(cosine_sim([1], [1]))\n' } } });
      sendLsp(proc, { jsonrpc: '2.0', id: 2, method: 'textDocument/completion', params: { textDocument: { uri: 'file:///test.kvt' }, position: { line: 1, character: 6 } } });
      sendLsp(proc, { jsonrpc: '2.0', id: 3, method: 'textDocument/hover', params: { textDocument: { uri: 'file:///test.kvt' }, position: { line: 1, character: 8 } } });
      sendLsp(proc, { jsonrpc: '2.0', id: 4, method: 'shutdown' });
    });

    assert.ok(messages.some((m) => m.id === 1 && (m.result as { capabilities?: unknown })?.capabilities));
    assert.ok(messages.some((m) => m.method === 'textDocument/publishDiagnostics'));
    const compMsg = messages.find((m) => m.id === 2);
    assert.ok(Array.isArray(compMsg?.result) && (compMsg!.result as Array<{ label: string }>).some((i) => i.label === 'helper'));
    const hoverMsg = messages.find((m) => m.id === 3);
    assert.match(((hoverMsg?.result as { contents?: { value?: string } })?.contents?.value) || '', /cosine_sim/);
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('time-travel trace frames, expect(), and test_case() work in browser engine', () => {
  const src = `
let total = 10
total = total + 15
fn double(n) {
  return n * 2
}
fn test_math() {
  expect(total, 25, "total should equal 25")
  expect(double(6), 12)
}
test_case("math assertions pass", test_math)
`;
  const { result } = execute(src, DEFAULT_LANGUAGE);
  assert.equal(result.ok, true, result.error?.message);
  assert.ok(result.output.some((l) => l.startsWith('PASS: math assertions pass')));
  assert.ok(Array.isArray(result.trace) && result.trace.length >= 4);
  assert.ok(result.trace!.some((f) => f.vars.total === '10'));
  assert.ok(result.trace!.some((f) => f.vars.total === '25'));

  // Failing expect() throws a descriptive mismatch and is reported by test_case()
  const failSrc = `
fn test_bad() {
  expect(2 + 2, 5, "math broke")
}
test_case("intentional failure", test_bad)
`;
  const failRes = execute(failSrc, DEFAULT_LANGUAGE).result;
  assert.equal(failRes.ok, true);
  assert.ok(failRes.output.some((l) => l.includes('FAIL: intentional failure') && l.includes('math broke') && l.includes('Expected 5') && l.includes('got 4')));
});

test('CLI kovrent test and --bench commands work cleanly', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-dx-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');

    const unitEx = EXAMPLE_PROGRAMS.find((e) => e.id === 'unit_tests')!;
    const passFile = path.join(tmpDir, 'math_test.kvt');
    fs.writeFileSync(passFile, unitEx.build(DEFAULT_LANGUAGE), 'utf8');
    const passOut = execFileSync(process.execPath, [cliPath, 'test'], { cwd: tmpDir, encoding: 'utf8' });
    assert.match(passOut, /PASS:/);
    assert.match(passOut, /Summary:\s+\d+\s+passed,\s+0\s+failed/);

    const failFile = path.join(tmpDir, 'broken_test.kvt');
    fs.writeFileSync(failFile, 'fn t() {\n  expect(1, 2)\n}\ntest_case("broken", t)\n', 'utf8');
    let failedExit = false;
    try {
      execFileSync(process.execPath, [cliPath, 'test', failFile], { cwd: tmpDir, encoding: 'utf8', stdio: 'pipe' });
    } catch (err: unknown) {
      failedExit = true;
      const e = err as { status?: number; stdout?: string };
      assert.notEqual(e.status, 0);
      assert.match(e.stdout ?? '', /FAIL: broken/);
      assert.match(e.stdout ?? '', /0 passed, 1 failed/);
    }
    assert.equal(failedExit, true);

    const fibEx = EXAMPLE_PROGRAMS.find((e) => e.id === 'fibonacci')!;
    const fibFile = path.join(tmpDir, 'fibonacci.kvt');
    fs.writeFileSync(fibFile, fibEx.build(DEFAULT_LANGUAGE), 'utf8');
    const benchOut = execFileSync(process.execPath, [cliPath, '--bench', fibFile], { cwd: tmpDir, encoding: 'utf8' });
    assert.match(benchOut, /Interpreted:\s+[\d.]+\s+ms/);
    assert.match(benchOut, /Compiled JS \(V8\):\s+[\d.]+\s+ms/);
    assert.match(benchOut, /Speedup:\s+[\d.]+x/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Blood-inspired static effect analysis and prop_test() shrinking work in engine and CLI', () => {
  const effEx = EXAMPLE_PROGRAMS.find((e) => e.id === 'effects_props')!;
  const src = effEx.build(DEFAULT_LANGUAGE);
  const { result } = execute(src, DEFAULT_LANGUAGE, undefined, undefined, { seed: 42 });
  assert.equal(result.ok, true, result.error?.message);
  assert.ok(result.effects);

  const addEff = result.effects!.functions.find((f) => f.name === 'add');
  assert.ok(addEff && addEff.pure === true && addEff.effects.length === 0);
  const saveEff = result.effects!.functions.find((f) => f.name === 'save_score');
  assert.ok(saveEff && !saveEff.pure && saveEff.effects.includes('db') && saveEff.effects.includes('io'));
  assert.ok(result.effects!.program.includes('db') && result.effects!.program.includes('io') && result.effects!.program.includes('rand'));

  assert.ok(result.output.some((l) => l.startsWith('PASS (prop): squares are never negative')));
  assert.ok(result.output.some((l) => l.includes('FAIL (prop): shrinking demo') && l.includes('counterexample: 15')));

  // Transitive effect propagation across helper calls
  const transSrc = `
fn leaf_fs() {
  return file_exists("demo.txt")
}
fn mid_helper() {
  return leaf_fs()
}
mid_helper()
`;
  const transRes = execute(transSrc, DEFAULT_LANGUAGE).result;
  const midEff = transRes.effects?.functions.find((f) => f.name === 'mid_helper');
  assert.ok(midEff && midEff.effects.includes('fs'));

  // CLI --effects, --check --json (pass & fail), and AGENTS.md export
  const files = buildPackageFiles(DEFAULT_LANGUAGE, TEST_POS);
  assert.ok(files.some((f) => f.path === 'AGENTS.md'));
  assert.ok(files.some((f) => f.path === 'examples/effects_and_props.kvt'));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-blood-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'effects.kvt');
    const badPath = path.join(tmpDir, 'bad.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    fs.writeFileSync(badPath, 'let x =\n', 'utf8');

    const effOut = execFileSync(process.execPath, [cliPath, '--effects', progPath], { cwd: tmpDir, encoding: 'utf8' });
    assert.match(effOut, /add\(\) #[0-9a-f]{8} -> pure \[needs pure\]/);
    assert.match(effOut, /save_score\(\) #[0-9a-f]{8} -> io, db \[needs db, io\]/);

    const jsonOk = JSON.parse(execFileSync(process.execPath, [cliPath, '--check', '--json', progPath], { cwd: tmpDir, encoding: 'utf8' }));
    assert.equal(jsonOk.ok, true);
    assert.ok(jsonOk.effects.program.includes('db'));

    let failedJson = '';
    try {
      execFileSync(process.execPath, [cliPath, '--check', '--json', badPath], { cwd: tmpDir, encoding: 'utf8', stdio: 'pipe' });
    } catch (err: unknown) {
      failedJson = (err as { stdout?: string }).stdout ?? '';
    }
    const parsedFail = JSON.parse(failedJson);
    assert.equal(parsedFail.ok, false);
    assert.equal(parsedFail.error.phase, 'parse');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('enforced needs effect contracts and transitive definition content hashes work in engine and CLI', () => {
  // 1) Undeclared side effect fails in browser engine before executing
  const violSrc = `
fn sneaky() needs pure {
  print("should be rejected")
}
sneaky()
`;
  const violRes = execute(violSrc, DEFAULT_LANGUAGE).result;
  assert.equal(violRes.ok, false);
  assert.match(violRes.error?.message ?? '', /Effect contract violation in sneaky\(\)/);
  assert.match(violRes.error?.message ?? '', /io/);

  // 2) Definition hashes ignore line movement, update transitive callers, and keep unrelated functions cached
  const v1 = `
fn leaf(x) needs pure { return x + 1 }
fn caller(x) needs pure { return leaf(x) * 2 }
fn unrelated(x) needs pure { return x - 3 }
`;
  const v1Moved = `\n\n${v1}`;
  const v2 = `
fn leaf(x) needs pure { return x + 2 }
fn caller(x) needs pure { return leaf(x) * 2 }
fn unrelated(x) needs pure { return x - 3 }
`;
  const h = (src: string) =>
    Object.fromEntries(execute(src, DEFAULT_LANGUAGE).result.effects!.functions.map((f) => [f.name, f.hash]));
  const h1 = h(v1);
  const hMoved = h(v1Moved);
  const h2 = h(v2);

  assert.equal(h1.leaf, hMoved.leaf, 'Moving lines should not change definition hash');
  assert.equal(h1.caller, hMoved.caller, 'Moving lines should not change caller hash');
  assert.notEqual(h1.leaf, h2.leaf, 'Editing leaf() must change leaf hash');
  assert.notEqual(h1.caller, h2.caller, 'Editing leaf() must change transitive caller() hash');
  assert.equal(h1.unrelated, h2.unrelated, 'Unrelated function hash must stay cached');

  // 3) CLI --check --json enforces needs contracts and exits non-zero on violation
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-needs-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const violPath = path.join(tmpDir, 'viol.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(violPath, violSrc, 'utf8');
    let stdout = '';
    let exitedBad = false;
    try {
      execFileSync(process.execPath, [cliPath, '--check', '--json', violPath], { cwd: tmpDir, encoding: 'utf8', stdio: 'pipe' });
    } catch (err: unknown) {
      exitedBad = true;
      stdout = (err as { stdout?: string }).stdout ?? '';
    }
    assert.equal(exitedBad, true);
    const parsed = JSON.parse(stdout);
    assert.equal(parsed.ok, false);
    assert.equal(parsed.error.phase, 'effect');
    assert.match(parsed.error.message, /sneaky\(\)/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('with_mock sandboxes db, net, time, rand, and io without mutating real state', () => {
  const src = `
let out = with_mock({
  "db": { "shop": { "total": 10 } },
  "net": { "https://api.example.test/rate": { "mult": 3 } },
  "time": 1700000000000,
  "rand": [0.5],
  "io": ["Ada"]
}, fn() {
  let db = db_open("shop")
  let base = db_get(db, "total")
  db_set(db, "total", base * 2)
  let r = http_get("https://api.example.test/rate")
  let name = input("Name? ")
  return [name, time(), date_iso(), rand_int(1, 6), db_get(db, "total"), r.json.mult]
})
print(json_stringify(out))
`;
  const { result } = execute(src, DEFAULT_LANGUAGE);
  assert.equal(result.ok, true, result.error?.message);
  assert.equal(result.output[0], 'Name? Ada');
  const parsed = JSON.parse(result.output[1]);
  assert.deepEqual(parsed, ['Ada', 1700000000000, '2023-11-14T22:13:20.000Z', 4, 20, 3]);
});

test('requires and ensures contracts enforce preconditions, postconditions, and update hashes', () => {
  const okSrc = `
fn safe_discount(price, pct) needs pure requires price >= 0 and pct >= 0 and pct <= 1 ensures result >= 0 and result <= price {
  return price * (1 - pct)
}
print(safe_discount(100, 0.2))
`;
  const okRes = execute(okSrc, DEFAULT_LANGUAGE).result;
  assert.equal(okRes.ok, true, okRes.error?.message);
  assert.deepEqual(okRes.output, ['80']);

  const badPre = `
fn safe_discount(price, pct) requires price >= 0 {
  return price * (1 - pct)
}
print(safe_discount(-5, 0.1))
`;
  const preRes = execute(badPre, DEFAULT_LANGUAGE).result;
  assert.equal(preRes.ok, false);
  assert.match(preRes.error?.message ?? '', /requires/i);

  const badPost = `
fn broken_abs(x) ensures result >= 0 {
  return x
}
print(broken_abs(-3))
`;
  const postRes = execute(badPost, DEFAULT_LANGUAGE).result;
  assert.equal(postRes.ok, false);
  assert.match(postRes.error?.message ?? '', /ensures/i);

  // Contract change must invalidate function definition hash
  const h1 = execute('fn f(x) requires x > 0 { return x }', DEFAULT_LANGUAGE).result.effects!.functions[0].hash;
  const h2 = execute('fn f(x) requires x >= 0 { return x }', DEFAULT_LANGUAGE).result.effects!.functions[0].hash;
  assert.notEqual(h1, h2);
});

test('deterministic ReplayCapsule records and replays effects in engine and CLI', () => {
  const src = `
let t = time()
let r = rand_int(1, 1000000)
let id = uuid()
print(t, r, id)
`;
  const first = execute(src, DEFAULT_LANGUAGE, undefined, undefined, { seed: 12345 }).result;
  assert.equal(first.ok, true, first.error?.message);
  assert.ok(first.replay && first.replay.effects.length >= 3);

  const replayed = execute(src, DEFAULT_LANGUAGE, undefined, undefined, { seed: 99999, replay: first.replay }).result;
  assert.equal(replayed.ok, true, replayed.error?.message);
  assert.deepEqual(replayed.output, first.output);

  // CLI --record and --replay round-trip
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-replay-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'prog.kvt');
    const capPath = path.join(tmpDir, 'run.replay.json');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');

    const recOut = execFileSync(process.execPath, [cliPath, '--record', capPath, progPath], { cwd: tmpDir, encoding: 'utf8' });
    const recLine = recOut.trim().split('\n')[0];
    assert.ok(fs.existsSync(capPath));
    const repOut = execFileSync(process.execPath, [cliPath, '--replay', capPath, progPath], { cwd: tmpDir, encoding: 'utf8' });
    assert.equal(repOut.trim(), recLine);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('pure-TS and CLI WebAssembly compilers emit valid executable .wasm binaries', async () => {
  const src = `
fn fib(n) needs pure {
  if n <= 1 { return n }
  return fib(n - 1) + fib(n - 2)
}
fn add(a, b) needs pure {
  return a + b
}
fn sum_even_mod(limit) needs pure {
  let i = 0
  let total = 0
  while i <= limit {
    if i % 2 == 0 { total += i }
    i += 1
  }
  return total
}
`;
  const compiled = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(compiled.ok, true, compiled.error?.message);
  const wasm = compileToWasm(compiled.ast!);
  assert.deepEqual(wasm.exports, ['fib', 'add', 'sum_even_mod']);
  assert.equal(wasm.bytes[0], 0x00);
  assert.equal(wasm.bytes[1], 0x61);
  assert.equal(wasm.bytes[2], 0x73);
  assert.equal(wasm.bytes[3], 0x6d);

  const { instance } = await WebAssembly.instantiate(wasm.bytes, {});
  const exports = instance.exports as Record<string, (...args: number[]) => number>;
  assert.equal(exports.fib(10), 55);
  assert.equal(exports.add(20, 22), 42);
  assert.equal(exports.sum_even_mod(10), 30);

  // CLI --wasm and --run-wasm round-trip
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-wasm-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const wasmModPath = path.join(tmpDir, 'wasm-compiler.mjs');
    const progPath = path.join(tmpDir, 'math.kvt');
    const outWasm = path.join(tmpDir, 'math.wasm');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(wasmModPath, buildWasmCompilerModule(), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');

    execFileSync(process.execPath, [cliPath, '--wasm', progPath, '-o', outWasm], { cwd: tmpDir, encoding: 'utf8' });
    const fibOut = execFileSync(process.execPath, [cliPath, '--run-wasm', outWasm, 'fib', '10'], { cwd: tmpDir, encoding: 'utf8' }).trim();
    const evenOut = execFileSync(process.execPath, [cliPath, '--run-wasm', outWasm, 'sum_even_mod', '10'], { cwd: tmpDir, encoding: 'utf8' }).trim();
    assert.equal(fibOut, '55');
    assert.equal(evenOut, '30');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('everyday stdlib helpers (date_iso, uuid, zip, flatten, group_by, sort_by) match in engine and CLI', () => {
  const src = `
print(date_iso(1700000000000))
print(len(uuid()))
print(json_stringify(zip(["a", "b"], [1, 2, 3])))
print(json_stringify(flatten([[1, 2], [3, 4], 5])))
print(json_stringify(group_by([1, 2, 3, 4], fn(n) => n % 2)))
print(json_stringify(sort_by([{"n": 3}, {"n": 1}, {"n": 2}], fn(x) => x.n)))
`;
  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.equal(eng.output[0], '2023-11-14T22:13:20.000Z');
  assert.equal(eng.output[1], '36');
  assert.equal(eng.output[2], '[["a",1],["b",2]]');
  assert.equal(eng.output[3], '[1,2,3,4,5]');
  assert.equal(eng.output[4], '{"0":[2,4],"1":[1,3]}');
  assert.equal(eng.output[5], '[{"n":1},{"n":2},{"n":3}]');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-std-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'std.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('sha256 and hmac_sha256 match official NIST/RFC vectors in browser engine and CLI', () => {
  const src = `
print(sha256("abc"))
print(hmac_sha256("key", "The quick brown fox jumps over the lazy dog"))
`;
  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.equal(eng.output[0], 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(eng.output[1], 'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-crypto-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'hash.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('parallel_map executes across real Node worker_threads and use_npm enforces effect contracts', () => {
  // 1) Pure functions cannot silently call use_npm()
  const badPure = `
fn sneaky() needs pure {
  return use_npm("node:path")
}
sneaky()
`;
  const badRes = execute(badPure, DEFAULT_LANGUAGE).result;
  assert.equal(badRes.ok, false);
  assert.match(badRes.error?.message ?? '', /Effect contract violation in sneaky\(\)/);

  // 2) CLI executes real worker_threads parallel_map + loads node:path via use_npm()
  const src = `
fn sum_sq(n) needs pure {
  let total = 0
  let i = 0
  while i <= n {
    total += i * i
    i += 1
  }
  return total
}
let res = parallel_map([10, 20, 30, 40], sum_sq)
let p = use_npm("node:path")
print(json_stringify(res))
print(p.basename("/tmp/hello/world.kvt"))
print(cpu_count() >= 1)
`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-threads-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'par.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    const lines = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.equal(lines[0], '[385,2870,9455,22140]');
    assert.equal(lines[1], 'world.kvt');
    assert.equal(lines[2], 'true');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('kovrent build bundles multi-file modules into one standalone executable .mjs', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-bundle-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const helperPath = path.join(tmpDir, 'helper.kvt');
    const appPath = path.join(tmpDir, 'app.kvt');
    const outPath = path.join(tmpDir, 'app.mjs');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(helperPath, 'fn cube(x) needs pure {\n  return x * x * x\n}\n', 'utf8');
    fs.writeFileSync(
      appPath,
      [
        'import "./helper.kvt"',
        'let vals = parallel_map([1, 2, 3, 4], cube)',
        'print("cubes:", json_stringify(vals))',
        'print("digest:", slice(sha256("abc"), 0, 12))',
        'let p = use_npm("node:path")',
        'print("ext:", p.extname("demo.kvt"))',
      ].join('\n'),
      'utf8'
    );
    const buildMsg = execFileSync(process.execPath, [cliPath, 'build', appPath, '-o', outPath], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.match(buildMsg, /Built standalone executable/);
    // Run the bundled executable directly with plain Node — zero Kovrent runtime needed!
    const runOut = execFileSync(process.execPath, [outPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(runOut, ['cubes: [1,8,27,64]', 'digest: ba7816bf8f01', 'ext: .kvt']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Kovrent v3.4/v3.5 operators (.. / ..=, ??, ?., ? :), stdlib helpers, WASM ternary, and CLI parity', async () => {
  assert.equal(DEFAULT_LANGUAGE.version, '4.1.0');

  const src = `
// Ranges: exclusive, inclusive, descending
print("ex:", json_stringify(1..5))
print("inc:", json_stringify(1..=5))
print("desc:", json_stringify(4..=1))

// Optional chaining + null coalescing + ternary
let empty = null
let cfg = { "server": { "host": "127.0.0.1", "port": null } }
print("opt1:", empty?.server?.port ?? 4000)
print("opt2:", cfg?.server?.host ?? "localhost")
print("opt3:", cfg?.server?.port ?? 8080)
let tier = len(1..=6) >= 6 ? "full" : "mini"
print("ternary:", tier)

// Map & string helpers
let m = from_entries([["a", 1], ["b", 2]])
print("entries:", json_stringify(entries(m)))
let merged = deep_merge({ "a": 1, "nested": { "x": 10, "y": 20 } }, { "nested": { "y": 99, "z": 3 } })
print("merged:", json_stringify(merged))
print("pad:", pad_start("42", 5, "0"), pad_end("hi", 5, "."))

let tries = 0
fn flaky(attempt) {
  tries += 1
  if attempt < 3 {
    throw "not ready"
  }
  return "ok-" + str(attempt)
}
print("retry_ok:", retry(3, flaky), tries)
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.deepEqual(eng.output, [
    'ex: [1,2,3,4]',
    'inc: [1,2,3,4,5]',
    'desc: [4,3,2,1]',
    'opt1: 4000',
    'opt2: 127.0.0.1',
    'opt3: 8080',
    'ternary: full',
    'entries: [["a",1],["b",2]]',
    'merged: {"a":1,"nested":{"x":10,"y":99,"z":3}}',
    'pad: 00042 hi...',
    'retry_ok: ok-3 3',
  ]);

  // Transpiled JS syntax compiles & runs
  assert.doesNotThrow(() => new Function(eng.jsCode));

  // Pure contract inside retry
  const pureOk = execute(
    `
fn pure_worker(n) needs pure { return n * 10 }
fn runner() needs pure { return retry(2, pure_worker) }
print(runner())
`,
    DEFAULT_LANGUAGE
  ).result;
  assert.equal(pureOk.ok, true, pureOk.error?.message);
  assert.deepEqual(pureOk.output, ['10']);

  // WASM supports Ternary expressions
  const wasmSrc = `
fn clamp_pos(x) needs pure {
  return x > 0 ? x : 0
}
`;
  const wasmCompiled = execute(wasmSrc, DEFAULT_LANGUAGE).result;
  assert.equal(wasmCompiled.ok, true, wasmCompiled.error?.message);
  const wasmBin = compileToWasm(wasmCompiled.ast!);
  const { instance } = await WebAssembly.instantiate(wasmBin.bytes, {});
  const wasmExports = instance.exports as Record<string, (n: number) => number>;
  assert.equal(wasmExports.clamp_pos(-7), 0);
  assert.equal(wasmExports.clamp_pos(15), 15);

  // CLI execution, --compile JS parity, --version, and exported modern_v35.kvt
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v35-'));
  try {
    const pkgFiles = buildPackageFiles(DEFAULT_LANGUAGE, TEST_POS);
    const pkgJson = JSON.parse(pkgFiles.find((f) => f.path === 'package.json')!.content);
    assert.equal(pkgJson.version, '4.1.0');
    const modV35 = pkgFiles.find((f) => f.path === 'examples/modern_v35.kvt');
    assert.ok(modV35, 'examples/modern_v35.kvt must exist in package export');

    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'v35.kvt');
    const exPath = path.join(tmpDir, 'modern_v35.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    fs.writeFileSync(exPath, modV35!.content, 'utf8');

    const ver = execFileSync(process.execPath, [cliPath, '--version'], { cwd: tmpDir, encoding: 'utf8' }).trim();
    assert.match(ver, /4\.1\.0/);

    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);

    const exOut = execFileSync(process.execPath, [cliPath, exPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.equal(exOut.length, 5);
    assert.match(exOut[0], /Range 1\.\.=6 \(inclusive\): \[1,2,3,4,5,6\] \| picked: 1 3/);
    assert.match(exOut[1], /DSN: postgres\+tls:\/\/db\.internal:5432/);
    assert.match(exOut[3], /Defer LIFO: \["work","flush-metrics","close-db"\]/);
    assert.match(exOut[4], /Retry: connected on attempt 3/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Backend & CLI specialization: router, JWT HS256 + expiry, hmac_verify, parse_args, kovrent build, and live serve()', async () => {
  const src = `
let cli = parse_args(["serve", "--port=8080", "--verbose", "--no-tls", "-w", "4", "api.kvt"])
print("cmd:", cli.command, cli.flags.port, cli.flags.verbose, cli.flags.tls, cli.flags.w, json_stringify(cli.args))

let secret = "kovrent-backend-secret"
let tok = with_mock({ "time": 1700000000000 }, fn() => jwt_sign({ "sub": "usr_42", "role": "admin" }, secret, 60))
let ok_claims = with_mock({ "time": 1700000030000 }, fn() => jwt_verify(tok, secret))
let exp_claims = with_mock({ "time": 1700000090000 }, fn() => jwt_verify(tok, secret))
let bad_claims = with_mock({ "time": 1700000030000 }, fn() => jwt_verify(tok + "x", secret))
print("jwt_ok:", ok_claims?.sub, ok_claims?.role)
print("jwt_exp:", exp_claims == null)
print("jwt_bad:", bad_claims == null)

let payload = "{\\"event\\":\\"invoice.paid\\"}"
let sig = hmac_sha256(secret, payload)
print("hmac:", hmac_verify(secret, payload, sig), hmac_verify(secret, payload, slice(sig, 0, 62) + "00"))

let app = router()
route(app, "GET", "/health", fn(req) => json_response(200, { "ok": true }))
route(app, "GET", "/users/:id", fn(req) => json_response(200, { "id": req.params.id, "page": req.query.page ?? "1" }))
route(app, "GET", "/files/*", fn(req) => json_response(200, { "path": req.params["*"] }))

let r1 = dispatch(app, "GET", "/users/42?page=3")
let r2 = dispatch(app, "GET", "/files/v1/schema.json")
let r3 = dispatch(app, "POST", "/missing")
print("r1:", r1.status, r1.json.id, r1.json.page)
print("r2:", r2.status, r2.json.path)
print("r3:", r3.status)
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.deepEqual(eng.output, [
    'cmd: serve 8080 true false 4 ["serve","api.kvt"]',
    'jwt_ok: usr_42 admin',
    'jwt_exp: true',
    'jwt_bad: true',
    'hmac: true false',
    'r1: 200 42 3',
    'r2: 200 v1/schema.json',
    'r3: 404',
  ]);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-backend-'));
  try {
    const pkgFiles = buildPackageFiles(DEFAULT_LANGUAGE, TEST_POS);
    const backendExample = pkgFiles.find((f) => f.path === 'examples/backend_api.kvt');
    assert.ok(backendExample, 'examples/backend_api.kvt must be exported');

    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'backend.kvt');
    const exPath = path.join(tmpDir, 'backend_api.kvt');
    const bundledPath = path.join(tmpDir, 'backend.bundle.mjs');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    fs.writeFileSync(exPath, backendExample!.content, 'utf8');

    // CLI parity
    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);

    // Exported examples/backend_api.kvt parity between browser engine and CLI
    const exEng = execute(backendExample!.content, DEFAULT_LANGUAGE).result;
    assert.equal(exEng.ok, true, exEng.error?.message);
    const exCliOut = execFileSync(process.execPath, [cliPath, exPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(exCliOut, exEng.output);

    // Standalone kovrent build bundle execution with real CLI flags
    const bundleSrc = `
let cli = parse_args()
let app = router()
route(app, "GET", "/users/:id", fn(req) => json_response(200, { "id": req.params.id, "port": cli.flags.port ?? 4000 }))
let res = dispatch(app, "GET", "/users/99")
print("bundled:", cli.command, res.status, res.json.id, res.json.port)
`;
    const bundleSrcPath = path.join(tmpDir, 'svc.kvt');
    fs.writeFileSync(bundleSrcPath, bundleSrc, 'utf8');
    execFileSync(process.execPath, [cliPath, 'build', bundleSrcPath, '-o', bundledPath], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    const bundledOut = execFileSync(process.execPath, [bundledPath, 'serve', '--port=9090'], {
      cwd: tmpDir,
      encoding: 'utf8',
    }).trim();
    assert.equal(bundledOut, 'bundled: serve 200 99 9090');

    // Live HTTP serve(port, app) integration check
    const freePort: number = await new Promise((resolve, reject) => {
      const s = net.createServer();
      s.listen(0, '127.0.0.1', () => {
        const addr = s.address() as net.AddressInfo;
        const p = addr.port;
        s.close((err) => (err ? reject(err) : resolve(p)));
      });
      s.on('error', reject);
    });

    const srvPath = path.join(tmpDir, 'live_srv.kvt');
    fs.writeFileSync(
      srvPath,
      `
let app = router()
route(app, "GET", "/users/:id", fn(req) => json_response(200, { "id": req.params.id, "page": req.query.page ?? "1" }))
serve(${freePort}, app)
`,
      'utf8'
    );

    const child = spawn(process.execPath, [cliPath, srvPath], { cwd: tmpDir, stdio: ['ignore', 'pipe', 'pipe'] });
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('HTTP server timed out starting')), 4000);
        child.stdout.on('data', (chunk: Buffer) => {
          if (chunk.toString().includes('listening')) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.stderr.on('data', (chunk: Buffer) => {
          clearTimeout(timer);
          reject(new Error(chunk.toString()));
        });
      });

      const resp = await fetch(`http://127.0.0.1:${freePort}/users/42?page=2`);
      assert.equal(resp.status, 200);
      const json = (await resp.json()) as { id: string; page: string };
      assert.deepEqual(json, { id: '42', page: '2' });

      const notFound = await fetch(`http://127.0.0.1:${freePort}/nope`);
      assert.equal(notFound.status, 404);
    } finally {
      child.kill('SIGTERM');
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Kovrent v3.5 default parameters and list/map destructuring parity across Engine, JS, and CLI', () => {
  const src = `
// Default parameters (scalars, dependent defaults, explicit null preserved, lambdas)
fn connect(host, port = 5432, uri = host + ":" + str(port)) {
  return uri
}
let greet = fn(name, role = "member") => name + ":" + role
fn nullable_check(x = 99) => x == null ? "was-null" : str(x)

print("def1:", connect("db.local"))
print("def2:", connect("db.local", 6432))
print("def3:", greet("Ada"), greet("Ada", "admin"))
print("def4:", nullable_check(), nullable_check(null))

// List destructuring with skip (_) and nested maps
let [a, _, c, missing] = [10, 20, 30]
print("list_pat:", a, c, missing)

let { host, port, missing_k } = { "host": "api.dev", "port": 8080 }
print("map_pat:", host, port, missing_k)

// Loop destructuring over entries() and list of maps
let rows = []
for [k, v] in entries({ "alpha": 1, "beta": 2 }) {
  push(rows, k + "=" + str(v))
}
print("for_entries:", join(rows, ","))

let ids = []
for { id } in [{ "id": "u1", "ok": true }, { "id": "u2", "ok": false }] {
  push(ids, id)
}
print("for_map:", join(ids, ","))
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.deepEqual(eng.output, [
    'def1: db.local:5432',
    'def2: db.local:6432',
    'def3: Ada:member Ada:admin',
    'def4: 99 was-null',
    'list_pat: 10 30 null',
    'map_pat: api.dev 8080 null',
    'for_entries: alpha=1,beta=2',
    'for_map: u1,u2',
  ]);
  assert.doesNotThrow(() => new Function(eng.jsCode));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v35-pat-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'pat.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');

    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);

    // Bundle & run via kovrent build to ensure compiled ES2022 JS executes with exact parity
    const outMjs = path.join(tmpDir, 'pat.mjs');
    execFileSync(process.execPath, [cliPath, 'build', progPath, '-o', outMjs], { cwd: tmpDir, encoding: 'utf8' });
    const builtOut = execFileSync(process.execPath, [outMjs], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(builtOut, eng.output);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Kovrent v3.5 defer LIFO cleanup, exception safety, purity checks, contextual identifier, and multi-module build', () => {
  // 1) Purity violation inside defer must be blocked by needs pure
  const badPureDefer = `
fn bad_pure() needs pure {
  defer print("leak")
  return 1
}
bad_pure()
`;
  const pureFail = execute(badPureDefer, DEFAULT_LANGUAGE).result;
  assert.equal(pureFail.ok, false);
  assert.match(pureFail.error?.message ?? '', /Effect contract violation in bad_pure\(\)/);

  // 2) Full LIFO semantics: normal exit, early return, thrown errors, top-level defer, and contextual variable named defer
  const src = `
let defer = 7
print("ctx:", defer + 3)

fn with_return() {
  let log = []
  defer push(log, "first")
  defer push(log, "second")
  push(log, "body")
  return log
}
print("ret_lifo:", json_stringify(with_return()))

let err_log = []
fn boom() {
  defer push(err_log, "cleanup-inner-1")
  defer push(err_log, "cleanup-inner-2")
  push(err_log, "before-throw")
  throw "boom"
}
try {
  boom()
} catch e {
  push(err_log, "caught:" + str(e))
}
print("throw_lifo:", json_stringify(err_log))

defer print("top-defer-1")
defer print("top-defer-2")
print("main-done")
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.deepEqual(eng.output, [
    'ctx: 10',
    'ret_lifo: ["body","second","first"]',
    'throw_lifo: ["before-throw","cleanup-inner-2","cleanup-inner-1","caught:boom"]',
    'main-done',
    'top-defer-2',
    'top-defer-1',
  ]);
  assert.doesNotThrow(() => new Function(eng.jsCode));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v35-defer-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const modPath = path.join(tmpDir, 'mod_defer.kvt');
    const appPath = path.join(tmpDir, 'app_defer.kvt');
    const outMjs = path.join(tmpDir, 'app_defer.mjs');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');

    // Module + entry both have top-level defers -> tests `var __defers` multi-module collision safety in kovrent build
    fs.writeFileSync(modPath, 'defer print("mod-cleanup")\nfn helper() {\n  defer print("helper-cleanup")\n  return 42\n}\n', 'utf8');
    fs.writeFileSync(
      appPath,
      [
        'import "./mod_defer.kvt"',
        'defer print("app-cleanup-1")',
        'defer print("app-cleanup-2")',
        'print("val:", helper())',
      ].join('\n'),
      'utf8'
    );

    const cliSinglePath = path.join(tmpDir, 'single.kvt');
    fs.writeFileSync(cliSinglePath, src, 'utf8');
    const singleOut = execFileSync(process.execPath, [cliPath, cliSinglePath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(singleOut, eng.output);

    execFileSync(process.execPath, [cliPath, 'build', appPath, '-o', outMjs], { cwd: tmpDir, encoding: 'utf8' });
    const bundleOut = execFileSync(process.execPath, [outMjs], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(bundleOut, ['mod-cleanup', 'helper-cleanup', 'val: 42', 'app-cleanup-2', 'app-cleanup-1']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Kovrent v3.5 middleware use(), group(), validate(), text/html responses, URL helpers, and live serve()', async () => {
  const src = `
// URL & Query helpers
let enc = url_encode("hello world & kovrent=3.5")
print("enc:", enc, "| dec:", url_decode(enc))
let qp = query_parse("?page=2&tag=go&tag=api")
print("qp:", qp.page, json_stringify(qp.tag))
print("qs:", query_stringify({ "page": 3, "q": "rest api" }))

// Validate schema helper
let { ok, errors } = validate(
  { "email": "ada@kovrent.dev", "age": 29, "role": "admin", "tags": ["a", "b"] },
  {
    "email": { "type": "str", "required": true, "contains": "@", "min_len": 5 },
    "age": { "type": "int", "min": 18, "max": 120 },
    "role": { "enum": ["member", "admin"] },
    "tags": { "type": "list", "min_len": 1 }
  }
)
print("val_ok:", ok, len(errors))

let bad = validate(
  { "email": "bad", "age": 12, "role": "guest" },
  {
    "email": { "type": "str", "required": true, "contains": "@" },
    "age": { "type": "int", "min": 18 },
    "role": { "enum": ["member", "admin"] },
    "org": "str"
  }
)
print("val_bad:", bad.ok, len(bad.errors))

// Router middleware use() + route groups group() + text/html responses
let app = router()
use(app, fn(req, next) {
  let res = next(req)
  let h = res.headers ?? {}
  h["x-mw"] = "global"
  res.headers = h
  return res
})

route(app, "GET", "/ping", fn(req) => text_response(200, "pong"))
route(app, "GET", "/page", fn(req) => html_response(200, "<h1>Kovrent</h1>"))

group(app, "/api/v1", fn(v1) {
  use(v1, fn(req, next) {
    if (req?.headers?.["x-key"] ?? "") != "secret" {
      return json_response(401, { "error": "blocked" })
    }
    return next(req)
  })
  route(v1, "POST", "/items", fn(req) {
    let v = validate(req.json ?? {}, { "name": { "type": "str", "required": true, "min_len": 2 } })
    if not v.ok { return json_response(422, { "errors": v.errors }) }
    return json_response(201, { "saved": req.json.name })
  })
})

let r_ping = dispatch(app, "GET", "/ping")
let r_html = dispatch(app, "GET", "/page")
let r_401 = dispatch(app, "POST", "/api/v1/items")
let r_422 = dispatch(app, "POST", "/api/v1/items", { "headers": { "x-key": "secret" }, "body": "{\\"name\\":\\"a\\"}" })
let r_201 = dispatch(app, "POST", "/api/v1/items", { "headers": { "x-key": "secret" }, "body": "{\\"name\\":\\"gateway\\"}" })

print("ping:", r_ping.status, r_ping.body, r_ping.headers["x-mw"])
print("html:", r_html.status, r_html.type, r_html.body)
print("v1_401:", r_401.status, r_401.json.error, r_401.headers["x-mw"])
print("v1_422:", r_422.status)
print("v1_201:", r_201.status, r_201.json.saved)
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.deepEqual(eng.output, [
    'enc: hello%20world%20%26%20kovrent%3D3.5 | dec: hello world & kovrent=3.5',
    'qp: 2 "api"',
    'qs: page=3&q=rest+api',
    'val_ok: true 0',
    'val_bad: false 4',
    'ping: 200 pong global',
    'html: 200 text/html; charset=utf-8 <h1>Kovrent</h1>',
    'v1_401: 401 blocked global',
    'v1_422: 422',
    'v1_201: 201 gateway',
  ]);
  assert.doesNotThrow(() => new Function(eng.jsCode));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v35-web-'));
  try {
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'web.kvt');
    fs.writeFileSync(cliPath, buildStandaloneCLI(DEFAULT_LANGUAGE), 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');

    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);

    // Live HTTP serve() with use() middleware + group()
    const freePort: number = await new Promise((resolve, reject) => {
      const s = net.createServer();
      s.listen(0, '127.0.0.1', () => {
        const addr = s.address() as net.AddressInfo;
        const p = addr.port;
        s.close((err) => (err ? reject(err) : resolve(p)));
      });
      s.on('error', reject);
    });

    const srvPath = path.join(tmpDir, 'live_mw_srv.kvt');
    fs.writeFileSync(
      srvPath,
      `
let app = router()
use(app, fn(req, next) {
  let res = next(req)
  let h = res.headers ?? {}
  h["x-kovrent-mw"] = "active"
  res.headers = h
  return res
})
group(app, "/v1", fn(g) {
  use(g, fn(req, next) {
    if (req?.headers?.["x-token"] ?? "") != "ok" {
      return json_response(401, { "denied": true })
    }
    return next(req)
  })
  route(g, "GET", "/ping", fn(req) => text_response(200, "v1-pong"))
})
serve(${freePort}, app)
`,
      'utf8'
    );

    const child = spawn(process.execPath, [cliPath, srvPath], { cwd: tmpDir, stdio: ['ignore', 'pipe', 'pipe'] });
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('HTTP middleware server timed out')), 4000);
        child.stdout.on('data', (chunk: Buffer) => {
          if (chunk.toString().includes('listening')) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.stderr.on('data', (chunk: Buffer) => {
          clearTimeout(timer);
          reject(new Error(chunk.toString()));
        });
      });

      const denied = await fetch(`http://127.0.0.1:${freePort}/v1/ping`);
      assert.equal(denied.status, 401);
      assert.equal(denied.headers.get('x-kovrent-mw'), 'active');

      const allowed = await fetch(`http://127.0.0.1:${freePort}/v1/ping`, {
        headers: { 'x-token': 'ok' },
      });
      assert.equal(allowed.status, 200);
      assert.equal(await allowed.text(), 'v1-pong');
      assert.equal(allowed.headers.get('x-kovrent-mw'), 'active');
    } finally {
      child.kill('SIGTERM');
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('v3.6 match expressions, const immutability, and 26 new polyglot built-ins maintain interpreter/JS/CLI/bundle parity', () => {
  assert.ok(STDLIB_ENTRIES.length >= 150, `Expected >= 150 stdlib entries, got ${STDLIB_ENTRIES.length}`);

  const badConst = execute(`const X = 10\nX = 20`, DEFAULT_LANGUAGE).result;
  assert.equal(badConst.ok, false);
  assert.match(badConst.error?.message ?? '', /immutable const "X"/);

  const badConstDestruct = execute(`const [a, b] = [1, 2]\na = 9`, DEFAULT_LANGUAGE).result;
  assert.equal(badConstDestruct.ok, false);
  assert.match(badConstDestruct.error?.message ?? '', /immutable const "a"/);

  const badMatch = execute(`let y = match 999 { 1 => "one", 2 => "two" }`, DEFAULT_LANGUAGE).result;
  assert.equal(badMatch.ok, false);
  assert.match(badMatch.error?.message ?? '', /Non-exhaustive match/);

  const badPureMatch = execute(
    `fn sneaky(n) needs pure {\n  return match n { 1 => uuid(), _ => "ok" }\n}`,
    DEFAULT_LANGUAGE
  ).result;
  assert.equal(badPureMatch.ok, false);
  assert.match(badPureMatch.error?.message ?? '', /Effect contract violation in sneaky\(\)/);

  const src = `
const APP = "kovrent"
const [a, b] = [10, 20]

fn classify(code) needs pure {
  return match code {
    -1 => "neg",
    200..=299 => "ok",
    301 | 302 => "redir",
    400..500 => "client",
    c if c >= 500 => {
      const sev = "crit"
      sev + ":" + str(c)
    },
    _ => "other"
  }
}

print(classify(-1), classify(201), classify(302), classify(404), classify(503), classify(100))
print(is_ok(ok(1)), is_err(err("x")), is_ok(some(2)), is_err(none()))
print(unwrap_or(none(), "guest"), result_unwrap(result_map(ok(21), fn(n) => n * 2)))
print(match try_call(fn() { throw "boom" }) { Ok(v) => v, Err(e) => "caught:" + e })
print(match some("ada") { Some(n) => "hi:" + n, None => "none" })

const lim = rate_limiter(2, 1000)
const l1 = allow_request(lim, "k", 100)
const l2 = allow_request(lim, "k", 200)
const l3 = allow_request(lim, "k", 300)
print(l1.allowed, l2.allowed, l3.allowed, l2.remaining)

const bus = event_bus()
on_event(bus, "ping", fn(x) => x + 1)
on_event(bus, "ping", fn(x) => x * 2)
print(json_stringify(emit_event(bus, "ping", 5)))

print(percentile([10, 20, 30, 40, 100], 50), percentile([10, 20, 30, 40, 100], 95))
print(json_stringify(freq(["a", "b", "a", "c", "a"])))
print(json_stringify(take([1, 2, 3, 4], 2)), json_stringify(drop([1, 2, 3, 4], 2)))
print(escape_html("<a href=\\"x\\">&'b'</a>"))
print(template("Hi \\{\\{user.name\\}\\} \\{\\{ver\\}\\}", { "user": { "name": "Ada" }, "ver": 3.6 }))
print(path_join("src", "api", "../core/app.kvt"))
print(semver_compare("3.5.0", "3.6.0"), semver_compare("v3.6.0", "3.6.0"), semver_compare("4.0.0", "3.6.0"))
print(duration_ms("250ms"), duration_ms("5s"), duration_ms("2m"), duration_ms("1h"))
print(bytes_format(420), bytes_format(2048), bytes_format(6511561))
print(glob_match("src/**/*.kvt", "src/api/server.kvt"), glob_match("src/*.kvt", "src/api/server.kvt"), glob_match("a?c", "abc"))
print(APP, a + b)
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message ?? 'engine failed');
  assert.match(eng.jsCode, /const APP = "kovrent";/);
  assert.match(eng.jsCode, /const \[a = null, b = null\] = \[10, 20\];/);
  assert.equal(eng.output[0], 'neg ok redir client crit:503 other');
  assert.equal(eng.output[1], 'true true true true');
  assert.equal(eng.output[2], 'guest 42');
  assert.equal(eng.output[3], 'caught:boom');
  assert.equal(eng.output[4], 'hi:ada');
  assert.equal(eng.output[5], 'true true false 0');
  assert.equal(eng.output[6], '[6,10]');
  assert.equal(eng.output[7], '30 88');
  assert.equal(eng.output[8], '{"a":3,"b":1,"c":1}');
  assert.equal(eng.output[9], '[1,2] [3,4]');
  assert.equal(eng.output[10], '&lt;a href=&quot;x&quot;&gt;&amp;&#39;b&#39;&lt;/a&gt;');
  assert.equal(eng.output[11], 'Hi Ada 3.6');
  assert.equal(eng.output[12], 'src/core/app.kvt');
  assert.equal(eng.output[13], '-1 0 1');
  assert.equal(eng.output[14], '250 5000 120000 3600000');
  assert.equal(eng.output[15], '420 B 2.0 KB 6.2 MB');
  assert.equal(eng.output[16], 'true false true');
  assert.equal(eng.output[17], 'kovrent 30');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v36-'));
  try {
    const pkgFiles = buildPackageFiles(DEFAULT_LANGUAGE, TEST_POS);
    const polyEx = pkgFiles.find((f) => f.path === 'examples/polyglot_v36.kvt');
    assert.ok(polyEx, 'examples/polyglot_v36.kvt must exist in package export');
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'v36.kvt');
    const exPath = path.join(tmpDir, 'polyglot_v36.kvt');
    const outMjs = path.join(tmpDir, 'v36.bundle.mjs');
    fs.writeFileSync(cliPath, pkgFiles.find((f) => f.path === 'bin/kovrent.mjs')!.content, 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    fs.writeFileSync(exPath, polyEx!.content, 'utf8');

    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);

    execFileSync(process.execPath, [cliPath, 'build', progPath, '-o', outMjs], { cwd: tmpDir, encoding: 'utf8' });
    const bundleOut = execFileSync(process.execPath, [outMjs], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(bundleOut, eng.output);

    const badConstPath = path.join(tmpDir, 'bad_const.kvt');
    fs.writeFileSync(badConstPath, 'const C = 1\nC = 2\n', 'utf8');
    assert.throws(() => {
      execFileSync(process.execPath, [cliPath, badConstPath], { cwd: tmpDir, encoding: 'utf8', stdio: 'pipe' });
    }, /immutable const "C"/);

    const exEng = execute(polyEx!.content, DEFAULT_LANGUAGE).result;
    assert.equal(exEng.ok, true, exEng.error?.message);
    const exCliOut = execFileSync(process.execPath, [cliPath, exPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(exCliOut, exEng.output);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('v3.7 postfix ? error propagation and 10 safety built-ins maintain interpreter/JS/CLI/bundle parity', () => {
  assert.ok(STDLIB_ENTRIES.length >= 160, `Expected >= 160 stdlib entries, got ${STDLIB_ENTRIES.length}`);

  // 1) dbg() must be statically caught as an io effect violation inside needs pure
  const badPureDbg = `
fn calc(x) needs pure {
  return dbg("x", x) * 2
}
calc(3)
`;
  const dbgEffFail = execute(badPureDbg, DEFAULT_LANGUAGE).result;
  assert.equal(dbgEffFail.ok, false);
  assert.match(dbgEffFail.error?.message ?? '', /Effect contract violation in calc\(\)/);

  // 2) Top-level ? must return a crisp error
  const topQFail = execute('const v = err("boom")?\nprint(v)', DEFAULT_LANGUAGE).result;
  assert.equal(topQFail.ok, false);
  assert.match(topQFail.error?.message ?? '', /inside a function/);

  // 3) Applying ? to a non-Result/Option value must return a crisp error
  const nonTaggedFail = execute('fn f() { return 42? }\nf()', DEFAULT_LANGUAGE).result;
  assert.equal(nonTaggedFail.ok, false);
  assert.match(nonTaggedFail.error?.message ?? '', /Result \(ok\/err\) or Option \(some\/none\)/);

  // 4) Full parity program covering ?, chained ?, defer LIFO on ?, try/catch rethrow, ternary disambiguation,
  //    freeze/is_frozen, clone isolation, deep_equal, dbg, tap, option_from, result_and_then, result_or_else, pipe_result
  const src = `
const cfg = freeze({ "host": "localhost", "ports": [80, 443] })
print("frozen:", is_frozen(cfg), is_frozen(cfg.ports), is_frozen(42))

fn add_results(a, b) {
  return ok(a? + b?)
}
print("chain_ok:", json_stringify(add_results(ok(10), some(32))))
print("chain_err:", json_stringify(add_results(ok(10), err("bad-b"))))
print("chain_none:", json_stringify(add_results(option_from(null), ok(5))))

fn ternary_mix(flag) {
  const x = flag ? ok(7)? : 0
  const y = flag ? ok(3)? + 4 : 9
  return ok(x + y)
}
print("tern_t:", json_stringify(ternary_mix(true)))
print("tern_f:", json_stringify(ternary_mix(false)))

const defer_events = []
fn with_defer_and_try(r) {
  defer push(defer_events, "d1")
  defer push(defer_events, "d2")
  try {
    const v = r?
    push(defer_events, "after:" + str(v))
    return ok(v)
  } catch e {
    push(defer_events, "swallowed")
    return err("should-not-catch")
  }
}
print("defer_ok:", json_stringify(with_defer_and_try(ok(9))), join(defer_events, ","))
print("defer_err:", json_stringify(with_defer_and_try(err("fail"))), join(defer_events, ","))

const orig = { "nested": { "k": 1 }, "arr": [1, 2] }
const copy = clone(orig)
copy.nested.k = 99
push(copy.arr, 3)
print("clone:", orig.nested.k, len(orig.arr), copy.nested.k, len(copy.arr))
print("eq:", deep_equal([1, { "a": 2 }], [1, { "a": 2 }]), deep_equal(orig, copy))

const r_then = result_and_then(ok(6), fn(n) => ok(n * 7))
const r_then_err = result_and_then(err("nope"), fn(n) => ok(n * 7))
const r_else = result_or_else(err("miss"), fn(e) => ok("rec:" + e))
const r_else_none = result_or_else(none(), fn(_) => some("def"))
print("comb:", json_stringify(r_then), json_stringify(r_then_err), json_stringify(r_else), json_stringify(r_else_none))

const p_ok = pipe_result(ok(4), [fn(x) => ok(x + 6), fn(x) => ok(x * 3)])
const p_stop = pipe_result(ok(4), [fn(x) => err("halt"), fn(x) => ok(x * 100)])
print("pipe:", json_stringify(p_ok), json_stringify(p_stop))

const out = dbg("sum", tap(10, fn(v) => print("tapped:", v)) + 5)
print("dbg_ret:", out)
print("dbg_single:", dbg(99))
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.deepEqual(eng.output, [
    'frozen: true true true',
    'chain_ok: {"__tag":"Ok","ok":true,"value":42}',
    'chain_err: {"__tag":"Err","ok":false,"error":"bad-b"}',
    'chain_none: {"__tag":"None","some":false,"value":null}',
    'tern_t: {"__tag":"Ok","ok":true,"value":14}',
    'tern_f: {"__tag":"Ok","ok":true,"value":9}',
    'defer_ok: {"__tag":"Ok","ok":true,"value":9} after:9,d2,d1',
    'defer_err: {"__tag":"Err","ok":false,"error":"fail"} after:9,d2,d1,d2,d1',
    'clone: 1 2 99 3',
    'eq: true false',
    'comb: {"__tag":"Ok","ok":true,"value":42} {"__tag":"Err","ok":false,"error":"nope"} {"__tag":"Ok","ok":true,"value":"rec:miss"} {"__tag":"Some","some":true,"value":"def"}',
    'pipe: {"__tag":"Ok","ok":true,"value":30} {"__tag":"Err","ok":false,"error":"halt"}',
    'tapped: 10',
    '[dbg] sum = 15',
    'dbg_ret: 15',
    '[dbg] 99',
    'dbg_single: 99',
  ]);
  assert.doesNotThrow(() => new Function(eng.jsCode));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v37-'));
  try {
    const pkgFiles = buildPackageFiles(DEFAULT_LANGUAGE, TEST_POS);
    const rsEx = pkgFiles.find((f) => f.path === 'examples/rust_safety_v37.kvt');
    assert.ok(rsEx, 'examples/rust_safety_v37.kvt must exist in package export');
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'v37.kvt');
    const exPath = path.join(tmpDir, 'rust_safety_v37.kvt');
    const outMjs = path.join(tmpDir, 'v37.bundle.mjs');
    fs.writeFileSync(cliPath, pkgFiles.find((f) => f.path === 'bin/kovrent.mjs')!.content, 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    fs.writeFileSync(exPath, rsEx!.content, 'utf8');

    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);

    execFileSync(process.execPath, [cliPath, 'build', progPath, '-o', outMjs], { cwd: tmpDir, encoding: 'utf8' });
    const bundleOut = execFileSync(process.execPath, [outMjs], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(bundleOut, eng.output);

    const exEng = execute(rsEx!.content, DEFAULT_LANGUAGE).result;
    assert.equal(exEng.ok, true, exEng.error?.message);
    const exCliOut = execFileSync(process.execPath, [cliPath, exPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(exCliOut, exEng.output);

    const exBundleMjs = path.join(tmpDir, 'rust_safety_v37.bundle.mjs');
    execFileSync(process.execPath, [cliPath, 'build', exPath, '-o', exBundleMjs], { cwd: tmpDir, encoding: 'utf8' });
    const exBundleOut = execFileSync(process.execPath, [exBundleMjs], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(exBundleOut, exEng.output);

    // Top-level ? error check in CLI
    const badTopQPath = path.join(tmpDir, 'bad_top_q.kvt');
    fs.writeFileSync(badTopQPath, 'const v = err("boom")?\n', 'utf8');
    assert.throws(() => {
      execFileSync(process.execPath, [cliPath, badTopQPath], { cwd: tmpDir, encoding: 'utf8', stdio: 'pipe' });
    }, /inside a function/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('v4.1 spread, graphs, FSM, cache, search, and 220 built-ins maintain parity', () => {
  assert.equal(STDLIB_ENTRIES.length, 220, `Expected 220 stdlib entries, got ${STDLIB_ENTRIES.length}`);

  const src = `
// 1. Relational tables: CRUD, predicate where, ordering, projection, inner & left joins
const users = table_create("users", ["id", "name", "role"])
const u1 = table_insert(users, { "name": "Ada", "role": "admin" })
const u2 = table_insert(users, { "name": "Grace", "role": "member" })
const u3 = table_insert(users, { "name": "Linus", "role": "member" })
const orders = table_create("orders", ["id", "user_id", "amount"])
table_insert(orders, { "user_id": u1.id, "amount": 120 })
table_insert(orders, { "user_id": u1.id, "amount": 80 })
table_insert(orders, { "user_id": u2.id, "amount": 45 })

const inner_j = table_join(orders, users, "user_id", "id", "inner")
const left_j = table_join(users, orders, "id", "user_id", "left")
print("joins:", len(inner_j), len(left_j))
print("pivot:", json_stringify(pivot_sum(inner_j, "name", "amount")))

const filt = table_select(orders, { "where": fn(r) => r.amount >= 50, "order_by": "amount", "desc": true, "offset": 0, "limit": 2, "columns": ["id", "amount"] })
print("select:", json_stringify(filt))

const upd = table_update(users, { "id": u2.id }, { "role": "editor" })
const del = table_delete(users, { "name": "Linus" })
print("mut:", upd, del, json_stringify(pluck(table_select(users, { "order_by": "id" }), "role")))

// 2. HTML, CSS, Markdown (with XSS escaping & javascript: URL protection) & slugify
const el = html_el("div", { "class": "card", "data-x": "a\\"b" }, [
  html_el("h1", {}, "<Script>"),
  html_el("br", {}, null),
  html_raw("<span>ok</span>")
])
print("el:", el.html)
const doc = html_doc("My Site", el, { "css": css_rule(".card", { "color": "blue" }), "description": "Hello" })
print("doc_has:", contains(doc, "<!doctype html>"), contains(doc, "<style>.card { color: blue; }</style>"))

const md = markdown_to_html("# Hi\\n\\nUse **bold**, *em*, \`code\`, [safe](https://kovrent.dev), [bad](javascript:alert(1)).\\n\\n- one\\n- two")
print("md_safe:", contains(md, "<h1>Hi</h1>"), contains(md, "<strong>bold</strong>"), contains(md, "href=\\"https://kovrent.dev\\""), contains(md, "href=\\"#\\""))
print("slug:", slugify("Hello, World! v3.8 -- Launch"))

// 3. CSV stringify with RFC-4180 quoting, chunk & flatten_deep
const csv = csv_stringify([{ "name": "Ada, L.", "note": "said \\"hi\\"" }, { "name": "Grace", "note": "ok" }], ["name", "note"])
print("csv:", replace(csv, "\\n", " | "))
print("coll:", json_stringify(chunk(flatten_deep([1, [2, [3, [4, 5]]]]), 2)))

// 4. Cron parse/matches (UTC) & LCS diff_lines
const cp = cron_parse("*/15 9-17 * * 1-5")
const bad_cp = cron_parse("99 9 * * *")
print("cron:", cp.valid, len(cp.minute), bad_cp.valid, cron_matches("30 9 * * 1-5", "2027-01-04T09:30:00Z"), cron_matches("30 9 * * 1-5", "2027-01-03T09:30:00Z"))
const df = diff_lines("a\\nb\\nc", "a\\nB\\nc\\nd")
print("diff:", json_stringify(df))
`;

  const eng = execute(src, DEFAULT_LANGUAGE).result;
  assert.equal(eng.ok, true, eng.error?.message);
  assert.deepEqual(eng.output, [
    'joins: 3 4',
    'pivot: {"Ada":200,"Grace":45}',
    'select: [{"id":1,"amount":120},{"id":2,"amount":80}]',
    'mut: 1 1 ["admin","editor"]',
    'el: <div class="card" data-x="a&quot;b"><h1>&lt;Script&gt;</h1><br><span>ok</span></div>',
    'doc_has: true true',
    'md_safe: true true true true',
    'slug: hello-world-v3-8-launch',
    'csv: name,note | "Ada, L.","said ""hi""" | Grace,ok',
    'coll: [[1,2],[3,4],[5]]',
    'cron: true 4 false true false',
    'diff: [{"type":"same","line":1,"text":"a"},{"type":"del","line":2,"text":"b"},{"type":"add","line":2,"text":"B"},{"type":"same","line":3,"text":"c"},{"type":"add","line":4,"text":"d"}]',
  ]);
  assert.doesNotThrow(() => new Function(eng.jsCode));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kovrent-v38-'));
  try {
    const pkgFiles = buildPackageFiles(DEFAULT_LANGUAGE, TEST_POS);
    const fsEx = pkgFiles.find((f) => f.path === 'examples/fullstack_v38.kvt');
    assert.ok(fsEx, 'examples/fullstack_v38.kvt must exist in package export');
    const cliPath = path.join(tmpDir, 'kovrent.mjs');
    const progPath = path.join(tmpDir, 'v38.kvt');
    const exPath = path.join(tmpDir, 'fullstack_v38.kvt');
    const outMjs = path.join(tmpDir, 'v38.bundle.mjs');
    fs.writeFileSync(cliPath, pkgFiles.find((f) => f.path === 'bin/kovrent.mjs')!.content, 'utf8');
    fs.writeFileSync(progPath, src, 'utf8');
    fs.writeFileSync(exPath, fsEx!.content, 'utf8');

    const cliOut = execFileSync(process.execPath, [cliPath, progPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(cliOut, eng.output);

    execFileSync(process.execPath, [cliPath, 'build', progPath, '-o', outMjs], { cwd: tmpDir, encoding: 'utf8' });
    const bundleOut = execFileSync(process.execPath, [outMjs], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(bundleOut, eng.output);

    const exEng = execute(fsEx!.content, DEFAULT_LANGUAGE).result;
    assert.equal(exEng.ok, true, exEng.error?.message);
    const exCliOut = execFileSync(process.execPath, [cliPath, exPath], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(exCliOut, exEng.output);

    const exBundleMjs = path.join(tmpDir, 'fullstack_v38.bundle.mjs');
    execFileSync(process.execPath, [cliPath, 'build', exPath, '-o', exBundleMjs], { cwd: tmpDir, encoding: 'utf8' });
    const exBundleOut = execFileSync(process.execPath, [exBundleMjs], { cwd: tmpDir, encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.deepEqual(exBundleOut, exEng.output);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});






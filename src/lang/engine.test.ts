import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { execute, formatCode } from './engine';
import {
  DEFAULT_LANGUAGE,
  EXAMPLE_PROGRAMS,
  LANGUAGE_PRESETS,
  buildHelloExample,
  validateKeywords,
} from './presets';
import { buildPackageFiles, buildStandaloneCLI, createZipBytes } from './exporter';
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

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kestrel-arrow-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kestrel.mjs');
    const progPath = path.join(tmpDir, 'arrow.kst');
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

test('expanded standard library functions work identically in browser engine and standalone CLI', () => {
  const src = `
print(clamp(14, 0, 10), clamp(-5, 0, 10), avg([10, 20, 30, 40]), sign(-42), sign(0), sign(9))
print(starts_with("kestrel.kst", "kestrel"), ends_with("game.kst", ".kst"), pad_left("7", 3, "0"), repeat("-", 4))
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

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kestrel-stdlib-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kestrel.mjs');
    const progPath = path.join(tmpDir, 'stdlib_test.kst');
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
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kestrel-ttt-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kestrel.mjs');
    const progPath = path.join(tmpDir, 'tic_tac_toe.kst');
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

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kestrel-v1-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kestrel.mjs');
    const progPath = path.join(tmpDir, 'v1.kst');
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
  const mainCode = 'import "./math_utils.kst"\nprint(square(9))';

  const browserRes = execute(mainCode, DEFAULT_LANGUAGE, undefined, { 'math_utils.kst': modCode }).result;
  assert.equal(browserRes.ok, true, browserRes.error?.message);
  assert.deepEqual(browserRes.output, ['81']);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kestrel-mod-test-'));
  try {
    const cliPath = path.join(tmpDir, 'kestrel.mjs');
    const modPath = path.join(tmpDir, 'math_utils.kst');
    const mainPath = path.join(tmpDir, 'main.kst');
    const outTxt = path.join(tmpDir, 'saved.txt');
    const fileProg = `
import "./math_utils.kst"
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

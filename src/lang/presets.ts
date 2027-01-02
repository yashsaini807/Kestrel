import type { KeywordKey, KeywordMap, LanguageConfig } from './types';

export const KEYWORD_META: { key: KeywordKey; label: string; group: 'Bindings' | 'Control' | 'Values' | 'Logic' | 'Types' }[] = [
  { key: 'let', label: 'Variable declaration', group: 'Bindings' },
  { key: 'fn', label: 'Function definition', group: 'Bindings' },
  { key: 'class', label: 'Class / type definition', group: 'Types' },
  { key: 'this', label: 'Instance self reference', group: 'Types' },
  { key: 'if', label: 'Conditional branch', group: 'Control' },
  { key: 'elif', label: 'Else-if branch', group: 'Control' },
  { key: 'else', label: 'Fallback branch', group: 'Control' },
  { key: 'for', label: 'Loop over iterable', group: 'Control' },
  { key: 'in', label: 'Iterable connector', group: 'Control' },
  { key: 'while', label: 'Condition loop', group: 'Control' },
  { key: 'return', label: 'Return from function', group: 'Control' },
  { key: 'break', label: 'Exit loop early', group: 'Control' },
  { key: 'continue', label: 'Skip to next iteration', group: 'Control' },
  { key: 'end', label: 'Close block (keyword mode)', group: 'Control' },
  { key: 'print', label: 'Console output keyword', group: 'Bindings' },
  { key: 'true', label: 'Boolean true literal', group: 'Values' },
  { key: 'false', label: 'Boolean false literal', group: 'Values' },
  { key: 'null', label: 'Empty / null literal', group: 'Values' },
  { key: 'and', label: 'Logical AND', group: 'Logic' },
  { key: 'or', label: 'Logical OR', group: 'Logic' },
  { key: 'not', label: 'Logical NOT', group: 'Logic' },
  { key: 'try', label: 'Start error-handling block', group: 'Control' },
  { key: 'catch', label: 'Handle raised error', group: 'Control' },
  { key: 'finally', label: 'Always-run cleanup block', group: 'Control' },
  { key: 'throw', label: 'Raise an error value', group: 'Control' },
  { key: 'import', label: 'Load another source module', group: 'Bindings' },
];

export const LANGUAGE_PRESETS: LanguageConfig[] = [
  {
    id: 'kovrent',
    name: 'Kovrent',
    extension: 'kvt',
    cliCommand: 'kovrent',
    version: '4.1.0',
    author: 'Kovrent Contributors',
    license: 'MIT',
    tagline: 'One language for APIs, graphs, state machines, LRU caching, BM25/fuzzy search, relational tables, SSR HTML/CSS/Markdown & Rust-grade safety — compiles to ES2022 JS & WASM.',
    repoUrl: 'https://github.com/your-org/kovrent',
    blockStyle: 'braces',
    commentStyle: 'slash',
    requireSemicolons: false,
    pipeOperator: true,
    typeAnnotations: true,
    stringInterpolation: true,
    keywords: {
      let: 'let',
      fn: 'fn',
      if: 'if',
      elif: 'elif',
      else: 'else',
      for: 'for',
      in: 'in',
      while: 'while',
      return: 'return',
      print: 'print',
      true: 'true',
      false: 'false',
      null: 'null',
      and: 'and',
      or: 'or',
      not: 'not',
      break: 'break',
      continue: 'continue',
      class: 'class',
      this: 'this',
      end: 'end',
      try: 'try',
      catch: 'catch',
      finally: 'finally',
      throw: 'throw',
      import: 'import',
    },
  },
  {
    id: 'pyre',
    name: 'Pyre',
    extension: 'pyr',
    cliCommand: 'pyre',
    version: '0.1.0',
    author: 'Foundry Author',
    license: 'MIT',
    tagline: 'Clean indentation-first scripting built for clarity, automation, and fast prototyping.',
    repoUrl: 'https://github.com/your-org/pyre',
    blockStyle: 'indent',
    commentStyle: 'hash',
    requireSemicolons: false,
    pipeOperator: true,
    typeAnnotations: true,
    stringInterpolation: true,
    keywords: {
      let: 'let',
      fn: 'def',
      if: 'if',
      elif: 'elif',
      else: 'else',
      for: 'for',
      in: 'in',
      while: 'while',
      return: 'return',
      print: 'print',
      true: 'True',
      false: 'False',
      null: 'None',
      and: 'and',
      or: 'or',
      not: 'not',
      break: 'break',
      continue: 'continue',
      class: 'class',
      this: 'self',
      end: 'end',
      try: 'try',
      catch: 'except',
      finally: 'finally',
      throw: 'raise',
      import: 'import',
    },
  },
  {
    id: 'verge',
    name: 'Verge',
    extension: 'vrg',
    cliCommand: 'verge',
    version: '0.1.0',
    author: 'Foundry Author',
    license: 'Apache-2.0',
    tagline: 'Explicit, brace-delimited language with optional static annotations for dependable apps.',
    repoUrl: 'https://github.com/your-org/verge',
    blockStyle: 'braces',
    commentStyle: 'slash',
    requireSemicolons: true,
    pipeOperator: false,
    typeAnnotations: true,
    stringInterpolation: true,
    keywords: {
      let: 'var',
      fn: 'func',
      if: 'if',
      elif: 'elseif',
      else: 'else',
      for: 'for',
      in: 'in',
      while: 'while',
      return: 'return',
      print: 'println',
      true: 'true',
      false: 'false',
      null: 'null',
      and: 'and',
      or: 'or',
      not: 'not',
      break: 'break',
      continue: 'continue',
      class: 'class',
      this: 'this',
      end: 'end',
      try: 'try',
      catch: 'catch',
      finally: 'finally',
      throw: 'throw',
      import: 'import',
    },
  },
  {
    id: 'loom',
    name: 'Loom',
    extension: 'lm',
    cliCommand: 'loom',
    version: '0.1.0',
    author: 'Foundry Author',
    license: 'MIT',
    tagline: 'Expressive keyword-block syntax that reads like plain prose and ships anywhere Node runs.',
    repoUrl: 'https://github.com/your-org/loom',
    blockStyle: 'keywords',
    commentStyle: 'hash',
    requireSemicolons: false,
    pipeOperator: true,
    typeAnnotations: false,
    stringInterpolation: true,
    keywords: {
      let: 'set',
      fn: 'define',
      if: 'if',
      elif: 'otherwise_if',
      else: 'else',
      for: 'each',
      in: 'in',
      while: 'while',
      return: 'give',
      print: 'say',
      true: 'yes',
      false: 'no',
      null: 'empty',
      and: 'and',
      or: 'or',
      not: 'not',
      break: 'stop',
      continue: 'skip',
      class: 'model',
      this: 'self',
      end: 'end',
      try: 'attempt',
      catch: 'rescue',
      finally: 'always',
      throw: 'fail',
      import: 'use',
    },
  },
];

export const DEFAULT_LANGUAGE: LanguageConfig = LANGUAGE_PRESETS[0];

export interface KeywordValidationIssue {
  key: KeywordKey;
  message: string;
}

export function validateKeywords(keywords: KeywordMap): KeywordValidationIssue[] {
  const issues: KeywordValidationIssue[] = [];
  const seen = new Map<string, KeywordKey>();
  const identPattern = /^[A-Za-z_][A-Za-z0-9_]*$/;

  for (const meta of KEYWORD_META) {
    const raw = (keywords[meta.key] ?? '').trim();
    if (!raw) {
      issues.push({ key: meta.key, message: `Keyword for "${meta.key}" cannot be empty.` });
      continue;
    }
    if (!identPattern.test(raw)) {
      issues.push({
        key: meta.key,
        message: `"${raw}" must start with a letter or underscore and contain only letters, digits, or underscores.`,
      });
      continue;
    }
    const existing = seen.get(raw);
    if (existing) {
      issues.push({
        key: meta.key,
        message: `"${raw}" conflicts with "${existing}". Every keyword must be unique.`,
      });
    } else {
      seen.set(raw, meta.key);
    }
  }
  return issues;
}

export interface ExampleProgram {
  id: string;
  title: string;
  description: string;
  build: (cfg: LanguageConfig) => string;
}

function fmtBlock(
  cfg: LanguageConfig,
  header: string,
  bodyLines: string[],
  indent = ''
): string[] {
  const inner = bodyLines.map((l) => `${indent}  ${l}`);
  if (cfg.blockStyle === 'braces') {
    return [`${indent}${header} {`, ...inner, `${indent}}`];
  }
  if (cfg.blockStyle === 'indent') {
    return [`${indent}${header}:`, ...inner];
  }
  return [`${indent}${header}`, ...inner, `${indent}${cfg.keywords.end}`];
}

function stmtEnd(cfg: LanguageConfig): string {
  return cfg.requireSemicolons ? ';' : '';
}

function cmt(cfg: LanguageConfig, text: string): string {
  return cfg.commentStyle === 'hash' ? `# ${text}` : `// ${text}`;
}

export function buildHelloExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const typeStr = cfg.typeAnnotations ? ': str' : '';
  const typeNum = cfg.typeAnnotations ? ': int' : '';
  const retStr = cfg.typeAnnotations ? ' -> str' : '';
  const greeting = cfg.stringInterpolation
    ? `"Hello, {name}! Welcome to ${cfg.name}."`
    : `"Hello, " + name + "! Welcome to ${cfg.name}."`;

  const lines: string[] = [
    cmt(cfg, `Welcome to ${cfg.name} — edit any line and press Run`),
    `${k.let} language${typeStr} = "${cfg.name}"${s}`,
    `${k.let} stars${typeNum} = 100${s}`,
    '',
    ...fmtBlock(cfg, `${k.fn} greet(name${typeStr})${retStr}`, [
      `${k.return} ${greeting}${s}`,
    ]),
    '',
    `${k.print}(greet("Builder"))${s}`,
    `${k.print}("Language:", language, "| Target goal:", stars * 10, "developers")${s}`,
    '',
    ...fmtBlock(cfg, `${k.if} stars >= 50 ${k.and} ${k.not} ${k.false}`, [
      `${k.print}("Ready to publish your first release.")${s}`,
    ]),
  ];
  return lines.join('\n');
}

export function buildFibonacciExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const typeNum = cfg.typeAnnotations ? ': int' : '';
  const retNum = cfg.typeAnnotations ? ' -> int' : '';

  const ifPart =
    cfg.blockStyle === 'braces'
      ? [
          `  ${k.if} n <= 1 {`,
          `    ${k.return} n${s}`,
          `  }`,
        ]
      : cfg.blockStyle === 'indent'
      ? [
          `  ${k.if} n <= 1:`,
          `    ${k.return} n${s}`,
        ]
      : [
          `  ${k.if} n <= 1`,
          `    ${k.return} n${s}`,
          `  ${k.end}`,
        ];

  const fnLines =
    cfg.blockStyle === 'braces'
      ? [
          `${k.fn} fib(n${typeNum})${retNum} {`,
          ...ifPart,
          `  ${k.return} fib(n - 1) + fib(n - 2)${s}`,
          `}`,
        ]
      : cfg.blockStyle === 'indent'
      ? [
          `${k.fn} fib(n${typeNum})${retNum}:`,
          ...ifPart,
          `  ${k.return} fib(n - 1) + fib(n - 2)${s}`,
        ]
      : [
          `${k.fn} fib(n${typeNum})${retNum}`,
          ...ifPart,
          `  ${k.return} fib(n - 1) + fib(n - 2)${s}`,
          `${k.end}`,
        ];

  return [
    cmt(cfg, `Recursive Fibonacci sequence in ${cfg.name}`),
    ...fnLines,
    '',
    `${k.let} results = []${s}`,
    ...fmtBlock(cfg, `${k.for} i ${k.in} range(10)`, [
      `push(results, fib(i))${s}`,
    ]),
    '',
    `${k.print}("First 10 numbers:", join(results, ", "))${s}`,
    `${k.print}("Total sum:", sum(results))${s}`,
  ].join('\n');
}

export function buildClassExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const t = k.this;

  const initMethod = fmtBlock(cfg, `${k.fn} init(title)`, [
    `${t}.title = title${s}`,
    `${t}.items = []${s}`,
  ], '  ');

  const addMethod = fmtBlock(cfg, `${k.fn} add(task)`, [
    `push(${t}.items, task)${s}`,
  ], '  ');

  const showMethod = fmtBlock(cfg, `${k.fn} show()`, [
    `${k.print}(${t}.title + " (" + str(len(${t}.items)) + " tasks)")${s}`,
    ...fmtBlock(cfg, `${k.for} item ${k.in} ${t}.items`, [
      `${k.print}("  - " + item)${s}`,
    ]),
  ], '  ');

  const classLines =
    cfg.blockStyle === 'braces'
      ? [`${k.class} Checklist {`, ...initMethod, '', ...addMethod, '', ...showMethod, `}`]
      : cfg.blockStyle === 'indent'
      ? [`${k.class} Checklist:`, ...initMethod, '', ...addMethod, '', ...showMethod]
      : [`${k.class} Checklist`, ...initMethod, '', ...addMethod, '', ...showMethod, `${k.end}`];

  return [
    cmt(cfg, `Classes, methods, and state in ${cfg.name}`),
    ...classLines,
    '',
    `${k.let} launch = Checklist("${cfg.name} v${cfg.version} Launch")${s}`,
    `launch.add("Write clear syntax rules")${s}`,
    `launch.add("Export standalone CLI binary")${s}`,
    `launch.add("Publish package to npm")${s}`,
    `launch.show()${s}`,
  ].join('\n');
}

export function buildFizzBuzzExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);

  const cond =
    cfg.blockStyle === 'braces'
      ? [
          `  ${k.if} n % 15 == 0 {`,
          `    ${k.print}("FizzBuzz")${s}`,
          `  } ${k.elif} n % 3 == 0 {`,
          `    ${k.print}("Fizz")${s}`,
          `  } ${k.elif} n % 5 == 0 {`,
          `    ${k.print}("Buzz")${s}`,
          `  } ${k.else} {`,
          `    ${k.print}(n)${s}`,
          `  }`,
        ]
      : cfg.blockStyle === 'indent'
      ? [
          `  ${k.if} n % 15 == 0:`,
          `    ${k.print}("FizzBuzz")${s}`,
          `  ${k.elif} n % 3 == 0:`,
          `    ${k.print}("Fizz")${s}`,
          `  ${k.elif} n % 5 == 0:`,
          `    ${k.print}("Buzz")${s}`,
          `  ${k.else}:`,
          `    ${k.print}(n)${s}`,
        ]
      : [
          `  ${k.if} n % 15 == 0`,
          `    ${k.print}("FizzBuzz")${s}`,
          `  ${k.elif} n % 3 == 0`,
          `    ${k.print}("Fizz")${s}`,
          `  ${k.elif} n % 5 == 0`,
          `    ${k.print}("Buzz")${s}`,
          `  ${k.else}`,
          `    ${k.print}(n)${s}`,
          `  ${k.end}`,
        ];

  const loop =
    cfg.blockStyle === 'braces'
      ? [`${k.for} n ${k.in} range(1, 16) {`, ...cond, `}`]
      : cfg.blockStyle === 'indent'
      ? [`${k.for} n ${k.in} range(1, 16):`, ...cond]
      : [`${k.for} n ${k.in} range(1, 16)`, ...cond, `${k.end}`];

  return [cmt(cfg, 'Classic FizzBuzz using loops and conditionals'), ...loop].join('\n');
}

export function buildPipelineExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);

  const fnEvenOnly =
    cfg.blockStyle === 'braces'
      ? `${k.fn} keep_even(items) => filter(items, ${k.fn}(n) => n % 2 == 0)${s}`
      : cfg.blockStyle === 'indent'
      ? `${k.fn} keep_even(items):\n  ${k.return} filter(items, ${k.fn}(n) => n % 2 == 0)${s}`
      : `${k.fn} keep_even(items)\n  ${k.return} filter(items, ${k.fn}(n) => n % 2 == 0)${s}\n${k.end}`;

  const fnSquareAll =
    cfg.blockStyle === 'braces'
      ? `${k.fn} square_all(items) => map(items, ${k.fn}(n) => n * n)${s}`
      : cfg.blockStyle === 'indent'
      ? `${k.fn} square_all(items):\n  ${k.return} map(items, ${k.fn}(n) => n * n)${s}`
      : `${k.fn} square_all(items)\n  ${k.return} map(items, ${k.fn}(n) => n * n)${s}\n${k.end}`;

  const compute = cfg.pipeOperator
    ? `${k.let} total = [1, 2, 3, 4, 5, 6, 7, 8] |> keep_even |> square_all |> sum${s}`
    : `${k.let} total = sum(square_all(keep_even([1, 2, 3, 4, 5, 6, 7, 8])))${s}`;

  return [
    cmt(cfg, 'Functional data pipelines with inline arrow functions'),
    fnEvenOnly,
    fnSquareAll,
    '',
    compute,
    `${k.print}("Sum of squared evens:", total)${s}`,
    `${k.let} stats = { "min": min([4, 16, 36, 64]), "max": max([4, 16, 36, 64]), "avg": total / 4 }${s}`,
    `${k.print}("Summary:", stats)${s}`,
  ].join('\n');
}

export function buildTicTacToeExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const interp = (txt: string, fallback: string) => (cfg.stringInterpolation ? txt : fallback);

  const cellLabelFn = fmtBlock(cfg, `${k.fn} cell_label(val, idx)`, [
    ...fmtBlock(cfg, `${k.if} val == " "`, [
      `${k.return} str(idx + 1)${s}`,
    ]),
    `${k.return} val${s}`,
  ]);

  const drawBoardFn = fmtBlock(cfg, `${k.fn} draw_board(b)`, [
    `${k.let} labels = map(b, cell_label)${s}`,
    `${k.let} rows = chunk(labels, 3)${s}`,
    `${k.let} sep = repeat("-", 9)${s}`,
    `${k.print}(" " + join(rows[0], " | "))${s}`,
    `${k.print}(" " + sep)${s}`,
    `${k.print}(" " + join(rows[1], " | "))${s}`,
    `${k.print}(" " + sep)${s}`,
    `${k.print}(" " + join(rows[2], " | "))${s}`,
  ]);

  const checkWinnerFn = fmtBlock(cfg, `${k.fn} check_winner(b, player)`, [
    `${k.return} any(win_lines, ${k.fn}(line) => all(line, ${k.fn}(i) => b[i] == player))${s}`,
  ]);

  const openSquaresFn = fmtBlock(cfg, `${k.fn} open_squares(b)`, [
    `${k.return} filter(range(9), ${k.fn}(i) => b[i] == " ")${s}`,
  ]);

  const findWinMoveFn = fmtBlock(cfg, `${k.fn} find_winning_move(b, player)`, [
    ...fmtBlock(cfg, `${k.for} pos ${k.in} open_squares(b)`, [
      `${k.let} copy = slice(b, 0)${s}`,
      `copy[pos] = player${s}`,
      ...fmtBlock(cfg, `${k.if} check_winner(copy, player)`, [
        `${k.return} pos${s}`,
      ]),
    ]),
    `${k.return} ${k.null}${s}`,
  ]);

  const pickComputerMoveFn = fmtBlock(cfg, `${k.fn} pick_computer_move(b)`, [
    `${k.let} win = find_winning_move(b, "O")${s}`,
    ...fmtBlock(cfg, `${k.if} win != ${k.null}`, [
      `${k.return} win${s}`,
    ]),
    `${k.let} block = find_winning_move(b, "X")${s}`,
    ...fmtBlock(cfg, `${k.if} block != ${k.null}`, [
      `${k.return} block${s}`,
    ]),
    ...fmtBlock(cfg, `${k.if} b[4] == " "`, [
      `${k.return} 4${s}`,
    ]),
    `${k.let} corner = find([0, 2, 6, 8], ${k.fn}(i) => b[i] == " ")${s}`,
    ...fmtBlock(cfg, `${k.if} corner != ${k.null}`, [
      `${k.return} corner${s}`,
    ]),
    `${k.return} open_squares(b)[0]${s}`,
  ]);

  const parseMoveBody = [
    `${k.let} choice = int(raw)${s}`,
    ...fmtBlock(cfg, `${k.if} choice < 1 ${k.or} choice > 9 ${k.or} str(choice) != raw`, [
      `${k.print}("Please enter a whole number from 1 to 9.")${s}`,
      `${k.continue}${s}`,
    ]),
    ...fmtBlock(cfg, `${k.if} b[choice - 1] != " "`, [
      `${k.print}(${interp('"Square {choice} is already taken. Try another."', '"Square " + str(choice) + " is already taken. Try another."')})${s}`,
      `${k.continue}${s}`,
    ]),
    `${k.return} choice - 1${s}`,
  ];

  const tryParseMove =
    cfg.blockStyle === 'braces'
      ? [
          `${k.try} {`,
          ...parseMoveBody.map((l) => `  ${l}`),
          `} ${k.catch} err {`,
          `  ${k.print}("Invalid input. Enter a number 1-9, or q to quit.")${s}`,
          `}`,
        ]
      : cfg.blockStyle === 'indent'
      ? [
          `${k.try}:`,
          ...parseMoveBody.map((l) => `  ${l}`),
          `${k.catch} err:`,
          `  ${k.print}("Invalid input. Enter a number 1-9, or q to quit.")${s}`,
        ]
      : [
          `${k.try}`,
          ...parseMoveBody.map((l) => `  ${l}`),
          `${k.catch} err`,
          `  ${k.print}("Invalid input. Enter a number 1-9, or q to quit.")${s}`,
          `${k.end}`,
        ];

  const askMoveFn = fmtBlock(cfg, `${k.fn} ask_move(b)`, [
    ...fmtBlock(cfg, `${k.while} ${k.true}`, [
      `${k.let} raw = lower(trim(input("Your move (1-9, or q to quit): ")))${s}`,
      ...fmtBlock(cfg, `${k.if} raw == "q" ${k.or} raw == "quit"`, [
        `${k.return} ${k.null}${s}`,
      ]),
      ...tryParseMove,
    ]),
  ]);

  const fmtIfElse = (cond: string, thenBody: string[], elseBody: string[]): string[] =>
    cfg.blockStyle === 'braces'
      ? [
          `${k.if} ${cond} {`,
          ...thenBody.map((l) => `  ${l}`),
          `} ${k.else} {`,
          ...elseBody.map((l) => `  ${l}`),
          `}`,
        ]
      : cfg.blockStyle === 'indent'
      ? [
          `${k.if} ${cond}:`,
          ...thenBody.map((l) => `  ${l}`),
          `${k.else}:`,
          ...elseBody.map((l) => `  ${l}`),
        ]
      : [
          `${k.if} ${cond}`,
          ...thenBody.map((l) => `  ${l}`),
          `${k.else}`,
          ...elseBody.map((l) => `  ${l}`),
          `${k.end}`,
        ];

  const playRoundFn = fmtBlock(cfg, `${k.fn} play_round()`, [
    `${k.let} b = map(range(9), ${k.fn}(i) => " ")${s}`,
    `${k.let} player = "X"${s}`,
    `${k.let} turn = 0${s}`,
    `${k.print}("=== Tic-Tac-Toe ===")${s}`,
    `${k.print}("You are X. Computer is O. Pick a square 1-9.")${s}`,
    `draw_board(b)${s}`,
    `${k.print}("")${s}`,
    ...fmtBlock(cfg, `${k.while} len(open_squares(b)) > 0`, [
      `${k.let} move = ${k.null}${s}`,
      ...fmtIfElse(
        'player == "X"',
        [
          `move = ask_move(b)${s}`,
          ...fmtBlock(cfg, `${k.if} move == ${k.null}`, [
            `${k.print}("Game ended.")${s}`,
            `${k.return} "quit"${s}`,
          ]),
        ],
        [`move = pick_computer_move(b)${s}`]
      ),
      `b[move] = player${s}`,
      `turn += 1${s}`,
      ...fmtIfElse(
        'player == "X"',
        [
          `${k.print}(${interp('"Turn {turn}: You play square {move + 1}"', '"Turn " + str(turn) + ": You play square " + str(move + 1)')})${s}`,
        ],
        [
          `${k.print}(${interp('"Turn {turn}: Computer plays square {move + 1}"', '"Turn " + str(turn) + ": Computer plays square " + str(move + 1)')})${s}`,
        ]
      ),
      `draw_board(b)${s}`,
      `${k.print}("")${s}`,
      ...fmtBlock(cfg, `${k.if} check_winner(b, player)`, [
        ...fmtIfElse(
          'player == "X"',
          [`${k.print}("You win!")${s}`],
          [`${k.print}("Computer wins!")${s}`]
        ),
        `${k.return} player${s}`,
      ]),
      ...fmtIfElse('player == "X"', [`player = "O"${s}`], [`player = "X"${s}`]),
    ]),
    `${k.print}("It is a draw!")${s}`,
    `${k.return} "draw"${s}`,
  ]);

  return [
    cmt(cfg, `Interactive Tic-Tac-Toe game in ${cfg.name} — You (X) vs Computer (O)`),
    `${k.let} win_lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]${s}`,
    '',
    ...cellLabelFn,
    '',
    ...drawBoardFn,
    '',
    ...checkWinnerFn,
    '',
    ...openSquaresFn,
    '',
    ...findWinMoveFn,
    '',
    ...pickComputerMoveFn,
    '',
    ...askMoveFn,
    '',
    ...playRoundFn,
    '',
    `${k.let} playing = ${k.true}${s}`,
    ...fmtBlock(cfg, `${k.while} playing`, [
      `${k.let} outcome = play_round()${s}`,
      ...fmtBlock(cfg, `${k.if} outcome == "quit"`, [
        `${k.break}${s}`,
      ]),
      `${k.let} again = lower(trim(input("Play again? (y/n): ")))${s}`,
      ...fmtBlock(cfg, `${k.if} again != "y" ${k.and} again != "yes"`, [
        `playing = ${k.false}${s}`,
      ]),
    ]),
    `${k.print}("Thanks for playing!")${s}`,
  ].join('\n');
}

export function buildErrorDemoExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  return [
    cmt(cfg, 'See how friendly compiler errors help beginners fix bugs fast'),
    `${k.let} score = 95${s}`,
    `${k.print}("Score:", score + unknown_bonus)${s}`,
  ].join('\n');
}

export function buildErrorsAndTypesExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const typeInt = cfg.typeAnnotations ? ': int' : '';
  const retInt = cfg.typeAnnotations ? ' -> int' : '';

  const divideFn = fmtBlock(cfg, `${k.fn} safe_divide(a${typeInt}, b${typeInt})${retInt}`, [
    ...fmtBlock(cfg, `${k.if} b == 0`, [
      `${k.throw} "Cannot divide by zero"${s}`,
    ]),
    `${k.return} a / b${s}`,
  ]);

  const tryLines =
    cfg.blockStyle === 'braces'
      ? [
          `${k.try} {`,
          `  ${k.print}("10 / 2 =", safe_divide(10, 2))${s}`,
          `  ${k.print}("10 / 0 =", safe_divide(10, 0))${s}`,
          `} ${k.catch} err {`,
          `  ${k.print}("Recovered:", err)${s}`,
          `} ${k.finally} {`,
          `  ${k.print}("Cleanup complete.")${s}`,
          `}`,
        ]
      : cfg.blockStyle === 'indent'
      ? [
          `${k.try}:`,
          `  ${k.print}("10 / 2 =", safe_divide(10, 2))${s}`,
          `  ${k.print}("10 / 0 =", safe_divide(10, 0))${s}`,
          `${k.catch} err:`,
          `  ${k.print}("Recovered:", err)${s}`,
          `${k.finally}:`,
          `  ${k.print}("Cleanup complete.")${s}`,
        ]
      : [
          `${k.try}`,
          `  ${k.print}("10 / 2 =", safe_divide(10, 2))${s}`,
          `  ${k.print}("10 / 0 =", safe_divide(10, 0))${s}`,
          `${k.catch} err`,
          `  ${k.print}("Recovered:", err)${s}`,
          `${k.finally}`,
          `  ${k.print}("Cleanup complete.")${s}`,
          `${k.end}`,
        ];

  return [
    cmt(cfg, `Error handling (${k.try}/${k.catch}/${k.finally}), JSON, and runtime type checks`),
    ...divideFn,
    '',
    ...tryLines,
    '',
    `${k.let} payload = json_stringify({ "language": "${cfg.name}", "version": "${cfg.version}", "ok": ${k.true} })${s}`,
    `${k.print}("JSON:", payload)${s}`,
    `${k.let} parsed = json_parse(payload)${s}`,
    `${k.print}("Parsed version:", parsed["version"])${s}`,
  ].join('\n');
}

export function buildMathUtilsModule(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const typeInt = cfg.typeAnnotations ? ': int' : '';
  const retInt = cfg.typeAnnotations ? ' -> int' : '';
  return [
    cmt(cfg, `Reusable math module — import with ${k.import} "./math_utils.${sanitizeExtension(cfg.extension)}"`),
    ...fmtBlock(cfg, `${k.fn} square(n${typeInt})${retInt}`, [
      `${k.return} n * n${s}`,
    ]),
    '',
    ...fmtBlock(cfg, `${k.fn} factorial(n${typeInt})${retInt}`, [
      ...fmtBlock(cfg, `${k.if} n <= 1`, [`${k.return} 1${s}`]),
      `${k.return} n * factorial(n - 1)${s}`,
    ]),
  ].join('\n');
}

export function buildModulesDemoExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const ext = sanitizeExtension(cfg.extension);
  return [
    cmt(cfg, `Multi-file module import demo`),
    `${k.import} "./math_utils.${ext}"${s}`,
    '',
    `${k.print}("square(9) =", square(9))${s}`,
    `${k.print}("factorial(6) =", factorial(6))${s}`,
  ].join('\n');
}

export function buildWebServerExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const ext = sanitizeExtension(cfg.extension);
  return [
    cmt(cfg, `Real HTTP web server in ${cfg.name} — run with: ${sanitizeCli(cfg.cliCommand)} examples/server.${ext}`),
    `${k.fn} handle(req) {`,
    `  ${k.if} req.path == "/api/status" {`,
    `    ${k.return} {`,
    `      "status": 200,`,
    `      "type": "application/json",`,
    `      "body": json_stringify({ "language": "${cfg.name}", "version": "${cfg.version}", "ok": ${k.true} })`,
    `    }`,
    `  }`,
    `  ${k.return} {`,
    `    "status": 200,`,
    `    "type": "text/html; charset=utf-8",`,
    `    "body": "<h1>Hello from ${cfg.name}</h1><p>Try <a href='/api/status'>/api/status</a></p>"`,
    `  }`,
    `}`,
    '',
    `${k.let} port = num(env("PORT", "4000"))`,
    `${k.print}("Starting ${cfg.name} server at http://localhost:{port}")`,
    `serve(port, handle)`,
  ].join('\n');
}

export function buildDataAndAiExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  return [
    cmt(cfg, `Built-in CSV, regex, persistent KV database, and AI/stats math in ${cfg.name}`),
    `${k.let} raw_csv = "city,temp,sales\\nAustin,24,120\\nSeattle,14,85\\nMiami,30,155"${s}`,
    `${k.let} rows = csv_parse(raw_csv)${s}`,
    `${k.print}("Parsed rows:", len(rows), "Header:", join(rows[0], " | "))${s}`,
    `${k.print}("Versions found:", join(regex_match("Release v1.1 and v2.0", "v\\\\d+\\\\.\\\\d+"), ", "))${s}`,
    `${k.print}("Digest:", hash("kovrent"), "Base64:", base64_encode("hi"))${s}`,
    '',
    cmt(cfg, `Persistent key-value store (localStorage in browser, .${sanitizeCli(cfg.cliCommand)}-db/ in CLI)`),
    `${k.let} db = db_open("demo_app")${s}`,
    `db_set(db, "latest_release", "1.1.0")${s}`,
    `db_set(db, "stars", 42)${s}`,
    `${k.print}("DB keys:", join(db_keys(db), ", "), "->", db_get(db, "latest_release"))${s}`,
    '',
    cmt(cfg, 'Vector similarity & linear regression (no external ML packages required)'),
    `${k.let} scores = [10, 20, 30, 40, 50]${s}`,
    `${k.print}("Mean:", mean(scores), "Median:", median(scores), "StdDev:", round(std_dev(scores), 2))${s}`,
    `${k.print}("Cosine similarity:", round(cosine_sim([1, 2, 3], [2, 4, 6]), 4))${s}`,
    `${k.let} reg = linear_regression([1, 2, 3, 4], [3, 5, 7, 9])${s}`,
    `${k.print}("Slope:", reg["slope"], "Predict(10):", reg["predict"](10))${s}`,
  ].join('\n');
}

export function buildTestingExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const addFn = fmtBlock(cfg, `${k.fn} add(a, b)`, [`${k.return} a + b${s}`]);
  const factFn = fmtBlock(cfg, `${k.fn} factorial(n)`, [
    ...fmtBlock(cfg, `${k.if} n <= 1`, [`${k.return} 1${s}`]),
    `${k.return} n * factorial(n - 1)${s}`,
  ]);
  const t1 = fmtBlock(cfg, `${k.fn} test_addition()`, [
    `expect(add(2, 3), 5, "2 + 3 should equal 5")${s}`,
    `expect(add(-4, 4), 0, "opposites cancel out")${s}`,
  ]);
  const t2 = fmtBlock(cfg, `${k.fn} test_factorial()`, [
    `expect(factorial(5), 120, "5! should be 120")${s}`,
  ]);
  const t3 = fmtBlock(cfg, `${k.fn} test_cosine()`, [
    `expect(round(cosine_sim([1, 2], [2, 4]), 4), 1)${s}`,
  ]);

  return [
    cmt(cfg, `Built-in unit tests in ${cfg.name} — try clicking the Debug tab to time-travel!`),
    ...addFn,
    '',
    ...factFn,
    '',
    `${k.let} total = add(10, 15)${s}`,
    `${k.let} f5 = factorial(5)${s}`,
    `${k.print}("total =", total, "factorial(5) =", f5)${s}`,
    '',
    ...t1,
    '',
    ...t2,
    '',
    ...t3,
    '',
    `test_case("addition works", test_addition)${s}`,
    `test_case("factorial works", test_factorial)${s}`,
    `test_case("cosine similarity works", test_cosine)${s}`,
  ].join('\n');
}

export function buildEffectsAndPropsExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const addFn = fmtBlock(cfg, `${k.fn} add(a, b) needs pure`, [`${k.return} a + b${s}`]);
  const saveFn = fmtBlock(cfg, `${k.fn} save_score(store, player, score) needs db, io`, [
    `db_set(store, player, score)${s}`,
    `${k.print}("Saved", player, "=", score)${s}`,
  ]);
  const nonNegFn = fmtBlock(cfg, `${k.fn} square_non_negative(n) needs pure`, [
    `${k.return} (n * n) >= 0${s}`,
  ]);
  const underLimitFn = fmtBlock(cfg, `${k.fn} check_under_15(n) needs pure`, [
    `${k.return} n < 15${s}`,
  ]);

  return [
    cmt(cfg, `Blood-inspired Effect Contracts, Definition Hashes & Property Testing`),
    cmt(cfg, `Open Verify tab, then edit add() and press Run to see Cached vs Changed!`),
    ...addFn,
    '',
    ...saveFn,
    '',
    ...nonNegFn,
    '',
    ...underLimitFn,
    '',
    `${k.let} scores = db_open("verify_demo")${s}`,
    `save_score(scores, "ada", add(40, 2))${s}`,
    '',
    `prop_test("squares are never negative", "int", square_non_negative, 40)${s}`,
    `prop_test("shrinking demo: finds smallest failure >= 15", "nat", check_under_15, 60)${s}`,
  ].join('\n');
}

export function buildReplayMocksExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const priceFn = fmtBlock(cfg, `${k.fn} discounted_price(price, pct) needs pure requires price >= 0 ensures result >= 0`, [
    `${k.return} round(price * (1 - pct / 100), 2)${s}`,
  ]);
  const fibFn = fmtBlock(cfg, `${k.fn} fib(n) needs pure`, [
    ...fmtBlock(cfg, `${k.if} n <= 1`, [`${k.return} n${s}`]),
    `${k.return} fib(n - 1) + fib(n - 2)${s}`,
  ]);
  const runDemoFn = fmtBlock(cfg, `${k.fn} run_checkout()`, [
    `${k.let} store = db_open("orders")${s}`,
    `${k.let} api = http_get("https://api.example.com/discount")${s}`,
    `${k.let} pct = api["json"]["pct"]${s}`,
    `${k.let} final_amt = discounted_price(120, pct)${s}`,
    `db_set(store, "last_total", final_amt)${s}`,
    `${k.print}("Mocked time:", time(), "| Roll:", rand_int(1, 6))${s}`,
    `${k.print}("Discounted total:", final_amt, "| DB saved:", db_get(store, "last_total"))${s}`,
  ]);

  return [
    cmt(cfg, `Replay-first execution, capability mocks, contracts & WASM in ${cfg.name}`),
    cmt(cfg, `Try: JS tab -> Compile .wasm | Verify tab -> Export Replay`),
    ...priceFn,
    '',
    ...fibFn,
    '',
    ...runDemoFn,
    '',
    `${k.let} mocks = { "db": { "orders": {} }, "net": { "https://api.example.com/discount": { "pct": 25 } }, "time": 1700000000000, "rand": [4] }${s}`,
    `with_mock(mocks, run_checkout)${s}`,
    `${k.print}("fib(10) =", fib(10))${s}`,
  ].join('\n');
}

export function buildEcosystemThreadsExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const squareFn = fmtBlock(cfg, `${k.fn} work_item(n) needs pure`, [
    `${k.let} total = 0${s}`,
    `${k.let} i = 0${s}`,
    ...fmtBlock(cfg, `${k.while} i <= n`, [
      `total += i * i${s}`,
      `i += 1${s}`,
    ]),
    `${k.return} total${s}`,
  ]);

  const isLargeFn = fmtBlock(cfg, `${k.fn} is_large(pair) needs pure`, [
    `${k.return} pair[1] > 5000${s}`,
  ]);

  return [
    cmt(cfg, `Crypto, Multi-Core Worker Threads & Single-File Bundling in ${cfg.name}`),
    cmt(cfg, `CLI: ${sanitizeCli(cfg.cliCommand)} build app.${sanitizeExtension(cfg.extension)} -o app.mjs  |  use_npm("node:path")`),
    ...squareFn,
    '',
    ...isLargeFn,
    '',
    `${k.print}("CPU cores:", cpu_count())${s}`,
    `${k.let} results = parallel_map([10, 20, 30, 40], work_item)${s}`,
    `${k.print}("parallel_map:", json_stringify(results))${s}`,
    `${k.print}("sha256(abc):", sha256("abc"))${s}`,
    `${k.print}("hmac:", slice(hmac_sha256("secret", "hello"), 0, 16))${s}`,
    `${k.let} grouped = group_by(zip(["a", "b", "c", "d"], results), is_large)${s}`,
    `${k.print}("grouped keys:", json_stringify(keys(grouped)))${s}`,
  ].join('\n');
}

export function buildModernV35Example(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const interp = (txt: string, fallback: string) => (cfg.stringInterpolation ? txt : fallback);

  const cfgCheck = fmtBlock(cfg, `${k.fn} port_of(cfg)`, [
    `${k.return} cfg?.server?.port ?? 4000${s}`,
  ]);

  const dsnFn = fmtBlock(cfg, `${k.fn} build_dsn(host, port = 5432, tls = ${k.true})`, [
    `${k.let} scheme = tls ? "postgres+tls" : "postgres"${s}`,
    `${k.return} ${interp('"{scheme}://{host}:{port}"', 'scheme + "://" + host + ":" + str(port)')}${s}`,
  ]);

  const cleanupFn = fmtBlock(cfg, `${k.fn} run_task()`, [
    `${k.let} trace = []${s}`,
    `defer push(trace, "close-db")${s}`,
    `defer push(trace, "flush-metrics")${s}`,
    `push(trace, "work")${s}`,
    `${k.return} trace${s}`,
  ]);

  const flakyFn = fmtBlock(cfg, `${k.fn} connect(try_num)`, [
    ...fmtBlock(cfg, `${k.if} try_num < 3`, [
      `${k.throw} "transient timeout"${s}`,
    ]),
    `${k.return} "connected on attempt " + str(try_num)${s}`,
  ]);

  return [
    cmt(cfg, `${cfg.name} v3.5 ergonomics: default params, destructuring, defer cleanup, ranges & ??/?.`),
    `${k.let} nums = 1..=6${s}`,
    `${k.let} [first, _, third] = nums${s}`,
    `${k.let} label = len(nums) == 6 ? "inclusive" : "partial"${s}`,
    `${k.print}("Range 1..=6 (" + label + "):", json_stringify(nums), "| picked:", first, third)${s}`,
    '',
    ...dsnFn,
    `${k.print}("DSN:", build_dsn("db.internal"), "| Custom:", build_dsn("localhost", 5433, ${k.false}))${s}`,
    '',
    ...cfgCheck,
    `${k.let} base_cfg = { "app": "${cfg.name}", "limits": { "retries": 2, "timeout": 1000 } }${s}`,
    `${k.let} merged = deep_merge(base_cfg, { "limits": { "timeout": 3500 }, "version": "${cfg.version}" })${s}`,
    `${k.let} { retries, timeout } = merged["limits"]${s}`,
    `${k.let} pairs = []${s}`,
    ...fmtBlock(cfg, `${k.for} [k_name, k_val] ${k.in} entries(merged["limits"])`, [
      `push(pairs, ${interp('"{k_name}={k_val}"', 'str(k_name) + "=" + str(k_val)')})${s}`,
    ]),
    `${k.print}("Port:", port_of({}), "| Destructured:", retries, timeout, "| Pairs:", join(pairs, ", "))${s}`,
    '',
    ...cleanupFn,
    `${k.print}("Defer LIFO:", json_stringify(run_task()))${s}`,
    '',
    ...flakyFn,
    `${k.print}("Retry:", retry(3, connect))${s}`,
  ].join('\n');
}

export function buildBackendApiExample(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  const canMiddleware = k.import !== 'use';

  const headerMwFn = fmtBlock(cfg, `${k.fn} add_server_header(req, next)`, [
    `${k.let} res = next(req)${s}`,
    `${k.let} h = res.headers ?? {}${s}`,
    `h["x-powered-by"] = "${cfg.name}-${cfg.version}"${s}`,
    `res.headers = h${s}`,
    `${k.return} res${s}`,
  ]);

  const healthFn = fmtBlock(cfg, `${k.fn} on_health(req)`, [
    `${k.return} json_response(200, { "service": "${cfg.name}", "version": "${cfg.version}", "ok": ${k.true} })${s}`,
  ]);

  const authMwFn = fmtBlock(cfg, `${k.fn} require_jwt(req, next)`, [
    `${k.let} token = req?.headers?.authorization ?? ""${s}`,
    `${k.let} claims = jwt_verify(replace(token, "Bearer ", ""), "dev-secret")${s}`,
    ...fmtBlock(cfg, `${k.if} claims == ${k.null}`, [
      `${k.return} json_response(401, { "error": "unauthorized" })${s}`,
    ]),
    `req.user = claims${s}`,
    `${k.return} next(req)${s}`,
  ]);

  const createUserFn = fmtBlock(cfg, `${k.fn} create_user(req)`, [
    `${k.let} body = req.json ?? {}${s}`,
    `${k.let} { ok, errors } = validate(body, { "email": { "type": "str", "required": ${k.true}, "contains": "@" }, "age": { "type": "int", "min": 18 } })${s}`,
    ...fmtBlock(cfg, `${k.if} ${k.not} ok`, [
      `${k.return} json_response(422, { "errors": errors })${s}`,
    ]),
    `${k.return} json_response(201, { "created": body.email, "by": req?.user?.role ?? "member" })${s}`,
  ]);

  const groupSetupFn = fmtBlock(cfg, `${k.fn} setup_v1(v1)`, [
    ...(canMiddleware ? [`use(v1, require_jwt)${s}`] : []),
    `route(v1, "POST", "/users", create_user)${s}`,
  ]);

  return [
    cmt(cfg, `Backend REST API, Middleware, Route Groups, Schema Validation & JWT Auth in ${cfg.name}`),
    `${k.let} cli = parse_args(["serve", "--port=8080", "--workers=4"], { "port": 3000 })${s}`,
    `${k.print}("CLI cmd:", cli.command, "port:", cli.flags.port)${s}`,
    '',
    `${k.let} app = router()${s}`,
    ...(canMiddleware ? headerMwFn : []),
    ...healthFn,
    ...(canMiddleware ? authMwFn : []),
    ...createUserFn,
    ...groupSetupFn,
    '',
    ...(canMiddleware ? [`use(app, add_server_header)${s}`] : []),
    `route(app, "GET", "/health", on_health)${s}`,
    `group(app, "/api/v1", setup_v1)${s}`,
    '',
    `${k.let} tok = jwt_sign({ "sub": "usr_42", "role": "admin" }, "dev-secret", 3600)${s}`,
    `${k.let} ok_res = dispatch(app, "POST", "/api/v1/users", { "headers": { "authorization": "Bearer " + tok }, "body": json_stringify({ "email": "ada@kovrent.dev", "age": 29 }) })${s}`,
    `${k.let} bad_res = dispatch(app, "POST", "/api/v1/users", { "headers": { "authorization": "Bearer " + tok }, "body": json_stringify({ "email": "invalid", "age": 15 }) })${s}`,
    `${k.let} unauth_res = dispatch(app, "POST", "/api/v1/users")${s}`,
    `${k.print}("POST /api/v1/users ->", ok_res.status, ok_res.body, ok_res?.headers?.["x-powered-by"] ?? "ok")${s}`,
    `${k.print}("Validation fail ->", bad_res.status, bad_res.body)${s}`,
    `${k.print}("No auth ->", unauth_res.status, unauth_res.body)${s}`,
  ].join('\n');
}

export function buildPolyglotV36Example(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  return [
    cmt(cfg, `${cfg.name} v3.6 — One language for Backend, Safety, Data, Web & DevOps`),
    `const APP_VERSION = "3.6.0"${s}`,
    `const [host, port] = ["api.kovrent.dev", 8080]${s}`,
    '',
    cmt(cfg, '1. Expression-level match with ranges, OR patterns, guards & Result/Option'),
    ...fmtBlock(cfg, `${k.fn} classify_status(code)`, [
      `${k.return} match code {`,
      `  200..=299 => "ok",`,
      `  301 | 302 => "redirect",`,
      `  400..500 => "client_err",`,
      `  c if c >= 500 => "server_err",`,
      `  _ => "unknown"`,
      `}${s}`,
    ]),
    `${k.print}("HTTP 201/302/503:", classify_status(201), classify_status(302), classify_status(503))${s}`,
    '',
    `const parsed = try_call(${k.fn}() => int("42"))${s}`,
    `const doubled = result_map(parsed, ${k.fn}(n) => n * 2)${s}`,
    `const label = match doubled { Ok(v) => "value=" + str(v), Err(e) => "err=" + e }${s}`,
    `const opt_name = unwrap_or(none(), "guest")${s}`,
    `${k.print}("Result/Option:", label, "|", opt_name)${s}`,
    '',
    cmt(cfg, '2. Backend rate limiter & pub/sub event bus'),
    `const lim = rate_limiter(2, 60000)${s}`,
    `const r1 = allow_request(lim, "ip:1", 1000)${s}`,
    `const r2 = allow_request(lim, "ip:1", 1010)${s}`,
    `const r3 = allow_request(lim, "ip:1", 1020)${s}`,
    `${k.print}("Rate limit allowed:", r1.allowed, r2.allowed, r3.allowed, "| remaining:", r2.remaining)${s}`,
    '',
    `const bus = event_bus()${s}`,
    `on_event(bus, "deploy", ${k.fn}(p) => "notified:" + p.service)${s}`,
    `const events = emit_event(bus, "deploy", { "service": host + ":" + str(port) })${s}`,
    `${k.print}("Events:", json_stringify(events))${s}`,
    '',
    cmt(cfg, '3. Python-style analytics & pipelines'),
    `const latencies = [12, 18, 22, 31, 45, 88, 120]${s}`,
    `${k.print}("Latency p50/p95:", percentile(latencies, 50), percentile(latencies, 95))${s}`,
    `${k.print}("Freq:", json_stringify(freq(["GET", "POST", "GET", "GET"])))${s}`,
    `${k.print}("Slice take/drop:", json_stringify(take(latencies, 2)), json_stringify(drop(latencies, 5)))${s}`,
    '',
    cmt(cfg, '4. Web templates, XSS escaping & DevOps CLI helpers'),
    `const safe_name = escape_html("<Ada & Friends>")${s}`,
    `${k.print}("Template:", template("Hi \\{\\{user.name\\}\\} (v\\{\\{ver\\}\\})", { "user": { "name": safe_name }, "ver": APP_VERSION }))${s}`,
    `${k.print}("Path/Glob:", path_join("src", "api", "../core/app.kvt"), glob_match("src/**/*.kvt", "src/api/server.kvt"))${s}`,
    `${k.print}("Semver/Dur/Bytes:", semver_compare("3.5.0", APP_VERSION), duration_ms("2m"), bytes_format(6511561))${s}`,
  ].join('\n');
}

export function buildRustSafetyV37Example(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  return [
    cmt(cfg, `${cfg.name} v3.7 — Rust-grade safety & ergonomics, zero borrow-checker friction`),
    `const CONFIG = freeze({ "host": "api.kovrent.dev", "ports": [80, 443] })${s}`,
    `${k.print}("Frozen config:", is_frozen(CONFIG), is_frozen(CONFIG.ports))${s}`,
    '',
    cmt(cfg, '1. Postfix ? error propagation with Result/Option & defer cleanup'),
    ...fmtBlock(cfg, `${k.fn} parse_port(raw)`, [
      `const n = try_call(${k.fn}() => int(raw))?${s}`,
      ...fmtBlock(cfg, `${k.if} n < 1 ${k.or} n > 65535`, [
        `${k.return} err("port out of range")${s}`,
      ]),
      `${k.return} ok(n)${s}`,
    ]),
    ...fmtBlock(cfg, `${k.fn} connect_label(host_opt, raw_port)`, [
      `defer ${k.print}("cleanup: closed probe")${s}`,
      `const h = host_opt?${s}`,
      `const p = parse_port(raw_port)?${s}`,
      `${k.return} ok(h + ":" + str(p))${s}`,
    ]),
    `${k.print}("Ok path:", json_stringify(connect_label(some("api.kovrent.dev"), "443")))${s}`,
    `${k.print}("Err path:", json_stringify(connect_label(some("api.kovrent.dev"), "99999")))${s}`,
    `${k.print}("None path:", json_stringify(connect_label(option_from(${k.null}), "443")))${s}`,
    '',
    cmt(cfg, '2. Railway-oriented pipelines with result_and_then, result_or_else & pipe_result'),
    `const step1 = result_and_then(ok(20), ${k.fn}(x) => ok(x + 2))${s}`,
    `const recovered = result_or_else(err("timeout"), ${k.fn}(e) => ok("fallback:" + e))${s}`,
    `${k.print}("Combinators:", json_stringify(step1), "|", json_stringify(recovered))${s}`,
    `const piped = pipe_result(ok(5), [${k.fn}(x) => ok(x * 3), ${k.fn}(x) => ok(x + 1)])${s}`,
    `const short_circ = pipe_result(ok(5), [${k.fn}(x) => err("stopped"), ${k.fn}(x) => ok(x * 99)])${s}`,
    `${k.print}("Pipeline:", json_stringify(piped), "|", json_stringify(short_circ))${s}`,
    '',
    cmt(cfg, '3. Deep clone isolation, structural equality & dbg()/tap()'),
    `const orig = { "user": { "name": "Ada" }, "tags": ["rust", "js"] }${s}`,
    `const copy = clone(orig)${s}`,
    `copy.user.name = "Grace"${s}`,
    `${k.print}("Isolated clone:", orig.user.name, copy.user.name, "| eq:", deep_equal(orig, copy))${s}`,
    `${k.print}("Deep equal:", deep_equal([1, { "a": 2 }], [1, { "a": 2 }]))${s}`,
    `const total = dbg("total", tap(21, ${k.fn}(x) => ${k.print}("tap:", x)) * 2)${s}`,
    `${k.print}("Final:", total)${s}`,
  ].join('\n');
}

export function buildFullstackV38Example(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  return [
    cmt(cfg, `${cfg.name} v3.8 — Full-Stack Tables, HTML/CSS/Markdown, CSV/ETL, Cron & Diff`),
    '',
    cmt(cfg, '1. Embedded relational tables with CRUD, predicate filters & JOIN'),
    `const users = table_create("users", ["id", "name", "role"])${s}`,
    `const u1 = table_insert(users, { "name": "Ada", "role": "admin" })${s}`,
    `const u2 = table_insert(users, { "name": "Grace", "role": "member" })${s}`,
    `const orders = table_create("orders", ["id", "user_id", "amount"])${s}`,
    `table_insert(orders, { "user_id": u1.id, "amount": 120 })${s}`,
    `table_insert(orders, { "user_id": u1.id, "amount": 80 })${s}`,
    `table_insert(orders, { "user_id": u2.id, "amount": 45 })${s}`,
    `const joined = table_join(orders, users, "user_id", "id", "inner")${s}`,
    `${k.print}("Join count:", len(joined), "| Revenue by user:", json_stringify(pivot_sum(joined, "name", "amount")))${s}`,
    `const top = table_select(orders, { "where": ${k.fn}(r) => r.amount >= 50, "order_by": "amount", "desc": ${k.true}, "columns": ["id", "amount"] })${s}`,
    `${k.print}("Top orders:", json_stringify(top))${s}`,
    `table_update(users, { "id": u2.id }, { "role": "editor" })${s}`,
    `${k.print}("Roles:", json_stringify(pluck(table_select(users, { "order_by": "id" }), "role")))${s}`,
    '',
    cmt(cfg, '2. SSR HTML, CSS & Markdown rendering (XSS-safe)'),
    `const css = css_rule(".hero", { "color": "#1d4ed8", "font-family": "system-ui" })${s}`,
    `const article = markdown_to_html("# Launch Notes\\n\\nBuilt with **Kovrent v3.8** and [docs](/docs).")${s}`,
    `const body = html_el("main", { "class": "hero" }, [html_raw(article)])${s}`,
    `const page = html_doc("Kovrent Site", body, { "css": css, "description": "Generated in Kovrent" })${s}`,
    `${k.print}("SSR HTML bytes:", len(page), "| Slug:", slugify("Launch Notes: v3.8!"))${s}`,
    '',
    cmt(cfg, '3. CSV export, chunking & deep flattening'),
    `const csv = csv_stringify(joined, ["name", "role", "amount"])${s}`,
    `${k.print}("CSV header:", take(csv, 16), "| Chunks:", json_stringify(chunk(flatten_deep([1, [2, [3, 4]]]), 2)))${s}`,
    '',
    cmt(cfg, '4. Cron scheduling & LCS line diff'),
    `${k.print}("Cron match:", cron_matches("30 9 * * 1-5", "2027-01-04T09:30:00Z"), cron_matches("30 9 * * 1-5", "2027-01-03T09:30:00Z"))${s}`,
    `const d = diff_lines("a\\nb\\nc", "a\\nB\\nc\\nd")${s}`,
    `${k.print}("Diff entries:", len(d))${s}`,
  ].join('\n');
}

export function buildPowerV40Example(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  return [
    cmt(cfg, `${cfg.name} v4.0 — Spread/Rest Syntax, Map Shorthand, Graphs, FSM, LRU Cache, Search & Matrix`),
    '',
    cmt(cfg, '1. Spread (...), rest params, map shorthand, ??= & **='),
    ...fmtBlock(cfg, `${k.fn} total(label, ...nums)`, [
      `${k.return} label + "=" + str(sum(nums))${s}`,
    ]),
    `const baseNums = [2, 3]${s}`,
    `const allNums = [1, ...baseNums, 4, 5]${s}`,
    `const name = "Ada"${s}`,
    `const role = "architect"${s}`,
    `const baseCfg = { "retries": 2, "host": ${k.null} }${s}`,
    `${k.let} cfg = { ...baseCfg, name, role }${s}`,
    `cfg.host ??= "api.kovrent.dev"${s}`,
    `${k.let} power = 2${s}`,
    `power **= 10${s}`,
    `${k.print}(total("sum", ...allNums), "| host:", cfg.host, "| 2^10:", power)${s}`,
    '',
    cmt(cfg, '2. Weighted graphs: BFS, Dijkstra shortest path & topo sort'),
    `const g = graph_new(${k.true})${s}`,
    `graph_add_edge(g, "parse", "check", 2)${s}`,
    `graph_add_edge(g, "parse", "fmt", 1)${s}`,
    `graph_add_edge(g, "fmt", "check", 2)${s}`,
    `graph_add_edge(g, "check", "emit", 3)${s}`,
    `const sp = graph_shortest_path(g, "parse", "emit")${s}`,
    `const order = graph_topo_sort(g)${s}`,
    `${k.print}("BFS:", json_stringify(graph_bfs(g, "parse")), "| Shortest:", json_stringify(sp))${s}`,
    `${k.print}("Topo:", json_stringify(order))${s}`,
    '',
    cmt(cfg, '3. Finite state machine & bounded LRU cache'),
    `const fsm = fsm_create("idle", { "idle": { "start": "running" }, "running": { "finish": "done" } })${s}`,
    `const t1 = fsm_send(fsm, "start")${s}`,
    `const tBad = fsm_send(fsm, "start")${s}`,
    `${k.print}("FSM:", fsm.state, "| can finish:", fsm_can(fsm, "finish"), "| err?", is_err(tBad))${s}`,
    `const lru = cache_create(2)${s}`,
    `cache_set(lru, "a", 1)${s}`,
    `cache_set(lru, "b", 2)${s}`,
    `cache_get(lru, "a")${s}`,
    `cache_set(lru, "c", 3)${s}`,
    `${k.print}("LRU a/b/c:", cache_get(lru, "a"), cache_get(lru, "b"), cache_get(lru, "c"))${s}`,
    '',
    cmt(cfg, '4. Fuzzy search, BM25 full-text ranking, edit distance & tokens'),
    `const hits = fuzzy_search(["deploy", "debug", "dev"], "dbg")${s}`,
    `const docs = ["Kovrent compiles to fast WebAssembly", "Graph shortest path with Dijkstra", "Fast graph search engine"]${s}`,
    `const ranked = bm25_search(docs, "graph path", 2)${s}`,
    `${k.print}("Edit dist:", levenshtein("kitten", "sitting"), "| Top fuzzy:", hits[0].item, "| BM25 top idx:", ranked[0].index)${s}`,
    '',
    cmt(cfg, '5. Matrix math, lossless RLE compression & histogram'),
    `const prod = mat_mul([[1, 2], [3, 4]], [[5, 6], [7, 8]])${s}`,
    `const tr = mat_transpose([[1, 2, 3], [4, 5, 6]])${s}`,
    `const enc = rle_encode("AAAABBB::11")${s}`,
    `const hist = histogram([1, 2, 2, 5, 8, 9, 10], 3)${s}`,
    `${k.print}("MatMul[0]:", json_stringify(prod[0]), "| Transpose:", json_stringify(tr[0]))${s}`,
    `${k.print}("RLE ok:", rle_decode(enc) == "AAAABBB::11", "| Bins:", len(hist))${s}`,
  ].join('\n');
}

export function buildPowerV41Example(cfg: LanguageConfig): string {
  const k = cfg.keywords;
  const s = stmtEnd(cfg);
  return [
    cmt(cfg, `${cfg.name} v4.1 — Color, Matrix Math, Student's t-test, ANOVA, Cron Next, Base45 & 220 Built-ins`),
    '',
    cmt(cfg, '1. Color formatting & Hex decoding'),
    `const brandColor = color_rgb(255, 128, 0)${s}`,
    `const rgbObj = color_hex(brandColor)${s}`,
    `${k.print}("Brand:", brandColor, "| RGB:", json_stringify(rgbObj))${s}`,
    '',
    cmt(cfg, '2. Matrix algebra: determinant, 2x2 inverse & addition'),
    `const m1 = [[4, 7], [2, 6]]${s}`,
    `const m2 = [[1, 2], [3, 4]]${s}`,
    `const det = matrix_det(m1)${s}`,
    `const inv = matrix_inv(m1)${s}`,
    `const added = matrix_add(m1, m2)${s}`,
    `${k.print}("Det:", det, "| Inv[0]:", json_stringify(inv[0]), "| Add[0]:", json_stringify(added[0]))${s}`,
    '',
    cmt(cfg, "3. Statistics & AI: Student's t-test, One-way ANOVA & k-means clustering"),
    `const sampleA = [10, 12, 14, 15]${s}`,
    `const sampleB = [18, 20, 22, 25]${s}`,
    `const tRes = t_test(sampleA, sampleB)${s}`,
    `const fRes = anova([[10, 12], [14, 15], [18, 20]])${s}`,
    `const clusters = kmeans([[1, 1], [1, 2], [10, 10], [10, 12]], 2)${s}`,
    `${k.print}("t-Stat:", tRes.tStat, "| ANOVA F:", fRes.fStat, "| Centroids:", len(clusters.centroids))${s}`,
    '',
    cmt(cfg, '4. Vector distance, Bézier curves, Euler ODE & FFT magnitude'),
    `const dist = vector_dist([1, 2, 3], [4, 5, 6], "cosine")${s}`,
    `const bz = bezier_point([0, 0], [10, 50], [90, 50], [100, 0], 0.5)${s}`,
    `const euler = solve_euler(10, 0, 1, 4)${s}`,
    `const fft = fft_mag([0, 1, 0, -1, 0, 1, 0, -1])${s}`,
    `${k.print}("Cosine dist:", dist, "| Bezier midpoint:", json_stringify(bz), "| Euler steps:", len(euler), "| FFT bins:", len(fft))${s}`,
    '',
    cmt(cfg, '5. Base45 encoding, Murmur3 hashing, Bloom filters & Schema validation'),
    `const b45 = base45_encode("KOVRENT")${s}`,
    `const dec45 = base45_decode(b45)${s}`,
    `const h3 = hash_murmur3("kovrent_v41")${s}`,
    `const bf = bloom_create(1000, 0.01)${s}`,
    `const valRes = schema_validate({ "name": "Ada", "age": 36 }, { "name": "string", "age": "int" })${s}`,
    `${k.print}("Base45:", b45, "| Decoded:", dec45, "| Murmur3:", h3, "| Bloom size:", bf.size, "| Schema valid:", valRes.valid)${s}`,
  ].join('\n');
}

export const EXAMPLE_PROGRAMS: ExampleProgram[] = [
  {
    id: 'power_v41',
    title: 'v4.1 Color, Matrix, AI Stats & Base45',
    description: 'Color hex/rgb, matrix det/inv/add, Student t-test, ANOVA, k-means, Bézier curves, Euler ODE, Base45 & Murmur3.',
    build: buildPowerV41Example,
  },
  {
    id: 'power_v40',
    title: 'v4.0 Spread, Graphs, FSM & Search',
    description: 'Spread/rest syntax, map shorthand, ??=, **=, Dijkstra graphs, FSM, LRU cache, fuzzy/BM25 search, matrix, RLE & histogram.',
    build: buildPowerV40Example,
  },
  {
    id: 'fullstack_v38',
    title: 'v3.8 Tables, SSR, ETL & Cron',
    description: 'Relational table joins, XSS-safe HTML/CSS/Markdown SSR, CSV export, pivot_sum, slugify, cron_matches, and diff_lines.',
    build: buildFullstackV38Example,
  },
  {
    id: 'rust_safety_v37',
    title: 'v3.7 Safety & ? Operator',
    description: 'Postfix ? error propagation, Result/Option combinators, pipe_result, deep freeze, clone, deep_equal, dbg, and tap.',
    build: buildRustSafetyV37Example,
  },
  {
    id: 'polyglot_v36',
    title: 'v3.6 Polyglot Power',
    description: 'match patterns & guards, const, Ok/Err/Some/None, rate limiter, event bus, percentile, templates, and DevOps helpers.',
    build: buildPolyglotV36Example,
  },
  {
    id: 'backend_api',
    title: 'Backend API, Middleware & Auth',
    description: 'HTTP router(), use() middleware, group() prefixes, validate(), HS256 JWT, and parse_args().',
    build: buildBackendApiExample,
  },
  {
    id: 'modern_v35',
    title: 'v3.5 Modern Syntax',
    description: 'Default params, destructuring, defer cleanup, ranges (1..=6), ??, ?., ternary, and retry().',
    build: buildModernV35Example,
  },
  {
    id: 'replay_mocks',
    title: 'Replay, Mocks & WASM',
    description: 'with_mock() sandboxes, requires/ensures contracts, and WASM export.',
    build: buildReplayMocksExample,
  },
  {
    id: 'ecosystem_threads',
    title: 'Threads, Crypto & Build',
    description: 'parallel_map() worker threads, SHA-256/HMAC, and standalone bundling.',
    build: buildEcosystemThreadsExample,
  },
  {
    id: 'tic_tac_toe',
    title: 'Tic-Tac-Toe',
    description: 'Interactive game using input(), try/catch, and smart AI.',
    build: buildTicTacToeExample,
  },
  {
    id: 'unit_tests',
    title: 'Testing & Debug',
    description: 'Built-in test_case() + expect() assertions and time-travel Debug.',
    build: buildTestingExample,
  },
  {
    id: 'effects_props',
    title: 'Effects & Property Tests',
    description: 'Pure/effect tracking, prop_test() shrinking, and AI JSON specs.',
    build: buildEffectsAndPropsExample,
  },
  {
    id: 'data_ai',
    title: 'Data, DB & AI Stats',
    description: 'CSV, regex, persistent KV store, cosine similarity, and regression.',
    build: buildDataAndAiExample,
  },
  {
    id: 'errors_and_types',
    title: 'Errors, Types & JSON',
    description: 'try/catch/finally, throw, runtime type checking, and JSON helpers.',
    build: buildErrorsAndTypesExample,
  },
  {
    id: 'hello',
    title: 'Hello World',
    description: 'Variables, functions, strings, and conditionals.',
    build: buildHelloExample,
  },
  {
    id: 'fibonacci',
    title: 'Fibonacci',
    description: 'Recursive functions, lists, and loops.',
    build: buildFibonacciExample,
  },
  {
    id: 'checklist',
    title: 'Launch Checklist',
    description: 'Classes, instance state, and methods.',
    build: buildClassExample,
  },
  {
    id: 'fizzbuzz',
    title: 'FizzBuzz',
    description: 'Ranges and chained conditional branches.',
    build: buildFizzBuzzExample,
  },
  {
    id: 'pipeline',
    title: 'Data Pipeline',
    description: 'Higher-order functions, maps, and pipe operator.',
    build: buildPipelineExample,
  },
  {
    id: 'error-demo',
    title: 'Error Diagnostics',
    description: 'Preview line-exact error reporting and hints.',
    build: buildErrorDemoExample,
  },
];

export function sanitizeExtension(ext: string): string {
  return ext.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 8) || 'lang';
}

export function sanitizeCli(cmd: string): string {
  return cmd.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase().slice(0, 24) || 'mylang';
}

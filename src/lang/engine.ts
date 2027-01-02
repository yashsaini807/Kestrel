import type {
  BindingPattern,
  DiagnosticError,
  EffectKind,
  EffectReport,
  Expr,
  FnStmt,
  FunctionEffects,
  KeywordKey,
  LanguageConfig,
  MatchArm,
  MatchPattern,
  Param,
  Program,
  ReplayCapsule,
  ReplayEntry,
  RunResult,
  ExecuteOptions,
  Stmt,
  Token,
  TraceFrame,
} from './types';
import {
  sha256Hex,
  hmacSha256Hex,
  hmacVerifyHex,
  jwtSignToken,
  jwtVerifyToken,
  parseCliArgs,
  createHttpRouter,
  registerHttpRoute,
  registerHttpMiddleware,
  createRouteGroup,
  makeJsonResponse,
  makeTextResponse,
  makeHtmlResponse,
  dispatchHttpRouter,
  urlEncodeStr,
  urlDecodeStr,
  queryParseMap,
  queryStringifyMap,
  validatePayload,
  makeOk,
  makeErr,
  makeSome,
  makeNone,
  isTaggedOk,
  isTaggedErr,
  unwrapTaggedOr,
  unwrapTagged,
  createRateLimiter,
  checkRateLimit,
  createEventBus,
  registerBusHandler,
  emitBusEvent,
  calcPercentile,
  countFreq,
  takeItems,
  dropItems,
  escapeHtmlStr,
  renderTemplate,
  joinPaths,
  compareSemver,
  parseDurationMs,
  formatBytes,
  matchGlob,
  deepFreezeVal,
  isFrozenVal,
  deepCloneVal,
  deepEqualVal,
  optionFromVal,
  createTableVal,
  insertTableRow,
  selectTableRows,
  updateTableRows,
  deleteTableRows,
  joinTableRows,
  makeHtmlRaw,
  buildHtmlEl,
  buildHtmlDoc,
  renderMarkdownToHtml,
  formatCssRule,
  stringifyCsvRows,
  chunkList,
  calcPivotSum,
  pluckKey,
  flattenDeepList,
  slugifyText,
  parseCronExpr,
  cronMatchesTime,
  diffTextLines,
  createGraphVal,
  addGraphEdge,
  graphBfsOrder,
  graphShortestPath,
  graphTopoSort,
  createFsmVal,
  fsmCanSend,
  fsmSendEvent,
  createCacheVal,
  cacheSetVal,
  cacheGetVal,
  calcLevenshtein,
  tokenizeWordsText,
  fuzzySearchList,
  bm25SearchDocs,
  matrixMul,
  matrixTranspose,
  rleEncodeText,
  rleDecodeText,
  calcHistogram,
  colorRgbToHex,
  colorHexToRgb,
  matrixDet,
  matrixInv,
  studentTTest,
  oneWayAnova,
  cronNextRun,
  vectorDist,
  kmeansCluster,
  cubicBezierPoint,
  murmur3Hash,
  base45Encode,
  base45Decode,
  treeFlatten,
  schemaValidate,
  bloomFilterCreate,
  solveEulerOde,
  fftMagnitude,
  matrixAdd,
  treeMap,
  type KovrentGraph,
  type KovrentFsm,
  type KovrentLruCache,
} from './crypto';

class LangError extends Error {
  phase: 'lex' | 'parse' | 'runtime';
  hint: string;
  line: number;
  col: number;

  constructor(phase: 'lex' | 'parse' | 'runtime', message: string, line: number, col: number, hint = '') {
    super(message);
    this.phase = phase;
    this.line = line;
    this.col = col;
    this.hint = hint;
  }
}

class ReturnSignal {
  value: unknown;
  constructor(value: unknown) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}
class ThrownSignal {
  value: unknown;
  line: number;
  col: number;
  constructor(value: unknown, line: number, col: number) {
    this.value = value;
    this.line = line;
    this.col = col;
  }
}
class NeedInputSignal {
  prompt: string;
  line: number;
  col: number;
  constructor(prompt: string, line: number, col: number) {
    this.prompt = prompt;
    this.line = line;
    this.col = col;
  }
}

function makeRng(seed?: number): () => number {
  if (seed === undefined) return () => Math.random();
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function describeType(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return 'list';
  if (isCallable(v)) return 'fn';
  if (isLangClass(v)) return 'class';
  if (isLangInstance(v)) return v.klass.name;
  if (typeof v === 'object') return 'map';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'str';
  if (typeof v === 'boolean') return 'bool';
  return typeof v;
}

function matchesType(v: unknown, typeAnn: string): boolean {
  const t = typeAnn.trim();
  if (!t || t === 'any' || t === 'void') return true;
  if (t === 'int') return typeof v === 'number' && Number.isInteger(v);
  if (t === 'float' || t === 'num' || t === 'number') return typeof v === 'number' && !Number.isNaN(v);
  if (t === 'str' || t === 'string') return typeof v === 'string';
  if (t === 'bool' || t === 'boolean') return typeof v === 'boolean';
  if (t === 'list') return Array.isArray(v);
  if (t === 'map') return isPlainMap(v);
  if (t === 'fn') return isCallable(v);
  if (t === 'null') return v === null || v === undefined;
  if (isLangInstance(v)) return v.klass.name === t;
  return true;
}

function assertType(v: unknown, typeAnn: string | undefined, label: string, line: number, col: number, config: LanguageConfig): void {
  if (!config.typeAnnotations || !typeAnn) return;
  if (!matchesType(v, typeAnn)) {
    throw new LangError(
      'runtime',
      `Type error: ${label} expected "${typeAnn}", got "${describeType(v)}".`,
      line,
      col,
      `Provide a value of type "${typeAnn}" or change the annotation on ${label}.`
    );
  }
}

interface Callable {
  __callable: true;
  name: string;
  arity?: number;
  call: (args: unknown[], line: number, col: number) => unknown;
}

interface LangClass {
  __class: true;
  name: string;
  methods: Map<string, FnStmt>;
  env: Env;
}

interface LangInstance {
  __instance: true;
  klass: LangClass;
  fields: Map<string, unknown>;
}

function isCallable(v: unknown): v is Callable {
  return typeof v === 'object' && v !== null && (v as Callable).__callable === true;
}

function isLangClass(v: unknown): v is LangClass {
  return typeof v === 'object' && v !== null && (v as LangClass).__class === true;
}

function isLangInstance(v: unknown): v is LangInstance {
  return typeof v === 'object' && v !== null && (v as LangInstance).__instance === true;
}

function isPlainMap(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && !isCallable(v) && !isLangClass(v) && !isLangInstance(v);
}

export class Env {
  values = new Map<string, unknown>();
  consts = new Set<string>();
  parent: Env | null;

  constructor(parent: Env | null = null) {
    this.parent = parent;
  }

  define(name: string, value: unknown, isConst = false): void {
    this.values.set(name, value);
    if (isConst) this.consts.add(name);
    else this.consts.delete(name);
  }

  hasOwn(name: string): boolean {
    return this.values.has(name);
  }

  get(name: string, line: number, col: number, hintFn?: () => string): unknown {
    if (this.values.has(name)) {
      return this.values.get(name);
    }
    if (this.parent) {
      return this.parent.get(name, line, col, hintFn);
    }
    throw new LangError(
      'runtime',
      `Unknown name "${name}".`,
      line,
      col,
      hintFn ? hintFn() : `Check the spelling of "${name}" or declare it before using it.`
    );
  }

  assign(name: string, value: unknown, line: number, col: number): void {
    if (this.values.has(name)) {
      if (this.consts.has(name)) {
        throw new LangError(
          'runtime',
          `Cannot reassign immutable const "${name}".`,
          line,
          col,
          `Use "${name}" as a read-only constant, or declare it with "let" if it needs to change.`
        );
      }
      this.values.set(name, value);
      return;
    }
    if (this.parent) {
      this.parent.assign(name, value, line, col);
      return;
    }
    throw new LangError(
      'runtime',
      `Cannot assign to undeclared variable "${name}".`,
      line,
      col,
      `Declare "${name}" first using your variable keyword.`
    );
  }

  allNames(): string[] {
    const names = new Set<string>(this.values.keys());
    if (this.parent) {
      for (const n of this.parent.allNames()) names.add(n);
    }
    return Array.from(names);
  }
}

function buildDiagnostic(source: string, err: LangError): DiagnosticError {
  const lines = source.split('\n');
  const safeLine = Math.max(1, Math.min(err.line || 1, lines.length));
  return {
    phase: err.phase,
    message: err.message,
    hint: err.hint || 'Review the highlighted line and try again.',
    line: safeLine,
    col: Math.max(1, err.col || 1),
    sourceLine: lines[safeLine - 1] ?? '',
  };
}

function buildReverseKeywordMap(config: LanguageConfig): Map<string, KeywordKey> {
  const map = new Map<string, KeywordKey>();
  (Object.keys(config.keywords) as KeywordKey[]).forEach((canonical) => {
    const word = config.keywords[canonical]?.trim();
    if (word) map.set(word, canonical);
  });
  return map;
}

function isAlpha(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isAlphaNum(ch: string): boolean {
  return isAlpha(ch) || isDigit(ch);
}

export function tokenize(source: string, config: LanguageConfig): Token[] {
  const tokens: Token[] = [];
  const kwMap = buildReverseKeywordMap(config);
  const normalized = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const len = normalized.length;
  let i = 0;
  let line = 1;
  let col = 1;

  const indentStack: number[] = [0];
  let atLineStart = true;
  let bracketDepth = 0;

  const advance = () => {
    const ch = normalized[i++];
    if (ch === '\n') {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };

  const peek = (offset = 0) => normalized[i + offset] ?? '';

  while (i < len) {
    if (atLineStart && config.blockStyle === 'indent' && bracketDepth === 0) {
      let spaces = 0;
      let startCol = col;
      while (i < len && (peek() === ' ' || peek() === '\t')) {
        spaces += peek() === '\t' ? 2 : 1;
        advance();
      }
      // Ignore blank lines or comment-only lines for indentation
      if (peek() === '\n') {
        advance();
        continue;
      }
      if (
        (config.commentStyle === 'hash' && peek() === '#') ||
        (config.commentStyle === 'slash' && peek() === '/' && peek(1) === '/')
      ) {
        while (i < len && peek() !== '\n') advance();
        if (peek() === '\n') advance();
        continue;
      }
      if (i >= len) break;

      const currentIndent = indentStack[indentStack.length - 1];
      if (spaces > currentIndent) {
        indentStack.push(spaces);
        tokens.push({ kind: 'INDENT', lexeme: 'INDENT', line, col: startCol });
      } else if (spaces < currentIndent) {
        while (indentStack.length > 1 && indentStack[indentStack.length - 1] > spaces) {
          indentStack.pop();
          tokens.push({ kind: 'DEDENT', lexeme: 'DEDENT', line, col: startCol });
        }
        if (indentStack[indentStack.length - 1] !== spaces) {
          throw new LangError(
            'lex',
            `Inconsistent indentation (${spaces} spaces).`,
            line,
            startCol,
            `Align this line with an outer block level (expected ${indentStack[indentStack.length - 1]} spaces).`
          );
        }
      }
      atLineStart = false;
    }

    const ch = peek();

    if (ch === ' ' || ch === '\t') {
      advance();
      continue;
    }

    if (ch === '\n') {
      if (bracketDepth === 0) {
        if (tokens.length > 0 && tokens[tokens.length - 1].kind !== 'NEWLINE' && tokens[tokens.length - 1].kind !== 'INDENT') {
          tokens.push({ kind: 'NEWLINE', lexeme: '\\n', line, col });
        }
        atLineStart = true;
      }
      advance();
      continue;
    }

    // Comments
    if (
      (config.commentStyle === 'hash' && ch === '#') ||
      (config.commentStyle === 'slash' && ch === '/' && peek(1) === '/')
    ) {
      while (i < len && peek() !== '\n') advance();
      continue;
    }

    if (ch === '/' && peek(1) === '*') {
      const sl = line;
      const sc = col;
      advance();
      advance();
      let closed = false;
      while (i < len) {
        if (peek() === '*' && peek(1) === '/') {
          advance();
          advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        throw new LangError('lex', 'Unterminated block comment.', sl, sc, 'Add */ to close the comment.');
      }
      continue;
    }

    // Strings
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const sl = line;
      const sc = col;
      advance();
      let str = '';
      let closed = false;
      while (i < len) {
        const c = peek();
        if (c === quote) {
          advance();
          closed = true;
          break;
        }
        if (c === '\n') {
          throw new LangError(
            'lex',
            'Unterminated string literal.',
            sl,
            sc,
            `Close the string with ${quote} before the end of the line.`
          );
        }
        if (c === '\\') {
          advance();
          const esc = advance();
          if (esc === 'n') str += '\n';
          else if (esc === 't') str += '\t';
          else if (esc === 'r') str += '\r';
          else if (esc === '\\') str += '\\';
          else if (esc === '"') str += '"';
          else if (esc === "'") str += "'";
          else if (esc === '{') str += '\\{';
          else str += esc;
        } else {
          str += advance();
        }
      }
      if (!closed) {
        throw new LangError('lex', 'Unterminated string literal.', sl, sc, `Add a closing ${quote} quote.`);
      }
      tokens.push({ kind: 'STRING', lexeme: `${quote}${str}${quote}`, value: str, line: sl, col: sc });
      continue;
    }

    // Numbers
    if (isDigit(ch)) {
      const sl = line;
      const sc = col;
      let raw = '';
      let hasDot = false;
      while (i < len && (isDigit(peek()) || (peek() === '.' && !hasDot && isDigit(peek(1))))) {
        if (peek() === '.') hasDot = true;
        raw += advance();
      }
      tokens.push({ kind: 'NUMBER', lexeme: raw, value: Number(raw), line: sl, col: sc });
      continue;
    }

    // Identifiers & Keywords
    if (isAlpha(ch)) {
      const sl = line;
      const sc = col;
      let raw = '';
      while (i < len && isAlphaNum(peek())) {
        raw += advance();
      }
      const canonical = kwMap.get(raw);
      if (canonical) {
        tokens.push({ kind: 'KEYWORD', lexeme: raw, value: canonical, line: sl, col: sc });
      } else {
        tokens.push({ kind: 'IDENT', lexeme: raw, value: raw, line: sl, col: sc });
      }
      continue;
    }

    // Multi-char operators
    const two = ch + peek(1);
    const sl = line;
    const sc = col;
    if (two === '..') {
      advance();
      advance();
      if (peek() === '.') {
        advance();
        tokens.push({ kind: 'OP', lexeme: '...', line: sl, col: sc });
      } else if (peek() === '=') {
        advance();
        tokens.push({ kind: 'OP', lexeme: '..=', line: sl, col: sc });
      } else {
        tokens.push({ kind: 'OP', lexeme: '..', line: sl, col: sc });
      }
      continue;
    }
    if (two === '??' && peek(2) === '=') {
      advance();
      advance();
      advance();
      tokens.push({ kind: 'OP', lexeme: '??=', line: sl, col: sc });
      continue;
    }
    if (two === '**' && peek(2) === '=') {
      advance();
      advance();
      advance();
      tokens.push({ kind: 'OP', lexeme: '**=', line: sl, col: sc });
      continue;
    }
    if (
      two === '==' ||
      two === '!=' ||
      two === '<=' ||
      two === '>=' ||
      two === '&&' ||
      two === '||' ||
      two === '->' ||
      two === '=>' ||
      two === '**' ||
      two === '+=' ||
      two === '-=' ||
      two === '*=' ||
      two === '/=' ||
      two === '??' ||
      two === '?.' ||
      (config.pipeOperator && two === '|>')
    ) {
      advance();
      advance();
      tokens.push({ kind: 'OP', lexeme: two, line: sl, col: sc });
      continue;
    }

    // Single-char operators
    if ('+-*/%<>=!?|'.includes(ch)) {
      advance();
      tokens.push({ kind: 'OP', lexeme: ch, line: sl, col: sc });
      continue;
    }

    // Punctuation
    if ('(){}[],.:;'.includes(ch)) {
      if (ch === '(' || ch === '[' || ch === '{') bracketDepth++;
      if ((ch === ')' || ch === ']' || ch === '}') && bracketDepth > 0) bracketDepth--;
      advance();
      tokens.push({ kind: 'PUNCT', lexeme: ch, line: sl, col: sc });
      continue;
    }

    throw new LangError(
      'lex',
      `Unexpected character "${ch}".`,
      line,
      col,
      ch === '#'
        ? 'Your language uses // for comments. Switch Comment Style to "#" in Language Design if you prefer hash comments.'
        : ch === '|'
        ? 'Enable the Pipe Operator (|>) in Language Design to use pipelines.'
        : 'Remove this character or wrap it in quotes if you meant a string.'
    );
  }

  if (tokens.length > 0 && tokens[tokens.length - 1].kind !== 'NEWLINE') {
    tokens.push({ kind: 'NEWLINE', lexeme: '\\n', line, col });
  }
  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ kind: 'DEDENT', lexeme: 'DEDENT', line, col });
  }
  tokens.push({ kind: 'EOF', lexeme: 'EOF', line, col });
  return tokens;
}

class Parser {
  private tokens: Token[];
  private pos = 0;
  private config: LanguageConfig;

  constructor(tokens: Token[], config: LanguageConfig) {
    this.tokens = tokens;
    this.config = config;
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1];
  }

  private advance(): Token {
    const t = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos++;
    return t;
  }

  private isAtEnd(): boolean {
    return this.peek().kind === 'EOF';
  }

  private checkKw(canonical: KeywordKey): boolean {
    const t = this.peek();
    return t.kind === 'KEYWORD' && t.value === canonical;
  }

  private matchKw(canonical: KeywordKey): Token | null {
    if (this.checkKw(canonical)) return this.advance();
    return null;
  }

  private checkPunct(p: string): boolean {
    const t = this.peek();
    return t.kind === 'PUNCT' && t.lexeme === p;
  }

  private matchPunct(p: string): Token | null {
    if (this.checkPunct(p)) return this.advance();
    return null;
  }

  private checkOp(op: string): boolean {
    const t = this.peek();
    return t.kind === 'OP' && t.lexeme === op;
  }

  private matchOp(op: string): Token | null {
    if (this.checkOp(op)) return this.advance();
    return null;
  }

  private skipNewlines(): void {
    while (this.peek().kind === 'NEWLINE') this.advance();
  }

  private consumeStatementEnd(optionalInBlockEnd = false): void {
    const t = this.peek();
    if (t.kind === 'PUNCT' && t.lexeme === ';') {
      this.advance();
      this.skipNewlines();
      return;
    }
    if (t.kind === 'NEWLINE') {
      if (this.config.requireSemicolons && !optionalInBlockEnd) {
        const prev = this.tokens[Math.max(0, this.pos - 1)];
        throw new LangError(
          'parse',
          'Missing semicolon ";" at end of statement.',
          prev.line,
          prev.col + prev.lexeme.length,
          `Add ";" at the end of the line, or disable "Require Semicolons" in Language Design.`
        );
      }
      this.skipNewlines();
      return;
    }
    if (
      t.kind === 'EOF' ||
      t.kind === 'DEDENT' ||
      this.checkPunct('}') ||
      this.checkKw('end') ||
      this.checkKw('else') ||
      this.checkKw('elif') ||
      this.checkKw('catch') ||
      this.checkKw('finally')
    ) {
      return;
    }
    if (this.config.requireSemicolons) {
      throw new LangError(
        'parse',
        `Expected ";" before "${t.lexeme}".`,
        t.line,
        t.col,
        'Separate statements with a semicolon ";".'
      );
    }
  }

  private expectIdent(context: string): Token {
    const t = this.peek();
    if (t.kind === 'IDENT' || (t.kind === 'KEYWORD' && (t.value === 'print' || t.value === 'end'))) {
      return this.advance();
    }
    throw new LangError(
      'parse',
      `Expected ${context}, got "${t.lexeme}".`,
      t.line,
      t.col,
      `Provide a valid identifier name here (letters, digits, and underscores).`
    );
  }

  private expectPunct(p: string, hint: string): Token {
    const t = this.peek();
    if (t.kind === 'PUNCT' && t.lexeme === p) return this.advance();
    throw new LangError('parse', `Expected "${p}", got "${t.lexeme}".`, t.line, t.col, hint);
  }

  private parseTypeAnnotation(): string | undefined {
    if (!this.config.typeAnnotations) return undefined;
    if (this.matchPunct(':')) {
      const t = this.expectIdent('type name');
      return t.lexeme;
    }
    return undefined;
  }

  private parseReturnType(): string | undefined {
    if (!this.config.typeAnnotations) return undefined;
    if (this.matchOp('->')) {
      const t = this.expectIdent('return type name');
      return t.lexeme;
    }
    return undefined;
  }

  parseProgram(): Program {
    const body: Stmt[] = [];
    this.skipNewlines();
    while (!this.isAtEnd()) {
      body.push(this.parseStmt());
      this.skipNewlines();
    }
    return { kind: 'Program', body };
  }

  private parseBlock(kind: 'block' | 'if' | 'try'): Stmt[] {
    const body: Stmt[] = [];

    if (this.config.blockStyle === 'braces') {
      this.expectPunct('{', 'Open the block with "{" (or change Block Style in Language Design).');
      this.skipNewlines();
      while (!this.checkPunct('}') && !this.isAtEnd()) {
        body.push(this.parseStmt());
        this.skipNewlines();
      }
      this.expectPunct('}', 'Close the block with "}".');
      return body;
    }

    if (this.config.blockStyle === 'indent') {
      this.expectPunct(':', 'End the block header with ":" before the indented lines.');
      this.skipNewlines();
      if (this.peek().kind !== 'INDENT') {
        // Support inline single-line suite: `if x: return x`
        if (!this.isAtEnd() && this.peek().kind !== 'DEDENT') {
          body.push(this.parseStmt());
          return body;
        }
        const t = this.peek();
        throw new LangError(
          'parse',
          'Expected an indented block.',
          t.line,
          t.col,
          'Indent the lines inside this block by 2 or 4 spaces.'
        );
      }
      this.advance(); // INDENT
      this.skipNewlines();
      while (this.peek().kind !== 'DEDENT' && !this.isAtEnd()) {
        body.push(this.parseStmt());
        this.skipNewlines();
      }
      if (this.peek().kind === 'DEDENT') this.advance();
      return body;
    }

    // keywords (do / end style: header newline body... end)
    this.skipNewlines();
    while (!this.isAtEnd()) {
      if (this.checkKw('end')) break;
      if (kind === 'if' && (this.checkKw('elif') || this.checkKw('else'))) break;
      if (kind === 'try' && (this.checkKw('catch') || this.checkKw('finally'))) break;
      body.push(this.parseStmt());
      this.skipNewlines();
    }
    return body;
  }

  private parseParams(): Param[] {
    const params: Param[] = [];
    this.expectPunct('(', 'Function parameters must be wrapped in parentheses "()".');
    if (!this.checkPunct(')')) {
      do {
        if (this.checkPunct(')')) break;
        const isRest = this.matchOp('...') !== null;
        const name = this.expectIdent(isRest ? 'rest parameter name' : 'parameter name').lexeme;
        const typeAnn = this.parseTypeAnnotation();
        let defaultValue: Expr | undefined;
        if (!isRest && this.matchOp('=')) {
          defaultValue = this.parseExpr();
        }
        params.push({ name, typeAnn, defaultValue, isRest: isRest || undefined });
        if (isRest) {
          if (this.checkPunct(',')) {
            const ct = this.peek();
            throw new LangError('parse', 'Rest parameter must be the last parameter.', ct.line, ct.col, 'Move "...' + name + '" to the end of the parameter list.');
          }
          break;
        }
      } while (this.matchPunct(','));
    }
    this.expectPunct(')', 'Close the parameter list with ")".');
    return params;
  }

  private parseBindingPattern(): BindingPattern {
    if (this.matchPunct('[')) {
      const names: string[] = [];
      if (!this.checkPunct(']')) {
        do {
          if (this.checkPunct(']')) break;
          names.push(this.expectIdent('destructuring variable name').lexeme);
        } while (this.matchPunct(','));
      }
      this.expectPunct(']', 'Close list destructuring pattern with "]".');
      return { kind: 'ListPat', names };
    }
    this.expectPunct('{', 'Open map destructuring pattern with "{".');
    const keys: string[] = [];
    if (!this.checkPunct('}')) {
      do {
        if (this.checkPunct('}')) break;
        keys.push(this.expectIdent('destructuring property name').lexeme);
      } while (this.matchPunct(','));
    }
    this.expectPunct('}', 'Close map destructuring pattern with "}".');
    return { kind: 'MapPat', keys };
  }

  private parseStmt(): Stmt {
    this.skipNewlines();
    const t = this.peek();

    const isConstDecl =
      t.kind === 'IDENT' &&
      t.lexeme === 'const' &&
      (this.peek(1).kind === 'IDENT' ||
        (this.peek(1).kind === 'PUNCT' && (this.peek(1).lexeme === '[' || this.peek(1).lexeme === '{')));

    if (this.matchKw('let') || (isConstDecl && this.advance())) {
      const isConst = isConstDecl;
      if (this.checkPunct('[') || this.checkPunct('{')) {
        const pattern = this.parseBindingPattern();
        if (!this.matchOp('=')) {
          const next = this.peek();
          throw new LangError(
            'parse',
            'Expected "=" after destructuring pattern.',
            next.line,
            next.col,
            `Initialize destructured bindings with "${isConst ? 'const' : this.config.keywords.let} [...] = value".`
          );
        }
        const init = this.parseExpr();
        this.consumeStatementEnd();
        return { kind: 'DestructDecl', pattern, isConst, init, line: t.line, col: t.col };
      }
      const nameTok = this.expectIdent('variable name');
      const typeAnn = this.parseTypeAnnotation();
      if (!this.matchOp('=')) {
        const next = this.peek();
        throw new LangError(
          'parse',
          `Expected "=" after variable name "${nameTok.lexeme}".`,
          next.line,
          next.col,
          `Initialize variables with "${isConst ? 'const' : this.config.keywords.let} ${nameTok.lexeme} = value".`
        );
      }
      const init = this.parseExpr();
      this.consumeStatementEnd();
      return { kind: 'VarDecl', name: nameTok.lexeme, typeAnn, isConst, init, line: t.line, col: t.col };
    }

    if (this.matchKw('fn')) {
      return this.parseFnDecl(t.line, t.col);
    }

    if (this.matchKw('class')) {
      const nameTok = this.expectIdent('class name');
      const methods: FnStmt[] = [];
      if (this.config.blockStyle === 'braces') {
        this.expectPunct('{', 'Open the class body with "{".');
        this.skipNewlines();
        while (!this.checkPunct('}') && !this.isAtEnd()) {
          const mt = this.peek();
          this.matchKw('fn'); // optional fn keyword inside class or required
          if (mt.kind === 'KEYWORD' && mt.value === 'fn') {
            methods.push(this.parseFnDecl(mt.line, mt.col));
          } else {
            throw new LangError(
              'parse',
              `Expected method definition starting with "${this.config.keywords.fn}" inside class "${nameTok.lexeme}".`,
              mt.line,
              mt.col,
              `Define methods as "${this.config.keywords.fn} init(...)".`
            );
          }
          this.skipNewlines();
        }
        this.expectPunct('}', 'Close the class body with "}".');
      } else if (this.config.blockStyle === 'indent') {
        this.expectPunct(':', 'End the class header with ":".');
        this.skipNewlines();
        if (this.peek().kind !== 'INDENT') {
          throw new LangError('parse', 'Expected an indented class body.', t.line, t.col, 'Indent methods inside the class.');
        }
        this.advance();
        this.skipNewlines();
        while (this.peek().kind !== 'DEDENT' && !this.isAtEnd()) {
          const mt = this.peek();
          if (this.matchKw('fn')) {
            methods.push(this.parseFnDecl(mt.line, mt.col));
          } else {
            throw new LangError(
              'parse',
              `Expected method definition starting with "${this.config.keywords.fn}".`,
              mt.line,
              mt.col,
              `Start every method with "${this.config.keywords.fn}".`
            );
          }
          this.skipNewlines();
        }
        if (this.peek().kind === 'DEDENT') this.advance();
      } else {
        this.skipNewlines();
        while (!this.checkKw('end') && !this.isAtEnd()) {
          const mt = this.peek();
          if (this.matchKw('fn')) {
            methods.push(this.parseFnDecl(mt.line, mt.col));
          } else {
            throw new LangError(
              'parse',
              `Expected method definition starting with "${this.config.keywords.fn}".`,
              mt.line,
              mt.col,
              `Start every method with "${this.config.keywords.fn}".`
            );
          }
          this.skipNewlines();
        }
        if (!this.matchKw('end')) {
          throw new LangError(
            'parse',
            `Expected "${this.config.keywords.end}" to close class "${nameTok.lexeme}".`,
            t.line,
            t.col,
            `Add "${this.config.keywords.end}" at the end of the class.`
          );
        }
      }
      this.skipNewlines();
      return { kind: 'ClassDecl', name: nameTok.lexeme, methods, line: t.line, col: t.col };
    }

    if (this.matchKw('if')) {
      const branches: { test: Expr; body: Stmt[] }[] = [];
      const test = this.parseExpr();
      const body = this.parseBlock('if');
      branches.push({ test, body });

      let elseBody: Stmt[] | null = null;
      this.skipNewlines();
      while (this.matchKw('elif')) {
        const etest = this.parseExpr();
        const ebody = this.parseBlock('if');
        branches.push({ test: etest, body: ebody });
        this.skipNewlines();
      }
      if (this.matchKw('else')) {
        elseBody = this.parseBlock('block');
      }
      if (this.config.blockStyle === 'keywords') {
        if (!this.matchKw('end')) {
          const cur = this.peek();
          throw new LangError(
            'parse',
            `Expected "${this.config.keywords.end}" to close "${this.config.keywords.if}" block.`,
            cur.line,
            cur.col,
            `Keyword-block mode requires "${this.config.keywords.end}" after every conditional.`
          );
        }
      }
      this.skipNewlines();
      return { kind: 'If', branches, elseBody, line: t.line, col: t.col };
    }

    if (this.matchKw('for')) {
      let varName = '_';
      let pattern: BindingPattern | undefined;
      if (this.checkPunct('[') || this.checkPunct('{')) {
        pattern = this.parseBindingPattern();
        varName = pattern.kind === 'ListPat' ? (pattern.names[0] ?? '_') : (pattern.keys[0] ?? '_');
      } else {
        varName = this.expectIdent('loop variable name').lexeme;
      }
      if (!this.matchKw('in')) {
        const cur = this.peek();
        throw new LangError(
          'parse',
          `Expected "${this.config.keywords.in}" after "${varName}".`,
          cur.line,
          cur.col,
          `Write loops as "${this.config.keywords.for} item ${this.config.keywords.in} list".`
        );
      }
      const iterable = this.parseExpr();
      const body = this.parseBlock('block');
      if (this.config.blockStyle === 'keywords' && !this.matchKw('end')) {
        const cur = this.peek();
        throw new LangError(
          'parse',
          `Expected "${this.config.keywords.end}" to close "${this.config.keywords.for}" loop.`,
          cur.line,
          cur.col,
          `Close the loop with "${this.config.keywords.end}".`
        );
      }
      this.skipNewlines();
      return { kind: 'For', varName, pattern, iterable, body, line: t.line, col: t.col };
    }

    if (this.matchKw('while')) {
      const test = this.parseExpr();
      const body = this.parseBlock('block');
      if (this.config.blockStyle === 'keywords' && !this.matchKw('end')) {
        const cur = this.peek();
        throw new LangError(
          'parse',
          `Expected "${this.config.keywords.end}" to close "${this.config.keywords.while}" loop.`,
          cur.line,
          cur.col,
          `Close the loop with "${this.config.keywords.end}".`
        );
      }
      this.skipNewlines();
      return { kind: 'While', test, body, line: t.line, col: t.col };
    }

    if (this.matchKw('return')) {
      if (
        this.peek().kind === 'NEWLINE' ||
        this.peek().kind === 'EOF' ||
        this.checkPunct(';') ||
        this.checkPunct('}') ||
        this.checkKw('end')
      ) {
        this.consumeStatementEnd();
        return { kind: 'Return', value: null, line: t.line, col: t.col };
      }
      const value = this.parseExpr();
      this.consumeStatementEnd();
      return { kind: 'Return', value, line: t.line, col: t.col };
    }

    if (this.matchKw('print')) {
      const args: Expr[] = [];
      if (this.matchPunct('(')) {
        if (!this.checkPunct(')')) {
          do {
            args.push(this.parseExpr());
          } while (this.matchPunct(','));
        }
        this.expectPunct(')', `Close "${this.config.keywords.print}(...)" with ")".`);
      } else if (
        this.peek().kind !== 'NEWLINE' &&
        this.peek().kind !== 'EOF' &&
        !this.checkPunct(';')
      ) {
        args.push(this.parseExpr());
        while (this.matchPunct(',')) args.push(this.parseExpr());
      }
      this.consumeStatementEnd();
      return { kind: 'Print', args, line: t.line, col: t.col };
    }

    if (this.matchKw('break')) {
      this.consumeStatementEnd();
      return { kind: 'Break', line: t.line, col: t.col };
    }

    if (this.matchKw('continue')) {
      this.consumeStatementEnd();
      return { kind: 'Continue', line: t.line, col: t.col };
    }

    if (this.matchKw('throw')) {
      const value = this.parseExpr();
      this.consumeStatementEnd();
      return { kind: 'Throw', value, line: t.line, col: t.col };
    }

    if (this.matchKw('import')) {
      const pTok = this.peek();
      if (pTok.kind !== 'STRING') {
        throw new LangError(
          'parse',
          `Expected a quoted module path after "${this.config.keywords.import}".`,
          pTok.line,
          pTok.col,
          `Write imports like: ${this.config.keywords.import} "./math_utils.${this.config.extension}"`
        );
      }
      this.advance();
      this.consumeStatementEnd();
      return { kind: 'Import', path: String(pTok.value ?? ''), line: t.line, col: t.col };
    }

    if (this.matchKw('try')) {
      const tryBody = this.parseBlock('try');
      let catchVar: string | null = null;
      let catchBody: Stmt[] | null = null;
      let finallyBody: Stmt[] | null = null;
      this.skipNewlines();
      if (this.matchKw('catch')) {
        if (this.peek().kind === 'IDENT') {
          catchVar = this.advance().lexeme;
        }
        catchBody = this.parseBlock('try');
        this.skipNewlines();
      }
      if (this.matchKw('finally')) {
        finallyBody = this.parseBlock('block');
      }
      if (!catchBody && !finallyBody) {
        const cur = this.peek();
        throw new LangError(
          'parse',
          `"${this.config.keywords.try}" requires a "${this.config.keywords.catch}" or "${this.config.keywords.finally}" block.`,
          cur.line,
          cur.col,
          `Add "${this.config.keywords.catch} err { ... }" after the "${this.config.keywords.try}" block.`
        );
      }
      if (this.config.blockStyle === 'keywords' && !this.matchKw('end')) {
        const cur = this.peek();
        throw new LangError(
          'parse',
          `Expected "${this.config.keywords.end}" to close "${this.config.keywords.try}" block.`,
          cur.line,
          cur.col,
          `Close the block with "${this.config.keywords.end}".`
        );
      }
      this.skipNewlines();
      return { kind: 'Try', tryBody, catchVar, catchBody, finallyBody, line: t.line, col: t.col };
    }

    if (
      t.kind === 'IDENT' &&
      t.lexeme === 'defer' &&
      !(this.peek(1).kind === 'OP' && ['=', '+=', '-=', '*=', '/=', '**=', '??='].includes(this.peek(1).lexeme)) &&
      !(this.peek(1).kind === 'PUNCT' && ['(', '.', '['].includes(this.peek(1).lexeme))
    ) {
      this.advance();
      const bt = this.peek();
      let bodyStmt: Stmt;
      if (this.matchKw('print')) {
        const args: Expr[] = [];
        if (this.matchPunct('(')) {
          if (!this.checkPunct(')')) {
            do {
              args.push(this.parseExpr());
            } while (this.matchPunct(','));
          }
          this.expectPunct(')', `Close "${this.config.keywords.print}(...)" with ")".`);
        } else if (this.peek().kind !== 'NEWLINE' && this.peek().kind !== 'EOF' && !this.checkPunct(';')) {
          args.push(this.parseExpr());
          while (this.matchPunct(',')) args.push(this.parseExpr());
        }
        this.consumeStatementEnd();
        bodyStmt = { kind: 'Print', args, line: bt.line, col: bt.col };
      } else {
        const dExpr = this.parseExpr();
        const dNext = this.peek();
        if (
          dNext.kind === 'OP' &&
          ['=', '+=', '-=', '*=', '/=', '**=', '??='].includes(dNext.lexeme)
        ) {
          const op = this.advance().lexeme;
          if (dExpr.kind !== 'Ident' && dExpr.kind !== 'Index' && dExpr.kind !== 'Member') {
            throw new LangError('parse', 'Invalid assignment target inside defer.', dNext.line, dNext.col);
          }
          const val = this.parseExpr();
          this.consumeStatementEnd();
          bodyStmt = { kind: 'Assign', target: dExpr, op, value: val, line: bt.line, col: bt.col };
        } else {
          this.consumeStatementEnd();
          bodyStmt = { kind: 'ExprStmt', expr: dExpr, line: bt.line, col: bt.col };
        }
      }
      return { kind: 'Defer', body: bodyStmt, line: t.line, col: t.col };
    }

    const expr = this.parseExpr();
    const next = this.peek();
    if (
      next.kind === 'OP' &&
      ['=', '+=', '-=', '*=', '/=', '**=', '??='].includes(next.lexeme)
    ) {
      const op = this.advance().lexeme;
      if (expr.kind !== 'Ident' && expr.kind !== 'Index' && expr.kind !== 'Member') {
        throw new LangError(
          'parse',
          'Invalid assignment target.',
          next.line,
          next.col,
          'You can only assign to a variable, list index, or object property.'
        );
      }
      const value = this.parseExpr();
      this.consumeStatementEnd();
      return { kind: 'Assign', target: expr, op, value, line: t.line, col: t.col };
    }

    this.consumeStatementEnd();
    return { kind: 'ExprStmt', expr, line: t.line, col: t.col };
  }

  private parseNeedsClause(): EffectKind[] | null {
    if (this.peek().kind !== 'IDENT' || this.peek().lexeme !== 'needs') return null;
    this.advance();
    const valid = new Set<string>(['io', 'fs', 'net', 'db', 'time', 'rand']);
    const first = this.peek();
    if (first.kind === 'IDENT' && first.lexeme === 'pure') {
      this.advance();
      return [];
    }
    const list: EffectKind[] = [];
    while (true) {
      const tok = this.expectIdent('effect capability (pure, io, fs, net, db, time, rand)');
      if (tok.lexeme === 'pure') {
        if (list.length > 0) {
          throw new LangError('parse', 'Cannot combine "pure" with other effects in a needs clause.', tok.line, tok.col, 'Use either "needs pure" or list effects like "needs io, db".');
        }
        return [];
      }
      if (!valid.has(tok.lexeme)) {
        throw new LangError('parse', `Unknown effect capability "${tok.lexeme}".`, tok.line, tok.col, 'Use pure, io, fs, net, db, time, or rand.');
      }
      if (!list.includes(tok.lexeme as EffectKind)) list.push(tok.lexeme as EffectKind);
      if (!this.matchPunct(',')) break;
    }
    return list;
  }

  private parseFnDecl(line: number, col: number): FnStmt {
    const nameTok = this.expectIdent('function name');
    const params = this.parseParams();
    const returnType = this.parseReturnType();
    const declaredEffects = this.parseNeedsClause();
    let requires: Expr | null = null;
    let ensures: Expr | null = null;
    while (this.peek().kind === 'IDENT' && (this.peek().lexeme === 'requires' || this.peek().lexeme === 'ensures')) {
      const kw = this.advance().lexeme;
      const expr = this.parseExpr();
      if (kw === 'requires') requires = expr;
      else ensures = expr;
    }
    if (this.matchOp('=>')) {
      const expr = this.parseExpr();
      this.consumeStatementEnd();
      return {
        kind: 'FnDecl',
        name: nameTok.lexeme,
        params,
        returnType,
        declaredEffects,
        requires,
        ensures,
        body: [{ kind: 'Return', value: expr, line: expr.line, col: expr.col }],
        line,
        col,
      };
    }
    const body = this.parseBlock('block');
    if (this.config.blockStyle === 'keywords' && !this.matchKw('end')) {
      const cur = this.peek();
      throw new LangError(
        'parse',
        `Expected "${this.config.keywords.end}" to close function "${nameTok.lexeme}".`,
        cur.line,
        cur.col,
        `Close the function with "${this.config.keywords.end}".`
      );
    }
    this.skipNewlines();
    return { kind: 'FnDecl', name: nameTok.lexeme, params, returnType, declaredEffects, requires, ensures, body, line, col };
  }

  private parseExpr(): Expr {
    return this.parsePipe();
  }

  private parsePipe(): Expr {
    let expr = this.parseTernary();
    while (this.config.pipeOperator && this.matchOp('|>')) {
      const right = this.parseTernary();
      expr = { kind: 'Binary', op: '|>', left: expr, right, line: expr.line, col: expr.col };
    }
    return expr;
  }

  private parseTernary(): Expr {
    const expr = this.parseCoalesce();
    if (this.matchOp('?')) {
      const consequent = this.parseExpr();
      this.expectPunct(':', 'Separate ternary consequent and fallback branches with ":".');
      const alternate = this.parseTernary();
      return { kind: 'Ternary', test: expr, consequent, alternate, line: expr.line, col: expr.col };
    }
    return expr;
  }

  private parseCoalesce(): Expr {
    let expr = this.parseOr();
    while (this.matchOp('??')) {
      const right = this.parseOr();
      expr = { kind: 'Binary', op: '??', left: expr, right, line: expr.line, col: expr.col };
    }
    return expr;
  }

  private parseOr(): Expr {
    let expr = this.parseAnd();
    while (this.checkKw('or') || this.checkOp('||')) {
      const tok = this.advance();
      const right = this.parseAnd();
      expr = { kind: 'Binary', op: 'or', left: expr, right, line: tok.line, col: tok.col };
    }
    return expr;
  }

  private parseAnd(): Expr {
    let expr = this.parseEquality();
    while (this.checkKw('and') || this.checkOp('&&')) {
      const tok = this.advance();
      const right = this.parseEquality();
      expr = { kind: 'Binary', op: 'and', left: expr, right, line: tok.line, col: tok.col };
    }
    return expr;
  }

  private parseEquality(): Expr {
    let expr = this.parseComparison();
    while (this.checkOp('==') || this.checkOp('!=')) {
      const op = this.advance();
      const right = this.parseComparison();
      expr = { kind: 'Binary', op: op.lexeme, left: expr, right, line: op.line, col: op.col };
    }
    return expr;
  }

  private parseComparison(): Expr {
    let expr = this.parseRange();
    while (this.checkOp('<') || this.checkOp('<=') || this.checkOp('>') || this.checkOp('>=')) {
      const op = this.advance();
      const right = this.parseRange();
      expr = { kind: 'Binary', op: op.lexeme, left: expr, right, line: op.line, col: op.col };
    }
    return expr;
  }

  private parseRange(): Expr {
    let expr = this.parseAdditive();
    while (this.checkOp('..') || this.checkOp('..=')) {
      const op = this.advance();
      const right = this.parseAdditive();
      expr = { kind: 'Binary', op: op.lexeme, left: expr, right, line: op.line, col: op.col };
    }
    return expr;
  }

  private parseAdditive(): Expr {
    let expr = this.parseMultiplicative();
    while (this.checkOp('+') || this.checkOp('-')) {
      const op = this.advance();
      const right = this.parseMultiplicative();
      expr = { kind: 'Binary', op: op.lexeme, left: expr, right, line: op.line, col: op.col };
    }
    return expr;
  }

  private parseMultiplicative(): Expr {
    let expr = this.parsePower();
    while (this.checkOp('*') || this.checkOp('/') || this.checkOp('%')) {
      const op = this.advance();
      const right = this.parsePower();
      expr = { kind: 'Binary', op: op.lexeme, left: expr, right, line: op.line, col: op.col };
    }
    return expr;
  }

  private parsePower(): Expr {
    let expr = this.parseUnary();
    if (this.checkOp('**')) {
      const op = this.advance();
      const right = this.parsePower();
      expr = { kind: 'Binary', op: '**', left: expr, right, line: op.line, col: op.col };
    }
    return expr;
  }

  private parseUnary(): Expr {
    if (this.checkOp('-') || this.checkOp('!') || this.checkKw('not')) {
      const tok = this.advance();
      const op = tok.kind === 'KEYWORD' ? 'not' : tok.lexeme;
      const operand = this.parseUnary();
      return { kind: 'Unary', op, operand, line: tok.line, col: tok.col };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.matchPunct('(')) {
        const args: Expr[] = [];
        if (!this.checkPunct(')')) {
          do {
            if (this.checkOp('...')) {
              const st = this.advance();
              args.push({ kind: 'Spread', argument: this.parseExpr(), line: st.line, col: st.col });
            } else {
              args.push(this.parseExpr());
            }
          } while (this.matchPunct(','));
        }
        this.expectPunct(')', 'Close function call arguments with ")".');
        expr = { kind: 'Call', callee: expr, args, line: expr.line, col: expr.col };
      } else if (this.matchPunct('[')) {
        const index = this.parseExpr();
        this.expectPunct(']', 'Close index brackets with "]".');
        expr = { kind: 'Index', target: expr, index, line: expr.line, col: expr.col };
      } else if (this.matchPunct('.')) {
        const prop = this.expectIdent('property or method name').lexeme;
        expr = { kind: 'Member', target: expr, prop, optional: false, line: expr.line, col: expr.col };
      } else if (this.matchOp('?.')) {
        if (this.matchPunct('[')) {
          const index = this.parseExpr();
          this.expectPunct(']', 'Close index brackets with "]".');
          expr = { kind: 'Index', target: expr, index, optional: true, line: expr.line, col: expr.col };
        } else {
          const prop = this.expectIdent('property or method name').lexeme;
          expr = { kind: 'Member', target: expr, prop, optional: true, line: expr.line, col: expr.col };
        }
      } else if (this.checkOp('?') && !this.isTernaryQuestion()) {
        const tok = this.advance();
        expr = { kind: 'TryProp', operand: expr, line: tok.line, col: tok.col };
      } else {
        break;
      }
    }
    return expr;
  }

  private isTernaryQuestion(): boolean {
    const next = this.peek(1);
    if (
      next.kind === 'EOF' ||
      next.kind === 'NEWLINE' ||
      (next.kind === 'PUNCT' && (next.lexeme === ':' || next.lexeme === ';' || next.lexeme === ',' || next.lexeme === ')' || next.lexeme === ']' || next.lexeme === '}' || next.lexeme === '.')) ||
      (next.kind === 'OP' && (
        next.lexeme === '+' || next.lexeme === '*' || next.lexeme === '/' || next.lexeme === '%' ||
        next.lexeme === '**' || next.lexeme === '==' || next.lexeme === '!=' || next.lexeme === '<' ||
        next.lexeme === '<=' || next.lexeme === '>' || next.lexeme === '>=' || next.lexeme === '&&' ||
        next.lexeme === '||' || next.lexeme === '??' || next.lexeme === '|>' || next.lexeme === '..' ||
        next.lexeme === '..=' || next.lexeme === '?' || next.lexeme === '?.' || next.lexeme === '=>'
      )) ||
      (next.kind === 'KEYWORD' && (next.lexeme === this.config.keywords.and || next.lexeme === this.config.keywords.or))
    ) {
      return false;
    }
    let depth = 0;
    let offset = 1;
    while (offset < 256) {
      const t = this.peek(offset);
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
      offset++;
    }
    return false;
  }

  private parseTemplateParts(raw: string, line: number, col: number): (string | Expr)[] {
    const parts: (string | Expr)[] = [];
    let buf = '';
    let idx = 0;
    while (idx < raw.length) {
      if (raw[idx] === '\\' && raw[idx + 1] === '{') {
        buf += '{';
        idx += 2;
        continue;
      }
      if (raw[idx] === '{') {
        if (buf) {
          parts.push(buf);
          buf = '';
        }
        let depth = 1;
        let exprSrc = '';
        idx++;
        while (idx < raw.length && depth > 0) {
          if (raw[idx] === '{') depth++;
          else if (raw[idx] === '}') depth--;
          if (depth > 0) exprSrc += raw[idx];
          idx++;
        }
        if (depth !== 0) {
          throw new LangError('parse', 'Unclosed "{" inside string interpolation.', line, col, 'Add a matching "}" or disable String Interpolation.');
        }
        let parsedExpr: Expr | null = null;
        if (exprSrc.trim().length > 0) {
          try {
            const subTokens = tokenize(exprSrc.trim(), { ...this.config, blockStyle: 'braces' });
            const subParser = new Parser(subTokens, { ...this.config, blockStyle: 'braces' });
            const cand = subParser.parseExpr();
            subParser.skipNewlines();
            if (subParser.isAtEnd()) parsedExpr = cand;
          } catch {
            parsedExpr = null;
          }
        }
        if (parsedExpr) {
          parts.push(parsedExpr);
        } else {
          buf += `{${exprSrc}}`;
        }
      } else {
        buf += raw[idx];
        idx++;
      }
    }
    if (buf) parts.push(buf);
    return parts;
  }

  private parsePrimary(): Expr {
    const t = this.peek();

    if (t.kind === 'NUMBER') {
      this.advance();
      return { kind: 'Number', value: Number(t.value), line: t.line, col: t.col };
    }

    if (t.kind === 'STRING') {
      this.advance();
      const raw = String(t.value ?? '');
      if (this.config.stringInterpolation && raw.includes('{') && raw.includes('}')) {
        const hasUnescaped = /(^|[^\\])\{/.test(raw);
        if (hasUnescaped) {
          return {
            kind: 'TemplateString',
            parts: this.parseTemplateParts(raw, t.line, t.col),
            line: t.line,
            col: t.col,
          };
        }
      }
      return { kind: 'String', value: raw.replace(/\\\{/g, '{'), line: t.line, col: t.col };
    }

    if (this.matchKw('true')) return { kind: 'Bool', value: true, line: t.line, col: t.col };
    if (this.matchKw('false')) return { kind: 'Bool', value: false, line: t.line, col: t.col };
    if (this.matchKw('null')) return { kind: 'Null', line: t.line, col: t.col };
    if (this.matchKw('this')) return { kind: 'This', line: t.line, col: t.col };

    if (this.matchKw('fn')) {
      const params = this.parseParams();
      this.parseReturnType();
      if (this.matchOp('=>')) {
        const expr = this.parseExpr();
        return {
          kind: 'FnExpr',
          params,
          body: [{ kind: 'Return', value: expr, line: expr.line, col: expr.col }],
          line: t.line,
          col: t.col,
        };
      }
      const body = this.parseBlock('block');
      if (this.config.blockStyle === 'keywords' && !this.matchKw('end')) {
        throw new LangError('parse', `Expected "${this.config.keywords.end}" to close function expression.`, t.line, t.col);
      }
      return { kind: 'FnExpr', params, body, line: t.line, col: t.col };
    }

    if (t.kind === 'IDENT' && t.lexeme === 'match' && this.looksLikeMatchExpr()) {
      this.advance();
      return this.parseMatchExpr(t.line, t.col);
    }

    if (t.kind === 'IDENT' || (t.kind === 'KEYWORD' && t.value === 'print')) {
      this.advance();
      return { kind: 'Ident', name: t.lexeme, line: t.line, col: t.col };
    }

    if (this.matchPunct('(')) {
      const expr = this.parseExpr();
      this.expectPunct(')', 'Close parenthesized expression with ")".');
      return expr;
    }

    if (this.matchPunct('[')) {
      const elements: Expr[] = [];
      if (!this.checkPunct(']')) {
        do {
          if (this.checkPunct(']')) break;
          if (this.checkOp('...')) {
            const st = this.advance();
            elements.push({ kind: 'Spread', argument: this.parseExpr(), line: st.line, col: st.col });
          } else {
            elements.push(this.parseExpr());
          }
        } while (this.matchPunct(','));
      }
      this.expectPunct(']', 'Close list literal with "]".');
      return { kind: 'List', elements, line: t.line, col: t.col };
    }

    if (this.matchPunct('{')) {
      const entries: { key: string; value: Expr; spread?: boolean }[] = [];
      if (!this.checkPunct('}')) {
        do {
          if (this.checkPunct('}')) break;
          if (this.matchOp('...')) {
            const value = this.parseExpr();
            entries.push({ key: '', value, spread: true });
            continue;
          }
          const kt = this.peek();
          if (kt.kind !== 'STRING' && kt.kind !== 'IDENT' && kt.kind !== 'KEYWORD') {
            throw new LangError('parse', `Expected map key, got "${kt.lexeme}".`, kt.line, kt.col, 'Use string keys like { "name": "Kovrent" } or shorthand { name }.');
          }
          this.advance();
          const key = kt.kind === 'STRING' ? String(kt.value) : kt.lexeme;
          if (kt.kind === 'IDENT' && (this.checkPunct(',') || this.checkPunct('}'))) {
            entries.push({ key, value: { kind: 'Ident', name: kt.lexeme, line: kt.line, col: kt.col } });
          } else {
            this.expectPunct(':', 'Separate map keys and values with ":".');
            const value = this.parseExpr();
            entries.push({ key, value });
          }
        } while (this.matchPunct(','));
      }
      this.expectPunct('}', 'Close map literal with "}".');
      return { kind: 'Map', entries, line: t.line, col: t.col };
    }

    throw new LangError(
      'parse',
      `Unexpected token "${t.lexeme}".`,
      t.line,
      t.col,
      t.kind === 'EOF'
        ? 'The program ended before this expression was finished.'
        : 'Expected a value, variable name, or opening bracket.'
    );
  }

  private looksLikeMatchExpr(): boolean {
    const next = this.peek(1);
    if (next.kind === 'EOF' || next.kind === 'NEWLINE') return false;
    if (next.kind === 'PUNCT' && [',', ';', ')', ']', '}', '.', ':'].includes(next.lexeme)) return false;
    if (next.kind === 'OP' && ['=', '+=', '-=', '*=', '/=', '==', '!=', '<', '<=', '>', '>=', '+', '-', '*', '/', '%', '**', '|>', '??'].includes(next.lexeme)) {
      if (next.lexeme === '-') {
        // allow: match -1 { ... }
      } else {
        return false;
      }
    }
    let depth = 0;
    for (let k = 1; k < 60; k++) {
      const tk = this.peek(k);
      if (tk.kind === 'EOF') return false;
      if (tk.kind === 'PUNCT') {
        if (tk.lexeme === '(' || tk.lexeme === '[') depth++;
        else if (tk.lexeme === ')' || tk.lexeme === ']') {
          if (depth === 0) return false;
          depth--;
        } else if (tk.lexeme === '{' && depth === 0) return true;
        else if (tk.lexeme === ';' && depth === 0) return false;
      }
      if (tk.kind === 'NEWLINE' && depth === 0) return false;
    }
    return false;
  }

  private parseMatchAtomPattern(): MatchPattern {
    const t = this.peek();
    if (t.kind === 'IDENT' && t.lexeme === '_') {
      this.advance();
      return { kind: 'Wildcard' };
    }
    if (t.kind === 'NUMBER' || (t.kind === 'OP' && t.lexeme === '-' && this.peek(1).kind === 'NUMBER')) {
      let neg = false;
      if (t.kind === 'OP') { this.advance(); neg = true; }
      const nTok = this.advance();
      const start = neg ? -Number(nTok.value) : Number(nTok.value);
      if (this.matchOp('..=') || this.checkOp('..')) {
        const inclusive = this.tokens[this.pos - 1]?.lexeme === '..=';
        if (!inclusive) this.advance();
        let endNeg = false;
        if (this.matchOp('-')) endNeg = true;
        const eTok = this.peek();
        if (eTok.kind !== 'NUMBER') {
          throw new LangError('parse', 'Expected number at end of match range pattern.', eTok.line, eTok.col);
        }
        this.advance();
        const end = endNeg ? -Number(eTok.value) : Number(eTok.value);
        return { kind: 'Range', start, end, inclusive };
      }
      return { kind: 'Literal', value: start };
    }
    if (t.kind === 'STRING') {
      this.advance();
      return { kind: 'Literal', value: String(t.value ?? '') };
    }
    if (this.matchKw('true')) return { kind: 'Literal', value: true };
    if (this.matchKw('false')) return { kind: 'Literal', value: false };
    if (this.matchKw('null')) return { kind: 'Literal', value: null };
    if (t.kind === 'IDENT' && (t.lexeme === 'Ok' || t.lexeme === 'Err' || t.lexeme === 'Some' || t.lexeme === 'None')) {
      const tag = t.lexeme as 'Ok' | 'Err' | 'Some' | 'None';
      this.advance();
      let binding: string | null = null;
      if (tag !== 'None' && this.matchPunct('(')) {
        if (!this.checkPunct(')')) {
          const b = this.expectIdent('pattern binding');
          binding = b.lexeme === '_' ? null : b.lexeme;
        }
        this.expectPunct(')', `Close ${tag}(...) pattern with ")".`);
      }
      return { kind: 'Tag', tag, binding };
    }
    if (t.kind === 'IDENT') {
      this.advance();
      return { kind: 'Bind', name: t.lexeme };
    }
    throw new LangError('parse', `Invalid match pattern near "${t.lexeme}".`, t.line, t.col, 'Use _, literals, ranges (200..=299), OR patterns ("GET" | "HEAD"), Ok(v)/Err(e)/Some(v)/None, or a binding name.');
  }

  private parseMatchPattern(): MatchPattern {
    const first = this.parseMatchAtomPattern();
    if (!this.checkOp('|')) return first;
    const patterns: MatchPattern[] = [first];
    while (this.matchOp('|')) {
      patterns.push(this.parseMatchAtomPattern());
    }
    return { kind: 'Or', patterns };
  }

  private parseMatchExpr(line: number, col: number): Expr {
    const subject = this.parseExpr();
    this.expectPunct('{', 'Open match arms with "{".');
    this.skipNewlines();
    const arms: MatchArm[] = [];
    while (!this.checkPunct('}') && !this.isAtEnd()) {
      const pattern = this.parseMatchPattern();
      let guard: Expr | null = null;
      if (this.matchKw('if')) {
        guard = this.parseExpr();
      }
      if (!this.matchOp('=>')) {
        const cur = this.peek();
        throw new LangError('parse', 'Expected "=>" in match arm.', cur.line, cur.col, 'Write match arms as: pattern => expression.');
      }
      this.skipNewlines();
      if (this.checkPunct('{')) {
        this.advance();
        this.skipNewlines();
        const bodyStmts: Stmt[] = [];
        while (!this.checkPunct('}') && !this.isAtEnd()) {
          bodyStmts.push(this.parseStmt());
          this.skipNewlines();
        }
        this.expectPunct('}', 'Close match arm block with "}".');
        arms.push({ pattern, guard, body: bodyStmts, isBlock: true });
      } else {
        const expr = this.parseExpr();
        arms.push({ pattern, guard, body: expr, isBlock: false });
      }
      this.matchPunct(',');
      this.skipNewlines();
    }
    this.expectPunct('}', 'Close match expression with "}".');
    return { kind: 'Match', subject, arms, line, col };
  }
}

export function parse(source: string, config: LanguageConfig): { tokens: Token[]; ast: Program } {
  const tokens = tokenize(source, config);
  const parser = new Parser(tokens, config);
  const ast = parser.parseProgram();
  return { tokens, ast };
}

export function formatValue(value: unknown, config?: LanguageConfig): string {
  if (value === null || value === undefined) return config?.keywords.null ?? 'null';
  if (typeof value === 'boolean') return value ? (config?.keywords.true ?? 'true') : (config?.keywords.false ?? 'false');
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return Number.isInteger(value) ? String(value) : String(Number(value.toPrecision(12)));
  if (Array.isArray(value)) {
    return `[${value.map((v) => (typeof v === 'string' ? `"${v}"` : formatValue(v, config))).join(', ')}]`;
  }
  if (isCallable(value)) return `<fn ${value.name}>`;
  if (isLangClass(value)) return `<class ${value.name}>`;
  if (isLangInstance(value)) return `<${value.klass.name} instance>`;
  if (isPlainMap(value)) {
    const pairs = Object.entries(value).map(([k, v]) => `"${k}": ${typeof v === 'string' ? `"${v}"` : formatValue(v, config)}`);
    return `{ ${pairs.join(', ')} }`;
  }
  return String(value);
}

function isTruthy(v: unknown): boolean {
  if (v === null || v === undefined || v === false || v === 0 || v === '') return false;
  return true;
}

function requireNum(v: unknown, fnName: string, line: number, col: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) {
    throw new LangError('runtime', `${fnName}() expected a number, got ${typeof v}.`, line, col);
  }
  return v;
}

export function createStdlibEnv(
  output: string[],
  config: LanguageConfig,
  rng: () => number = () => Math.random(),
  inputProvider?: (prompt: string, line: number, col: number) => string
): Env {
  const env = new Env();

  const def = (name: string, call: (args: unknown[], line: number, col: number) => unknown) => {
    env.define(name, { __callable: true, name, call } satisfies Callable);
  };

  def('input', (args, line, col) => {
    const prompt = args[0] !== undefined && args[0] !== null ? formatValue(args[0], config) : '';
    if (inputProvider) return inputProvider(prompt, line, col);
    throw new NeedInputSignal(prompt, line, col);
  });

  const printFn = (args: unknown[]) => {
    output.push(args.map((a) => formatValue(a, config)).join(' '));
    return null;
  };
  def('print', printFn);
  if (config.keywords.print !== 'print') {
    def(config.keywords.print, printFn);
  }

  def('len', (args, line, col) => {
    const v = args[0];
    if (typeof v === 'string' || Array.isArray(v)) return v.length;
    if (isPlainMap(v)) return Object.keys(v).length;
    throw new LangError('runtime', `len() cannot measure type "${typeof v}".`, line, col);
  });

  def('range', (args, line, col) => {
    let start = 0;
    let end = 0;
    let step = 1;
    if (args.length === 1) end = requireNum(args[0], 'range', line, col);
    else if (args.length >= 2) {
      start = requireNum(args[0], 'range', line, col);
      end = requireNum(args[1], 'range', line, col);
      if (args.length >= 3) step = requireNum(args[2], 'range', line, col);
    }
    if (step === 0) throw new LangError('runtime', 'range() step cannot be 0.', line, col);
    const out: number[] = [];
    if (step > 0) {
      for (let i = start; i < end && out.length < 10000; i += step) out.push(i);
    } else {
      for (let i = start; i > end && out.length < 10000; i += step) out.push(i);
    }
    return out;
  });

  def('type', (args) => {
    const v = args[0];
    if (v === null || v === undefined) return 'null';
    if (Array.isArray(v)) return 'list';
    if (isCallable(v)) return 'fn';
    if (isLangClass(v)) return 'class';
    if (isLangInstance(v)) return v.klass.name;
    if (typeof v === 'object') return 'map';
    return typeof v;
  });

  def('str', (args) => formatValue(args[0], config));
  def('num', (args, line, col) => {
    const n = Number(args[0]);
    if (Number.isNaN(n)) throw new LangError('runtime', `Cannot convert "${args[0]}" to a number.`, line, col);
    return n;
  });
  def('int', (args, line, col) => {
    const n = Number(args[0]);
    if (Number.isNaN(n)) throw new LangError('runtime', `Cannot convert "${args[0]}" to an integer.`, line, col);
    return Math.trunc(n);
  });
  def('float', (args, line, col) => {
    const n = Number(args[0]);
    if (Number.isNaN(n)) throw new LangError('runtime', `Cannot convert "${args[0]}" to a float.`, line, col);
    return n;
  });

  def('assert', (args, line, col) => {
    if (!isTruthy(args[0])) {
      const msg = args[1] !== undefined ? formatValue(args[1], config) : 'Assertion failed.';
      throw new LangError('runtime', msg, line, col, 'Double-check the condition passed to assert().');
    }
    return true;
  });

  def('time', () => Math.round(Date.now()));
  def('abs', (args, line, col) => Math.abs(requireNum(args[0], 'abs', line, col)));
  def('floor', (args, line, col) => Math.floor(requireNum(args[0], 'floor', line, col)));
  def('ceil', (args, line, col) => Math.ceil(requireNum(args[0], 'ceil', line, col)));
  def('round', (args, line, col) => {
    const n = requireNum(args[0], 'round', line, col);
    const d = args[1] !== undefined ? requireNum(args[1], 'round', line, col) : 0;
    const f = Math.pow(10, d);
    return Math.round(n * f) / f;
  });
  def('sqrt', (args, line, col) => {
    const n = requireNum(args[0], 'sqrt', line, col);
    if (n < 0) throw new LangError('runtime', 'sqrt() cannot take a negative number.', line, col);
    return Math.sqrt(n);
  });
  def('pow', (args, line, col) => Math.pow(requireNum(args[0], 'pow', line, col), requireNum(args[1], 'pow', line, col)));

  def('min', (args, line, col) => {
    const list = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    if (list.length === 0) throw new LangError('runtime', 'min() requires at least one number.', line, col);
    return Math.min(...list.map((v) => requireNum(v, 'min', line, col)));
  });

  def('max', (args, line, col) => {
    const list = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    if (list.length === 0) throw new LangError('runtime', 'max() requires at least one number.', line, col);
    return Math.max(...list.map((v) => requireNum(v, 'max', line, col)));
  });

  def('sum', (args, line, col) => {
    if (!Array.isArray(args[0])) throw new LangError('runtime', 'sum() expects a list of numbers.', line, col);
    return args[0].reduce((acc, v) => acc + requireNum(v, 'sum', line, col), 0);
  });

  def('upper', (args) => String(args[0] ?? '').toUpperCase());
  def('lower', (args) => String(args[0] ?? '').toLowerCase());
  def('trim', (args) => String(args[0] ?? '').trim());
  def('split', (args) => String(args[0] ?? '').split(String(args[1] ?? ' ')));
  def('join', (args, line, col) => {
    if (!Array.isArray(args[0])) throw new LangError('runtime', 'join() expects a list as the first argument.', line, col);
    return args[0].map((v) => formatValue(v, config)).join(String(args[1] ?? ', '));
  });
  def('replace', (args) => String(args[0] ?? '').split(String(args[1] ?? '')).join(String(args[2] ?? '')));

  def('contains', (args) => {
    const c = args[0];
    const item = args[1];
    if (typeof c === 'string') return c.includes(String(item));
    if (Array.isArray(c)) return c.includes(item);
    if (isPlainMap(c)) return Object.prototype.hasOwnProperty.call(c, String(item));
    return false;
  });

  def('push', (args, line, col) => {
    if (!Array.isArray(args[0])) throw new LangError('runtime', 'push() expects a list as the first argument.', line, col);
    args[0].push(args[1]);
    return args[0];
  });

  def('pop', (args, line, col) => {
    if (!Array.isArray(args[0])) throw new LangError('runtime', 'pop() expects a list.', line, col);
    return args[0].pop() ?? null;
  });

  def('sort', (args, line, col) => {
    if (!Array.isArray(args[0])) throw new LangError('runtime', 'sort() expects a list.', line, col);
    return [...args[0]].sort((a, b) => {
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      return String(a).localeCompare(String(b));
    });
  });

  def('reverse', (args, line, col) => {
    if (Array.isArray(args[0])) return [...args[0]].reverse();
    if (typeof args[0] === 'string') return args[0].split('').reverse().join('');
    throw new LangError('runtime', 'reverse() expects a list or string.', line, col);
  });

  def('keys', (args, line, col) => {
    if (!isPlainMap(args[0])) throw new LangError('runtime', 'keys() expects a map.', line, col);
    return Object.keys(args[0]);
  });

  def('values', (args, line, col) => {
    if (!isPlainMap(args[0])) throw new LangError('runtime', 'values() expects a map.', line, col);
    return Object.values(args[0]);
  });

  def('entries', (args, line, col) => {
    if (!isPlainMap(args[0])) throw new LangError('runtime', 'entries() expects a map.', line, col);
    return Object.entries(args[0]);
  });

  def('from_entries', (args, line, col) => {
    if (!Array.isArray(args[0])) throw new LangError('runtime', 'from_entries() expects a list of [key, value] pairs.', line, col);
    const out: Record<string, unknown> = {};
    for (const item of args[0]) {
      if (!Array.isArray(item) || item.length < 2) {
        throw new LangError('runtime', 'from_entries() expects each element to be a [key, value] list.', line, col);
      }
      out[String(item[0])] = item[1];
    }
    return out;
  });

  def('deep_merge', (args, line, col) => {
    if (!isPlainMap(args[0]) || !isPlainMap(args[1])) {
      throw new LangError('runtime', 'deep_merge() expects two maps.', line, col);
    }
    const mergeObj = (a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> => {
      const res: Record<string, unknown> = { ...a };
      for (const [k, v] of Object.entries(b)) {
        res[k] = isPlainMap(v) && isPlainMap(res[k]) ? mergeObj(res[k] as Record<string, unknown>, v) : v;
      }
      return res;
    };
    return mergeObj(args[0], args[1]);
  });

  def('retry', (args, line, col) => {
    const attempts = Math.max(1, Math.min(20, Math.trunc(requireNum(args[0], 'retry', line, col))));
    const fn = args[1];
    if (!isCallable(fn)) {
      throw new LangError('runtime', 'retry() expects (attempts, function).', line, col);
    }
    let lastErr: unknown = null;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return fn.call([attempt], line, col);
      } catch (err) {
        if (err instanceof ReturnSignal || err instanceof BreakSignal || err instanceof ContinueSignal || err instanceof NeedInputSignal) {
          throw err;
        }
        lastErr = err;
      }
    }
    throw lastErr instanceof Error ? lastErr : new ThrownSignal(lastErr, line, col);
  });

  def('map', (args, line, col) => {
    const list = args[0];
    const fn = args[1];
    if (!Array.isArray(list) || !isCallable(fn)) {
      throw new LangError('runtime', 'map() expects (list, function).', line, col);
    }
    return list.map((item, idx) => fn.call([item, idx], line, col));
  });

  def('filter', (args, line, col) => {
    const list = args[0];
    const fn = args[1];
    if (!Array.isArray(list) || !isCallable(fn)) {
      throw new LangError('runtime', 'filter() expects (list, function).', line, col);
    }
    return list.filter((item, idx) => isTruthy(fn.call([item, idx], line, col)));
  });

  def('clamp', (args, line, col) => {
    const n = requireNum(args[0], 'clamp', line, col);
    const low = requireNum(args[1], 'clamp', line, col);
    const high = requireNum(args[2], 'clamp', line, col);
    if (low > high) throw new LangError('runtime', 'clamp() min cannot be greater than max.', line, col);
    return Math.min(Math.max(n, low), high);
  });

  def('avg', (args, line, col) => {
    if (!Array.isArray(args[0]) || args[0].length === 0) {
      throw new LangError('runtime', 'avg() expects a non-empty list of numbers.', line, col);
    }
    const total = args[0].reduce((acc, v) => acc + requireNum(v, 'avg', line, col), 0);
    return total / args[0].length;
  });

  def('sign', (args, line, col) => Math.sign(requireNum(args[0], 'sign', line, col)));

  def('random', () => rng());

  def('rand_int', (args, line, col) => {
    const lo = Math.ceil(requireNum(args[0], 'rand_int', line, col));
    const hi = Math.floor(requireNum(args[1], 'rand_int', line, col));
    if (lo > hi) throw new LangError('runtime', 'rand_int() min cannot be greater than max.', line, col);
    return Math.floor(rng() * (hi - lo + 1)) + lo;
  });

  def('starts_with', (args) => String(args[0] ?? '').startsWith(String(args[1] ?? '')));
  def('ends_with', (args) => String(args[0] ?? '').endsWith(String(args[1] ?? '')));

  def('pad_left', (args, line, col) => {
    const s = String(args[0] ?? '');
    const width = Math.max(0, Math.trunc(requireNum(args[1], 'pad_left', line, col)));
    const fill = args[2] !== undefined ? String(args[2]) : ' ';
    return s.padStart(width, fill || ' ');
  });
  def('pad_start', (args, line, col) => {
    const s = String(args[0] ?? '');
    const width = Math.max(0, Math.trunc(requireNum(args[1], 'pad_start', line, col)));
    const fill = args[2] !== undefined ? String(args[2]) : ' ';
    return s.padStart(width, fill || ' ');
  });
  def('pad_end', (args, line, col) => {
    const s = String(args[0] ?? '');
    const width = Math.max(0, Math.trunc(requireNum(args[1], 'pad_end', line, col)));
    const fill = args[2] !== undefined ? String(args[2]) : ' ';
    return s.padEnd(width, fill || ' ');
  });

  def('repeat', (args, line, col) => {
    const s = String(args[0] ?? '');
    const n = Math.trunc(requireNum(args[1], 'repeat', line, col));
    if (n < 0 || n > 10000) throw new LangError('runtime', 'repeat() count must be between 0 and 10000.', line, col);
    return s.repeat(n);
  });

  def('slice', (args, line, col) => {
    const target = args[0];
    if (!Array.isArray(target) && typeof target !== 'string') {
      throw new LangError('runtime', 'slice() expects a list or string.', line, col);
    }
    const start = args[1] !== undefined ? Math.trunc(requireNum(args[1], 'slice', line, col)) : 0;
    const end = args[2] !== undefined && args[2] !== null ? Math.trunc(requireNum(args[2], 'slice', line, col)) : undefined;
    return target.slice(start, end);
  });

  def('index_of', (args, line, col) => {
    const target = args[0];
    if (typeof target === 'string') return target.indexOf(String(args[1] ?? ''));
    if (Array.isArray(target)) return target.indexOf(args[1]);
    throw new LangError('runtime', 'index_of() expects a list or string.', line, col);
  });

  def('count', (args, line, col) => {
    const list = args[0];
    const target = args[1];
    if (!Array.isArray(list)) {
      throw new LangError('runtime', 'count() expects a list as the first argument.', line, col);
    }
    if (isCallable(target)) {
      let total = 0;
      for (let idx = 0; idx < list.length; idx++) {
        if (isTruthy(target.call([list[idx], idx], line, col))) total++;
      }
      return total;
    }
    return list.filter((item) => item === target).length;
  });

  def('any', (args, line, col) => {
    const list = args[0];
    const fn = args[1];
    if (!Array.isArray(list) || !isCallable(fn)) {
      throw new LangError('runtime', 'any() expects (list, function).', line, col);
    }
    return list.some((item, idx) => isTruthy(fn.call([item, idx], line, col)));
  });

  def('all', (args, line, col) => {
    const list = args[0];
    const fn = args[1];
    if (!Array.isArray(list) || !isCallable(fn)) {
      throw new LangError('runtime', 'all() expects (list, function).', line, col);
    }
    return list.every((item, idx) => isTruthy(fn.call([item, idx], line, col)));
  });

  def('find', (args, line, col) => {
    const list = args[0];
    const fn = args[1];
    if (!Array.isArray(list) || !isCallable(fn)) {
      throw new LangError('runtime', 'find() expects (list, function).', line, col);
    }
    const found = list.find((item, idx) => isTruthy(fn.call([item, idx], line, col)));
    return found === undefined ? null : found;
  });

  def('reduce', (args, line, col) => {
    const list = args[0];
    const fn = args[1];
    if (!Array.isArray(list) || !isCallable(fn)) {
      throw new LangError('runtime', 'reduce() expects (list, function, initial).', line, col);
    }
    let acc = args.length >= 3 ? args[2] : null;
    for (let idx = 0; idx < list.length; idx++) {
      acc = fn.call([acc, list[idx], idx], line, col);
    }
    return acc;
  });

  def('unique', (args, line, col) => {
    if (!Array.isArray(args[0])) {
      throw new LangError('runtime', 'unique() expects a list.', line, col);
    }
    return Array.from(new Set(args[0]));
  });

  def('chunk', (args, line, col) => {
    const list = args[0];
    const size = Math.trunc(requireNum(args[1], 'chunk', line, col));
    if (!Array.isArray(list)) {
      throw new LangError('runtime', 'chunk() expects a list as the first argument.', line, col);
    }
    if (size <= 0) {
      throw new LangError('runtime', 'chunk() size must be greater than 0.', line, col);
    }
    const out: unknown[][] = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
  });

  def('json_parse', (args, line, col) => {
    try {
      return JSON.parse(String(args[0] ?? ''));
    } catch (e) {
      throw new LangError('runtime', `Invalid JSON: ${e instanceof Error ? e.message : String(e)}`, line, col, 'Ensure the input string is valid JSON with double-quoted keys.');
    }
  });

  def('json_stringify', (args) => {
    const indent = args[1] !== undefined && args[1] !== null ? Math.min(8, Math.max(0, Math.trunc(Number(args[1])))) : undefined;
    return JSON.stringify(args[0], null, indent);
  });

  // Data & encoding helpers
  def('csv_parse', (args) => {
    const text = String(args[0] ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (!text.length) return [];
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field); field = '';
      } else if (ch === '\n') {
        row.push(field); field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    row.push(field);
    if (row.length > 1 || row[0] !== '') rows.push(row);
    return rows;
  });

  def('csv_stringify', (args, line, col) => {
    const rows = args[0];
    if (!Array.isArray(rows)) throw new LangError('runtime', 'csv_stringify() expects a list of rows.', line, col);
    return rows
      .map((row) =>
        (Array.isArray(row) ? row : [row])
          .map((cell) => {
            const s = cell === null || cell === undefined ? '' : String(cell);
            return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(',')
      )
      .join('\n');
  });

  def('regex_match', (args, line, col) => {
    try {
      const flags = args[2] !== undefined && args[2] !== null ? String(args[2]) : 'g';
      const re = new RegExp(String(args[1] ?? ''), flags.includes('g') ? flags : flags + 'g');
      return String(args[0] ?? '').match(re) ?? [];
    } catch (e) {
      throw new LangError('runtime', `Invalid regex: ${e instanceof Error ? e.message : String(e)}`, line, col);
    }
  });

  def('regex_replace', (args, line, col) => {
    try {
      const flags = args[3] !== undefined && args[3] !== null ? String(args[3]) : 'g';
      const re = new RegExp(String(args[1] ?? ''), flags);
      return String(args[0] ?? '').replace(re, String(args[2] ?? ''));
    } catch (e) {
      throw new LangError('runtime', `Invalid regex: ${e instanceof Error ? e.message : String(e)}`, line, col);
    }
  });

  def('base64_encode', (args) => {
    const bytes = new TextEncoder().encode(String(args[0] ?? ''));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  });

  def('base64_decode', (args, line, col) => {
    try {
      const bin = atob(String(args[0] ?? ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    } catch {
      throw new LangError('runtime', 'base64_decode() received invalid Base64 input.', line, col);
    }
  });

  def('hash', (args) => {
    const str = String(args[0] ?? '');
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  });

  // Persistent key-value store (localStorage in browser, in-memory fallback in Node tests)
  const memoryDbs = new Map<string, Record<string, unknown>>();
  const safeDbName = (raw: unknown) =>
    String(raw ?? 'default').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'default';
  const loadDb = (name: string): Record<string, unknown> => {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(`kovrent_db_${name}`);
        return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      }
    } catch {
      // fall through to memory store
    }
    return memoryDbs.get(name) ?? {};
  };
  const saveDb = (name: string, data: Record<string, unknown>) => {
    memoryDbs.set(name, data);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`kovrent_db_${name}`, JSON.stringify(data));
      }
    } catch {
      // ignore quota/storage errors
    }
  };
  const getDbName = (store: unknown, fnName: string, line: number, col: number) => {
    if (!store || typeof store !== 'object' || !('__db' in store)) {
      throw new LangError('runtime', `${fnName}() expects a store created by db_open(name).`, line, col);
    }
    return safeDbName((store as { __db: string }).__db);
  };

  def('db_open', (args) => {
    const name = safeDbName(args[0]);
    if (!memoryDbs.has(name)) memoryDbs.set(name, loadDb(name));
    return { __db: name, name };
  });
  def('db_set', (args, line, col) => {
    const name = getDbName(args[0], 'db_set', line, col);
    const data = loadDb(name);
    data[String(args[1] ?? '')] = args[2] === undefined ? null : args[2];
    saveDb(name, data);
    return args[2] === undefined ? null : args[2];
  });
  def('db_get', (args, line, col) => {
    const name = getDbName(args[0], 'db_get', line, col);
    const data = loadDb(name);
    const key = String(args[1] ?? '');
    return Object.prototype.hasOwnProperty.call(data, key)
      ? data[key]
      : args[2] !== undefined
      ? args[2]
      : null;
  });
  def('db_del', (args, line, col) => {
    const name = getDbName(args[0], 'db_del', line, col);
    const data = loadDb(name);
    const key = String(args[1] ?? '');
    if (!Object.prototype.hasOwnProperty.call(data, key)) return false;
    delete data[key];
    saveDb(name, data);
    return true;
  });
  def('db_keys', (args, line, col) => {
    const name = getDbName(args[0], 'db_keys', line, col);
    return Object.keys(loadDb(name));
  });
  def('db_all', (args, line, col) => {
    const name = getDbName(args[0], 'db_all', line, col);
    return { ...loadDb(name) };
  });

  // AI & Statistics helpers
  const requireNumList = (v: unknown, fnName: string, line: number, col: number): number[] => {
    if (!Array.isArray(v) || v.length === 0) {
      throw new LangError('runtime', `${fnName}() expects a non-empty list of numbers.`, line, col);
    }
    return v.map((n) => requireNum(n, fnName, line, col));
  };

  def('mean', (args, line, col) => {
    const xs = requireNumList(args[0], 'mean', line, col);
    return xs.reduce((a, b) => a + b, 0) / xs.length;
  });
  def('median', (args, line, col) => {
    const xs = [...requireNumList(args[0], 'median', line, col)].sort((a, b) => a - b);
    const mid = Math.floor(xs.length / 2);
    return xs.length % 2 === 0 ? (xs[mid - 1] + xs[mid]) / 2 : xs[mid];
  });
  def('variance', (args, line, col) => {
    const xs = requireNumList(args[0], 'variance', line, col);
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    return xs.reduce((acc, x) => acc + (x - m) * (x - m), 0) / xs.length;
  });
  def('std_dev', (args, line, col) => {
    const xs = requireNumList(args[0], 'std_dev', line, col);
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    return Math.sqrt(xs.reduce((acc, x) => acc + (x - m) * (x - m), 0) / xs.length);
  });
  def('dot', (args, line, col) => {
    const a = requireNumList(args[0], 'dot', line, col);
    const b = requireNumList(args[1], 'dot', line, col);
    if (a.length !== b.length) throw new LangError('runtime', 'dot() vectors must have the same length.', line, col);
    let total = 0;
    for (let i = 0; i < a.length; i++) total += a[i] * b[i];
    return total;
  });
  def('cosine_sim', (args, line, col) => {
    const a = requireNumList(args[0], 'cosine_sim', line, col);
    const b = requireNumList(args[1], 'cosine_sim', line, col);
    if (a.length !== b.length) throw new LangError('runtime', 'cosine_sim() vectors must have the same length.', line, col);
    let d = 0, ma = 0, mb = 0;
    for (let i = 0; i < a.length; i++) {
      d += a[i] * b[i]; ma += a[i] * a[i]; mb += b[i] * b[i];
    }
    const denom = Math.sqrt(ma) * Math.sqrt(mb);
    return denom === 0 ? 0 : d / denom;
  });
  def('normalize', (args, line, col) => {
    const xs = requireNumList(args[0], 'normalize', line, col);
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    if (hi === lo) return xs.map(() => 0);
    return xs.map((x) => (x - lo) / (hi - lo));
  });
  def('linear_regression', (args, line, col) => {
    const xs = requireNumList(args[0], 'linear_regression', line, col);
    const ys = requireNumList(args[1], 'linear_regression', line, col);
    if (xs.length !== ys.length) throw new LangError('runtime', 'linear_regression() lists must have equal length.', line, col);
    const n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n;
    const my = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) {
      num += (xs[i] - mx) * (ys[i] - my);
      den += (xs[i] - mx) * (xs[i] - mx);
    }
    const slope = den === 0 ? 0 : num / den;
    const intercept = my - slope * mx;
    const predict: Callable = {
      __callable: true,
      name: 'predict',
      call: (pArgs, pLine, pCol) => slope * requireNum(pArgs[0], 'predict', pLine, pCol) + intercept,
    };
    return { slope, intercept, predict };
  });

  const cliOnly = (name: string) => (_args: unknown[], line: number, col: number) => {
    throw new LangError(
      'runtime',
      `${name}() is available in the standalone Node.js CLI.`,
      line,
      col,
      `Download the ${config.name} CLI from the Install tab and run your .${config.extension} file with Node.js.`
    );
  };
  def('read_file', cliOnly('read_file'));
  def('write_file', cliOnly('write_file'));
  def('file_exists', cliOnly('file_exists'));
  def('args', () => []);
  def('env', (_args) => (_args[1] !== undefined ? _args[1] : null));
  def('serve', cliOnly('serve'));
  def('http_get', cliOnly('http_get'));
  def('http_post', cliOnly('http_post'));
  def('parallel_get', cliOnly('parallel_get'));
  def('sleep', cliOnly('sleep'));

  // Built-in testing helpers (expect + test_case)
  const deepEqual = (a: unknown, b: unknown): boolean => {
    if (a === b) return true;
    try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
  };
  def('expect', (args, line, col) => {
    const actual = args[0];
    const expected = args[1];
    if (!deepEqual(actual, expected)) {
      const msg = args[2] ? `${formatValue(args[2], config)}: ` : '';
      throw new LangError(
        'runtime',
        `${msg}Expected ${formatValue(expected, config)}, got ${formatValue(actual, config)}.`,
        line,
        col,
        'Check the value returned by the expression under test.'
      );
    }
    return true;
  });
  def('test_case', (args, line, col) => {
    const name = formatValue(args[0] ?? 'unnamed test', config);
    const fn = args[1];
    if (!isCallable(fn)) {
      throw new LangError('runtime', 'test_case() expects (name, function).', line, col);
    }
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      fn.call([], line, col);
      const ms = Math.max(0.01, Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2)));
      output.push(`PASS: ${name} (${ms} ms)`);
      return true;
    } catch (err) {
      if (err instanceof NeedInputSignal) throw err;
      const reason = err instanceof ThrownSignal ? formatValue(err.value, config) : err instanceof Error ? err.message : String(err);
      output.push(`FAIL: ${name} — ${reason}`);
      return false;
    }
  });

  def('prop_test', (args, line, col) => {
    const name = formatValue(args[0] ?? 'unnamed property', config);
    const gen = String(args[1] ?? 'int');
    const fn = args[2];
    const runs = Math.max(1, Math.min(500, Math.floor(Number(args[3] ?? 50) || 50)));
    if (!isCallable(fn)) {
      throw new LangError('runtime', 'prop_test() expects (name, generator, function, runs?).', line, col);
    }
    const validGens = new Set(['int', 'nat', 'str', 'list_int']);
    if (!validGens.has(gen)) {
      throw new LangError('runtime', `Unknown prop_test() generator "${gen}".`, line, col, 'Use "int", "nat", "str", or "list_int".');
    }
    const randIntGen = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
    const genVal = (): unknown => {
      if (gen === 'nat') return randIntGen(0, 100);
      if (gen === 'int') return randIntGen(-100, 100);
      if (gen === 'str') {
        const chars = 'abcdefghijklmnopqrstuvwxyz';
        const n = randIntGen(0, 10);
        let s = '';
        for (let i = 0; i < n; i++) s += chars[randIntGen(0, chars.length - 1)];
        return s;
      }
      const len = randIntGen(0, 8);
      const arr: number[] = [];
      for (let i = 0; i < len; i++) arr.push(randIntGen(-50, 50));
      return arr;
    };
    const fails = (val: unknown): { failed: boolean; reason: string } => {
      try {
        const res = fn.call([val], line, col);
        if (!isTruthy(res)) return { failed: true, reason: 'returned false' };
        return { failed: false, reason: '' };
      } catch (err) {
        if (err instanceof NeedInputSignal) throw err;
        const reason = err instanceof ThrownSignal ? formatValue(err.value, config) : err instanceof Error ? err.message : String(err);
        return { failed: true, reason };
      }
    };
    const shrinkCandidates = (val: unknown): unknown[] => {
      if (typeof val === 'number') {
        if (val === 0) return [];
        const cands: number[] = [0];
        const half = val > 0 ? Math.floor(val / 2) : Math.ceil(val / 2);
        if (half !== val && half !== 0) cands.push(half);
        const step = val > 0 ? val - 1 : val + 1;
        if (step !== val && step !== 0 && step !== half) cands.push(step);
        if (val < 0) cands.push(-val);
        return cands;
      }
      if (typeof val === 'string') {
        if (val.length === 0) return [];
        const cands: string[] = [''];
        const half = Math.floor(val.length / 2);
        if (half > 0) cands.push(val.slice(0, half), val.slice(half));
        cands.push(val.slice(0, -1), val.slice(1));
        return cands.filter((c, i, a) => c !== val && a.indexOf(c) === i);
      }
      if (Array.isArray(val)) {
        if (val.length === 0) return [];
        const cands: unknown[][] = [[]];
        const half = Math.floor(val.length / 2);
        if (half > 0) cands.push(val.slice(0, half), val.slice(half));
        cands.push(val.slice(0, -1), val.slice(1));
        return cands;
      }
      return [];
    };

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    for (let i = 0; i < runs; i++) {
      const sample = genVal();
      const first = fails(sample);
      if (first.failed) {
        let best = sample;
        let reason = first.reason;
        let shrinkSteps = 0;
        for (let s = 0; s < 60; s++) {
          let improved = false;
          for (const cand of shrinkCandidates(best)) {
            const check = fails(cand);
            if (check.failed) {
              best = cand;
              reason = check.reason;
              shrinkSteps++;
              improved = true;
              break;
            }
          }
          if (!improved) break;
        }
        const origStr = formatValue(sample, config);
        const bestStr = formatValue(best, config);
        const shrinkNote = shrinkSteps > 0 ? ` (shrunk from ${origStr} in ${shrinkSteps} step${shrinkSteps === 1 ? '' : 's'})` : '';
        output.push(`FAIL (prop): ${name} — counterexample: ${bestStr}${shrinkNote} [${reason}]`);
        return false;
      }
    }
    const ms = Math.max(0.01, Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2)));
    output.push(`PASS (prop): ${name} (${runs} cases, ${ms} ms)`);
    return true;
  });

  return env;
}

const MAX_STEPS = 120000;

export function execute(
  source: string,
  config: LanguageConfig,
  existingEnv?: Env,
  modules?: Record<string, string>,
  options?: ExecuteOptions
): { result: RunResult; env: Env } {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const output: string[] = [];
  const rng = makeRng(options?.seed);
  const inputQueue = options?.inputs ?? [];
  let inputCursor = 0;
  const inputProvider = (prompt: string, line: number, col: number): string => {
    if (inputCursor < inputQueue.length) {
      const answer = String(inputQueue[inputCursor++]);
      output.push(`${prompt}${answer}`);
      return answer;
    }
    throw new NeedInputSignal(prompt, line, col);
  };
  const env = existingEnv ?? createStdlibEnv(output, config, rng, inputProvider);
  const loadedModules = new Set<string>();
  const loadingModules = new Set<string>();

  // --- Capability Mock Stack & Deterministic Replay Capsule ---
  interface MockFrame {
    db?: Record<string, Record<string, unknown>>;
    net?: Record<string, unknown>;
    time?: number;
    rand?: number[];
    randIdx: number;
    io?: string[];
    ioIdx: number;
  }
  const mockStack: MockFrame[] = [];
  const replayLog: ReplayEntry[] = [];
  const replaySource = options?.replay?.effects ?? null;
  let replayCursor = 0;
  const MAX_REPLAY_ENTRIES = 500;

  const findMock = <K extends keyof MockFrame>(key: K): MockFrame | undefined => {
    for (let i = mockStack.length - 1; i >= 0; i--) {
      if (mockStack[i][key] !== undefined) return mockStack[i];
    }
    return undefined;
  };
  const takeReplay = (kind: EffectKind, op: string): { hit: boolean; value: unknown } => {
    if (!replaySource || replayCursor >= replaySource.length) return { hit: false, value: null };
    const entry = replaySource[replayCursor];
    if (entry.kind === kind && entry.op === op) {
      replayCursor++;
      return { hit: true, value: entry.result };
    }
    return { hit: false, value: null };
  };
  const recordEffect = (kind: EffectKind, op: string, args: unknown[], result: unknown) => {
    if (replaySource || replayLog.length >= MAX_REPLAY_ENTRIES) return;
    try {
      const safeResult = result === undefined ? null : JSON.parse(JSON.stringify(result));
      const safeArgs = JSON.parse(JSON.stringify(args.map((a) => (a && typeof a === 'object' && '__db' in a ? { __db: (a as { __db: string }).__db } : a))));
      replayLog.push({ kind, op, args: safeArgs, result: safeResult });
    } catch {
      // skip non-serializable values
    }
  };
  const buildCapsule = (ok: boolean, errMsg: string | null): ReplayCapsule => ({
    version: 1,
    seed: options?.seed,
    recordedAt: new Date().toISOString(),
    effects: replaySource ? replaySource : replayLog,
    ok,
    error: errMsg,
  });

  // Override effectful builtins to honor with_mock() sandboxes and replay capsules
  const baseTime = env.values.get('time') as Callable | undefined;
  const baseRandom = env.values.get('random') as Callable | undefined;
  const baseRandInt = env.values.get('rand_int') as Callable | undefined;
  const baseDbOpen = env.values.get('db_open') as Callable | undefined;
  const baseDbSet = env.values.get('db_set') as Callable | undefined;
  const baseDbGet = env.values.get('db_get') as Callable | undefined;
  const baseDbDel = env.values.get('db_del') as Callable | undefined;
  const baseDbKeys = env.values.get('db_keys') as Callable | undefined;
  const baseDbAll = env.values.get('db_all') as Callable | undefined;

  env.define('input', {
    __callable: true,
    name: 'input',
    call: (args, line, col) => {
      const prompt = args[0] !== undefined && args[0] !== null ? formatValue(args[0], config) : '';
      const mf = findMock('io');
      if (mf && mf.io) {
        const val = String(mf.io[mf.ioIdx < mf.io.length ? mf.ioIdx++ : mf.io.length - 1] ?? '');
        output.push(`${prompt}${val}`);
        return val;
      }
      const rep = takeReplay('io', 'input');
      if (rep.hit) {
        const val = String(rep.value ?? '');
        output.push(`${prompt}${val}`);
        return val;
      }
      const val = inputProvider(prompt, line, col);
      recordEffect('io', 'input', [prompt], val);
      return val;
    },
  } satisfies Callable);

  env.define('time', {
    __callable: true,
    name: 'time',
    call: (args, line, col) => {
      const mf = findMock('time');
      if (mf && typeof mf.time === 'number') return mf.time;
      const rep = takeReplay('time', 'time');
      if (rep.hit) return Number(rep.value);
      const val = baseTime ? baseTime.call(args, line, col) : Math.round(Date.now());
      recordEffect('time', 'time', [], val);
      return val;
    },
  } satisfies Callable);

  const nextRand = (args: unknown[], line: number, col: number): number => {
    const mf = findMock('rand');
    if (mf && mf.rand && mf.rand.length > 0) {
      const v = mf.rand[mf.randIdx % mf.rand.length];
      mf.randIdx++;
      return v;
    }
    const rep = takeReplay('rand', 'random');
    if (rep.hit) return Number(rep.value);
    const val = Number(baseRandom ? baseRandom.call(args, line, col) : rng());
    recordEffect('rand', 'random', [], val);
    return val;
  };
  env.define('random', { __callable: true, name: 'random', call: (args, line, col) => nextRand(args, line, col) } satisfies Callable);
  env.define('rand_int', {
    __callable: true,
    name: 'rand_int',
    call: (args, line, col) => {
      const mf = findMock('rand');
      if (mf && mf.rand && mf.rand.length > 0) {
        const lo = Math.ceil(requireNum(args[0], 'rand_int', line, col));
        const hi = Math.floor(requireNum(args[1], 'rand_int', line, col));
        const raw = mf.rand[mf.randIdx % mf.rand.length];
        mf.randIdx++;
        if (raw >= 0 && raw < 1) return Math.floor(raw * (hi - lo + 1)) + lo;
        return Math.max(lo, Math.min(hi, Math.round(raw)));
      }
      const rep = takeReplay('rand', 'rand_int');
      if (rep.hit) return Number(rep.value);
      const val = baseRandInt ? baseRandInt.call(args, line, col) : Math.floor(rng() * 10);
      recordEffect('rand', 'rand_int', args, val);
      return val;
    },
  } satisfies Callable);

  const dbKey = (store: unknown) =>
    store && typeof store === 'object' && '__db' in store ? String((store as { __db: string }).__db) : 'default';

  env.define('db_open', {
    __callable: true,
    name: 'db_open',
    call: (args, line, col) => {
      const name = String(args[0] ?? 'default');
      const mf = findMock('db');
      if (mf && mf.db) {
        if (!mf.db[name]) mf.db[name] = {};
        return { __db: name, name, __mock: true };
      }
      const rep = takeReplay('db', 'db_open');
      if (rep.hit) return { __db: name, name };
      const val = baseDbOpen ? baseDbOpen.call(args, line, col) : { __db: name, name };
      recordEffect('db', 'db_open', [name], { __db: name, name });
      return val;
    },
  } satisfies Callable);
  env.define('db_set', {
    __callable: true,
    name: 'db_set',
    call: (args, line, col) => {
      const mf = findMock('db');
      if (mf && mf.db) {
        const name = dbKey(args[0]);
        if (!mf.db[name]) mf.db[name] = {};
        const v = args[2] === undefined ? null : args[2];
        mf.db[name][String(args[1] ?? '')] = v;
        return v;
      }
      const rep = takeReplay('db', 'db_set');
      if (rep.hit) return rep.value;
      const val = baseDbSet ? baseDbSet.call(args, line, col) : args[2] ?? null;
      recordEffect('db', 'db_set', [dbKey(args[0]), String(args[1] ?? ''), args[2] ?? null], val);
      return val;
    },
  } satisfies Callable);
  env.define('db_get', {
    __callable: true,
    name: 'db_get',
    call: (args, line, col) => {
      const mf = findMock('db');
      if (mf && mf.db) {
        const data = mf.db[dbKey(args[0])] ?? {};
        const k = String(args[1] ?? '');
        return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : args[2] !== undefined ? args[2] : null;
      }
      const rep = takeReplay('db', 'db_get');
      if (rep.hit) return rep.value;
      const val = baseDbGet ? baseDbGet.call(args, line, col) : null;
      recordEffect('db', 'db_get', [dbKey(args[0]), String(args[1] ?? '')], val);
      return val;
    },
  } satisfies Callable);
  env.define('db_del', {
    __callable: true,
    name: 'db_del',
    call: (args, line, col) => {
      const mf = findMock('db');
      if (mf && mf.db) {
        const data = mf.db[dbKey(args[0])] ?? {};
        const k = String(args[1] ?? '');
        if (!Object.prototype.hasOwnProperty.call(data, k)) return false;
        delete data[k];
        return true;
      }
      const rep = takeReplay('db', 'db_del');
      if (rep.hit) return Boolean(rep.value);
      const val = baseDbDel ? baseDbDel.call(args, line, col) : false;
      recordEffect('db', 'db_del', [dbKey(args[0]), String(args[1] ?? '')], val);
      return val;
    },
  } satisfies Callable);
  env.define('db_keys', {
    __callable: true,
    name: 'db_keys',
    call: (args, line, col) => {
      const mf = findMock('db');
      if (mf && mf.db) return Object.keys(mf.db[dbKey(args[0])] ?? {});
      const rep = takeReplay('db', 'db_keys');
      if (rep.hit && Array.isArray(rep.value)) return rep.value;
      const val = baseDbKeys ? baseDbKeys.call(args, line, col) : [];
      recordEffect('db', 'db_keys', [dbKey(args[0])], val);
      return val;
    },
  } satisfies Callable);
  env.define('db_all', {
    __callable: true,
    name: 'db_all',
    call: (args, line, col) => {
      const mf = findMock('db');
      if (mf && mf.db) return { ...(mf.db[dbKey(args[0])] ?? {}) };
      const rep = takeReplay('db', 'db_all');
      if (rep.hit && rep.value && typeof rep.value === 'object') return rep.value;
      const val = baseDbAll ? baseDbAll.call(args, line, col) : {};
      recordEffect('db', 'db_all', [dbKey(args[0])], val);
      return val;
    },
  } satisfies Callable);

  const mockNetCall = (op: string, args: unknown[], line: number, col: number): unknown => {
    const mf = findMock('net');
    const url = String(args[0] ?? '');
    if (mf && mf.net) {
      if (op === 'parallel_get' && Array.isArray(args[0])) {
        return args[0].map((u) => {
          const mockVal = mf.net![String(u)];
          return { status: mockVal !== undefined ? 200 : 404, ok: mockVal !== undefined, body: typeof mockVal === 'string' ? mockVal : JSON.stringify(mockVal ?? {}), json: mockVal ?? null };
        });
      }
      if (Object.prototype.hasOwnProperty.call(mf.net, url)) {
        const mockVal = mf.net[url];
        return { status: 200, ok: true, body: typeof mockVal === 'string' ? mockVal : JSON.stringify(mockVal), json: mockVal };
      }
      return { status: 404, ok: false, body: 'Mock route not found: ' + url, json: null };
    }
    const rep = takeReplay('net', op);
    if (rep.hit) return rep.value;
    throw new LangError('runtime', `${op}() is available in the standalone Node.js CLI or inside with_mock({ "net": ... }, fn).`, line, col, `Wrap the call in with_mock({ "net": { "${url}": { "ok": true } } }, fn() { ... }) or run via the CLI.`);
  };
  env.define('http_get', { __callable: true, name: 'http_get', call: (args, line, col) => mockNetCall('http_get', args, line, col) } satisfies Callable);
  env.define('http_post', { __callable: true, name: 'http_post', call: (args, line, col) => mockNetCall('http_post', args, line, col) } satisfies Callable);
  env.define('parallel_get', { __callable: true, name: 'parallel_get', call: (args, line, col) => mockNetCall('parallel_get', args, line, col) } satisfies Callable);

  env.define('with_mock', {
    __callable: true,
    name: 'with_mock',
    call: (args, line, col) => {
      const cfgMap = args[0];
      const fn = args[1];
      if (!isPlainMap(cfgMap) || !isCallable(fn)) {
        throw new LangError('runtime', 'with_mock() expects (mockMap, function).', line, col, 'Example: with_mock({ "time": 1700000000000 }, fn() => time())');
      }
      const frame: MockFrame = { randIdx: 0, ioIdx: 0 };
      if (isPlainMap(cfgMap.db)) {
        frame.db = {};
        for (const [k, v] of Object.entries(cfgMap.db)) {
          frame.db[k] = isPlainMap(v) ? { ...v } : { value: v };
        }
      }
      if (isPlainMap(cfgMap.net)) frame.net = { ...cfgMap.net };
      if (typeof cfgMap.time === 'number') frame.time = cfgMap.time;
      if (typeof cfgMap.rand === 'number') frame.rand = [cfgMap.rand];
      else if (Array.isArray(cfgMap.rand)) frame.rand = cfgMap.rand.map((n) => Number(n));
      if (Array.isArray(cfgMap.io)) frame.io = cfgMap.io.map((s) => String(s));
      mockStack.push(frame);
      try {
        return fn.call([], line, col);
      } finally {
        mockStack.pop();
      }
    },
  } satisfies Callable);

  // Everyday standard-library helpers (date, uuid, zip, flatten, group_by, sort_by)
  env.define('date_iso', {
    __callable: true,
    name: 'date_iso',
    call: (args, line, col) => {
      let ms: number;
      if (args.length === 0 || args[0] === null || args[0] === undefined) {
        const mf = findMock('time');
        if (mf && mf.time !== undefined) ms = mf.time;
        else {
          const rep = takeReplay('time', 'time');
          ms = rep.hit ? Number(rep.value) : Date.now();
          if (!rep.hit) recordEffect('time', 'time', [], ms);
        }
      } else {
        ms = Number(args[0]);
      }
      if (!Number.isFinite(ms)) {
        throw new LangError('runtime', 'date_iso() expects a valid timestamp in milliseconds.', line, col, 'Pass a number like time() or omit the argument.');
      }
      return new Date(ms).toISOString();
    },
  } satisfies Callable);

  env.define('uuid', {
    __callable: true,
    name: 'uuid',
    call: () => {
      const nextRand = () => {
        const mf = findMock('rand');
        if (mf && mf.rand && mf.rand.length > 0) {
          const v = mf.rand[mf.randIdx % mf.rand.length];
          mf.randIdx++;
          return Math.abs(v) % 1;
        }
        const rep = takeReplay('rand', 'random');
        if (rep.hit) return Number(rep.value);
        const v = rng();
        recordEffect('rand', 'random', [], v);
        return v;
      };
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
        const r = Math.floor(nextRand() * 16) & 0xf;
        const v = ch === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
    },
  } satisfies Callable);

  env.define('zip', {
    __callable: true,
    name: 'zip',
    call: (args, line, col) => {
      const a = args[0];
      const b = args[1];
      if (!Array.isArray(a) || !Array.isArray(b)) {
        throw new LangError('runtime', 'zip() expects two lists.', line, col, 'Example: zip(["a", "b"], [1, 2])');
      }
      const len = Math.min(a.length, b.length);
      const out: unknown[] = [];
      for (let i = 0; i < len; i++) out.push([a[i], b[i]]);
      return out;
    },
  } satisfies Callable);

  env.define('flatten', {
    __callable: true,
    name: 'flatten',
    call: (args, line, col) => {
      const list = args[0];
      if (!Array.isArray(list)) {
        throw new LangError('runtime', 'flatten() expects a list.', line, col, 'Example: flatten([[1, 2], [3, 4]])');
      }
      const out: unknown[] = [];
      for (const item of list) {
        if (Array.isArray(item)) out.push(...item);
        else out.push(item);
      }
      return out;
    },
  } satisfies Callable);

  env.define('group_by', {
    __callable: true,
    name: 'group_by',
    call: (args, line, col) => {
      const list = args[0];
      const fn = args[1];
      if (!Array.isArray(list) || !isCallable(fn)) {
        throw new LangError('runtime', 'group_by() expects (list, keyFn).', line, col, 'Example: group_by([1, 2, 3, 4], fn(n) => n % 2)');
      }
      const out: Record<string, unknown[]> = {};
      for (const item of list) {
        const key = String(fn.call([item], line, col));
        if (!out[key]) out[key] = [];
        out[key].push(item);
      }
      return out;
    },
  } satisfies Callable);

  env.define('sort_by', {
    __callable: true,
    name: 'sort_by',
    call: (args, line, col) => {
      const list = args[0];
      const fn = args[1];
      if (!Array.isArray(list) || !isCallable(fn)) {
        throw new LangError('runtime', 'sort_by() expects (list, keyFn).', line, col, 'Example: sort_by(users, fn(u) => u.age)');
      }
      const decorated = list.map((item, idx) => ({ item, key: fn.call([item], line, col), idx }));
      decorated.sort((a, b) => {
        if (typeof a.key === 'number' && typeof b.key === 'number') return a.key - b.key || a.idx - b.idx;
        const sa = String(a.key);
        const sb = String(b.key);
        return sa < sb ? -1 : sa > sb ? 1 : a.idx - b.idx;
      });
      return decorated.map((d) => d.item);
    },
  } satisfies Callable);

  // Crypto, multi-core interop & ecosystem helpers
  env.define('sha256', {
    __callable: true,
    name: 'sha256',
    call: (args) => sha256Hex(String(args[0] ?? '')),
  } satisfies Callable);

  env.define('hmac_sha256', {
    __callable: true,
    name: 'hmac_sha256',
    call: (args) => hmacSha256Hex(String(args[0] ?? ''), String(args[1] ?? '')),
  } satisfies Callable);

  env.define('hmac_verify', {
    __callable: true,
    name: 'hmac_verify',
    call: (args) => hmacVerifyHex(String(args[0] ?? ''), String(args[1] ?? ''), String(args[2] ?? '')),
  } satisfies Callable);

  env.define('jwt_sign', {
    __callable: true,
    name: 'jwt_sign',
    call: (args) => {
      const mf = findMock('time');
      const nowMs = mf && mf.time !== undefined ? mf.time : Date.now();
      const ttl = args[2] === undefined || args[2] === null ? undefined : Number(args[2]);
      return jwtSignToken(args[0] ?? {}, String(args[1] ?? ''), ttl, nowMs);
    },
  } satisfies Callable);

  env.define('jwt_verify', {
    __callable: true,
    name: 'jwt_verify',
    call: (args) => {
      const mf = findMock('time');
      const nowMs = mf && mf.time !== undefined ? mf.time : Date.now();
      return jwtVerifyToken(String(args[0] ?? ''), String(args[1] ?? ''), nowMs);
    },
  } satisfies Callable);

  env.define('parse_args', {
    __callable: true,
    name: 'parse_args',
    call: (args) => {
      let argv: unknown[] = [];
      let defaults: Record<string, unknown> | undefined;
      if (Array.isArray(args[0])) {
        argv = args[0];
        if (isPlainMap(args[1])) defaults = args[1];
      } else if (isPlainMap(args[0])) {
        defaults = args[0];
      }
      return parseCliArgs(argv, defaults);
    },
  } satisfies Callable);

  env.define('router', {
    __callable: true,
    name: 'router',
    call: () => createHttpRouter(),
  } satisfies Callable);

  env.define('route', {
    __callable: true,
    name: 'route',
    call: (args, line, col) => {
      const handler = args[3];
      if (!isCallable(handler)) {
        throw new LangError('runtime', 'route() expects (router, method, pattern, handlerFn).', line, col, 'Example: route(app, "GET", "/users/:id", fn(req) => json_response(200, { "id": req.params.id }))');
      }
      return registerHttpRoute(args[0], String(args[1] ?? 'GET'), String(args[2] ?? '/'), handler);
    },
  } satisfies Callable);

  env.define('use', {
    __callable: true,
    name: 'use',
    call: (args, line, col) => {
      const mw = args[1];
      if (!isCallable(mw)) {
        throw new LangError('runtime', 'use() expects (router, middlewareFn).', line, col, 'Example: use(app, fn(req, next) => next(req))');
      }
      return registerHttpMiddleware(args[0], mw);
    },
  } satisfies Callable);

  env.define('group', {
    __callable: true,
    name: 'group',
    call: (args, line, col) => {
      const setupFn = args[2];
      if (setupFn !== undefined && setupFn !== null && !isCallable(setupFn)) {
        throw new LangError('runtime', 'group() expects (router, prefix, setupFn?).', line, col);
      }
      return createRouteGroup(args[0], String(args[1] ?? '/'), setupFn, (fn: any, grp: any) => {
        if (isCallable(fn)) fn.call([grp], line, col);
      });
    },
  } satisfies Callable);

  env.define('json_response', {
    __callable: true,
    name: 'json_response',
    call: (args) => {
      const headers = isPlainMap(args[2]) ? args[2] : undefined;
      return makeJsonResponse(Number(args[0] ?? 200), args[1] ?? null, headers);
    },
  } satisfies Callable);

  env.define('text_response', {
    __callable: true,
    name: 'text_response',
    call: (args) => {
      const headers = isPlainMap(args[2]) ? args[2] : undefined;
      return makeTextResponse(Number(args[0] ?? 200), args[1] ?? '', headers);
    },
  } satisfies Callable);

  env.define('html_response', {
    __callable: true,
    name: 'html_response',
    call: (args) => {
      const headers = isPlainMap(args[2]) ? args[2] : undefined;
      return makeHtmlResponse(Number(args[0] ?? 200), args[1] ?? '', headers);
    },
  } satisfies Callable);

  env.define('validate', {
    __callable: true,
    name: 'validate',
    call: (args, line, col) => {
      try {
        return validatePayload(args[0], args[1]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);

  env.define('url_encode', {
    __callable: true,
    name: 'url_encode',
    call: (args) => urlEncodeStr(args[0]),
  } satisfies Callable);

  env.define('url_decode', {
    __callable: true,
    name: 'url_decode',
    call: (args, line, col) => {
      try {
        return urlDecodeStr(args[0]);
      } catch {
        throw new LangError('runtime', 'url_decode() received malformed URI encoding.', line, col);
      }
    },
  } satisfies Callable);

  env.define('query_parse', {
    __callable: true,
    name: 'query_parse',
    call: (args) => queryParseMap(args[0]),
  } satisfies Callable);

  env.define('query_stringify', {
    __callable: true,
    name: 'query_stringify',
    call: (args) => queryStringifyMap(args[0]),
  } satisfies Callable);

  env.define('ok', { __callable: true, name: 'ok', call: (args) => makeOk(args[0]) } satisfies Callable);
  env.define('err', { __callable: true, name: 'err', call: (args) => makeErr(args[0]) } satisfies Callable);
  env.define('some', { __callable: true, name: 'some', call: (args) => makeSome(args[0]) } satisfies Callable);
  env.define('none', { __callable: true, name: 'none', call: () => makeNone() } satisfies Callable);
  env.define('is_ok', { __callable: true, name: 'is_ok', call: (args) => isTaggedOk(args[0]) } satisfies Callable);
  env.define('is_err', { __callable: true, name: 'is_err', call: (args) => isTaggedErr(args[0]) } satisfies Callable);
  env.define('unwrap_or', { __callable: true, name: 'unwrap_or', call: (args) => unwrapTaggedOr(args[0], args[1]) } satisfies Callable);
  env.define('result_unwrap', {
    __callable: true,
    name: 'result_unwrap',
    call: (args, line, col) => {
      try {
        return unwrapTagged(args[0]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('result_map', {
    __callable: true,
    name: 'result_map',
    call: (args, line, col) => {
      const val = args[0] as { __tag?: string; value?: unknown } | null;
      const fn = args[1];
      if (!isCallable(fn)) throw new LangError('runtime', 'result_map() expects a function as its second argument.', line, col);
      if (val && typeof val === 'object' && val.__tag === 'Ok') return makeOk(fn.call([val.value], line, col));
      if (val && typeof val === 'object' && val.__tag === 'Some') return makeSome(fn.call([val.value], line, col));
      return val;
    },
  } satisfies Callable);
  env.define('try_call', {
    __callable: true,
    name: 'try_call',
    call: (args, line, col) => {
      const fn = args[0];
      if (!isCallable(fn)) throw new LangError('runtime', 'try_call() expects a function.', line, col);
      try {
        return makeOk(fn.call([], line, col));
      } catch (e) {
        if (e instanceof NeedInputSignal) throw e;
        if (e instanceof ThrownSignal) return makeErr(formatValue(e.value, config));
        return makeErr(e instanceof Error ? e.message : String(e));
      }
    },
  } satisfies Callable);
  env.define('rate_limiter', { __callable: true, name: 'rate_limiter', call: (args) => createRateLimiter(args[0], args[1]) } satisfies Callable);
  env.define('allow_request', {
    __callable: true,
    name: 'allow_request',
    call: (args, line, col) => {
      try {
        return checkRateLimit(args[0], args[1], args[2]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('event_bus', { __callable: true, name: 'event_bus', call: () => createEventBus() } satisfies Callable);
  env.define('on_event', {
    __callable: true,
    name: 'on_event',
    call: (args, line, col) => {
      try {
        return registerBusHandler(args[0], args[1], args[2]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('emit_event', {
    __callable: true,
    name: 'emit_event',
    call: (args, line, col) => {
      try {
        return emitBusEvent(args[0], args[1], args[2], (fn: any, payload: any) => {
          if (!isCallable(fn)) throw new LangError('runtime', 'Event handler must be callable.', line, col);
          return fn.call([payload], line, col);
        });
      } catch (e) {
        if (e instanceof LangError) throw e;
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('percentile', {
    __callable: true,
    name: 'percentile',
    call: (args, line, col) => {
      try {
        return calcPercentile(args[0], args[1]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('freq', {
    __callable: true,
    name: 'freq',
    call: (args, line, col) => {
      try {
        return countFreq(args[0]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('take', {
    __callable: true,
    name: 'take',
    call: (args, line, col) => {
      try {
        return takeItems(args[0], args[1]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('drop', {
    __callable: true,
    name: 'drop',
    call: (args, line, col) => {
      try {
        return dropItems(args[0], args[1]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('escape_html', { __callable: true, name: 'escape_html', call: (args) => escapeHtmlStr(args[0]) } satisfies Callable);
  env.define('template', { __callable: true, name: 'template', call: (args) => renderTemplate(args[0], args[1]) } satisfies Callable);
  env.define('path_join', { __callable: true, name: 'path_join', call: (args) => joinPaths(args) } satisfies Callable);
  env.define('semver_compare', { __callable: true, name: 'semver_compare', call: (args) => compareSemver(args[0], args[1]) } satisfies Callable);
  env.define('duration_ms', {
    __callable: true,
    name: 'duration_ms',
    call: (args, line, col) => {
      try {
        return parseDurationMs(args[0]);
      } catch (e) {
        throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col);
      }
    },
  } satisfies Callable);
  env.define('bytes_format', { __callable: true, name: 'bytes_format', call: (args) => formatBytes(args[0]) } satisfies Callable);
  env.define('glob_match', { __callable: true, name: 'glob_match', call: (args) => matchGlob(args[0], args[1]) } satisfies Callable);

  // v3.7.0 Rust-grade safety & ergonomics built-ins
  env.define('freeze', { __callable: true, name: 'freeze', call: (args) => deepFreezeVal(args[0]) } satisfies Callable);
  env.define('is_frozen', { __callable: true, name: 'is_frozen', call: (args) => isFrozenVal(args[0]) } satisfies Callable);
  env.define('clone', { __callable: true, name: 'clone', call: (args) => deepCloneVal(args[0]) } satisfies Callable);
  env.define('deep_equal', { __callable: true, name: 'deep_equal', call: (args) => deepEqualVal(args[0], args[1]) } satisfies Callable);
  env.define('dbg', {
    __callable: true,
    name: 'dbg',
    call: (args) => {
      if (args.length >= 2) {
        output.push(`[dbg] ${String(args[0])} = ${formatValue(args[1], config)}`);
        return args[1];
      }
      output.push(`[dbg] ${formatValue(args[0], config)}`);
      return args[0];
    },
  } satisfies Callable);
  env.define('tap', {
    __callable: true,
    name: 'tap',
    call: (args, line, col) => {
      if (isCallable(args[1])) {
        args[1].call([args[0]], line, col);
      }
      return args[0];
    },
  } satisfies Callable);
  env.define('result_and_then', {
    __callable: true,
    name: 'result_and_then',
    call: (args, line, col) => {
      const r = args[0];
      if (!isCallable(args[1])) {
        throw new LangError('runtime', 'result_and_then() expects (result, function).', line, col);
      }
      if (isPlainMap(r) && (r.__tag === 'Ok' || r.__tag === 'Some')) {
        return args[1].call([r.value], line, col);
      }
      return r;
    },
  } satisfies Callable);
  env.define('result_or_else', {
    __callable: true,
    name: 'result_or_else',
    call: (args, line, col) => {
      const r = args[0];
      if (!isCallable(args[1])) {
        throw new LangError('runtime', 'result_or_else() expects (result, function).', line, col);
      }
      if (isPlainMap(r) && r.__tag === 'Err') {
        return args[1].call([r.error], line, col);
      }
      if (isPlainMap(r) && r.__tag === 'None') {
        return args[1].call([null], line, col);
      }
      return r;
    },
  } satisfies Callable);
  env.define('option_from', { __callable: true, name: 'option_from', call: (args) => optionFromVal(args[0]) } satisfies Callable);
  env.define('pipe_result', {
    __callable: true,
    name: 'pipe_result',
    call: (args, line, col) => {
      let cur: unknown = args[0];
      const fns = Array.isArray(args[1]) ? args[1] : [];
      if (isPlainMap(cur) && (cur.__tag === 'Err' || cur.__tag === 'None')) return cur;
      if (isPlainMap(cur) && (cur.__tag === 'Ok' || cur.__tag === 'Some')) cur = cur.value;
      for (const fn of fns) {
        if (!isCallable(fn)) {
          throw new LangError('runtime', 'pipe_result() expects a list of functions as its second argument.', line, col);
        }
        const next = fn.call([cur], line, col);
        if (isPlainMap(next) && (next.__tag === 'Err' || next.__tag === 'None')) return next;
        if (isPlainMap(next) && (next.__tag === 'Ok' || next.__tag === 'Some')) cur = next.value;
        else cur = next;
      }
      return makeOk(cur);
    },
  } satisfies Callable);

  // v3.8.0 Full-Stack, Relational Table, HTML/CSS/Markdown, ETL & Scheduling built-ins
  env.define('table_create', { __callable: true, name: 'table_create', call: (args) => createTableVal(args[0], args[1]) } satisfies Callable);
  env.define('table_insert', {
    __callable: true,
    name: 'table_insert',
    call: (args, line, col) => {
      try { return insertTableRow(args[0], args[1]); }
      catch (e) { throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col); }
    },
  } satisfies Callable);
  env.define('table_select', {
    __callable: true,
    name: 'table_select',
    call: (args, line, col) => {
      try { return selectTableRows(args[0], args[1], (fn: any, row: any) => isCallable(fn) ? fn.call([row], line, col) : false); }
      catch (e) { throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col); }
    },
  } satisfies Callable);
  env.define('table_update', {
    __callable: true,
    name: 'table_update',
    call: (args, line, col) => {
      try { return updateTableRows(args[0], args[1], args[2], (fn: any, row: any) => isCallable(fn) ? fn.call([row], line, col) : false); }
      catch (e) { throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col); }
    },
  } satisfies Callable);
  env.define('table_delete', {
    __callable: true,
    name: 'table_delete',
    call: (args, line, col) => {
      try { return deleteTableRows(args[0], args[1], (fn: any, row: any) => isCallable(fn) ? fn.call([row], line, col) : false); }
      catch (e) { throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col); }
    },
  } satisfies Callable);
  env.define('table_join', {
    __callable: true,
    name: 'table_join',
    call: (args, line, col) => {
      try { return joinTableRows(args[0], args[1], args[2], args[3], args[4]); }
      catch (e) { throw new LangError('runtime', e instanceof Error ? e.message : String(e), line, col); }
    },
  } satisfies Callable);
  env.define('html_el', { __callable: true, name: 'html_el', call: (args) => buildHtmlEl(args[0], args[1], args[2]) } satisfies Callable);
  env.define('html_raw', { __callable: true, name: 'html_raw', call: (args) => makeHtmlRaw(args[0]) } satisfies Callable);
  env.define('html_doc', { __callable: true, name: 'html_doc', call: (args) => buildHtmlDoc(args[0], args[1], args[2]) } satisfies Callable);
  env.define('markdown_to_html', { __callable: true, name: 'markdown_to_html', call: (args) => renderMarkdownToHtml(args[0]) } satisfies Callable);
  env.define('css_rule', { __callable: true, name: 'css_rule', call: (args) => formatCssRule(args[0], args[1]) } satisfies Callable);
  env.define('csv_stringify', { __callable: true, name: 'csv_stringify', call: (args) => stringifyCsvRows(args[0], args[1]) } satisfies Callable);
  env.define('chunk', { __callable: true, name: 'chunk', call: (args) => chunkList(args[0], args[1]) } satisfies Callable);
  env.define('pivot_sum', { __callable: true, name: 'pivot_sum', call: (args) => calcPivotSum(args[0], args[1], args[2]) } satisfies Callable);
  env.define('pluck', { __callable: true, name: 'pluck', call: (args) => pluckKey(args[0], args[1]) } satisfies Callable);
  env.define('flatten_deep', { __callable: true, name: 'flatten_deep', call: (args) => flattenDeepList(args[0]) } satisfies Callable);
  env.define('slugify', { __callable: true, name: 'slugify', call: (args) => slugifyText(args[0]) } satisfies Callable);
  env.define('cron_parse', { __callable: true, name: 'cron_parse', call: (args) => parseCronExpr(args[0]) } satisfies Callable);
  env.define('cron_matches', { __callable: true, name: 'cron_matches', call: (args) => cronMatchesTime(args[0], args[1]) } satisfies Callable);
  env.define('diff_lines', { __callable: true, name: 'diff_lines', call: (args) => diffTextLines(args[0], args[1]) } satisfies Callable);
  env.define('graph_new', { __callable: true, name: 'graph_new', call: (args) => createGraphVal(args[0]) } satisfies Callable);
  env.define('graph_add_edge', { __callable: true, name: 'graph_add_edge', call: (args) => addGraphEdge(args[0] as KovrentGraph, args[1], args[2], args[3]) } satisfies Callable);
  env.define('graph_bfs', { __callable: true, name: 'graph_bfs', call: (args) => graphBfsOrder(args[0] as KovrentGraph, args[1]) } satisfies Callable);
  env.define('graph_shortest_path', { __callable: true, name: 'graph_shortest_path', call: (args) => graphShortestPath(args[0] as KovrentGraph, args[1], args[2]) } satisfies Callable);
  env.define('graph_topo_sort', { __callable: true, name: 'graph_topo_sort', call: (args) => graphTopoSort(args[0] as KovrentGraph) } satisfies Callable);
  env.define('fsm_create', { __callable: true, name: 'fsm_create', call: (args) => createFsmVal(args[0], args[1]) } satisfies Callable);
  env.define('fsm_can', { __callable: true, name: 'fsm_can', call: (args) => fsmCanSend(args[0] as KovrentFsm, args[1]) } satisfies Callable);
  env.define('fsm_send', { __callable: true, name: 'fsm_send', call: (args) => fsmSendEvent(args[0] as KovrentFsm, args[1]) } satisfies Callable);
  env.define('cache_create', { __callable: true, name: 'cache_create', call: (args) => createCacheVal(args[0]) } satisfies Callable);
  env.define('cache_set', { __callable: true, name: 'cache_set', call: (args) => cacheSetVal(args[0] as KovrentLruCache, args[1], args[2]) } satisfies Callable);
  env.define('cache_get', { __callable: true, name: 'cache_get', call: (args) => cacheGetVal(args[0] as KovrentLruCache, args[1]) } satisfies Callable);
  env.define('levenshtein', { __callable: true, name: 'levenshtein', call: (args) => calcLevenshtein(args[0], args[1]) } satisfies Callable);
  env.define('fuzzy_search', { __callable: true, name: 'fuzzy_search', call: (args) => fuzzySearchList(args[0], args[1], args[2]) } satisfies Callable);
  env.define('tokenize_words', { __callable: true, name: 'tokenize_words', call: (args) => tokenizeWordsText(args[0]) } satisfies Callable);
  env.define('bm25_search', { __callable: true, name: 'bm25_search', call: (args) => bm25SearchDocs(args[0], args[1], args[2]) } satisfies Callable);
  env.define('mat_mul', { __callable: true, name: 'mat_mul', call: (args) => matrixMul(args[0], args[1]) } satisfies Callable);
  env.define('mat_transpose', { __callable: true, name: 'mat_transpose', call: (args) => matrixTranspose(args[0]) } satisfies Callable);
  env.define('rle_encode', { __callable: true, name: 'rle_encode', call: (args) => rleEncodeText(args[0]) } satisfies Callable);
  env.define('rle_decode', { __callable: true, name: 'rle_decode', call: (args) => rleDecodeText(args[0]) } satisfies Callable);
  env.define('histogram', { __callable: true, name: 'histogram', call: (args) => calcHistogram(args[0], args[1]) } satisfies Callable);
  env.define('color_rgb', { __callable: true, name: 'color_rgb', call: (args) => colorRgbToHex(args[0], args[1], args[2]) } satisfies Callable);
  env.define('color_hex', { __callable: true, name: 'color_hex', call: (args) => colorHexToRgb(args[0]) } satisfies Callable);
  env.define('matrix_det', { __callable: true, name: 'matrix_det', call: (args) => matrixDet(args[0]) } satisfies Callable);
  env.define('matrix_inv', { __callable: true, name: 'matrix_inv', call: (args) => matrixInv(args[0]) } satisfies Callable);
  env.define('t_test', { __callable: true, name: 't_test', call: (args) => studentTTest(args[0], args[1]) } satisfies Callable);
  env.define('anova', { __callable: true, name: 'anova', call: (args) => oneWayAnova(args[0]) } satisfies Callable);
  env.define('cron_next', { __callable: true, name: 'cron_next', call: (args) => cronNextRun(args[0], args[1]) } satisfies Callable);
  env.define('vector_dist', { __callable: true, name: 'vector_dist', call: (args) => vectorDist(args[0], args[1], args[2]) } satisfies Callable);
  env.define('kmeans', { __callable: true, name: 'kmeans', call: (args) => kmeansCluster(args[0], args[1], args[2]) } satisfies Callable);
  env.define('bezier_point', { __callable: true, name: 'bezier_point', call: (args) => cubicBezierPoint(args[0], args[1], args[2], args[3], args[4]) } satisfies Callable);
  env.define('hash_murmur3', { __callable: true, name: 'hash_murmur3', call: (args) => murmur3Hash(args[0]) } satisfies Callable);
  env.define('base45_encode', { __callable: true, name: 'base45_encode', call: (args) => base45Encode(args[0]) } satisfies Callable);
  env.define('base45_decode', { __callable: true, name: 'base45_decode', call: (args) => base45Decode(args[0]) } satisfies Callable);
  env.define('tree_flatten', { __callable: true, name: 'tree_flatten', call: (args) => treeFlatten(args[0], args[1]) } satisfies Callable);
  env.define('schema_validate', { __callable: true, name: 'schema_validate', call: (args) => schemaValidate(args[0], args[1]) } satisfies Callable);
  env.define('bloom_create', { __callable: true, name: 'bloom_create', call: (args) => bloomFilterCreate(args[0], args[1]) } satisfies Callable);
  env.define('solve_euler', { __callable: true, name: 'solve_euler', call: (args) => solveEulerOde(args[0], args[1], args[2], args[3]) } satisfies Callable);
  env.define('fft_mag', { __callable: true, name: 'fft_mag', call: (args) => fftMagnitude(args[0]) } satisfies Callable);
  env.define('matrix_add', { __callable: true, name: 'matrix_add', call: (args) => matrixAdd(args[0], args[1]) } satisfies Callable);
  env.define('tree_map', { __callable: true, name: 'tree_map', call: (args) => treeMap(args[0], args[1]) } satisfies Callable);

  env.define('dispatch', {
    __callable: true,
    name: 'dispatch',
    call: (args, line, col) => {
      const reqArg =
        typeof args[1] === 'string' && typeof args[2] === 'string'
          ? { ...(isPlainMap(args[3]) ? args[3] : {}), method: args[1], url: args[2], path: args[2] }
          : args[1];
      return dispatchHttpRouter(args[0], reqArg, (handler: any, req: any, nextFn: any) => {
        if (!isCallable(handler)) {
          throw new LangError('runtime', 'Route handler is not callable.', line, col, 'Pass a function to route() or use().');
        }
        if (nextFn) {
          const nextCallable: Callable = {
            __callable: true,
            name: 'next',
            call: (nextArgs) => nextFn(nextArgs[0] && isPlainMap(nextArgs[0]) ? nextArgs[0] : undefined),
          };
          return handler.call([req, nextCallable], line, col);
        }
        return handler.call([req], line, col);
      });
    },
  } satisfies Callable);

  env.define('cpu_count', {
    __callable: true,
    name: 'cpu_count',
    call: () => (typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4),
  } satisfies Callable);

  env.define('parallel_map', {
    __callable: true,
    name: 'parallel_map',
    call: (args, line, col) => {
      const list = args[0];
      const fn = args[1];
      if (!Array.isArray(list) || !isCallable(fn)) {
        throw new LangError('runtime', 'parallel_map() expects (list, fn).', line, col, 'Example: parallel_map([1, 2, 3, 4], fn(n) => n * n)');
      }
      return list.map((item, idx) => fn.call([item, idx], line, col));
    },
  } satisfies Callable);

  env.define('use_npm', {
    __callable: true,
    name: 'use_npm',
    call: (args, line, col) => {
      const spec = String(args[0] ?? '');
      throw new LangError(
        'runtime',
        `use_npm("${spec}") runs in the standalone Node.js CLI.`,
        line,
        col,
        `Run via "${config.cliCommand} file.${config.extension}" to load Node built-ins (like "node:path") or any installed npm package.`
      );
    },
  } satisfies Callable);

  // Ensure print points to this run's output array
  const runPrint = (args: unknown[]) => {
    output.push(args.map((a) => formatValue(a, config)).join(' '));
    return null;
  };
  env.define('print', { __callable: true, name: 'print', call: runPrint } satisfies Callable);
  if (config.keywords.print !== 'print') {
    env.define(config.keywords.print, { __callable: true, name: config.keywords.print, call: runPrint } satisfies Callable);
  }

  const MAX_TRACE_FRAMES = 250;
  const shouldTrace = options?.recordTrace !== false;
  const builtinNames = new Set<string>(env.values.keys());
  const trace: TraceFrame[] = [];
  const captureVars = (curEnv: Env): Record<string, string> => {
    const vars: Record<string, string> = {};
    const chain: Env[] = [];
    for (let c: Env | null = curEnv; c; c = c.parent) chain.unshift(c);
    for (const scope of chain) {
      for (const [k, v] of scope.values.entries()) {
        if (builtinNames.has(k) || k === '__this__') continue;
        const formatted = formatValue(v, config);
        vars[k] = formatted.length > 72 ? formatted.slice(0, 69) + '...' : formatted;
      }
    }
    return vars;
  };
  const recordTrace = (line: number, kind: string, curEnv: Env) => {
    if (!shouldTrace || trace.length >= MAX_TRACE_FRAMES) return;
    if (kind === 'If' || kind === 'While' || kind === 'For' || kind === 'Try' || kind === 'FnDecl' || kind === 'ClassDecl') return;
    trace.push({ step: trace.length + 1, line, kind, vars: captureVars(curEnv) });
  };

  let tokens: Token[] = [];
  let ast: Program | null = null;
  let jsCode = '';
  let steps = 0;
  let lastValue: unknown = null;

  const tick = (line: number, col: number) => {
    steps++;
    if (steps > MAX_STEPS) {
      throw new LangError(
        'runtime',
        `Execution stopped after ${MAX_STEPS.toLocaleString()} steps.`,
        line,
        col,
        'Check for an infinite loop or very deep recursion.'
      );
    }
  };

  const deferStacks: Array<Array<() => void>> = [[]];

  const bindPattern = (pat: BindingPattern, val: unknown, targetEnv: Env, line: number, col: number, isConst = false) => {
    if (pat.kind === 'ListPat') {
      if (!Array.isArray(val)) {
        throw new LangError('runtime', `Cannot array-destructure value of type "${typeof val}".`, line, col, 'Provide a list value when using [a, b] destructuring.');
      }
      pat.names.forEach((n, i) => {
        if (n !== '_') targetEnv.define(n, i < val.length ? val[i] : null, isConst);
      });
      return;
    }
    if (isLangInstance(val)) {
      pat.keys.forEach((k) => {
        if (k !== '_') targetEnv.define(k, val.fields.has(k) ? val.fields.get(k) : null, isConst);
      });
      return;
    }
    if (!isPlainMap(val)) {
      throw new LangError('runtime', `Cannot map-destructure value of type "${typeof val}".`, line, col, 'Provide a map or object instance when using { a, b } destructuring.');
    }
    pat.keys.forEach((k) => {
      if (k !== '_') targetEnv.define(k, Object.prototype.hasOwnProperty.call(val, k) ? val[k] : null, isConst);
    });
  };

  const makeFn = (
    name: string,
    params: Param[],
    body: Stmt[],
    closure: Env,
    boundThis?: LangInstance,
    returnType?: string,
    requires?: Expr | null,
    ensures?: Expr | null
  ): Callable => ({
    __callable: true,
    name,
    arity: params.length,
    call: (args, line, col) => {
      tick(line, col);
      const local = new Env(closure);
      if (boundThis) local.define('__this__', boundThis);
      params.forEach((p, idx) => {
        let val: unknown;
        if (p.isRest) {
          val = args.slice(idx);
        } else if (idx < args.length && args[idx] !== undefined) {
          val = args[idx];
        } else if (p.defaultValue) {
          val = evalExpr(p.defaultValue, local);
        } else {
          val = null;
        }
        assertType(val, p.typeAnn, `parameter "${p.name}" of ${name}()`, line, col, config);
        local.define(p.name, val);
      });
      if (requires) {
        const okPre = evalExpr(requires, local);
        if (!isTruthy(okPre)) {
          throw new LangError(
            'runtime',
            `Precondition (requires) failed for ${name}().`,
            requires.line,
            requires.col,
            `Pass arguments to ${name}() that satisfy its "requires" contract.`
          );
        }
      }
      const checkPost = (retVal: unknown) => {
        if (!ensures) return;
        const postEnv = new Env(local);
        postEnv.define('result', retVal);
        const okPost = evalExpr(ensures, postEnv);
        if (!isTruthy(okPost)) {
          throw new LangError(
            'runtime',
            `Postcondition (ensures) failed for ${name}() with result ${formatValue(retVal, config)}.`,
            ensures.line,
            ensures.col,
            `Check the return value of ${name}() against its "ensures" contract.`
          );
        }
      };
      const fnDefers: Array<() => void> = [];
      deferStacks.push(fnDefers);
      let retVal: unknown = null;
      let hasReturn = false;
      let caughtErr: unknown = null;
      let hasErr = false;
      try {
        for (const s of body) evalStmt(s, local);
      } catch (sig) {
        if (sig instanceof ReturnSignal) {
          retVal = sig.value;
          hasReturn = true;
        } else {
          caughtErr = sig;
          hasErr = true;
        }
      } finally {
        try {
          while (fnDefers.length > 0) {
            const runDefer = fnDefers.pop()!;
            runDefer();
          }
        } finally {
          deferStacks.pop();
        }
      }
      if (hasErr) throw caughtErr;
      if (hasReturn) {
        assertType(retVal, returnType, `return value of ${name}()`, line, col, config);
        checkPost(retVal);
        return retVal;
      }
      if (returnType && returnType !== 'void' && returnType !== 'any' && returnType !== 'null') {
        assertType(null, returnType, `return value of ${name}()`, line, col, config);
      }
      checkPost(null);
      return null;
    },
  });

  const evalStmt = (stmt: Stmt, curEnv: Env): unknown => {
    const val = evalStmtInner(stmt, curEnv);
    recordTrace(stmt.line, stmt.kind, curEnv);
    return val;
  };

  const evalStmtInner = (stmt: Stmt, curEnv: Env): unknown => {
    tick(stmt.line, stmt.col);
    switch (stmt.kind) {
      case 'VarDecl': {
        const val = evalExpr(stmt.init, curEnv);
        assertType(val, stmt.typeAnn, `variable "${stmt.name}"`, stmt.line, stmt.col, config);
        curEnv.define(stmt.name, val, Boolean(stmt.isConst));
        return val;
      }
      case 'DestructDecl': {
        const val = evalExpr(stmt.init, curEnv);
        bindPattern(stmt.pattern, val, curEnv, stmt.line, stmt.col, Boolean(stmt.isConst));
        return val;
      }
      case 'Assign': {
        const applyOp = (cur: unknown, rhs: unknown) => {
          if (stmt.op === '=') return rhs;
          if (stmt.op === '+=') return (cur as number) + (rhs as number);
          if (stmt.op === '-=') return (cur as number) - (rhs as number);
          if (stmt.op === '*=') return (cur as number) * (rhs as number);
          if (stmt.op === '/=') return (cur as number) / (rhs as number);
          if (stmt.op === '**=') return Math.pow(Number(cur), Number(rhs));
          if (stmt.op === '??=') return cur === null || cur === undefined ? rhs : cur;
          return rhs;
        };
        if (stmt.target.kind === 'Ident') {
          if (stmt.op === '??=') {
            const cur = curEnv.get(stmt.target.name, stmt.line, stmt.col);
            if (cur !== null && cur !== undefined) return cur;
            const rhs = evalExpr(stmt.value, curEnv);
            curEnv.assign(stmt.target.name, rhs, stmt.line, stmt.col);
            return rhs;
          }
          const rhs = evalExpr(stmt.value, curEnv);
          const next = stmt.op === '=' ? rhs : applyOp(curEnv.get(stmt.target.name, stmt.line, stmt.col), rhs);
          curEnv.assign(stmt.target.name, next, stmt.line, stmt.col);
          return next;
        }
        if (stmt.target.kind === 'Index') {
          const tgt = evalExpr(stmt.target.target, curEnv);
          const idx = evalExpr(stmt.target.index, curEnv);
          if (Array.isArray(tgt)) {
            const i = Number(idx);
            if (stmt.op === '??=' && tgt[i] !== null && tgt[i] !== undefined) return tgt[i];
            const rhs = evalExpr(stmt.value, curEnv);
            tgt[i] = stmt.op === '=' ? rhs : applyOp(tgt[i], rhs);
            return tgt[i];
          }
          if (isPlainMap(tgt)) {
            const k = String(idx);
            if (stmt.op === '??=' && tgt[k] !== null && tgt[k] !== undefined) return tgt[k];
            const rhs = evalExpr(stmt.value, curEnv);
            tgt[k] = stmt.op === '=' ? rhs : applyOp(tgt[k], rhs);
            return tgt[k];
          }
          throw new LangError('runtime', 'Index assignment requires a list or map.', stmt.line, stmt.col);
        }
        if (stmt.target.kind === 'Member') {
          const tgt = evalExpr(stmt.target.target, curEnv);
          if (isLangInstance(tgt)) {
            const cur = tgt.fields.get(stmt.target.prop);
            if (stmt.op === '??=' && cur !== null && cur !== undefined) return cur;
            const rhs = evalExpr(stmt.value, curEnv);
            const next = stmt.op === '=' ? rhs : applyOp(cur, rhs);
            tgt.fields.set(stmt.target.prop, next);
            return next;
          }
          if (isPlainMap(tgt)) {
            const cur = tgt[stmt.target.prop];
            if (stmt.op === '??=' && cur !== null && cur !== undefined) return cur;
            const rhs = evalExpr(stmt.value, curEnv);
            const next = stmt.op === '=' ? rhs : applyOp(cur, rhs);
            tgt[stmt.target.prop] = next;
            return next;
          }
          throw new LangError('runtime', 'Property assignment requires an object or map.', stmt.line, stmt.col);
        }
        return null;
      }
      case 'FnDecl': {
        const fn = makeFn(stmt.name, stmt.params, stmt.body, curEnv, undefined, stmt.returnType, stmt.requires, stmt.ensures);
        curEnv.define(stmt.name, fn);
        return fn;
      }
      case 'ClassDecl': {
        const methods = new Map<string, FnStmt>();
        for (const m of stmt.methods) methods.set(m.name, m);
        const klass: LangClass = { __class: true, name: stmt.name, methods, env: curEnv };
        curEnv.define(stmt.name, klass);
        return klass;
      }
      case 'If': {
        for (const br of stmt.branches) {
          if (isTruthy(evalExpr(br.test, curEnv))) {
            let res: unknown = null;
            for (const s of br.body) res = evalStmt(s, curEnv);
            return res;
          }
        }
        if (stmt.elseBody) {
          let res: unknown = null;
          for (const s of stmt.elseBody) res = evalStmt(s, curEnv);
          return res;
        }
        return null;
      }
      case 'For': {
        const iter = evalExpr(stmt.iterable, curEnv);
        const items: unknown[] = Array.isArray(iter)
          ? iter
          : typeof iter === 'string'
          ? iter.split('')
          : isPlainMap(iter)
          ? Object.keys(iter)
          : (() => {
              throw new LangError(
                'runtime',
                `Cannot iterate over type "${typeof iter}".`,
                stmt.line,
                stmt.col,
                'Use a list, string, map, or range(n).'
              );
            })();
        const loopEnv = new Env(curEnv);
        for (const item of items) {
          tick(stmt.line, stmt.col);
          if (stmt.pattern) bindPattern(stmt.pattern, item, loopEnv, stmt.line, stmt.col);
          else loopEnv.define(stmt.varName, item);
          try {
            for (const s of stmt.body) evalStmt(s, loopEnv);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return null;
      }
      case 'While': {
        while (isTruthy(evalExpr(stmt.test, curEnv))) {
          tick(stmt.line, stmt.col);
          try {
            for (const s of stmt.body) evalStmt(s, curEnv);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return null;
      }
      case 'Return': {
        throw new ReturnSignal(stmt.value ? evalExpr(stmt.value, curEnv) : null);
      }
      case 'Print': {
        const vals = stmt.args.map((a) => evalExpr(a, curEnv));
        output.push(vals.map((v) => formatValue(v, config)).join(' '));
        return null;
      }
      case 'Break':
        throw new BreakSignal();
      case 'Continue':
        throw new ContinueSignal();
      case 'Throw': {
        const val = evalExpr(stmt.value, curEnv);
        throw new ThrownSignal(val, stmt.line, stmt.col);
      }
      case 'Try': {
        try {
          for (const s of stmt.tryBody) evalStmt(s, curEnv);
        } catch (err) {
          if (
            err instanceof ReturnSignal ||
            err instanceof BreakSignal ||
            err instanceof ContinueSignal ||
            err instanceof NeedInputSignal
          ) {
            throw err;
          }
          if (!stmt.catchBody) {
            throw err;
          }
          const catchEnv = new Env(curEnv);
          if (stmt.catchVar) {
            const boundVal = err instanceof ThrownSignal ? err.value : err instanceof LangError ? err.message : String(err);
            catchEnv.define(stmt.catchVar, boundVal);
          }
          for (const s of stmt.catchBody) evalStmt(s, catchEnv);
        } finally {
          if (stmt.finallyBody) {
            for (const s of stmt.finallyBody) evalStmt(s, curEnv);
          }
        }
        return null;
      }
      case 'Import': {
        const raw = stmt.path.trim();
        const cleaned = raw.replace(/^\.\//, '');
        const noExt = cleaned.replace(/\.[^.]+$/, '');
        const candidates = [raw, cleaned, noExt, `${noExt}.${config.extension}`];
        const key = modules ? candidates.find((c) => Object.prototype.hasOwnProperty.call(modules, c)) : undefined;
        if (!modules || !key) {
          throw new LangError(
            'runtime',
            `Cannot find module "${stmt.path}".`,
            stmt.line,
            stmt.col,
            `Create a file named "${noExt}.${config.extension}" in the Playground or run this with the standalone Node.js CLI.`
          );
        }
        if (loadedModules.has(key)) return null;
        if (loadingModules.has(key)) {
          throw new LangError('runtime', `Circular import detected for "${stmt.path}".`, stmt.line, stmt.col);
        }
        loadingModules.add(key);
        try {
          const modTokens = tokenize(modules[key], config);
          const modAst = new Parser(modTokens, config).parseProgram();
          for (const ms of modAst.body) evalStmt(ms, curEnv);
          loadedModules.add(key);
        } finally {
          loadingModules.delete(key);
        }
        return null;
      }
      case 'Defer': {
        const stack = deferStacks[deferStacks.length - 1];
        stack.push(() => {
          evalStmt(stmt.body, curEnv);
        });
        return null;
      }
      case 'ExprStmt':
        return evalExpr(stmt.expr, curEnv);
    }
  };

  const evalExpr = (expr: Expr, curEnv: Env): unknown => {
    tick(expr.line, expr.col);
    switch (expr.kind) {
      case 'Number':
        return expr.value;
      case 'String':
        return expr.value;
      case 'TemplateString':
        return expr.parts
          .map((p) => (typeof p === 'string' ? p : formatValue(evalExpr(p, curEnv), config)))
          .join('');
      case 'Bool':
        return expr.value;
      case 'Null':
        return null;
      case 'This':
        return curEnv.get('__this__', expr.line, expr.col, () => `"${config.keywords.this}" can only be used inside a class method.`);
      case 'Ident':
        return curEnv.get(expr.name, expr.line, expr.col, () => {
          const all = curEnv.allNames();
          const close = all.find((n) => n.toLowerCase() === expr.name.toLowerCase());
          return close
            ? `Did you mean "${close}"?`
            : `Declare "${expr.name}" using "${config.keywords.let} ${expr.name} = ..." before referencing it.`;
        });
      case 'Unary': {
        const v = evalExpr(expr.operand, curEnv);
        if (expr.op === '-') return -requireNum(v, 'unary -', expr.line, expr.col);
        if (expr.op === 'not' || expr.op === '!') return !isTruthy(v);
        return v;
      }
      case 'Ternary': {
        const cond = evalExpr(expr.test, curEnv);
        return isTruthy(cond) ? evalExpr(expr.consequent, curEnv) : evalExpr(expr.alternate, curEnv);
      }
      case 'TryProp': {
        const val = evalExpr(expr.operand, curEnv);
        if (isPlainMap(val)) {
          if (val.__tag === 'Ok' || val.__tag === 'Some') return val.value;
          if (val.__tag === 'Err' || val.__tag === 'None') throw new ReturnSignal(val);
        }
        throw new LangError(
          'runtime',
          'The "?" operator requires a Result (ok/err) or Option (some/none) value.',
          expr.line,
          expr.col,
          'Wrap the value with ok(v), err(e), some(v), none(), or option_from(v) before applying "?".'
        );
      }
      case 'Binary': {
        if (expr.op === 'and') {
          const l = evalExpr(expr.left, curEnv);
          return isTruthy(l) ? evalExpr(expr.right, curEnv) : l;
        }
        if (expr.op === 'or') {
          const l = evalExpr(expr.left, curEnv);
          return isTruthy(l) ? l : evalExpr(expr.right, curEnv);
        }
        if (expr.op === '??') {
          const l = evalExpr(expr.left, curEnv);
          return l === null || l === undefined ? evalExpr(expr.right, curEnv) : l;
        }
        if (expr.op === '..' || expr.op === '..=') {
          const lo = Math.trunc(requireNum(evalExpr(expr.left, curEnv), expr.op, expr.line, expr.col));
          const hi = Math.trunc(requireNum(evalExpr(expr.right, curEnv), expr.op, expr.line, expr.col));
          const inclusive = expr.op === '..=';
          if (Math.abs(hi - lo) > 20000) {
            throw new LangError('runtime', 'Range size cannot exceed 20,000 elements.', expr.line, expr.col);
          }
          const out: number[] = [];
          if (lo <= hi) {
            for (let x = lo; inclusive ? x <= hi : x < hi; x++) out.push(x);
          } else {
            for (let x = lo; inclusive ? x >= hi : x > hi; x--) out.push(x);
          }
          return out;
        }
        if (expr.op === '|>') {
          const l = evalExpr(expr.left, curEnv);
          if (expr.right.kind === 'Call') {
            const callee = evalExpr(expr.right.callee, curEnv);
            if (!isCallable(callee)) {
              throw new LangError('runtime', 'Pipe target must be a function.', expr.line, expr.col);
            }
            const rest = expr.right.args.map((a) => evalExpr(a, curEnv));
            return callee.call([l, ...rest], expr.line, expr.col);
          }
          const fn = evalExpr(expr.right, curEnv);
          if (!isCallable(fn)) {
            throw new LangError('runtime', 'Pipe target must be a function.', expr.line, expr.col);
          }
          return fn.call([l], expr.line, expr.col);
        }

        const l = evalExpr(expr.left, curEnv);
        const r = evalExpr(expr.right, curEnv);
        switch (expr.op) {
          case '+':
            if (typeof l === 'string' || typeof r === 'string') return formatValue(l, config) + formatValue(r, config);
            if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
            return requireNum(l, '+', expr.line, expr.col) + requireNum(r, '+', expr.line, expr.col);
          case '-':
            return requireNum(l, '-', expr.line, expr.col) - requireNum(r, '-', expr.line, expr.col);
          case '*':
            if (typeof l === 'string' && typeof r === 'number') return l.repeat(Math.max(0, Math.floor(r)));
            return requireNum(l, '*', expr.line, expr.col) * requireNum(r, '*', expr.line, expr.col);
          case '/': {
            const denom = requireNum(r, '/', expr.line, expr.col);
            if (denom === 0) throw new LangError('runtime', 'Division by zero.', expr.line, expr.col, 'Check that the divisor is not 0.');
            return requireNum(l, '/', expr.line, expr.col) / denom;
          }
          case '%':
            return requireNum(l, '%', expr.line, expr.col) % requireNum(r, '%', expr.line, expr.col);
          case '**':
            return Math.pow(requireNum(l, '**', expr.line, expr.col), requireNum(r, '**', expr.line, expr.col));
          case '==':
            return l === r;
          case '!=':
            return l !== r;
          case '<':
            return (l as number) < (r as number);
          case '<=':
            return (l as number) <= (r as number);
          case '>':
            return (l as number) > (r as number);
          case '>=':
            return (l as number) >= (r as number);
        }
        return null;
      }
      case 'Call': {
        const callee = evalExpr(expr.callee, curEnv);
        const args: unknown[] = [];
        for (const a of expr.args) {
          if (a.kind === 'Spread') {
            const v = evalExpr(a.argument, curEnv);
            if (!Array.isArray(v)) {
              throw new LangError('runtime', 'Spread argument (...) requires a list.', a.line, a.col);
            }
            args.push(...v);
          } else {
            args.push(evalExpr(a, curEnv));
          }
        }
        if (isCallable(callee)) {
          return callee.call(args, expr.line, expr.col);
        }
        if (isLangClass(callee)) {
          const instance: LangInstance = { __instance: true, klass: callee, fields: new Map() };
          const init = callee.methods.get('init');
          if (init) {
            makeFn('init', init.params, init.body, callee.env, instance, init.returnType, init.requires, init.ensures).call(args, expr.line, expr.col);
          }
          return instance;
        }
        throw new LangError('runtime', 'This value is not callable.', expr.line, expr.col, 'Only functions and classes can be called with ().');
      }
      case 'Index': {
        const tgt = evalExpr(expr.target, curEnv);
        if (expr.optional && (tgt === null || tgt === undefined)) return null;
        const idx = evalExpr(expr.index, curEnv);
        if (Array.isArray(tgt)) {
          const i = Number(idx);
          const resolved = i < 0 ? tgt.length + i : i;
          return resolved >= 0 && resolved < tgt.length ? tgt[resolved] : null;
        }
        if (typeof tgt === 'string') {
          const i = Number(idx);
          const resolved = i < 0 ? tgt.length + i : i;
          return resolved >= 0 && resolved < tgt.length ? tgt[resolved] : null;
        }
        if (isPlainMap(tgt)) {
          const k = String(idx);
          return Object.prototype.hasOwnProperty.call(tgt, k) ? tgt[k] : null;
        }
        throw new LangError('runtime', 'Cannot index into this value.', expr.line, expr.col);
      }
      case 'Member': {
        const tgt = evalExpr(expr.target, curEnv);
        if (expr.optional && (tgt === null || tgt === undefined)) return null;
        if (isLangInstance(tgt)) {
          if (tgt.fields.has(expr.prop)) return tgt.fields.get(expr.prop);
          const method = tgt.klass.methods.get(expr.prop);
          if (method) return makeFn(method.name, method.params, method.body, tgt.klass.env, tgt, method.returnType, method.requires, method.ensures);
          return null;
        }
        if (isPlainMap(tgt)) {
          return Object.prototype.hasOwnProperty.call(tgt, expr.prop) ? tgt[expr.prop] : null;
        }
        if (Array.isArray(tgt)) {
          if (expr.prop === 'length') return tgt.length;
          if (expr.prop === 'push') return { __callable: true, name: 'push', call: (a) => { tgt.push(a[0]); return tgt; } } satisfies Callable;
          if (expr.prop === 'pop') return { __callable: true, name: 'pop', call: () => tgt.pop() ?? null } satisfies Callable;
          if (expr.prop === 'join') return { __callable: true, name: 'join', call: (a) => tgt.map((v) => formatValue(v, config)).join(String(a[0] ?? ', ')) } satisfies Callable;
        }
        if (typeof tgt === 'string') {
          if (expr.prop === 'length') return tgt.length;
          if (expr.prop === 'upper') return { __callable: true, name: 'upper', call: () => tgt.toUpperCase() } satisfies Callable;
          if (expr.prop === 'lower') return { __callable: true, name: 'lower', call: () => tgt.toLowerCase() } satisfies Callable;
          if (expr.prop === 'trim') return { __callable: true, name: 'trim', call: () => tgt.trim() } satisfies Callable;
          if (expr.prop === 'split') return { __callable: true, name: 'split', call: (a) => tgt.split(String(a[0] ?? ' ')) } satisfies Callable;
        }
        if (expr.optional) return null;
        throw new LangError('runtime', `Property "${expr.prop}" does not exist on this value.`, expr.line, expr.col);
      }
      case 'List': {
        const items: unknown[] = [];
        for (const e of expr.elements) {
          if (e.kind === 'Spread') {
            const v = evalExpr(e.argument, curEnv);
            if (!Array.isArray(v)) {
              throw new LangError('runtime', 'Spread element (...) in a list requires a list.', e.line, e.col);
            }
            items.push(...v);
          } else {
            items.push(evalExpr(e, curEnv));
          }
        }
        return items;
      }
      case 'Map': {
        const obj: Record<string, unknown> = {};
        for (const entry of expr.entries) {
          if (entry.spread) {
            const v = evalExpr(entry.value, curEnv);
            if (isPlainMap(v)) Object.assign(obj, v);
            else if (v !== null && v !== undefined) {
              throw new LangError('runtime', 'Spread property (...) in a map requires a map.', expr.line, expr.col);
            }
          } else {
            obj[entry.key] = evalExpr(entry.value, curEnv);
          }
        }
        return obj;
      }
      case 'Spread':
        throw new LangError('runtime', 'Spread syntax (...) can only be used inside lists, maps, or calls.', expr.line, expr.col);
      case 'Match': {
        const subject = evalExpr(expr.subject, curEnv);
        const matchPat = (pat: MatchPattern, val: unknown): Record<string, unknown> | null => {
          switch (pat.kind) {
            case 'Wildcard':
              return {};
            case 'Literal':
              return val === pat.value ? {} : null;
            case 'Range':
              if (typeof val !== 'number') return null;
              return val >= pat.start && (pat.inclusive ? val <= pat.end : val < pat.end) ? {} : null;
            case 'Or':
              for (const sub of pat.patterns) {
                const m = matchPat(sub, val);
                if (m) return m;
              }
              return null;
            case 'Tag':
              if (val && typeof val === 'object' && (val as { __tag?: string }).__tag === pat.tag) {
                const bindings: Record<string, unknown> = {};
                if (pat.binding) {
                  bindings[pat.binding] =
                    pat.tag === 'Err' ? (val as { error?: unknown }).error : (val as { value?: unknown }).value;
                }
                return bindings;
              }
              return null;
            case 'Bind':
              return { [pat.name]: val };
          }
        };
        for (const arm of expr.arms) {
          const bindings = matchPat(arm.pattern, subject);
          if (!bindings) continue;
          const armEnv = new Env(curEnv);
          for (const [k, v] of Object.entries(bindings)) armEnv.define(k, v, true);
          if (arm.guard && !isTruthy(evalExpr(arm.guard, armEnv))) continue;
          if (arm.isBlock) {
            let last: unknown = null;
            for (const st of arm.body as Stmt[]) last = evalStmt(st, armEnv);
            return last;
          }
          return evalExpr(arm.body as Expr, armEnv);
        }
        throw new LangError(
          'runtime',
          `Non-exhaustive match: no arm matched value ${formatValue(subject, config)}.`,
          expr.line,
          expr.col,
          'Add a wildcard arm `_ => ...` to handle unmatched values.'
        );
      }
      case 'FnExpr':
        return makeFn('anonymous', expr.params, expr.body, curEnv);
    }
  };

  let effects: EffectReport | undefined;

  try {
    tokens = tokenize(source, config);
    const parser = new Parser(tokens, config);
    ast = parser.parseProgram();
    effects = analyzeEffects(ast, config);
    const badFn = effects.functions.find((f) => f.violations && f.violations.length > 0);
    if (badFn) {
      const declLabel = badFn.declared && badFn.declared.length > 0 ? `needs ${badFn.declared.join(', ')}` : 'needs pure';
      const missing = badFn.violations!.join(', ');
      throw new LangError(
        'runtime',
        `Effect contract violation in ${badFn.name}(): declared "${declLabel}", but uses undeclared effect(s): ${missing}.`,
        badFn.line,
        1,
        badFn.declared && badFn.declared.length > 0
          ? `Update "${badFn.name}" to "needs ${[...badFn.declared, ...badFn.violations!].join(', ')}" or remove the side effect.`
          : `Remove the side effect from "${badFn.name}" or change "needs pure" to "needs ${missing}".`
      );
    }
    jsCode = transpileToJS(ast, config);
    try {
      for (const stmt of ast.body) {
        lastValue = evalStmt(stmt, env);
      }
    } finally {
      while (deferStacks[0].length > 0) {
        const runDefer = deferStacks[0].pop()!;
        runDefer();
      }
    }
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      env,
      result: {
        ok: true,
        output,
        lastValue: lastValue !== null && lastValue !== undefined ? formatValue(lastValue, config) : null,
        lastValueRaw: lastValue,
        tokens,
        ast,
        jsCode,
        error: null,
        waitingForInput: null,
        durationMs: Math.max(0.01, Number((end - start).toFixed(2))),
        steps,
        trace,
        effects,
        replay: buildCapsule(true, null),
      },
    };
  } catch (err) {
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (err instanceof NeedInputSignal) {
      return {
        env,
        result: {
          ok: true,
          output,
          lastValue: null,
          tokens,
          ast,
          jsCode,
          error: null,
          waitingForInput: err.prompt,
          durationMs: Math.max(0.01, Number((end - start).toFixed(2))),
          steps,
          trace,
          effects,
          replay: buildCapsule(true, null),
        },
      };
    }
    const langErr =
      err instanceof LangError
        ? err
        : err instanceof ReturnSignal
        ? new LangError('runtime', 'The "?" operator can only be used inside a function.', 1, 1, 'Wrap this expression inside a function that returns a Result or Option.')
        : err instanceof ThrownSignal
        ? new LangError('runtime', `Uncaught error: ${formatValue(err.value, config)}`, err.line, err.col, `Wrap this statement in a "${config.keywords.try} { ... } ${config.keywords.catch} err { ... }" block.`)
        : new LangError('runtime', err instanceof Error ? err.message : String(err), 1, 1);
    return {
      env,
      result: {
        ok: false,
        output,
        lastValue: null,
        tokens,
        ast,
        jsCode,
        error: buildDiagnostic(source, langErr),
        waitingForInput: null,
        durationMs: Math.max(0.01, Number((end - start).toFixed(2))),
        steps,
        trace,
        effects,
        replay: buildCapsule(false, langErr.message),
      },
    };
  }
}

const BUILTIN_EFFECT_MAP: Record<string, EffectKind> = {
  print: 'io',
  input: 'io',
  read_line: 'io',
  read_file: 'fs',
  write_file: 'fs',
  append_file: 'fs',
  file_exists: 'fs',
  list_dir: 'fs',
  http_get: 'net',
  http_post: 'net',
  parallel_get: 'net',
  serve_http: 'net',
  db_open: 'db',
  db_set: 'db',
  db_get: 'db',
  db_del: 'db',
  db_keys: 'db',
  db_all: 'db',
  time: 'time',
  date_iso: 'time',
  now: 'time',
  sleep: 'time',
  clock: 'time',
  random: 'rand',
  rand_int: 'rand',
  uuid: 'rand',
  prop_test: 'rand',
  use_npm: 'io',
  dbg: 'io',
};

const EFFECT_ORDER: EffectKind[] = ['io', 'fs', 'net', 'db', 'time', 'rand'];

export function analyzeEffects(program: Program, config: LanguageConfig): EffectReport {
  const effectLookup: Record<string, EffectKind> = { ...BUILTIN_EFFECT_MAP };
  if (config.keywords.print) effectLookup[config.keywords.print] = 'io';

  const fnDefs: FnStmt[] = [];
  const fnEffects = new Map<string, Set<EffectKind>>();
  const fnCalls = new Map<string, Set<string>>();

  const scanExpr = (e: Expr, effs: Set<EffectKind>, calls: Set<string>) => {
    switch (e.kind) {
      case 'Call':
        if (e.callee.kind === 'Ident') {
          const name = e.callee.name;
          if (effectLookup[name]) effs.add(effectLookup[name]);
          else calls.add(name);
        } else {
          scanExpr(e.callee, effs, calls);
        }
        e.args.forEach((a) => scanExpr(a, effs, calls));
        break;
      case 'Binary':
        scanExpr(e.left, effs, calls);
        scanExpr(e.right, effs, calls);
        break;
      case 'Unary':
        scanExpr(e.operand, effs, calls);
        break;
      case 'Index':
        scanExpr(e.target, effs, calls);
        scanExpr(e.index, effs, calls);
        break;
      case 'Member':
        scanExpr(e.target, effs, calls);
        break;
      case 'Ternary':
        scanExpr(e.test, effs, calls);
        scanExpr(e.consequent, effs, calls);
        scanExpr(e.alternate, effs, calls);
        break;
      case 'TryProp':
        scanExpr(e.operand, effs, calls);
        break;
      case 'List':
        e.elements.forEach((el) => scanExpr(el, effs, calls));
        break;
      case 'Map':
        e.entries.forEach((en) => scanExpr(en.value, effs, calls));
        break;
      case 'Spread':
        scanExpr(e.argument, effs, calls);
        break;
      case 'Match':
        scanExpr(e.subject, effs, calls);
        e.arms.forEach((arm) => {
          if (arm.guard) scanExpr(arm.guard, effs, calls);
          if (arm.isBlock) (arm.body as Stmt[]).forEach((s) => scanStmt(s, effs, calls));
          else scanExpr(arm.body as Expr, effs, calls);
        });
        break;
      case 'TemplateString':
        e.parts.forEach((p) => { if (typeof p !== 'string') scanExpr(p, effs, calls); });
        break;
      case 'FnExpr':
        e.params.forEach((p) => { if (p.defaultValue) scanExpr(p.defaultValue, effs, calls); });
        e.body.forEach((s) => scanStmt(s, effs, calls));
        break;
      default:
        break;
    }
  };

  const scanStmt = (s: Stmt, effs: Set<EffectKind>, calls: Set<string>) => {
    switch (s.kind) {
      case 'Print':
        effs.add('io');
        s.args.forEach((a) => scanExpr(a, effs, calls));
        break;
      case 'VarDecl':
      case 'DestructDecl':
        scanExpr(s.init, effs, calls);
        break;
      case 'Defer':
        scanStmt(s.body, effs, calls);
        break;
      case 'Assign':
        scanExpr(s.target, effs, calls);
        scanExpr(s.value, effs, calls);
        break;
      case 'Return':
        if (s.value) scanExpr(s.value, effs, calls);
        break;
      case 'Throw':
        scanExpr(s.value, effs, calls);
        break;
      case 'ExprStmt':
        scanExpr(s.expr, effs, calls);
        break;
      case 'If':
        s.branches.forEach((b) => {
          scanExpr(b.test, effs, calls);
          b.body.forEach((st) => scanStmt(st, effs, calls));
        });
        s.elseBody?.forEach((st) => scanStmt(st, effs, calls));
        break;
      case 'For':
        scanExpr(s.iterable, effs, calls);
        s.body.forEach((st) => scanStmt(st, effs, calls));
        break;
      case 'While':
        scanExpr(s.test, effs, calls);
        s.body.forEach((st) => scanStmt(st, effs, calls));
        break;
      case 'Try':
        s.tryBody.forEach((st) => scanStmt(st, effs, calls));
        s.catchBody?.forEach((st) => scanStmt(st, effs, calls));
        s.finallyBody?.forEach((st) => scanStmt(st, effs, calls));
        break;
      case 'FnDecl':
        fnDefs.push(s);
        break;
      case 'ClassDecl':
        s.methods.forEach((m) => {
          const me = new Set<EffectKind>();
          const mc = new Set<string>();
          m.params.forEach((p) => { if (p.defaultValue) scanExpr(p.defaultValue, me, mc); });
          m.body.forEach((st) => scanStmt(st, me, mc));
          fnEffects.set(`${s.name}.${m.name}`, me);
          fnCalls.set(`${s.name}.${m.name}`, mc);
          fnDefs.push({ ...m, name: `${s.name}.${m.name}` });
        });
        break;
      default:
        break;
    }
  };

  const progEffs = new Set<EffectKind>();
  const progCalls = new Set<string>();
  for (const stmt of program.body) scanStmt(stmt, progEffs, progCalls);

  for (const fn of fnDefs) {
    if (!fnEffects.has(fn.name)) {
      const fe = new Set<EffectKind>();
      const fc = new Set<string>();
      fn.params.forEach((p) => { if (p.defaultValue) scanExpr(p.defaultValue, fe, fc); });
      fn.body.forEach((st) => scanStmt(st, fe, fc));
      fnEffects.set(fn.name, fe);
      fnCalls.set(fn.name, fc);
    }
  }

  // Fixed-point transitive propagation across function calls
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 20) {
    changed = false;
    for (const [name, calls] of fnCalls.entries()) {
      const effs = fnEffects.get(name)!;
      for (const callee of calls) {
        const ce = fnEffects.get(callee);
        if (!ce) continue;
        for (const kind of ce) {
          if (!effs.has(kind)) {
            effs.add(kind);
            changed = true;
          }
        }
      }
    }
  }

  for (const callee of progCalls) {
    const ce = fnEffects.get(callee);
    if (!ce) continue;
    for (const kind of ce) progEffs.add(kind);
  }

  const fnv1aHex = (input: string): string => {
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  };

  const normalizeAst = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(normalizeAst);
    if (node && typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === 'line' || k === 'col') continue;
        out[k] = normalizeAst(v);
      }
      return out;
    }
    return node;
  };

  const knownFnNames = new Set(fnDefs.map((f) => f.name));
  const ownHashes = new Map<string, string>();
  for (const fn of fnDefs) {
    ownHashes.set(fn.name, fnv1aHex(JSON.stringify(normalizeAst({ params: fn.params, returnType: fn.returnType ?? null, declaredEffects: fn.declaredEffects ?? null, requires: fn.requires ?? null, ensures: fn.ensures ?? null, body: fn.body }))));
  }

  // Transitive definition hash: changing a callee automatically changes callers' hashes
  const computeDefHash = (name: string, visiting = new Set<string>()): string => {
    const base = ownHashes.get(name) ?? '00000000';
    if (visiting.has(name)) return base;
    visiting.add(name);
    const directDeps = Array.from(fnCalls.get(name) ?? []).filter((d) => knownFnNames.has(d) && d !== name).sort();
    if (directDeps.length === 0) return base;
    const depHashes = directDeps.map((d) => `${d}:${computeDefHash(d, visiting)}`);
    return fnv1aHex(`${base}|${depHashes.join(',')}`);
  };

  const ordered = (s: Set<EffectKind>): EffectKind[] => EFFECT_ORDER.filter((k) => s.has(k));
  const functions: FunctionEffects[] = fnDefs.map((fn) => {
    const effs = ordered(fnEffects.get(fn.name) ?? new Set());
    const declared = fn.declaredEffects === undefined ? null : fn.declaredEffects;
    const violations = declared === null ? [] : effs.filter((e) => !declared.includes(e));
    const deps = Array.from(fnCalls.get(fn.name) ?? []).filter((d) => knownFnNames.has(d) && d !== fn.name).sort();
    return {
      name: fn.name,
      line: fn.line,
      effects: effs,
      pure: effs.length === 0,
      declared,
      violations,
      hash: computeDefHash(fn.name),
      deps,
    };
  });

  return { program: ordered(progEffs), functions };
}

export function transpileToJS(program: Program, config: LanguageConfig): string {
  const indentStr = (lvl: number) => '  '.repeat(lvl);

  const emitExpr = (e: Expr): string => {
    switch (e.kind) {
      case 'Number':
        return String(e.value);
      case 'String':
        return JSON.stringify(e.value);
      case 'TemplateString':
        return (
          '`' +
          e.parts
            .map((p) => (typeof p === 'string' ? p.replace(/`/g, '\\`').replace(/\$/g, '\\$') : `\${${emitExpr(p)}}`))
            .join('') +
          '`'
        );
      case 'Bool':
        return e.value ? 'true' : 'false';
      case 'Null':
        return 'null';
      case 'This':
        return 'this';
      case 'Ident':
        return e.name;
      case 'Unary':
        return `${e.op === 'not' ? '!' : e.op}${emitExpr(e.operand)}`;
      case 'Ternary':
        return `(${emitExpr(e.test)} ? ${emitExpr(e.consequent)} : ${emitExpr(e.alternate)})`;
      case 'TryProp':
        return `__tryProp(${emitExpr(e.operand)})`;
      case 'Binary':
        if (e.op === 'and') return `(${emitExpr(e.left)} && ${emitExpr(e.right)})`;
        if (e.op === 'or') return `(${emitExpr(e.left)} || ${emitExpr(e.right)})`;
        if (e.op === '??') return `(${emitExpr(e.left)} ?? ${emitExpr(e.right)})`;
        if (e.op === '..' || e.op === '..=') {
          const cmp = e.op === '..=' ? '<=' : '<';
          const cmpDown = e.op === '..=' ? '>=' : '>';
          return `((a, b) => { const r = []; if (a <= b) { for (let i = a; i ${cmp} b; i++) r.push(i); } else { for (let i = a; i ${cmpDown} b; i--) r.push(i); } return r; })(${emitExpr(e.left)}, ${emitExpr(e.right)})`;
        }
        if (e.op === '==') return `(${emitExpr(e.left)} === ${emitExpr(e.right)})`;
        if (e.op === '!=') return `(${emitExpr(e.left)} !== ${emitExpr(e.right)})`;
        if (e.op === '|>') {
          if (e.right.kind === 'Call') {
            const rest = e.right.args.map(emitExpr).join(', ');
            return `${emitExpr(e.right.callee)}(${emitExpr(e.left)}${rest ? ', ' + rest : ''})`;
          }
          return `${emitExpr(e.right)}(${emitExpr(e.left)})`;
        }
        return `(${emitExpr(e.left)} ${e.op} ${emitExpr(e.right)})`;
      case 'Call':
        return `${emitExpr(e.callee)}(${e.args.map(emitExpr).join(', ')})`;
      case 'Index':
        return e.optional ? `(${emitExpr(e.target)}?.[${emitExpr(e.index)}] ?? null)` : `${emitExpr(e.target)}[${emitExpr(e.index)}]`;
      case 'Member':
        return e.optional ? `(${emitExpr(e.target)}?.${e.prop} ?? null)` : `${emitExpr(e.target)}.${e.prop}`;
      case 'List':
        return `[${e.elements.map(emitExpr).join(', ')}]`;
      case 'Map':
        return `{ ${e.entries.map((en) => en.spread ? `...${emitExpr(en.value)}` : `${JSON.stringify(en.key)}: ${emitExpr(en.value)}`).join(', ')} }`;
      case 'Spread':
        return `...${emitExpr(e.argument)}`;
      case 'Match': {
        const emitPatCond = (pat: MatchPattern, varName: string): { cond: string; binds: string[] } => {
          switch (pat.kind) {
            case 'Wildcard':
              return { cond: 'true', binds: [] };
            case 'Literal':
              return { cond: `${varName} === ${JSON.stringify(pat.value)}`, binds: [] };
            case 'Range':
              return {
                cond: `(typeof ${varName} === "number" && ${varName} >= ${pat.start} && ${varName} ${pat.inclusive ? '<=' : '<'} ${pat.end})`,
                binds: [],
              };
            case 'Or': {
              const parts = pat.patterns.map((sub) => emitPatCond(sub, varName).cond);
              return { cond: `(${parts.join(' || ')})`, binds: [] };
            }
            case 'Tag': {
              const cond = `(${varName} && typeof ${varName} === "object" && ${varName}.__tag === ${JSON.stringify(pat.tag)})`;
              const binds = pat.binding
                ? [`const ${pat.binding} = ${varName}.${pat.tag === 'Err' ? 'error' : 'value'};`]
                : [];
              return { cond, binds };
            }
            case 'Bind':
              return { cond: 'true', binds: [`const ${pat.name} = ${varName};`] };
          }
        };
        const armLines = e.arms.map((arm) => {
          const { cond, binds } = emitPatCond(arm.pattern, '__m');
          const bindPrefix = binds.length ? binds.join(' ') + ' ' : '';
          const guardOpen = arm.guard ? `if (${emitExpr(arm.guard)}) { ` : '';
          const guardClose = arm.guard ? ' }' : '';
          if (arm.isBlock) {
            const stmts = arm.body as Stmt[];
            const inner = stmts.map((st, idx) =>
              idx === stmts.length - 1 && st.kind === 'ExprStmt'
                ? `return ${emitExpr(st.expr)};`
                : emitStmt(st, 0, false).trim()
            ).join(' ');
            return `  if (${cond}) { ${bindPrefix}${guardOpen}${inner}${guardClose} }`;
          }
          return `  if (${cond}) { ${bindPrefix}${guardOpen}return ${emitExpr(arm.body as Expr)};${guardClose} }`;
        }).join('\n');
        return `(() => {\n  const __m = ${emitExpr(e.subject)};\n${armLines}\n  throw new Error("Non-exhaustive match: " + String(__m));\n})()`;
      }
      case 'FnExpr':
        return `(${emitParams(e.params)}) => {\n${emitBodyWithDefers(e.body, 1)}\n}`;
    }
  };

  const emitParams = (params: Param[]): string =>
    params.map((p) => (p.isRest ? `...${p.name}` : p.defaultValue ? `${p.name} = ${emitExpr(p.defaultValue)}` : p.name)).join(', ');

  const emitPattern = (pat: BindingPattern): string => {
    if (pat.kind === 'ListPat') {
      return `[${pat.names.map((n) => (n === '_' ? '' : `${n} = null`)).join(', ')}]`;
    }
    return `{ ${pat.keys.filter((k) => k !== '_').map((k) => `${k} = null`).join(', ')} }`;
  };

  const hasDeferStmt = (stmts: Stmt[]): boolean => {
    for (const st of stmts) {
      if (st.kind === 'Defer') return true;
      if (st.kind === 'If') {
        if (st.branches.some((b) => hasDeferStmt(b.body)) || (st.elseBody && hasDeferStmt(st.elseBody))) return true;
      } else if (st.kind === 'For' || st.kind === 'While') {
        if (hasDeferStmt(st.body)) return true;
      } else if (st.kind === 'Try') {
        if (hasDeferStmt(st.tryBody) || (st.catchBody && hasDeferStmt(st.catchBody)) || (st.finallyBody && hasDeferStmt(st.finallyBody))) return true;
      }
    }
    return false;
  };

  const hasTryPropExpr = (e: Expr): boolean => {
    switch (e.kind) {
      case 'TryProp': return true;
      case 'Unary': return hasTryPropExpr(e.operand);
      case 'Binary': return hasTryPropExpr(e.left) || hasTryPropExpr(e.right);
      case 'Ternary': return hasTryPropExpr(e.test) || hasTryPropExpr(e.consequent) || hasTryPropExpr(e.alternate);
      case 'Call': return hasTryPropExpr(e.callee) || e.args.some(hasTryPropExpr);
      case 'Index': return hasTryPropExpr(e.target) || hasTryPropExpr(e.index);
      case 'Member': return hasTryPropExpr(e.target);
      case 'List': return e.elements.some(hasTryPropExpr);
      case 'Map': return e.entries.some((en) => hasTryPropExpr(en.value));
      case 'Spread': return hasTryPropExpr(e.argument);
      case 'TemplateString': return e.parts.some((p) => typeof p !== 'string' && hasTryPropExpr(p));
      case 'Match':
        return hasTryPropExpr(e.subject) || e.arms.some((a) =>
          (a.guard ? hasTryPropExpr(a.guard) : false) ||
          (a.isBlock ? hasTryProp(a.body as Stmt[]) : hasTryPropExpr(a.body as Expr))
        );
      case 'FnExpr':
        return false;
      default:
        return false;
    }
  };

  const hasTryProp = (stmts: Stmt[]): boolean => {
    for (const st of stmts) {
      if (st.kind === 'FnDecl' || st.kind === 'ClassDecl') continue;
      if (st.kind === 'VarDecl' || st.kind === 'DestructDecl') { if (hasTryPropExpr(st.init)) return true; }
      else if (st.kind === 'Assign') { if (hasTryPropExpr(st.target) || hasTryPropExpr(st.value)) return true; }
      else if (st.kind === 'Return') { if (st.value && hasTryPropExpr(st.value)) return true; }
      else if (st.kind === 'Throw') { if (hasTryPropExpr(st.value)) return true; }
      else if (st.kind === 'ExprStmt') { if (hasTryPropExpr(st.expr)) return true; }
      else if (st.kind === 'Print') { if (st.args.some(hasTryPropExpr)) return true; }
      else if (st.kind === 'Defer') { if (hasTryProp([st.body])) return true; }
      else if (st.kind === 'If') {
        if (st.branches.some((b) => hasTryPropExpr(b.test) || hasTryProp(b.body)) || (st.elseBody && hasTryProp(st.elseBody))) return true;
      } else if (st.kind === 'For') {
        if (hasTryPropExpr(st.iterable) || hasTryProp(st.body)) return true;
      } else if (st.kind === 'While') {
        if (hasTryPropExpr(st.test) || hasTryProp(st.body)) return true;
      } else if (st.kind === 'Try') {
        if (hasTryProp(st.tryBody) || (st.catchBody && hasTryProp(st.catchBody)) || (st.finallyBody && hasTryProp(st.finallyBody))) return true;
      }
    }
    return false;
  };

  const emitBodyWithDefers = (stmts: Stmt[], lvl: number): string => {
    const pad = indentStr(lvl);
    const wrapProp = lvl > 0 && hasTryProp(stmts);
    const baseLvl = wrapProp ? lvl + 1 : lvl;
    const basePad = indentStr(baseLvl);
    let innerBlock: string;
    if (!hasDeferStmt(stmts)) {
      innerBlock = stmts.map((b) => emitStmt(b, baseLvl, false)).join('\n');
    } else if (lvl === 0) {
      const fns = stmts.filter((b) => b.kind === 'FnDecl');
      const rest = stmts.filter((b) => b.kind !== 'FnDecl');
      const fnCode = fns.length ? fns.map((b) => emitStmt(b, 0, false)).join('\n') + '\n' : '';
      const inner = rest.map((b) => emitStmt(b, 1, true)).join('\n');
      innerBlock = `${fnCode}var __defers = [];\ntry {\n${inner}\n} finally {\n  while (__defers.length > 0) __defers.pop()();\n}`;
    } else {
      const inner = stmts.map((b) => emitStmt(b, baseLvl + 1, false)).join('\n');
      innerBlock = `${basePad}const __defers = [];\n${basePad}try {\n${inner}\n${basePad}} finally {\n${indentStr(baseLvl + 1)}while (__defers.length > 0) __defers.pop()();\n${basePad}}`;
    }
    if (wrapProp) {
      return `${pad}try {\n${innerBlock}\n${pad}} catch (__propErr) {\n${basePad}if (__propErr && __propErr.__kovrent_prop) return __propErr.value;\n${basePad}throw __propErr;\n${pad}}`;
    }
    return innerBlock;
  };

  const emitStmt = (s: Stmt, lvl: number, topVar = false): string => {
    const pad = indentStr(lvl);
    switch (s.kind) {
      case 'VarDecl': {
        const kw = topVar ? 'var' : s.isConst ? 'const' : 'let';
        return `${pad}${kw} ${s.name} = ${emitExpr(s.init)};`;
      }
      case 'DestructDecl': {
        const kw = topVar ? 'var' : s.isConst ? 'const' : 'let';
        return `${pad}${kw} ${emitPattern(s.pattern)} = ${emitExpr(s.init)};`;
      }
      case 'Defer': {
        const inner = emitStmt(s.body, 0, false).trim();
        return `${pad}__defers.push(() => { ${inner} });`;
      }
      case 'Assign':
        return `${pad}${emitExpr(s.target)} ${s.op} ${emitExpr(s.value)};`;
      case 'FnDecl': {
        const body = emitBodyWithDefers(s.body, lvl + 1);
        return `${pad}function ${s.name}(${emitParams(s.params)}) {\n${body}\n${pad}}`;
      }
      case 'ClassDecl': {
        const methods = s.methods
          .map((m) => {
            const mname = m.name === 'init' ? 'constructor' : m.name;
            const body = emitBodyWithDefers(m.body, lvl + 2);
            return `${indentStr(lvl + 1)}${mname}(${emitParams(m.params)}) {\n${body}\n${indentStr(lvl + 1)}}`;
          })
          .join('\n\n');
        return topVar ? `${pad}var ${s.name} = class ${s.name} {\n${methods}\n${pad}};` : `${pad}class ${s.name} {\n${methods}\n${pad}}`;
      }
      case 'If': {
        const parts = s.branches.map((br, idx) => {
          const head = idx === 0 ? `${pad}if (${emitExpr(br.test)}) {` : `} else if (${emitExpr(br.test)}) {`;
          const body = br.body.map((b) => emitStmt(b, lvl + 1)).join('\n');
          return `${head}\n${body}`;
        });
        if (s.elseBody) {
          const body = s.elseBody.map((b) => emitStmt(b, lvl + 1)).join('\n');
          parts.push(`${pad}} else {\n${body}`);
        }
        return `${parts.join('\n')}\n${pad}}`;
      }
      case 'For': {
        const body = s.body.map((b) => emitStmt(b, lvl + 1)).join('\n');
        const target = s.pattern ? emitPattern(s.pattern) : s.varName;
        return `${pad}for (const ${target} of ${emitExpr(s.iterable)}) {\n${body}\n${pad}}`;
      }
      case 'While': {
        const body = s.body.map((b) => emitStmt(b, lvl + 1)).join('\n');
        return `${pad}while (${emitExpr(s.test)}) {\n${body}\n${pad}}`;
      }
      case 'Return':
        return `${pad}return${s.value ? ' ' + emitExpr(s.value) : ''};`;
      case 'Print':
        return `${pad}console.log(${s.args.map(emitExpr).join(', ')});`;
      case 'Break':
        return `${pad}break;`;
      case 'Continue':
        return `${pad}continue;`;
      case 'Throw':
        return `${pad}throw ${emitExpr(s.value)};`;
      case 'Try': {
        let out = `${pad}try {\n${s.tryBody.map((b) => emitStmt(b, lvl + 1)).join('\n')}\n${pad}}`;
        if (s.catchBody) {
          const errVar = s.catchVar || '__kovrent_e';
          const rethrowGuard = `${indentStr(lvl + 1)}if (${errVar} && ${errVar}.__kovrent_prop) throw ${errVar};\n`;
          out += ` catch (${errVar}) {\n${rethrowGuard}${s.catchBody.map((b) => emitStmt(b, lvl + 1)).join('\n')}\n${pad}}`;
        }
        if (s.finallyBody) {
          out += ` finally {\n${s.finallyBody.map((b) => emitStmt(b, lvl + 1)).join('\n')}\n${pad}}`;
        }
        return out;
      }
      case 'Import':
        return `${pad}// import ${JSON.stringify(s.path)}`;
      case 'ExprStmt':
        return `${pad}${emitExpr(s.expr)};`;
    }
  };

  const header = `// Compiled from ${config.name} v${config.version} (.${config.extension}) to ES2022 JavaScript\n`;
  return header + emitBodyWithDefers(program.body, 0);
}

export interface HighlightSpan {
  text: string;
  kind: 'keyword' | 'string' | 'number' | 'comment' | 'op' | 'ident' | 'plain' | 'type';
}

const BUILTIN_TYPES = new Set(['int', 'float', 'num', 'str', 'bool', 'list', 'map', 'fn', 'null', 'void', 'any', 'Ok', 'Err', 'Some', 'None']);

export function highlightSource(source: string, config: LanguageConfig): HighlightSpan[] {
  const kwSet = new Set([...Object.values(config.keywords).filter(Boolean), 'const', 'match', 'defer']);
  const spans: HighlightSpan[] = [];
  let i = 0;
  const n = source.length;

  while (i < n) {
    const ch = source[i];
    if (
      (config.commentStyle === 'hash' && ch === '#') ||
      (config.commentStyle === 'slash' && ch === '/' && source[i + 1] === '/')
    ) {
      let end = i;
      while (end < n && source[end] !== '\n') end++;
      spans.push({ text: source.slice(i, end), kind: 'comment' });
      i = end;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const q = ch;
      let end = i + 1;
      while (end < n && source[end] !== '\n') {
        if (source[end] === '\\') {
          end += 2;
          continue;
        }
        if (source[end] === q) {
          end++;
          break;
        }
        end++;
      }
      spans.push({ text: source.slice(i, end), kind: 'string' });
      i = end;
      continue;
    }

    if (isDigit(ch)) {
      let end = i;
      while (end < n && (isDigit(source[end]) || source[end] === '.')) end++;
      spans.push({ text: source.slice(i, end), kind: 'number' });
      i = end;
      continue;
    }

    if (isAlpha(ch)) {
      let end = i;
      while (end < n && isAlphaNum(source[end])) end++;
      const word = source.slice(i, end);
      if (kwSet.has(word)) {
        spans.push({ text: word, kind: 'keyword' });
      } else if (config.typeAnnotations && BUILTIN_TYPES.has(word)) {
        spans.push({ text: word, kind: 'type' });
      } else {
        spans.push({ text: word, kind: 'ident' });
      }
      i = end;
      continue;
    }

    if ('+-*/%<>=!|.?'.includes(ch)) {
      const three = source.slice(i, i + 3);
      if (three === '..=' || three === '...' || three === '??=' || three === '**=') {
        spans.push({ text: three, kind: 'op' });
        i += 3;
        continue;
      }
      const two = source.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '&&', '||', '->', '=>', '|>', '**', '+=', '-=', '*=', '/=', '..', '??', '?.'].includes(two)) {
        spans.push({ text: two, kind: 'op' });
        i += 2;
      } else if (ch === '?') {
        spans.push({ text: ch, kind: 'op' });
        i++;
      } else if (ch === '.') {
        spans.push({ text: ch, kind: 'plain' });
        i++;
      } else {
        spans.push({ text: ch, kind: 'op' });
        i++;
      }
      continue;
    }

    spans.push({ text: ch, kind: 'plain' });
    i++;
  }
  return spans;
}

export function formatCode(source: string, config: LanguageConfig): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  if (config.blockStyle === 'indent') {
    return lines.map((l) => l.replace(/\s+$/, '')).join('\n');
  }
  const out: string[] = [];
  let depth = 0;
  const k = config.keywords;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const startsCloseBrace = config.blockStyle === 'braces' && trimmed.startsWith('}');
    const startsEndKw =
      config.blockStyle === 'keywords' &&
      (trimmed === k.end ||
        trimmed.startsWith(`${k.else}`) ||
        trimmed.startsWith(`${k.elif}`));

    if ((startsCloseBrace || startsEndKw) && depth > 0) {
      depth--;
    }

    out.push('  '.repeat(depth) + trimmed);

    if (config.blockStyle === 'braces') {
      const opens = (trimmed.match(/\{/g) || []).length;
      const closes = (trimmed.match(/\}/g) || []).length;
      const delta = opens - closes;
      if (startsCloseBrace) depth = Math.max(0, depth + delta + 1);
      else depth = Math.max(0, depth + delta);
    } else if (config.blockStyle === 'keywords') {
      const isHeader =
        trimmed.startsWith(`${k.fn} `) ||
        trimmed.startsWith(`${k.if} `) ||
        trimmed.startsWith(`${k.elif} `) ||
        trimmed === k.else ||
        trimmed.startsWith(`${k.for} `) ||
        trimmed.startsWith(`${k.while} `) ||
        trimmed.startsWith(`${k.class} `);
      if (isHeader) depth++;
    }
  }
  return out.join('\n');
}

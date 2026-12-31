import type {
  DiagnosticError,
  Expr,
  FnStmt,
  KeywordKey,
  LanguageConfig,
  Param,
  Program,
  RunResult,
  ExecuteOptions,
  Stmt,
  Token,
  TraceFrame,
} from './types';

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
  parent: Env | null;

  constructor(parent: Env | null = null) {
    this.parent = parent;
  }

  define(name: string, value: unknown): void {
    this.values.set(name, value);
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
      (config.pipeOperator && two === '|>')
    ) {
      advance();
      advance();
      tokens.push({ kind: 'OP', lexeme: two, line: sl, col: sc });
      continue;
    }

    // Single-char operators
    if ('+-*/%<>=!'.includes(ch)) {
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
        const name = this.expectIdent('parameter name').lexeme;
        const typeAnn = this.parseTypeAnnotation();
        params.push({ name, typeAnn });
      } while (this.matchPunct(','));
    }
    this.expectPunct(')', 'Close the parameter list with ")".');
    return params;
  }

  private parseStmt(): Stmt {
    this.skipNewlines();
    const t = this.peek();

    if (this.matchKw('let')) {
      const nameTok = this.expectIdent('variable name');
      const typeAnn = this.parseTypeAnnotation();
      if (!this.matchOp('=')) {
        const next = this.peek();
        throw new LangError(
          'parse',
          `Expected "=" after variable name "${nameTok.lexeme}".`,
          next.line,
          next.col,
          `Initialize variables with "${this.config.keywords.let} ${nameTok.lexeme} = value".`
        );
      }
      const init = this.parseExpr();
      this.consumeStatementEnd();
      return { kind: 'VarDecl', name: nameTok.lexeme, typeAnn, init, line: t.line, col: t.col };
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
      const varTok = this.expectIdent('loop variable name');
      if (!this.matchKw('in')) {
        const cur = this.peek();
        throw new LangError(
          'parse',
          `Expected "${this.config.keywords.in}" after "${varTok.lexeme}".`,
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
      return { kind: 'For', varName: varTok.lexeme, iterable, body, line: t.line, col: t.col };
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

    const expr = this.parseExpr();
    const next = this.peek();
    if (
      next.kind === 'OP' &&
      (next.lexeme === '=' || next.lexeme === '+=' || next.lexeme === '-=' || next.lexeme === '*=' || next.lexeme === '/=')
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

  private parseFnDecl(line: number, col: number): FnStmt {
    const nameTok = this.expectIdent('function name');
    const params = this.parseParams();
    const returnType = this.parseReturnType();
    if (this.matchOp('=>')) {
      const expr = this.parseExpr();
      this.consumeStatementEnd();
      return {
        kind: 'FnDecl',
        name: nameTok.lexeme,
        params,
        returnType,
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
    return { kind: 'FnDecl', name: nameTok.lexeme, params, returnType, body, line, col };
  }

  private parseExpr(): Expr {
    return this.parsePipe();
  }

  private parsePipe(): Expr {
    let expr = this.parseOr();
    while (this.config.pipeOperator && this.matchOp('|>')) {
      const right = this.parseOr();
      expr = { kind: 'Binary', op: '|>', left: expr, right, line: expr.line, col: expr.col };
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
    let expr = this.parseAdditive();
    while (this.checkOp('<') || this.checkOp('<=') || this.checkOp('>') || this.checkOp('>=')) {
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
            args.push(this.parseExpr());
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
        expr = { kind: 'Member', target: expr, prop, line: expr.line, col: expr.col };
      } else {
        break;
      }
    }
    return expr;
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
        const subTokens = tokenize(exprSrc.trim(), { ...this.config, blockStyle: 'braces' });
        const subParser = new Parser(subTokens, { ...this.config, blockStyle: 'braces' });
        parts.push(subParser.parseExpr());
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
          elements.push(this.parseExpr());
        } while (this.matchPunct(','));
      }
      this.expectPunct(']', 'Close list literal with "]".');
      return { kind: 'List', elements, line: t.line, col: t.col };
    }

    if (this.matchPunct('{')) {
      const entries: { key: string; value: Expr }[] = [];
      if (!this.checkPunct('}')) {
        do {
          if (this.checkPunct('}')) break;
          const kt = this.peek();
          if (kt.kind !== 'STRING' && kt.kind !== 'IDENT' && kt.kind !== 'KEYWORD') {
            throw new LangError('parse', `Expected map key, got "${kt.lexeme}".`, kt.line, kt.col, 'Use string keys like { "name": "Kestrel" }.');
          }
          this.advance();
          const key = kt.kind === 'STRING' ? String(kt.value) : kt.lexeme;
          this.expectPunct(':', 'Separate map keys and values with ":".');
          const value = this.parseExpr();
          entries.push({ key, value });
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
        const raw = localStorage.getItem(`kestrel_db_${name}`);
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
        localStorage.setItem(`kestrel_db_${name}`, JSON.stringify(data));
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
      `Download the Kestrel CLI from the Install tab and run your .${config.extension} file with Node.js.`
    );
  };
  def('read_file', cliOnly('read_file'));
  def('write_file', cliOnly('write_file'));
  def('file_exists', cliOnly('file_exists'));
  def('args', cliOnly('args'));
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

  // Ensure input & print always point to this run's output/input queue
  env.define('input', {
    __callable: true,
    name: 'input',
    call: (args, line, col) => {
      const prompt = args[0] !== undefined && args[0] !== null ? formatValue(args[0], config) : '';
      return inputProvider(prompt, line, col);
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

  const makeFn = (
    name: string,
    params: Param[],
    body: Stmt[],
    closure: Env,
    boundThis?: LangInstance,
    returnType?: string
  ): Callable => ({
    __callable: true,
    name,
    arity: params.length,
    call: (args, line, col) => {
      tick(line, col);
      const local = new Env(closure);
      if (boundThis) local.define('__this__', boundThis);
      params.forEach((p, idx) => {
        const val = idx < args.length ? args[idx] : null;
        assertType(val, p.typeAnn, `parameter "${p.name}" of ${name}()`, line, col, config);
        local.define(p.name, val);
      });
      try {
        for (const s of body) evalStmt(s, local);
      } catch (sig) {
        if (sig instanceof ReturnSignal) {
          assertType(sig.value, returnType, `return value of ${name}()`, line, col, config);
          return sig.value;
        }
        throw sig;
      }
      if (returnType && returnType !== 'void' && returnType !== 'any' && returnType !== 'null') {
        assertType(null, returnType, `return value of ${name}()`, line, col, config);
      }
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
        curEnv.define(stmt.name, val);
        return val;
      }
      case 'Assign': {
        const rhs = evalExpr(stmt.value, curEnv);
        const applyOp = (cur: unknown) => {
          if (stmt.op === '=') return rhs;
          if (stmt.op === '+=') return (cur as number) + (rhs as number);
          if (stmt.op === '-=') return (cur as number) - (rhs as number);
          if (stmt.op === '*=') return (cur as number) * (rhs as number);
          if (stmt.op === '/=') return (cur as number) / (rhs as number);
          return rhs;
        };
        if (stmt.target.kind === 'Ident') {
          const next = stmt.op === '=' ? rhs : applyOp(curEnv.get(stmt.target.name, stmt.line, stmt.col));
          curEnv.assign(stmt.target.name, next, stmt.line, stmt.col);
          return next;
        }
        if (stmt.target.kind === 'Index') {
          const tgt = evalExpr(stmt.target.target, curEnv);
          const idx = evalExpr(stmt.target.index, curEnv);
          if (Array.isArray(tgt)) {
            const i = Number(idx);
            tgt[i] = stmt.op === '=' ? rhs : applyOp(tgt[i]);
            return tgt[i];
          }
          if (isPlainMap(tgt)) {
            const k = String(idx);
            tgt[k] = stmt.op === '=' ? rhs : applyOp(tgt[k]);
            return tgt[k];
          }
          throw new LangError('runtime', 'Index assignment requires a list or map.', stmt.line, stmt.col);
        }
        if (stmt.target.kind === 'Member') {
          const tgt = evalExpr(stmt.target.target, curEnv);
          if (isLangInstance(tgt)) {
            const next = stmt.op === '=' ? rhs : applyOp(tgt.fields.get(stmt.target.prop));
            tgt.fields.set(stmt.target.prop, next);
            return next;
          }
          if (isPlainMap(tgt)) {
            const next = stmt.op === '=' ? rhs : applyOp(tgt[stmt.target.prop]);
            tgt[stmt.target.prop] = next;
            return next;
          }
          throw new LangError('runtime', 'Property assignment requires an object or map.', stmt.line, stmt.col);
        }
        return null;
      }
      case 'FnDecl': {
        const fn = makeFn(stmt.name, stmt.params, stmt.body, curEnv, undefined, stmt.returnType);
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
          loopEnv.define(stmt.varName, item);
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
      case 'Binary': {
        if (expr.op === 'and') {
          const l = evalExpr(expr.left, curEnv);
          return isTruthy(l) ? evalExpr(expr.right, curEnv) : l;
        }
        if (expr.op === 'or') {
          const l = evalExpr(expr.left, curEnv);
          return isTruthy(l) ? l : evalExpr(expr.right, curEnv);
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
        const args = expr.args.map((a) => evalExpr(a, curEnv));
        if (isCallable(callee)) {
          return callee.call(args, expr.line, expr.col);
        }
        if (isLangClass(callee)) {
          const instance: LangInstance = { __instance: true, klass: callee, fields: new Map() };
          const init = callee.methods.get('init');
          if (init) {
            makeFn('init', init.params, init.body, callee.env, instance, init.returnType).call(args, expr.line, expr.col);
          }
          return instance;
        }
        throw new LangError('runtime', 'This value is not callable.', expr.line, expr.col, 'Only functions and classes can be called with ().');
      }
      case 'Index': {
        const tgt = evalExpr(expr.target, curEnv);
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
        if (isLangInstance(tgt)) {
          if (tgt.fields.has(expr.prop)) return tgt.fields.get(expr.prop);
          const method = tgt.klass.methods.get(expr.prop);
          if (method) return makeFn(method.name, method.params, method.body, tgt.klass.env, tgt, method.returnType);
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
        throw new LangError('runtime', `Property "${expr.prop}" does not exist on this value.`, expr.line, expr.col);
      }
      case 'List':
        return expr.elements.map((e) => evalExpr(e, curEnv));
      case 'Map': {
        const obj: Record<string, unknown> = {};
        for (const entry of expr.entries) obj[entry.key] = evalExpr(entry.value, curEnv);
        return obj;
      }
      case 'FnExpr':
        return makeFn('anonymous', expr.params, expr.body, curEnv);
    }
  };

  try {
    tokens = tokenize(source, config);
    const parser = new Parser(tokens, config);
    ast = parser.parseProgram();
    jsCode = transpileToJS(ast, config);
    for (const stmt of ast.body) {
      lastValue = evalStmt(stmt, env);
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
        },
      };
    }
    const langErr =
      err instanceof LangError
        ? err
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
      },
    };
  }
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
      case 'Binary':
        if (e.op === 'and') return `(${emitExpr(e.left)} && ${emitExpr(e.right)})`;
        if (e.op === 'or') return `(${emitExpr(e.left)} || ${emitExpr(e.right)})`;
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
        return `${emitExpr(e.target)}[${emitExpr(e.index)}]`;
      case 'Member':
        return `${emitExpr(e.target)}.${e.prop}`;
      case 'List':
        return `[${e.elements.map(emitExpr).join(', ')}]`;
      case 'Map':
        return `{ ${e.entries.map((en) => `${JSON.stringify(en.key)}: ${emitExpr(en.value)}`).join(', ')} }`;
      case 'FnExpr':
        return `(${e.params.map((p) => p.name).join(', ')}) => {\n${e.body.map((s) => emitStmt(s, 1)).join('\n')}\n}`;
    }
  };

  const emitStmt = (s: Stmt, lvl: number): string => {
    const pad = indentStr(lvl);
    switch (s.kind) {
      case 'VarDecl':
        return `${pad}let ${s.name} = ${emitExpr(s.init)};`;
      case 'Assign':
        return `${pad}${emitExpr(s.target)} ${s.op} ${emitExpr(s.value)};`;
      case 'FnDecl': {
        const body = s.body.map((b) => emitStmt(b, lvl + 1)).join('\n');
        return `${pad}function ${s.name}(${s.params.map((p) => p.name).join(', ')}) {\n${body}\n${pad}}`;
      }
      case 'ClassDecl': {
        const methods = s.methods
          .map((m) => {
            const mname = m.name === 'init' ? 'constructor' : m.name;
            const body = m.body.map((b) => emitStmt(b, lvl + 2)).join('\n');
            return `${indentStr(lvl + 1)}${mname}(${m.params.map((p) => p.name).join(', ')}) {\n${body}\n${indentStr(lvl + 1)}}`;
          })
          .join('\n\n');
        return `${pad}class ${s.name} {\n${methods}\n${pad}}`;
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
        return `${pad}for (const ${s.varName} of ${emitExpr(s.iterable)}) {\n${body}\n${pad}}`;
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
          out += ` catch${s.catchVar ? ` (${s.catchVar})` : ''} {\n${s.catchBody.map((b) => emitStmt(b, lvl + 1)).join('\n')}\n${pad}}`;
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
  return header + program.body.map((s) => emitStmt(s, 0)).join('\n');
}

export interface HighlightSpan {
  text: string;
  kind: 'keyword' | 'string' | 'number' | 'comment' | 'op' | 'ident' | 'plain' | 'type';
}

const BUILTIN_TYPES = new Set(['int', 'float', 'num', 'str', 'bool', 'list', 'map', 'fn', 'null', 'void', 'any']);

export function highlightSource(source: string, config: LanguageConfig): HighlightSpan[] {
  const kwSet = new Set(Object.values(config.keywords).filter(Boolean));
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

    if ('+-*/%<>=!|'.includes(ch)) {
      const two = source.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '&&', '||', '->', '=>', '|>', '**', '+=', '-=', '*=', '/='].includes(two)) {
        spans.push({ text: two, kind: 'op' });
        i += 2;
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

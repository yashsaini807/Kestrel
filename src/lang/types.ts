export type BlockStyle = 'braces' | 'indent' | 'keywords';
export type CommentStyle = 'hash' | 'slash';

export interface KeywordMap {
  let: string;
  fn: string;
  if: string;
  elif: string;
  else: string;
  for: string;
  in: string;
  while: string;
  return: string;
  print: string;
  true: string;
  false: string;
  null: string;
  and: string;
  or: string;
  not: string;
  break: string;
  continue: string;
  class: string;
  this: string;
  end: string;
  try: string;
  catch: string;
  finally: string;
  throw: string;
  import: string;
}

export type KeywordKey = keyof KeywordMap;

export interface LanguageConfig {
  id: string;
  name: string;
  extension: string;
  cliCommand: string;
  version: string;
  author: string;
  license: string;
  tagline: string;
  repoUrl: string;
  blockStyle: BlockStyle;
  commentStyle: CommentStyle;
  requireSemicolons: boolean;
  pipeOperator: boolean;
  typeAnnotations: boolean;
  stringInterpolation: boolean;
  keywords: KeywordMap;
}

export interface DiagnosticError {
  phase: 'lex' | 'parse' | 'runtime';
  message: string;
  hint: string;
  line: number;
  col: number;
  sourceLine: string;
}

export type TokenKind =
  | 'KEYWORD'
  | 'IDENT'
  | 'NUMBER'
  | 'STRING'
  | 'OP'
  | 'PUNCT'
  | 'NEWLINE'
  | 'INDENT'
  | 'DEDENT'
  | 'EOF';

export interface Token {
  kind: TokenKind;
  lexeme: string;
  value?: string | number | boolean | null;
  line: number;
  col: number;
}

export type BindingPattern =
  | { kind: 'ListPat'; names: string[] }
  | { kind: 'MapPat'; keys: string[] };

export type MatchPattern =
  | { kind: 'Wildcard' }
  | { kind: 'Literal'; value: number | string | boolean | null }
  | { kind: 'Range'; start: number; end: number; inclusive: boolean }
  | { kind: 'Or'; patterns: MatchPattern[] }
  | { kind: 'Tag'; tag: 'Ok' | 'Err' | 'Some' | 'None'; binding: string | null }
  | { kind: 'Bind'; name: string };

export interface MatchArm {
  pattern: MatchPattern;
  guard?: Expr | null;
  body: Expr | Stmt[];
  isBlock?: boolean;
}

export type Stmt =
  | { kind: 'VarDecl'; name: string; typeAnn?: string; isConst?: boolean; init: Expr; line: number; col: number }
  | { kind: 'DestructDecl'; pattern: BindingPattern; isConst?: boolean; init: Expr; line: number; col: number }
  | { kind: 'Assign'; target: Expr; op: string; value: Expr; line: number; col: number }
  | { kind: 'FnDecl'; name: string; params: Param[]; returnType?: string; declaredEffects?: EffectKind[] | null; requires?: Expr | null; ensures?: Expr | null; body: Stmt[]; line: number; col: number }
  | { kind: 'ClassDecl'; name: string; methods: FnStmt[]; line: number; col: number }
  | { kind: 'If'; branches: { test: Expr; body: Stmt[] }[]; elseBody: Stmt[] | null; line: number; col: number }
  | { kind: 'For'; varName: string; pattern?: BindingPattern; iterable: Expr; body: Stmt[]; line: number; col: number }
  | { kind: 'While'; test: Expr; body: Stmt[]; line: number; col: number }
  | { kind: 'Return'; value: Expr | null; line: number; col: number }
  | { kind: 'Print'; args: Expr[]; line: number; col: number }
  | { kind: 'Defer'; body: Stmt; line: number; col: number }
  | { kind: 'Break'; line: number; col: number }
  | { kind: 'Continue'; line: number; col: number }
  | { kind: 'Try'; tryBody: Stmt[]; catchVar: string | null; catchBody: Stmt[] | null; finallyBody: Stmt[] | null; line: number; col: number }
  | { kind: 'Throw'; value: Expr; line: number; col: number }
  | { kind: 'Import'; path: string; line: number; col: number }
  | { kind: 'ExprStmt'; expr: Expr; line: number; col: number };

export type FnStmt = Extract<Stmt, { kind: 'FnDecl' }>;

export interface Param {
  name: string;
  typeAnn?: string;
  defaultValue?: Expr;
  isRest?: boolean;
}

export interface Program {
  kind: 'Program';
  body: Stmt[];
}

export type Expr =
  | { kind: 'Number'; value: number; line: number; col: number }
  | { kind: 'String'; value: string; line: number; col: number }
  | { kind: 'TemplateString'; parts: (string | Expr)[]; line: number; col: number }
  | { kind: 'Bool'; value: boolean; line: number; col: number }
  | { kind: 'Null'; line: number; col: number }
  | { kind: 'This'; line: number; col: number }
  | { kind: 'Ident'; name: string; line: number; col: number }
  | { kind: 'Unary'; op: string; operand: Expr; line: number; col: number }
  | { kind: 'Binary'; op: string; left: Expr; right: Expr; line: number; col: number }
  | { kind: 'Call'; callee: Expr; args: Expr[]; line: number; col: number }
  | { kind: 'Index'; target: Expr; index: Expr; optional?: boolean; line: number; col: number }
  | { kind: 'Member'; target: Expr; prop: string; optional?: boolean; line: number; col: number }
  | { kind: 'Ternary'; test: Expr; consequent: Expr; alternate: Expr; line: number; col: number }
  | { kind: 'List'; elements: Expr[]; line: number; col: number }
  | { kind: 'Map'; entries: { key: string; value: Expr; spread?: boolean }[]; line: number; col: number }
  | { kind: 'Spread'; argument: Expr; line: number; col: number }
  | { kind: 'Match'; subject: Expr; arms: MatchArm[]; line: number; col: number }
  | { kind: 'TryProp'; operand: Expr; line: number; col: number }
  | { kind: 'FnExpr'; params: Param[]; body: Stmt[]; line: number; col: number };

export interface TraceFrame {
  step: number;
  line: number;
  kind: string;
  vars: Record<string, string>;
}

export type EffectKind = 'io' | 'fs' | 'net' | 'db' | 'time' | 'rand';

export interface FunctionEffects {
  name: string;
  line: number;
  effects: EffectKind[];
  pure: boolean;
  declared?: EffectKind[] | null;
  violations?: EffectKind[];
  hash?: string;
  deps?: string[];
}

export interface EffectReport {
  program: EffectKind[];
  functions: FunctionEffects[];
}

export interface ReplayEntry {
  kind: EffectKind;
  op: string;
  args?: unknown[];
  result: unknown;
}

export interface ReplayCapsule {
  version: 1;
  seed?: number;
  recordedAt: string;
  effects: ReplayEntry[];
  ok: boolean;
  error?: string | null;
}

export interface RunResult {
  ok: boolean;
  output: string[];
  lastValue: string | null;
  lastValueRaw?: unknown;
  tokens: Token[];
  ast: Program | null;
  jsCode: string;
  error: DiagnosticError | null;
  durationMs: number;
  steps: number;
  waitingForInput?: string | null;
  trace?: TraceFrame[];
  effects?: EffectReport;
  replay?: ReplayCapsule;
}

export interface ExecuteOptions {
  inputs?: string[];
  seed?: number;
  recordTrace?: boolean;
  replay?: ReplayCapsule | null;
}

export interface SavedProgram {
  id: string;
  title: string;
  code: string;
  updatedAt: number;
}

export interface SavedLanguage {
  id: string;
  config: LanguageConfig;
  savedAt: number;
}

export interface StdlibEntry {
  name: string;
  category: 'Core' | 'Math' | 'Strings' | 'Collections' | 'Data' | 'AI & Stats' | 'Safety' | 'System';
  signature: string;
  description: string;
  exampleArgs: string;
}

export interface PositioningState {
  niche: string;
  audience: string;
  differentiator: string;
  pitch: string;
}

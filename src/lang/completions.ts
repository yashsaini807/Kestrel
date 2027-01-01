import { STDLIB_ENTRIES } from './stdlib';
import type { LanguageConfig } from './types';

export interface CompletionItem {
  label: string;
  insertText: string;
  kind: 'keyword' | 'function' | 'variable' | 'class';
  detail: string;
  documentation: string;
}

const KEYWORD_DOCS: Record<string, string> = {
  let: 'Declare a variable in the current scope.',
  fn: 'Define a named function or inline arrow function.',
  class: 'Define a class with an init constructor and methods.',
  if: 'Run a block when a condition evaluates to true.',
  elif: 'Check an additional condition in an if chain.',
  else: 'Fallback branch when previous conditions are false.',
  for: 'Iterate over every element in a list or string.',
  in: 'Separates the loop variable from the iterable.',
  while: 'Repeat a block while a condition stays true.',
  return: 'Return a value from the current function.',
  print: 'Write formatted values to standard output.',
  true: 'Boolean literal true.',
  false: 'Boolean literal false.',
  null: 'Empty/missing value literal.',
  and: 'Logical AND operator.',
  or: 'Logical OR operator.',
  not: 'Logical NOT operator.',
  break: 'Exit the nearest loop immediately.',
  continue: 'Skip to the next iteration of the nearest loop.',
  this: 'Reference the current class instance.',
  end: 'Close a block in keyword-delimited style.',
  try: 'Execute code and catch runtime or thrown errors.',
  catch: 'Handle errors thrown inside a try block.',
  finally: 'Run cleanup code after try/catch completes.',
  throw: 'Raise a custom error value.',
  import: 'Import a local module (.kvt) or npm package (npm:<name>).',
};

export function extractDocumentSymbols(source: string, config: LanguageConfig): CompletionItem[] {
  const seen = new Set<string>();
  const items: CompletionItem[] = [];
  const k = config.keywords;

  const add = (label: string, kind: CompletionItem['kind'], detail: string, doc: string) => {
    if (!label || seen.has(label)) return;
    seen.add(label);
    items.push({
      label,
      insertText: kind === 'function' ? `${label}(` : label,
      kind,
      detail,
      documentation: doc,
    });
  };

  const lines = source.split('\n');
  const fnRe = new RegExp(`^\\s*${k.fn}\\s+([a-zA-Z_][a-zA-Z0-9_]*)\\s*\\(([^)]*)\\)`);
  const classRe = new RegExp(`^\\s*${k.class}\\s+([a-zA-Z_][a-zA-Z0-9_]*)`);
  const letRe = new RegExp(`^\\s*${k.let}\\s+([a-zA-Z_][a-zA-Z0-9_]*)`);

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const fnMatch = line.match(fnRe);
    if (fnMatch) {
      add(fnMatch[1], 'function', `fn ${fnMatch[1]}(${fnMatch[2].trim()})`, `User function defined on line ${idx + 1}.`);
      continue;
    }
    const clsMatch = line.match(classRe);
    if (clsMatch) {
      add(clsMatch[1], 'class', `class ${clsMatch[1]}`, `User class defined on line ${idx + 1}.`);
      continue;
    }
    const letMatch = line.match(letRe);
    if (letMatch) {
      add(letMatch[1], 'variable', `variable`, `Variable declared on line ${idx + 1}.`);
    }
  }

  return items;
}

export function getCompletions(
  source: string,
  prefix: string,
  config: LanguageConfig
): CompletionItem[] {
  const q = prefix.trim().toLowerCase();
  const seen = new Set<string>();
  const all: CompletionItem[] = [];

  for (const sym of extractDocumentSymbols(source, config)) {
    if (!seen.has(sym.label)) {
      seen.add(sym.label);
      all.push(sym);
    }
  }

  for (const entry of STDLIB_ENTRIES) {
    if (!seen.has(entry.name)) {
      seen.add(entry.name);
      all.push({
        label: entry.name,
        insertText: entry.name + '(',
        kind: 'function',
        detail: entry.signature,
        documentation: entry.description,
      });
    }
  }

  for (const [canonical, kw] of Object.entries(config.keywords)) {
    if (!kw || seen.has(kw)) continue;
    seen.add(kw);
    all.push({
      label: kw,
      insertText: kw,
      kind: 'keyword',
      detail: 'keyword',
      documentation: KEYWORD_DOCS[canonical] ?? `${config.name} keyword.`,
    });
  }

  if (!q) return all.slice(0, 14);
  return all
    .filter((item) => item.label.toLowerCase().startsWith(q))
    .sort((a, b) => a.label.length - b.label.length || a.label.localeCompare(b.label))
    .slice(0, 12);
}

export function getHoverInfo(word: string, config: LanguageConfig): CompletionItem | null {
  if (!word) return null;
  const std = STDLIB_ENTRIES.find((e) => e.name === word);
  if (std) {
    return {
      label: std.name,
      insertText: std.name,
      kind: 'function',
      detail: std.signature,
      documentation: std.description,
    };
  }
  const kwEntry = Object.entries(config.keywords).find(([, v]) => v === word);
  if (kwEntry) {
    return {
      label: word,
      insertText: word,
      kind: 'keyword',
      detail: `${config.name} keyword`,
      documentation: KEYWORD_DOCS[kwEntry[0]] ?? `${config.name} keyword.`,
    };
  }
  return null;
}

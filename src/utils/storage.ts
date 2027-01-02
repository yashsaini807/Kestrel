import type { LanguageConfig, PositioningState, SavedLanguage, SavedProgram } from '../lang/types';
import { DEFAULT_LANGUAGE, buildPowerV40Example, buildFullstackV38Example, buildRustSafetyV37Example, buildPolyglotV36Example, buildBackendApiExample, buildModernV35Example, buildHelloExample, buildFibonacciExample, buildClassExample, buildTicTacToeExample } from '../lang/presets';

const KEYS = {
  language: 'foundry.language.v2',
  savedLanguages: 'foundry.saved_languages.v2',
  programs: 'foundry.programs.v2',
  activeProgramId: 'foundry.active_program.v2',
  publishChecks: 'foundry.publish_checks.v2',
  roadmapChecks: 'foundry.roadmap_checks.v2',
  positioning: 'foundry.positioning.v2',
};

export const DEFAULT_POSITIONING: PositioningState = {
  niche: 'One Language for Full-Stack APIs, Graphs, Search, Tables, SSR & Safety',
  audience: 'Builders who want modern spread/rest syntax, Dijkstra graphs, FSMs, LRU caching, BM25/fuzzy search, relational tables, SSR HTML/CSS/Markdown, and Rust-like ?, match, Result/Option & deep freeze on JS & WASM',
  differentiator:
    '200 built-ins: spread/rest & map shorthand, ??= & **=, weighted graphs & topo sort, finite state machines, LRU cache, fuzzy & BM25 search, matrix math, RLE compression, histograms, embedded tables with joins, SSR HTML/CSS/Markdown, cron, diffs, and single-file executables.',
  pitch: 'One readable language for APIs, graphs, state machines, search, tables, SSR & Rust-grade safety.',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/storage restrictions
  }
}

export function loadLanguageConfig(): LanguageConfig {
  const saved = safeRead<LanguageConfig | null>(KEYS.language, null);
  if (!saved || !saved.keywords || !saved.name) return DEFAULT_LANGUAGE;
  return {
    ...DEFAULT_LANGUAGE,
    ...saved,
    keywords: { ...DEFAULT_LANGUAGE.keywords, ...saved.keywords },
  };
}

export function saveLanguageConfig(config: LanguageConfig): void {
  safeWrite(KEYS.language, config);
}

export function loadSavedLanguages(): SavedLanguage[] {
  return safeRead<SavedLanguage[]>(KEYS.savedLanguages, []);
}

export function saveSavedLanguages(list: SavedLanguage[]): void {
  safeWrite(KEYS.savedLanguages, list);
}

export function createInitialPrograms(config: LanguageConfig): SavedProgram[] {
  const now = Date.now();
  return [
    {
      id: 'prog-power-v40',
      title: 'power_v40',
      code: buildPowerV40Example(config),
      updatedAt: now + 20000,
    },
    {
      id: 'prog-fullstack-v38',
      title: 'fullstack_v38',
      code: buildFullstackV38Example(config),
      updatedAt: now + 15000,
    },
    {
      id: 'prog-rust-safety-v37',
      title: 'rust_safety_v37',
      code: buildRustSafetyV37Example(config),
      updatedAt: now + 10000,
    },
    {
      id: 'prog-polyglot-v36',
      title: 'polyglot_v36',
      code: buildPolyglotV36Example(config),
      updatedAt: now + 5000,
    },
    {
      id: 'prog-backend-api',
      title: 'backend_api',
      code: buildBackendApiExample(config),
      updatedAt: now,
    },
    {
      id: 'prog-modern-v35',
      title: 'modern_v35',
      code: buildModernV35Example(config),
      updatedAt: now - 15000,
    },
    {
      id: 'prog-hello',
      title: 'hello',
      code: buildHelloExample(config),
      updatedAt: now - 30000,
    },
    {
      id: 'prog-fib',
      title: 'fibonacci',
      code: buildFibonacciExample(config),
      updatedAt: now - 60000,
    },
    {
      id: 'prog-launch',
      title: 'checklist',
      code: buildClassExample(config),
      updatedAt: now - 120000,
    },
    {
      id: 'prog-tictactoe',
      title: 'tic_tac_toe',
      code: buildTicTacToeExample(config),
      updatedAt: now - 180000,
    },
  ];
}

export function loadPrograms(config: LanguageConfig): SavedProgram[] {
  const saved = safeRead<SavedProgram[] | null>(KEYS.programs, null);
  if (!saved || saved.length === 0) return createInitialPrograms(config);
  return saved;
}

export function savePrograms(programs: SavedProgram[]): void {
  safeWrite(KEYS.programs, programs);
}

export function loadActiveProgramId(fallback: string): string {
  return safeRead<string>(KEYS.activeProgramId, fallback);
}

export function saveActiveProgramId(id: string): void {
  safeWrite(KEYS.activeProgramId, id);
}

export function loadChecklist(kind: 'publish' | 'roadmap'): Record<string, boolean> {
  return safeRead<Record<string, boolean>>(kind === 'publish' ? KEYS.publishChecks : KEYS.roadmapChecks, {});
}

export function saveChecklist(kind: 'publish' | 'roadmap', state: Record<string, boolean>): void {
  safeWrite(kind === 'publish' ? KEYS.publishChecks : KEYS.roadmapChecks, state);
}

export function loadPositioning(): PositioningState {
  return { ...DEFAULT_POSITIONING, ...safeRead<Partial<PositioningState>>(KEYS.positioning, {}) };
}

export function savePositioning(pos: PositioningState): void {
  safeWrite(KEYS.positioning, pos);
}

export interface SharePayload {
  config: LanguageConfig;
  code: string;
  title: string;
}

export function encodeShareHash(payload: SharePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return '#share=' + encodeURIComponent(btoa(bin));
}

export function decodeShareHash(hash: string): SharePayload | null {
  if (!hash || !hash.startsWith('#share=')) return null;
  try {
    const b64 = decodeURIComponent(hash.slice('#share='.length));
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SharePayload;
    if (parsed && parsed.config && typeof parsed.code === 'string') return parsed;
    return null;
  } catch {
    return null;
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadBinaryFile(filename: string, bytes: Uint8Array, mime = 'application/zip'): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

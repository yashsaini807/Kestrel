import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Play,
  Square,
  Plus,
  Trash2,
  Copy,
  Check,
  Share2,
  Download,
  AlignLeft,
  Search,
  RotateCcw,
  CornerDownLeft,
  FileCode2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Upload,
} from 'lucide-react';
import type { Env } from '../lang/engine';
import { execute, formatCode } from '../lang/engine';
import { compileToWasm } from '../lang/wasm';
import { EXAMPLE_PROGRAMS, sanitizeExtension } from '../lang/presets';
import type { LanguageConfig, ReplayCapsule, RunResult, SavedProgram, TokenKind } from '../lang/types';
import { downloadBinaryFile, downloadTextFile } from '../utils/storage';
import { CodeEditor } from './CodeEditor';
import { AstTree } from './AstTree';

interface ReplEntry {
  id: number;
  input: string;
  output: string[];
  result: string | null;
  error: string | null;
}

interface PlaygroundViewProps {
  config: LanguageConfig;
  programs: SavedProgram[];
  activeProgramId: string;
  onSelectProgram: (id: string) => void;
  onCreateProgram: () => void;
  onRenameProgram: (id: string, title: string) => void;
  onDeleteProgram: (id: string) => void;
  onChangeCode: (id: string, code: string) => void;
  onLoadExample: (title: string, code: string) => void;
  runResult: RunResult;
  onRun: () => void;
  onReplayRun: (capsule: ReplayCapsule) => void;
  onSubmitInput: (value: string) => void;
  onStopInput: () => void;
  onShare: () => Promise<void>;
  replEnvRef: { current: Env | undefined };
}

type InspectorTab = 'output' | 'debug' | 'verify' | 'tokens' | 'ast' | 'js';

export function PlaygroundView({
  config,
  programs,
  activeProgramId,
  onSelectProgram,
  onCreateProgram,
  onRenameProgram,
  onDeleteProgram,
  onChangeCode,
  onLoadExample,
  runResult,
  onRun,
  onReplayRun,
  onSubmitInput,
  onStopInput,
  onShare,
  replEnvRef,
}: PlaygroundViewProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('output');
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [tokenFilter, setTokenFilter] = useState<TokenKind | 'ALL'>('ALL');
  const [copiedJs, setCopiedJs] = useState(false);
  const [copiedVerifyJson, setCopiedVerifyJson] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);
  const [editingTitle, setEditingTitle] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [replInput, setReplInput] = useState('');
  const [replHistory, setReplHistory] = useState<ReplEntry[]>([]);
  const [promptValue, setPromptValue] = useState('');
  const [debugStep, setDebugStep] = useState(0);
  const [isDebugPlaying, setIsDebugPlaying] = useState(false);
  const [replayNote, setReplayNote] = useState<string | null>(null);
  const [wasmFn, setWasmFn] = useState<string>('');
  const [wasmArgs, setWasmArgs] = useState<string>('10');
  const [wasmStatus, setWasmStatus] = useState<{
    bytes?: Uint8Array;
    exports?: string[];
    watPreview?: string;
    result?: string;
    error?: string;
  } | null>(null);
  const replCounterRef = useRef(1);
  const promptInputRef = useRef<HTMLInputElement>(null);
  const outputScrollRef = useRef<HTMLDivElement>(null);
  const replayFileInputRef = useRef<HTMLInputElement>(null);
  const lastHashesByProgRef = useRef<Record<string, Record<string, string>>>({});
  const [prevHashes, setPrevHashes] = useState<Record<string, string> | null>(null);

  const trace = runResult.trace ?? [];
  const clampedStep = trace.length > 0 ? Math.min(debugStep, trace.length - 1) : 0;
  const currentFrame = activeTab === 'debug' && trace.length > 0 ? trace[clampedStep] : null;

  const isWaitingForInput =
    runResult.waitingForInput !== null && runResult.waitingForInput !== undefined;

  useEffect(() => {
    setDebugStep(0);
    setIsDebugPlaying(false);
  }, [runResult.trace]);

  useEffect(() => {
    const fns = runResult.effects?.functions;
    if (!fns || !activeProgramId) return;
    const prev = lastHashesByProgRef.current[activeProgramId] ?? null;
    setPrevHashes(prev);
    const next: Record<string, string> = {};
    for (const fn of fns) {
      if (fn.hash) next[fn.name] = fn.hash;
    }
    lastHashesByProgRef.current[activeProgramId] = next;
  }, [runResult.effects, activeProgramId]);

  useEffect(() => {
    if (!isDebugPlaying || activeTab !== 'debug' || trace.length === 0) return;
    if (clampedStep >= trace.length - 1) {
      setIsDebugPlaying(false);
      return;
    }
    const timer = window.setInterval(() => {
      setDebugStep((prev) => {
        if (prev >= trace.length - 1) {
          setIsDebugPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 450);
    return () => window.clearInterval(timer);
  }, [isDebugPlaying, activeTab, trace.length, clampedStep]);

  useEffect(() => {
    if (isWaitingForInput && activeTab === 'output') {
      promptInputRef.current?.focus();
    }
  }, [isWaitingForInput, activeTab, runResult.output.length]);

  useEffect(() => {
    if (activeTab === 'output' && outputScrollRef.current && (isWaitingForInput || runResult.output.length > 0)) {
      outputScrollRef.current.scrollTop = outputScrollRef.current.scrollHeight;
    }
  }, [activeTab, isWaitingForInput, runResult.output.length]);

  const handleRunClick = () => {
    setPromptValue('');
    setDebugStep(0);
    setIsDebugPlaying(false);
    setActiveTab('output');
    onRun();
  };

  const handleLoadExampleClick = (title: string, code: string) => {
    setPromptValue('');
    setDebugStep(0);
    setIsDebugPlaying(false);
    setActiveTab('output');
    onLoadExample(title, code);
  };

  const handlePromptSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = promptValue;
    setPromptValue('');
    onSubmitInput(val);
  };

  const ext = sanitizeExtension(config.extension);
  const activeProgram = programs.find((p) => p.id === activeProgramId) ?? programs[0];

  const filteredPrograms = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return programs;
    return programs.filter((p) => p.title.toLowerCase().includes(q));
  }, [programs, sidebarQuery]);

  const filteredTokens = useMemo(() => {
    const list = runResult.tokens.filter((t) => t.kind !== 'NEWLINE' && t.kind !== 'EOF');
    if (tokenFilter === 'ALL') return list;
    return list.filter((t) => t.kind === tokenFilter);
  }, [runResult.tokens, tokenFilter]);

  const handleFormat = () => {
    if (!activeProgram) return;
    onChangeCode(activeProgram.id, formatCode(activeProgram.code, config));
  };

  const handleCopyJs = async () => {
    try {
      await navigator.clipboard.writeText(runResult.jsCode);
      setCopiedJs(true);
      setTimeout(() => setCopiedJs(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleShareClick = async () => {
    await onShare();
    setSharedOk(true);
    setTimeout(() => setSharedOk(false), 1800);
  };

  const handleCompileAndRunWasm = async (runFn = true) => {
    if (!runResult.ast) {
      setWasmStatus({ error: 'Fix any syntax errors before compiling to WebAssembly.' });
      return;
    }
    try {
      const compiled = compileToWasm(runResult.ast);
      const preferred =
        wasmFn && compiled.exports.includes(wasmFn)
          ? wasmFn
          : compiled.exports.includes('fib')
            ? 'fib'
            : compiled.exports[0];
      setWasmFn(preferred);
      if (!runFn) {
        setWasmStatus({ bytes: compiled.bytes, exports: compiled.exports, watPreview: compiled.watPreview });
        return;
      }
      const { instance } = await WebAssembly.instantiate(compiled.bytes, {});
      const fn = instance.exports[preferred];
      if (typeof fn !== 'function') {
        setWasmStatus({
          bytes: compiled.bytes,
          exports: compiled.exports,
          watPreview: compiled.watPreview,
          error: `Export "${preferred}" is not callable.`,
        });
        return;
      }
      const parsedArgs = wasmArgs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map(Number);
      const value = (fn as (...args: number[]) => number)(...parsedArgs);
      setWasmStatus({
        bytes: compiled.bytes,
        exports: compiled.exports,
        watPreview: compiled.watPreview,
        result: `${preferred}(${parsedArgs.join(', ')}) => ${value}`,
      });
    } catch (err) {
      setWasmStatus({ error: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleReplayFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as ReplayCapsule;
      if (!parsed || !Array.isArray(parsed.effects)) {
        setReplayNote('Invalid .replay.json file.');
        return;
      }
      onReplayRun(parsed);
      setReplayNote(`Replayed ${parsed.effects.length} event(s) from ${file.name}.`);
      setActiveTab('output');
    } catch {
      setReplayNote('Could not parse .replay.json file.');
    }
  };

  const handleReplSubmit = (e: FormEvent) => {
    e.preventDefault();
    const expr = replInput.trim();
    if (!expr) return;
    const { result, env } = execute(expr, config, replEnvRef.current);
    replEnvRef.current = env;
    setReplHistory((prev) => [
      ...prev,
      {
        id: replCounterRef.current++,
        input: expr,
        output: result.output,
        result: result.ok ? result.lastValue : null,
        error: result.error ? `${result.error.message} (line ${result.error.line})` : null,
      },
    ]);
    setReplInput('');
  };

  const startRename = (p: SavedProgram) => {
    setEditingTitle(p.id);
    setTitleDraft(p.title);
  };

  const commitRename = () => {
    if (editingTitle && titleDraft.trim()) {
      onRenameProgram(editingTitle, titleDraft.trim());
    }
    setEditingTitle(null);
  };

  const codeLineCount = activeProgram ? activeProgram.code.split('\n').length : 0;

  return (
    <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
      {/* Left sidebar: Files & Examples */}
      <aside
        aria-label="Workspace files and examples"
        className="w-full lg:w-[248px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col max-h-[260px] lg:max-h-none overflow-y-auto foundry-scroll"
      >
        <div className="p-4 border-b border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[13px] font-semibold text-slate-900">Your Files</h2>
            <button
              type="button"
              onClick={onCreateProgram}
              aria-label="New file"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="Filter files..."
              aria-label="Filter saved files"
              className="w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:bg-white transition-colors"
            />
          </div>
        </div>

        <nav aria-label="Saved programs" className="p-2 space-y-0.5">
          {filteredPrograms.length === 0 ? (
            <p className="px-2.5 py-3 text-xs text-slate-500">
              No files match "{sidebarQuery}".
            </p>
          ) : (
            filteredPrograms.map((p) => {
              const isActive = p.id === activeProgram?.id;
              return (
                <div
                  key={p.id}
                  className={`group flex items-center gap-1 rounded-md px-2 py-1.5 transition-colors ${
                    isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                  {editingTitle === p.id ? (
                    <input
                      autoFocus
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setEditingTitle(null);
                      }}
                      aria-label="Rename file"
                      className="flex-1 min-w-0 bg-white border border-blue-500 rounded px-1 py-0.5 text-xs font-mono text-slate-900 outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectProgram(p.id)}
                      onDoubleClick={() => startRename(p)}
                      className="flex-1 min-w-0 text-left font-mono text-xs truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                    >
                      {p.title}.{ext}
                    </button>
                  )}
                  {programs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteProgram(p.id)}
                      aria-label={`Delete ${p.title}.${ext}`}
                      className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </nav>

        <div className="mt-4 pt-4 border-t border-slate-100 px-4 pb-2">
          <h2 className="text-[13px] font-semibold text-slate-900 mb-1">Examples</h2>
          <p className="text-[11px] text-slate-500 mb-2">
            Learn {config.name} by running code
          </p>
        </div>

        <div className="px-2 pb-4 space-y-0.5">
          {EXAMPLE_PROGRAMS.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => handleLoadExampleClick(ex.title, ex.build(config))}
              className="w-full text-left px-2.5 py-2 rounded-md hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div className="text-xs font-medium text-slate-800">{ex.title}</div>
              <div className="text-[11px] text-slate-500 truncate">{ex.description}</div>
            </button>
          ))}
        </div>
      </aside>

      {/* Main split workspace: Editor + Output/Inspector */}
      <div className="flex-1 min-w-0 min-h-0 grid grid-cols-1 xl:grid-cols-12">
        {/* Editor pane */}
        <section
          aria-label="Code editor"
          className="xl:col-span-7 flex flex-col min-w-0 min-h-[420px] xl:min-h-0 border-b xl:border-b-0 xl:border-r border-slate-200 bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-950 border-b border-slate-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono text-xs font-medium text-slate-100 truncate">
                {activeProgram?.title ?? 'main'}.{ext}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                {codeLineCount} lines
              </span>
              <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
              <span className="hidden sm:inline text-xs text-slate-400 whitespace-nowrap">
                {config.name}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleFormat}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <AlignLeft className="h-3.5 w-3.5" />
                Format
              </button>
              <button
                type="button"
                onClick={handleShareClick}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {sharedOk ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
                {sharedOk ? 'Link Copied' : 'Share'}
              </button>
              <button
                type="button"
                onClick={handleRunClick}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 hover:bg-blue-600 active:bg-blue-800 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Run
              </button>
            </div>
          </div>

          <CodeEditor
            value={activeProgram?.code ?? ''}
            onChange={(next) => activeProgram && onChangeCode(activeProgram.id, next)}
            config={config}
            errorLine={runResult.error?.line ?? null}
            debugLine={currentFrame?.line ?? null}
            onRun={handleRunClick}
            ariaLabel={`${activeProgram?.title ?? 'main'}.${ext} editor`}
          />
        </section>

        {/* Output & Compiler Internals pane */}
        <section
          aria-label="Execution output and compiler inspector"
          className="xl:col-span-5 flex flex-col min-w-0 min-h-[380px] xl:min-h-0 bg-white"
        >
          {/* Segmented tabs */}
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-200 bg-slate-50/70">
            <div role="tablist" aria-label="Inspector view" className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70">
              {([
                ['output', 'Output'],
                ['debug', 'Debug'],
                ['verify', 'Verify'],
                ['tokens', 'Tokens'],
                ['ast', 'AST'],
                ['js', 'JS'],
              ] as [InspectorTab, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    activeTab === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
              <span className={isWaitingForInput ? 'font-medium text-blue-700' : ''}>
                {isWaitingForInput ? 'Waiting for input' : runResult.ok ? 'Succeeded' : 'Error'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{runResult.durationMs} ms</span>
            </div>
          </div>

          {/* Tab content */}
          <div ref={outputScrollRef} className="flex-1 min-h-0 overflow-y-auto foundry-scroll">
            {activeTab === 'output' && (
              <div className="p-4 space-y-4">
                {runResult.error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-rose-800 capitalize">
                        {runResult.error.phase} Error
                      </span>
                      <span className="font-mono text-xs text-rose-700 tabular-nums">
                        Line {runResult.error.line}, Col {runResult.error.col}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {runResult.error.message}
                    </p>
                    <pre className="rounded-md bg-slate-900 text-slate-100 px-3 py-2.5 font-mono text-xs overflow-x-auto">
                      <div>
                        <span className="text-slate-500 mr-3 select-none tabular-nums">
                          {runResult.error.line} |
                        </span>
                        {runResult.error.sourceLine}
                      </div>
                      <div className="text-rose-400">
                        <span className="mr-3 select-none opacity-0">
                          {runResult.error.line} |
                        </span>
                        {' '.repeat(Math.max(0, runResult.error.col - 1))}^
                      </div>
                    </pre>
                    <p className="text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Hint: </span>
                      {runResult.error.hint}
                    </p>
                  </div>
                )}

                {runResult.output.length > 0 || isWaitingForInput ? (
                  <div className="rounded-md bg-slate-50 border border-slate-200 px-3.5 py-3 font-mono text-[13px] leading-[1.55] text-slate-900 overflow-x-auto">
                    {runResult.output.length > 0 && (
                      <pre className="whitespace-pre-wrap break-words">
                        {runResult.output.map((line, idx) => (
                          <div key={idx} className="min-h-[1.2em]">
                            {line}
                          </div>
                        ))}
                      </pre>
                    )}
                    {isWaitingForInput && (
                      <form
                        onSubmit={handlePromptSubmit}
                        className={`flex flex-col gap-2 ${
                          runResult.output.length > 0 ? 'mt-2.5 pt-2.5 border-t border-slate-200' : ''
                        }`}
                      >
                        <label
                          htmlFor="program-stdin-input"
                          className="text-blue-800 font-semibold whitespace-pre-wrap"
                        >
                          {runResult.waitingForInput || '> '}
                        </label>
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            ref={promptInputRef}
                            id="program-stdin-input"
                            type="text"
                            value={promptValue}
                            onChange={(e) => setPromptValue(e.target.value)}
                            placeholder="Type answer and press Enter..."
                            autoComplete="off"
                            className="flex-1 min-w-0 bg-white border border-blue-400 rounded-md px-2.5 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-md bg-blue-700 hover:bg-blue-600 px-3 py-1.5 font-sans text-xs font-semibold text-white transition-colors shrink-0 whitespace-nowrap"
                          >
                            <CornerDownLeft className="h-3.5 w-3.5" />
                            Send
                          </button>
                          <button
                            type="button"
                            onClick={onStopInput}
                            aria-label="Stop waiting for input"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1.5 font-sans text-xs font-medium text-slate-700 transition-colors shrink-0 whitespace-nowrap"
                          >
                            <Square className="h-2.5 w-2.5 fill-current" />
                            Stop
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ) : (
                  !runResult.error && (
                    <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                      Program finished with no printed output. Use{' '}
                      <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">
                        {config.keywords.print}(...)
                      </code>{' '}
                      to display values.
                    </div>
                  )
                )}

                {runResult.ok && !isWaitingForInput && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                    <span>{runResult.steps} steps executed</span>
                    <span aria-hidden="true">·</span>
                    <span>{runResult.tokens.filter((t) => t.kind !== 'NEWLINE' && t.kind !== 'EOF').length} tokens</span>
                    {runResult.lastValue !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Last value: <code className="font-mono text-slate-800">{runResult.lastValue}</code></span>
                      </>
                    )}
                  </div>
                )}

                {/* REPL history */}
                {replHistory.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Interactive Shell</span>
                      <button
                        type="button"
                        onClick={() => {
                          setReplHistory([]);
                          replEnvRef.current = undefined;
                        }}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset shell
                      </button>
                    </div>
                    {replHistory.map((entry) => (
                      <div key={entry.id} className="font-mono text-xs space-y-1 pb-2 border-b border-slate-100 last:border-b-0">
                        <div className="text-blue-700">{config.cliCommand}&gt; {entry.input}</div>
                        {entry.output.map((o, i) => (
                          <div key={i} className="text-slate-900 pl-3">{o}</div>
                        ))}
                        {entry.result !== null && (
                          <div className="text-emerald-700 pl-3">=&gt; {entry.result}</div>
                        )}
                        {entry.error && (
                          <div className="text-rose-700 pl-3">{entry.error}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'debug' && (
              <div className="p-4 space-y-4">
                {trace.length === 0 || !currentFrame ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                    No execution steps recorded yet. Click <span className="font-semibold text-slate-800">Run</span> to capture a time-travel trace.
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-medium text-slate-900 tabular-nums">
                          Step {clampedStep + 1} / {trace.length}
                          <span className="text-slate-400 mx-1.5" aria-hidden="true">·</span>
                          <span className="text-sky-700 font-semibold">Line {currentFrame.line}</span>
                          <span className="text-slate-400 mx-1.5" aria-hidden="true">·</span>
                          <span className="text-slate-600">{currentFrame.kind}</span>
                        </div>
                        {trace.length >= 250 && (
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            Showing first 250 steps
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsDebugPlaying(false);
                            setDebugStep(0);
                          }}
                          disabled={clampedStep === 0}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsDebugPlaying(false);
                            setDebugStep((prev) => Math.max(0, prev - 1));
                          }}
                          disabled={clampedStep === 0}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          Prev
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (clampedStep >= trace.length - 1) {
                              setDebugStep(0);
                              setIsDebugPlaying(true);
                            } else {
                              setIsDebugPlaying((p) => !p);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-blue-700 hover:bg-blue-600 px-3 py-1 text-xs font-semibold text-white transition-colors"
                        >
                          {isDebugPlaying ? (
                            <>
                              <Pause className="h-3.5 w-3.5" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 fill-current" />
                              Play
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsDebugPlaying(false);
                            setDebugStep((prev) => Math.min(trace.length - 1, prev + 1));
                          }}
                          disabled={clampedStep >= trace.length - 1}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          Next
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <input
                        type="range"
                        aria-label="Time-travel debug step"
                        min={0}
                        max={Math.max(0, trace.length - 1)}
                        value={clampedStep}
                        onChange={(e) => {
                          setIsDebugPlaying(false);
                          setDebugStep(Number(e.target.value));
                        }}
                        className="w-full accent-blue-700 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-900">Variables</h3>
                      {Object.keys(currentFrame.vars).length === 0 ? (
                        <p className="text-xs text-slate-500 rounded-md border border-slate-200 bg-white px-3 py-2.5">
                          No user variables declared yet at this step.
                        </p>
                      ) : (
                        <div className="overflow-x-auto border border-slate-200 rounded-lg">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                                <th className="py-2 px-3 font-medium">Name</th>
                                <th className="py-2 px-3 font-medium">Value</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-mono">
                              {Object.entries(currentFrame.vars).map(([name, val]) => (
                                <tr key={name} className="hover:bg-slate-50">
                                  <td className="py-1.5 px-3 text-blue-700 font-medium whitespace-nowrap">{name}</td>
                                  <td className="py-1.5 px-3 text-slate-800 break-all">{val}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'verify' && (() => {
              const fns = runResult.effects?.functions ?? [];
              const violations = fns.filter((f) => f.violations && f.violations.length > 0);
              const cachedCount = prevHashes ? fns.filter((f) => f.hash && prevHashes[f.name] === f.hash).length : 0;
              const changedCount = prevHashes ? fns.length - cachedCount : 0;
              return (
              <div className="p-4 space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900">Effects &amp; Definition Store</h3>
                      <p className="text-[11px] text-slate-500">
                        Enforces <code className="font-mono text-slate-700">needs</code> contracts and hashes every function for incremental checks.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const payload = {
                          file: `${activeProgram?.title ?? 'main'}.${ext}`,
                          ok: runResult.ok,
                          error: runResult.error,
                          effects: runResult.effects ?? { program: [], functions: [] },
                        };
                        try {
                          await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
                          setCopiedVerifyJson(true);
                          setTimeout(() => setCopiedVerifyJson(false), 1600);
                        } catch {
                          // ignore clipboard errors
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                    >
                      {copiedVerifyJson ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedVerifyJson ? 'Copied JSON' : 'Copy Agent JSON'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-600 mr-1">Program effects:</span>
                    {!runResult.effects || runResult.effects.program.length === 0 ? (
                      <span className="font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5 text-[11px] font-medium">
                        pure
                      </span>
                    ) : (
                      runResult.effects.program.map((eff) => (
                        <span
                          key={eff}
                          className="font-mono text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 text-[11px] font-medium"
                        >
                          {eff}
                        </span>
                      ))
                    )}
                    {prevHashes && fns.length > 0 && (
                      <span className="ml-auto text-[11px] text-slate-600 tabular-nums">
                        {cachedCount} cached · {changedCount} changed
                      </span>
                    )}
                  </div>

                  {violations.length > 0 && (
                    <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                      {violations.length} effect contract violation{violations.length > 1 ? 's' : ''}:{' '}
                      {violations.map((v) => `${v.name}() missing ${v.violations!.join(', ')}`).join('; ')}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-900">Function Definitions &amp; Contracts</h3>
                  {fns.length === 0 ? (
                    <p className="text-xs text-slate-500 rounded-md border border-slate-200 bg-white px-3 py-2.5">
                      No named functions declared in this file yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                            <th className="py-2 px-3 font-medium">Function</th>
                            <th className="py-2 px-2 font-medium">Hash</th>
                            <th className="py-2 px-2 font-medium">Effects</th>
                            <th className="py-2 px-2 font-medium text-right">Cache</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {fns.map((fn) => {
                            const hasViolation = Boolean(fn.violations && fn.violations.length > 0);
                            const isCached = Boolean(prevHashes && fn.hash && prevHashes[fn.name] === fn.hash);
                            const isChanged = Boolean(prevHashes && fn.hash && prevHashes[fn.name] !== fn.hash);
                            return (
                            <tr key={`${fn.name}-${fn.line}`} className="hover:bg-slate-50">
                              <td className="py-1.5 px-3 text-blue-700 font-medium whitespace-nowrap">
                                {fn.name}()
                                {fn.declared !== null && fn.declared !== undefined && (
                                  <span className="block text-[10px] font-normal text-slate-500">
                                    needs {fn.declared.length === 0 ? 'pure' : fn.declared.join(', ')}
                                  </span>
                                )}
                              </td>
                              <td className="py-1.5 px-2 text-slate-500 text-[11px] tabular-nums whitespace-nowrap">
                                #{fn.hash ?? '--------'}
                              </td>
                              <td className="py-1.5 px-2 whitespace-nowrap">
                                {hasViolation ? (
                                  <span className="text-rose-700 font-semibold">
                                    +{fn.violations!.join(', ')}
                                  </span>
                                ) : fn.pure ? (
                                  <span className="text-emerald-700 font-medium">pure</span>
                                ) : (
                                  <span className="text-amber-800">{fn.effects.join(', ')}</span>
                                )}
                              </td>
                              <td className="py-1.5 px-2 text-right font-sans text-[11px] whitespace-nowrap">
                                {hasViolation ? (
                                  <span className="text-rose-700 font-semibold">Violation</span>
                                ) : isCached ? (
                                  <span className="text-emerald-700 font-medium">Cached</span>
                                ) : isChanged ? (
                                  <span className="text-blue-700 font-semibold">Changed</span>
                                ) : (
                                  <span className="text-slate-400">New</span>
                                )}
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900">Replay Capsule &amp; Capability Sandbox</h3>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {runResult.replay ? runResult.replay.effects.length : 0} recorded capability event
                        {(runResult.replay?.effects.length ?? 0) === 1 ? '' : 's'}
                        {' '}· deterministic offline playback
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!runResult.replay}
                        onClick={() => {
                          if (!runResult.replay) return;
                          downloadTextFile(
                            `${activeProgram?.title ?? 'main'}.replay.json`,
                            JSON.stringify(runResult.replay, null, 2),
                            'application/json'
                          );
                          setReplayNote(`Exported ${runResult.replay.effects.length} event(s).`);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export Replay
                      </button>
                      <button
                        type="button"
                        disabled={!runResult.replay}
                        onClick={() => {
                          if (!runResult.replay) return;
                          onReplayRun(runResult.replay);
                          setReplayNote(`Replayed ${runResult.replay.effects.length} recorded event(s).`);
                          setActiveTab('output');
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-blue-700 hover:bg-blue-600 disabled:opacity-40 px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Replay
                      </button>
                      <button
                        type="button"
                        onClick={() => replayFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Load
                      </button>
                      <input
                        ref={replayFileInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={(e) => {
                          void handleReplayFile(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>
                  {replayNote && (
                    <p className="text-[11px] text-blue-700 font-medium">{replayNote}</p>
                  )}
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3 space-y-1.5 text-xs text-slate-600">
                  <div className="font-semibold text-slate-900">Contracts, Mocks &amp; Property Testing</div>
                  <p>
                    Add <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">needs pure</code>,{' '}
                    <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">requires</code>, or{' '}
                    <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">ensures</code> clauses to any function header. Isolate side effects with{' '}
                    <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">with_mock(...)</code> and shrink failing inputs with{' '}
                    <code className="font-mono text-slate-800 bg-slate-100 px-1 py-0.5 rounded">prop_test(...)</code>.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    CLI: <code className="font-mono text-slate-700">{config.cliCommand} --record out.replay.json file.{ext}</code> ·{' '}
                    <code className="font-mono text-slate-700">{config.cliCommand} --replay out.replay.json file.{ext}</code>
                  </p>
                </div>
              </div>
              );
            })()}

            {activeTab === 'tokens' && (
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 tabular-nums">
                    Showing {filteredTokens.length} tokens
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {(['ALL', 'KEYWORD', 'IDENT', 'NUMBER', 'STRING', 'OP', 'PUNCT'] as (TokenKind | 'ALL')[]).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setTokenFilter(kind)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                          tokenFilter === kind
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {kind === 'ALL' ? 'All' : kind.charAt(0) + kind.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="py-2 px-3 font-medium w-10">#</th>
                        <th className="py-2 px-3 font-medium">Kind</th>
                        <th className="py-2 px-3 font-medium">Lexeme</th>
                        <th className="py-2 px-3 font-medium text-right">Line:Col</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {filteredTokens.map((tok, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-1.5 px-3 text-slate-400 tabular-nums">{i + 1}</td>
                          <td className="py-1.5 px-3 font-sans text-slate-700">
                            {tok.kind.charAt(0) + tok.kind.slice(1).toLowerCase()}
                          </td>
                          <td className="py-1.5 px-3 text-blue-700 font-medium">{tok.lexeme}</td>
                          <td className="py-1.5 px-3 text-right text-slate-500 tabular-nums">
                            {tok.line}:{tok.col}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'ast' && <AstTree ast={runResult.ast} />}

            {activeTab === 'js' && (
              <div className="p-4 space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900">WebAssembly (.wasm) Binary</h3>
                      <p className="text-[11px] text-slate-500">
                        Compiles pure numeric functions directly to spec-compliant WASM 1.0 bytes.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCompileAndRunWasm(true)}
                        className="inline-flex items-center gap-1 rounded-md bg-blue-700 hover:bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Compile &amp; Run .wasm
                      </button>
                      <button
                        type="button"
                        disabled={!wasmStatus?.bytes}
                        onClick={() => {
                          if (!wasmStatus?.bytes) return;
                          downloadBinaryFile(
                            `${activeProgram?.title ?? 'main'}.wasm`,
                            wasmStatus.bytes,
                            'application/wasm'
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download .wasm
                      </button>
                    </div>
                  </div>

                  {wasmStatus?.exports && wasmStatus.exports.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        aria-label="Exported WASM function"
                        value={wasmFn}
                        onChange={(e) => setWasmFn(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900"
                      >
                        {wasmStatus.exports.map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        aria-label="WASM numeric arguments"
                        value={wasmArgs}
                        onChange={(e) => setWasmArgs(e.target.value)}
                        placeholder="Args, e.g. 10"
                        className="w-28 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900"
                      />
                      {wasmStatus.bytes && (
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {wasmStatus.bytes.length} bytes
                        </span>
                      )}
                    </div>
                  )}

                  {wasmStatus?.result && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono text-xs text-emerald-800">
                      WASM executed: {wasmStatus.result}
                    </div>
                  )}

                  {wasmStatus?.error && (
                    <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-800">
                      {wasmStatus.error}
                    </div>
                  )}

                  {wasmStatus?.watPreview && (
                    <pre className="rounded-md bg-slate-900 text-slate-200 px-3 py-2 font-mono text-[11px] overflow-x-auto">
                      {wasmStatus.watPreview}
                    </pre>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      Compiled ES2022 JavaScript output
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyJs}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {copiedJs ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedJs ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadTextFile(`${activeProgram?.title ?? 'main'}.js`, runResult.jsCode, 'text/javascript')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download .js
                      </button>
                    </div>
                  </div>
                  <pre className="rounded-lg bg-slate-900 text-slate-100 p-4 font-mono text-[12.5px] leading-[1.6] overflow-x-auto">
                    {runResult.jsCode || '// Fix any syntax errors to see the compiled JavaScript output.'}
                  </pre>
                </div>
              </div>
            )}
          </div>

          {/* Interactive REPL input bar */}
          <form
            onSubmit={handleReplSubmit}
            className="border-t border-slate-200 bg-slate-50 px-3 py-2.5 flex items-center gap-2 shrink-0"
          >
            <label htmlFor="repl-input" className="font-mono text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
              {config.cliCommand}&gt;
            </label>
            <input
              id="repl-input"
              type="text"
              value={replInput}
              onChange={(e) => setReplInput(e.target.value)}
              placeholder={`Try 2 + 2 or ${config.keywords.print}("hi")`}
              className="flex-1 min-w-0 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              aria-label="Evaluate shell expression"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors shrink-0"
            >
              <CornerDownLeft className="h-3.5 w-3.5" />
              Eval
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { Env } from './lang/engine';
import { execute } from './lang/engine';
import { DEFAULT_LANGUAGE, sanitizeCli } from './lang/presets';
import { buildPackageFiles, createZipBytes } from './lang/exporter';
import type { LanguageConfig, PositioningState, RunResult, SavedProgram } from './lang/types';
import {
  decodeShareHash,
  downloadBinaryFile,
  encodeShareHash,
  loadActiveProgramId,
  loadChecklist,
  loadPositioning,
  loadPrograms,
  saveActiveProgramId,
  saveChecklist,
  savePositioning,
  savePrograms,
} from './utils/storage';
import { OverviewView } from './components/OverviewView';
import { PlaygroundView } from './components/PlaygroundView';
import { DocsView } from './components/DocsView';
import { PublishView } from './components/PublishView';
import { LaunchGuideView } from './components/LaunchGuideView';

type ViewId = 'overview' | 'playground' | 'docs' | 'install' | 'launch';

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'playground', label: 'Playground' },
  { id: 'docs', label: 'Docs' },
  { id: 'install', label: 'Install' },
  { id: 'launch', label: 'Launch' },
];

export default function App() {
  const [initialState] = useState(() => {
    const shared = typeof window !== 'undefined' ? decodeShareHash(window.location.hash) : null;
    const cfg: LanguageConfig = shared ? shared.config : DEFAULT_LANGUAGE;
    let progs = loadPrograms(cfg);
    let activeId = loadActiveProgramId(progs[0].id);

    if (shared) {
      const shareId = `shared-${Date.now()}`;
      progs = [{ id: shareId, title: shared.title || 'shared', code: shared.code, updatedAt: Date.now() }, ...progs];
      activeId = shareId;
    } else if (!progs.some((p) => p.id === activeId)) {
      activeId = progs[0].id;
    }

    const initialSeed = Math.floor(Math.random() * 1e9);
    const activeProg = progs.find((p) => p.id === activeId) ?? progs[0];
    const exec = execute(activeProg.code, cfg, undefined, undefined, { inputs: [], seed: initialSeed });

    return {
      cfg,
      progs,
      activeId,
      initialView: (shared ? 'playground' : 'overview') as ViewId,
      runResult: exec.result,
      env: exec.env,
      initialSeed,
      publishChecks: loadChecklist('publish'),
      roadmapChecks: loadChecklist('roadmap'),
      positioning: loadPositioning(),
    };
  });

  const [view, setView] = useState<ViewId>(initialState.initialView);
  const [config] = useState<LanguageConfig>(initialState.cfg);
  const [programs, setPrograms] = useState<SavedProgram[]>(initialState.progs);
  const [activeProgramId, setActiveProgramId] = useState<string>(initialState.activeId);
  const [runResult, setRunResult] = useState<RunResult>(initialState.runResult);
  const [publishChecks, setPublishChecks] = useState<Record<string, boolean>>(initialState.publishChecks);
  const [roadmapChecks, setRoadmapChecks] = useState<Record<string, boolean>>(initialState.roadmapChecks);
  const [positioning, setPositioning] = useState<PositioningState>(initialState.positioning);
  const replEnvRef = useRef<Env | undefined>(initialState.env);
  const runInputsRef = useRef<string[]>([]);
  const runSeedRef = useRef<number>(initialState.initialSeed);

  useEffect(() => {
    savePrograms(programs);
  }, [programs]);

  useEffect(() => {
    saveActiveProgramId(activeProgramId);
  }, [activeProgramId]);

  useEffect(() => {
    saveChecklist('publish', publishChecks);
  }, [publishChecks]);

  useEffect(() => {
    saveChecklist('roadmap', roadmapChecks);
  }, [roadmapChecks]);

  useEffect(() => {
    savePositioning(positioning);
  }, [positioning]);

  const activeProgram = programs.find((p) => p.id === activeProgramId) ?? programs[0];

  const runCode = useCallback(
    (codeOverride?: string, resetInputs = true) => {
      if (resetInputs) {
        runInputsRef.current = [];
        runSeedRef.current = Math.floor(Math.random() * 1e9);
      }
      const targetCode = codeOverride ?? activeProgram?.code ?? '';
      const modMap: Record<string, string> = {};
      for (const p of programs) {
        modMap[p.title] = p.code;
        modMap[`${p.title}.${config.extension}`] = p.code;
      }
      const { result, env } = execute(targetCode, config, undefined, modMap, {
        inputs: runInputsRef.current,
        seed: runSeedRef.current,
      });
      replEnvRef.current = env;
      setRunResult(result);
    },
    [activeProgram, config, programs]
  );

  const handleSubmitInput = useCallback(
    (value: string) => {
      runInputsRef.current = [...runInputsRef.current, value];
      runCode(undefined, false);
    },
    [runCode]
  );

  const handleStopInput = useCallback(() => {
    setRunResult((prev) => ({
      ...prev,
      waitingForInput: null,
      output: [...prev.output, '[Program stopped]'],
    }));
  }, []);

  const handleSelectProgram = (id: string) => {
    setActiveProgramId(id);
    const prog = programs.find((p) => p.id === id);
    if (prog) runCode(prog.code);
  };

  const handleCreateProgram = () => {
    const id = `prog-${Date.now()}`;
    const idx = programs.length + 1;
    const starter = `// New ${config.name} program\nprint("Hello from ${config.name}")\n`;
    const nextProg: SavedProgram = {
      id,
      title: `script_${idx}`,
      code: starter,
      updatedAt: Date.now(),
    };
    setPrograms((prev) => [nextProg, ...prev]);
    setActiveProgramId(id);
    runCode(starter);
  };

  const handleRenameProgram = (id: string, rawTitle: string) => {
    const cleaned = rawTitle.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'main';
    setPrograms((prev) => prev.map((p) => (p.id === id ? { ...p, title: cleaned, updatedAt: Date.now() } : p)));
  };

  const handleDeleteProgram = (id: string) => {
    if (programs.length <= 1) return;
    const remaining = programs.filter((p) => p.id !== id);
    setPrograms(remaining);
    if (activeProgramId === id) {
      setActiveProgramId(remaining[0].id);
      runCode(remaining[0].code);
    }
  };

  const handleChangeCode = (id: string, code: string) => {
    setPrograms((prev) => prev.map((p) => (p.id === id ? { ...p, code, updatedAt: Date.now() } : p)));
  };

  const handleLoadExample = (title?: string, code?: string) => {
    if (title && code) {
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const existing = programs.find((p) => p.title === slug);
      if (existing) {
        setPrograms((prev) =>
          prev.map((p) => (p.id === existing.id ? { ...p, code, updatedAt: Date.now() } : p))
        );
        setActiveProgramId(existing.id);
      } else {
        const next: SavedProgram = { id: `ex-${Date.now()}`, title: slug, code, updatedAt: Date.now() };
        setPrograms((prev) => [next, ...prev]);
        setActiveProgramId(next.id);
      }
      runCode(code);
    }
    setView('playground');
  };

  const handleDownloadCli = () => {
    const files = buildPackageFiles(config, positioning);
    const bytes = createZipBytes(files);
    const cli = sanitizeCli(config.cliCommand);
    downloadBinaryFile(`${cli}-${config.version}.zip`, bytes, 'application/zip');
    setPublishChecks((prev) => ({ ...prev, export: true }));
  };

  const handleShare = async (): Promise<string> => {
    const hash = encodeShareHash({
      config,
      code: activeProgram?.code ?? '',
      title: activeProgram?.title ?? 'main',
    });
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
    try {
      window.history.replaceState(null, '', hash);
    } catch {
      // ignore
    }
    return url;
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setView('overview')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          Kestrel
        </button>

        {/* Zone 2: 5 concise single-line nav links (desktop) */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium h-full">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative h-full inline-flex items-center whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active ? 'text-slate-900 font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadCli}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 hover:bg-slate-800 active:bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Download className="h-3.5 w-3.5" />
            Download CLI
          </button>
        </div>
      </header>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden shrink-0 flex items-center gap-1 overflow-x-auto bg-white border-b border-slate-200 px-3 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Main View */}
      <main className="flex-1 min-h-0 flex flex-col">
        {view === 'overview' && (
          <OverviewView
            config={config}
            onOpenPlayground={handleLoadExample}
            onDownloadCli={handleDownloadCli}
            onNavigate={(target) => setView(target)}
          />
        )}

        {view === 'playground' && (
          <PlaygroundView
            config={config}
            programs={programs}
            activeProgramId={activeProgramId}
            onSelectProgram={handleSelectProgram}
            onCreateProgram={handleCreateProgram}
            onRenameProgram={handleRenameProgram}
            onDeleteProgram={handleDeleteProgram}
            onChangeCode={handleChangeCode}
            onLoadExample={handleLoadExample}
            runResult={runResult}
            onRun={() => runCode()}
            onSubmitInput={handleSubmitInput}
            onStopInput={handleStopInput}
            onShare={async () => {
              await handleShare();
            }}
            replEnvRef={replEnvRef}
          />
        )}

        {view === 'docs' && (
          <DocsView
            config={config}
            onTryCode={handleLoadExample}
          />
        )}

        {view === 'install' && (
          <PublishView
            config={config}
            positioning={positioning}
            checklist={publishChecks}
            onToggleCheck={(id) =>
              setPublishChecks((prev) => ({ ...prev, [id]: !prev[id] }))
            }
            onCopyShareLink={handleShare}
          />
        )}

        {view === 'launch' && (
          <LaunchGuideView
            config={config}
            positioning={positioning}
            onUpdatePositioning={setPositioning}
            roadmapChecks={roadmapChecks}
            onToggleRoadmap={(id) =>
              setRoadmapChecks((prev) => ({ ...prev, [id]: !prev[id] }))
            }
          />
        )}
      </main>
    </div>
  );
}

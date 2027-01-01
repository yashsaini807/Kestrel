import { useMemo, useState } from 'react';
import { Play, Download, ArrowRight, Terminal, Copy, Check } from 'lucide-react';
import { execute } from '../lang/engine';
import type { LanguageConfig } from '../lang/types';
import { HighlightedCodeBlock } from './CodeEditor';

interface OverviewViewProps {
  config: LanguageConfig;
  onOpenPlayground: (title?: string, code?: string) => void;
  onDownloadCli: () => void;
  onNavigate: (view: 'docs' | 'install') => void;
}

const HERO_SNIPPET = `// Kovrent: backend API router, HS256 auth & pipelines
let app = router()

fn health(req) => json_response(200, { "status": "ok", "ver": "3.4" })
fn user_show(req) {
  let role = req?.headers?.role ?? "member"
  return json_response(200, { "id": req.params.id, "role": role })
}

route(app, "GET", "/health", health)
route(app, "GET", "/users/:id", user_show)

let res = dispatch(app, { "method": "GET", "path": "/users/42" })
print("Status:", res.status, "| Body:", res.body)`;

type CompareTopic = 'api' | 'workers' | 'testing';

const COMPARISONS: Record<
  CompareTopic,
  {
    label: string;
    kovrent: string;
    go: string;
    python: string;
  }
> = {
  api: {
    label: 'REST Endpoint',
    kovrent: `let app = router()

fn get_user(req) {
  let page = req?.query?.page ?? "1"
  return json_response(200, {
    "id": req.params.id,
    "page": page
  })
}

route(app, "GET", "/users/:id", get_user)
print(dispatch(app, "/users/42?page=2").body)`,
    go: `mux := http.NewServeMux()
mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
    page := r.URL.Query().Get("page")
    if page == "" { page = "1" }
    w.Header().Set("Content-Type", "application/json")
    json.NewEncoder(w).Encode(map[string]string{
        "id":   r.PathValue("id"),
        "page": page,
    })
})`,
    python: `from fastapi import FastAPI

app = FastAPI()

@app.get("/users/{user_id}")
def get_user(user_id: str, page: str = "1"):
    return {"id": user_id, "page": page}`,
  },
  workers: {
    label: 'Worker Pool',
    kovrent: `fn hash_job(id) needs pure {
  return slice(sha256("job-" + str(id)), 0, 12)
}

let ids = 1..=4
let digests = parallel_map(ids, hash_job)
print("Digests:", json_stringify(digests))`,
    go: `ids := []int{1, 2, 3, 4}
digests := make([]string, len(ids))
var wg sync.WaitGroup
for i, id := range ids {
    wg.Add(1)
    go func(i, id int) {
        defer wg.Done()
        sum := sha256.Sum256([]byte(fmt.Sprintf("job-%d", id)))
        digests[i] = hex.EncodeToString(sum[:])[:12]
    }(i, id)
}
wg.Wait()`,
    python: `import hashlib
from concurrent.futures import ProcessPoolExecutor

def hash_job(item_id: int) -> str:
    return hashlib.sha256(f"job-{item_id}".encode()).hexdigest()[:12]

with ProcessPoolExecutor() as pool:
    digests = list(pool.map(hash_job, range(1, 5)))`,
  },
  testing: {
    label: 'Mocked Service Test',
    kovrent: `fn charge(amount: num) requires amount >= 0 {
  let rate = http_get("https://api.fx/usd")
  return round(amount * (rate?.mult ?? 1), 2)
}

with_mock({
  "net": { "https://api.fx/usd": { "mult": 0.92 } }
}, fn() {
  expect(charge(100), 92)
})`,
    go: `type RateClient interface {
    GetRate(url string) (float64, error)
}
type mockClient struct{}
func (mockClient) GetRate(string) (float64, error) {
    return 0.92, nil
}
func TestCharge(t *testing.T) {
    got, _ := Charge(mockClient{}, 100)
    if got != 92 { t.Fatalf("got %v", got) }
}`,
    python: `from unittest.mock import patch

def test_charge():
    with patch("requests.get") as mock_get:
        mock_get.return_value.json.return_value = {"mult": 0.92}
        assert charge(100) == 92`,
  },
};

const PILLARS = [
  {
    num: '01.',
    title: 'Built-in HTTP router, JWT auth & KV store',
    body: 'Define REST endpoints with router(), route(), and json_response(), verify HS256 JWTs and webhook HMACs, and persist state cleanly in .kovrent-db/ with zero external packages.',
  },
  {
    num: '02.',
    title: 'Multi-core worker pools & zero-config CLIs',
    body: 'Fan out CPU work across Node worker_threads with parallel_map(), parse flags cleanly using parse_args(), and bundle multi-file services into one executable .mjs binary.',
  },
  {
    num: '03.',
    title: 'Pure effects, contracts & service mocks',
    body: 'Enforce purity with needs pure, validate pre/postconditions via requires/ensures, and test endpoints or DB handlers in-memory using dispatch() and with_mock().',
  },
  {
    num: '04.',
    title: 'Go-like simplicity targeting JS & WebAssembly',
    body: 'Keep readable curly braces, ranges (1..=6), and null-safety (?. / ??) while compiling straight to V8 ES2022 JavaScript or pure-numeric WebAssembly 1.0 (.wasm).',
  },
];

const ERROR_EXAMPLE = `let score = 95
print("Score:", score + bonus)`;

export function OverviewView({
  config,
  onOpenPlayground,
  onDownloadCli,
  onNavigate,
}: OverviewViewProps) {
  const [heroMode, setHeroMode] = useState<'output' | 'js'>('output');
  const [hasRun, setHasRun] = useState(true);
  const [compareTopic, setCompareTopic] = useState<CompareTopic>('api');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const heroExec = useMemo(() => execute(HERO_SNIPPET, config).result, [config]);
  const errorExec = useMemo(() => execute(ERROR_EXAMPLE, config).result, [config]);
  const activeComp = COMPARISONS[compareTopic];

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText('node ./bin/kovrent.mjs examples/backend_api.kvt');
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex-1 overflow-y-auto foundry-scroll bg-slate-50">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <div className="text-xs font-medium text-slate-500">
                Kovrent {config.version} · Backend Services &amp; Concurrent CLIs · .kvt
              </div>
              <h1 className="text-[clamp(2.25rem,4.2vw,3.4rem)] leading-[1.08] font-bold tracking-tight text-slate-900">
                A Go-inspired language for backend services and CLIs.
              </h1>
              <p className="text-[16px] leading-relaxed text-slate-600 max-w-xl">
                Built for REST APIs, concurrent worker pools, and zero-config CLI tools—with a
                built-in HTTP router, HS256 JWT auth, pure effect contracts, and single-file ES2022 JS &amp; WASM builds.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenPlayground('backend_api', HERO_SNIPPET)}
                className="inline-flex items-center gap-2 rounded-md bg-blue-700 hover:bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                Open Playground
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onDownloadCli}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                Download CLI (.zip)
              </button>
            </div>

            <div className="pt-2 flex items-center gap-2 max-w-md rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
              <Terminal className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <code className="font-mono text-xs text-slate-800 truncate flex-1">
                node ./bin/kovrent.mjs examples/backend_api.kvt
              </code>
              <button
                type="button"
                onClick={handleCopyCmd}
                aria-label="Copy run command"
                className="p-1 text-slate-500 hover:text-slate-900 rounded shrink-0"
              >
                {copiedCmd ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Interactive Live Hero Code Card */}
          <div className="lg:col-span-6 flex flex-col rounded-lg border border-slate-200 bg-slate-900 overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-950 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
                <span>api.kvt</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setHeroMode('output')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      heroMode === 'output' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Output
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroMode('js')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      heroMode === 'js' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    JS
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHeroMode('output');
                    setHasRun(true);
                  }}
                  className="inline-flex items-center gap-1 rounded bg-blue-700 hover:bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Run
                </button>
              </div>
            </div>

            <HighlightedCodeBlock
              code={HERO_SNIPPET}
              config={config}
              className="!rounded-none !text-[12.5px] !leading-[1.6] !p-4 flex-1"
            />

            <div className="border-t border-slate-800 bg-slate-950 px-4 py-3 font-mono text-xs">
              {heroMode === 'output' && hasRun ? (
                <div className="space-y-1">
                  <div className="text-[11px] font-sans text-slate-400 flex items-center justify-between">
                    <span>Output</span>
                    <span className="tabular-nums">{heroExec.durationMs} ms · {heroExec.steps} steps</span>
                  </div>
                  {heroExec.output.map((line, idx) => (
                    <div key={idx} className="text-emerald-300">
                      {line}
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="text-sky-200 overflow-x-auto max-h-[120px] leading-relaxed">
                  {heroExec.jsCode}
                </pre>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Comparison */}
      <section className="max-w-6xl mx-auto px-6 py-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              How Kovrent compares
            </h2>
            <p className="text-sm text-slate-600">
              Real backend endpoints, concurrent workers, and mocked service tests vs. Go and Python.
            </p>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 self-start sm:self-auto">
            {(['api', 'workers', 'testing'] as CompareTopic[]).map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setCompareTopic(topic)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  compareTopic === topic ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {COMPARISONS[topic].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <div className="flex flex-col rounded-lg border border-blue-700 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-blue-50/40">
              <span className="text-xs font-semibold text-blue-900">Kovrent</span>
              <span className="font-mono text-[11px] text-blue-700">.kvt</span>
            </div>
            <HighlightedCodeBlock
              code={activeComp.kovrent}
              config={config}
              className="!rounded-none !text-[12px] !leading-[1.6] !p-4 flex-1"
            />
          </div>

          <div className="flex flex-col rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50">
              <span className="text-xs font-semibold text-slate-800">Go</span>
              <span className="font-mono text-[11px] text-slate-500">.go</span>
            </div>
            <pre className="bg-slate-900 text-slate-200 font-mono text-[12px] leading-[1.6] p-4 overflow-x-auto flex-1">
              {activeComp.go}
            </pre>
          </div>

          <div className="flex flex-col rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50">
              <span className="text-xs font-semibold text-slate-800">Python</span>
              <span className="font-mono text-[11px] text-slate-500">.py</span>
            </div>
            <pre className="bg-slate-900 text-slate-200 font-mono text-[12px] leading-[1.6] p-4 overflow-x-auto flex-1">
              {activeComp.python}
            </pre>
          </div>
        </div>
      </section>

      {/* Design Pillars + Live Error Diagnostic Proof */}
      <section className="max-w-6xl mx-auto px-6 py-10 border-t border-slate-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Designed for clarity and zero friction
            </h2>
            <div className="divide-y divide-slate-200">
              {PILLARS.map((p) => (
                <div key={p.num} className="py-4 first:pt-0 grid grid-cols-12 gap-3">
                  <span className="col-span-2 sm:col-span-1 font-mono text-xs text-slate-400 pt-0.5 tabular-nums">
                    {p.num}
                  </span>
                  <div className="col-span-10 sm:col-span-11 space-y-1">
                    <h3 className="text-base font-semibold text-slate-900">{p.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{p.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3 lg:pt-12">
            <div className="text-xs font-semibold text-slate-700">
              Live error message preview
            </div>
            {errorExec.error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-4 space-y-2.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-rose-800 capitalize">
                    {errorExec.error.phase} Error
                  </span>
                  <span className="font-mono text-rose-700 tabular-nums">
                    Line {errorExec.error.line}, Col {errorExec.error.col}
                  </span>
                </div>
                <div className="text-sm font-medium text-slate-900">
                  {errorExec.error.message}
                </div>
                <pre className="rounded-md bg-slate-900 text-slate-100 px-3 py-2.5 font-mono text-xs overflow-x-auto">
                  <div>
                    <span className="text-slate-500 mr-3 select-none">{errorExec.error.line} |</span>
                    {errorExec.error.sourceLine}
                  </div>
                  <div className="text-rose-400">
                    <span className="mr-3 select-none opacity-0">{errorExec.error.line} |</span>
                    {' '.repeat(Math.max(0, errorExec.error.col - 1))}^
                  </div>
                </pre>
                <p className="text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Hint: </span>
                  {errorExec.error.hint}
                </p>
              </div>
            )}
            <div className="text-xs text-slate-500">
              Included in both the browser runtime and standalone <code className="font-mono text-slate-800">kovrent</code> CLI.
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="max-w-6xl mx-auto px-6 py-10 mt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
        <div>
          <span className="font-semibold text-slate-900">Kovrent</span> v{config.version} · {config.license} License
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" onClick={() => onOpenPlayground()} className="hover:text-slate-900">
            Playground
          </button>
          <button type="button" onClick={() => onNavigate('docs')} className="hover:text-slate-900">
            Docs
          </button>
          <button type="button" onClick={() => onNavigate('install')} className="hover:text-slate-900">
            Install &amp; CLI
          </button>
        </div>
      </footer>
    </div>
  );
}

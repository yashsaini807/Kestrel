import { useMemo, useState } from 'react';
import { Play, Download, ArrowRight, Terminal, Copy, Check } from 'lucide-react';
import { execute } from '../lang/engine';
import type { LanguageConfig } from '../lang/types';
import { HighlightedCodeBlock } from './CodeEditor';

interface OverviewViewProps {
  config: LanguageConfig;
  onOpenPlayground: (title?: string, code?: string) => void;
  onDownloadCli: () => void;
  onNavigate: (view: 'docs' | 'install' | 'launch') => void;
}

const HERO_SNIPPET = `// Kestrel: clear syntax, real pipelines, compiles to JS
let numbers: list = [1, 2, 3, 4, 5, 6, 7, 8]

fn evens(xs) => filter(xs, fn(n) => n % 2 == 0)
fn squares(xs) => map(xs, fn(n) => n * n)

let total: int = numbers |> evens |> squares |> sum
print("Squared evens total: {total}")
print("Average: {total / 4}")`;

type CompareTopic = 'pipeline' | 'classes' | 'functions';

const COMPARISONS: Record<
  CompareTopic,
  {
    label: string;
    kestrel: string;
    python: string;
    java: string;
  }
> = {
  pipeline: {
    label: 'Data Pipeline',
    kestrel: `fn evens(xs) => filter(xs, fn(n) => n % 2 == 0)
fn squares(xs) => map(xs, fn(n) => n * n)

let total = [1, 2, 3, 4, 5, 6]
  |> evens
  |> squares
  |> sum

print("Total: {total}")`,
    python: `nums = [1, 2, 3, 4, 5, 6]
total = sum(
    n * n for n in nums if n % 2 == 0
)
print(f"Total: {total}")`,
    java: `var nums = List.of(1, 2, 3, 4, 5, 6);
int total = nums.stream()
    .filter(n -> n % 2 == 0)
    .mapToInt(n -> n * n)
    .sum();
System.out.println("Total: " + total);`,
  },
  classes: {
    label: 'Classes',
    kestrel: `class Counter {
  fn init(start: int) {
    this.count = start
  }
  fn inc() => this.count += 1
  fn label() => "Count: {this.count}"
}

let c = Counter(10)
c.inc()
print(c.label())`,
    python: `class Counter:
    def __init__(self, start: int):
        self.count = start

    def inc(self):
        self.count += 1

    def label(self):
        return f"Count: {self.count}"

c = Counter(10)
c.inc()
print(c.label())`,
    java: `class Counter {
    private int count;
    Counter(int start) {
        this.count = start;
    }
    void inc() { this.count++; }
    String label() {
        return "Count: " + this.count;
    }
}

var c = new Counter(10);
c.inc();
System.out.println(c.label());`,
  },
  functions: {
    label: 'Functions',
    kestrel: `fn greet(name: str) -> str {
  return "Hello, {name}!"
}

fn fib(n: int) -> int {
  if n <= 1 { return n }
  return fib(n - 1) + fib(n - 2)
}

print(greet("World"), "fib(8) =", fib(8))`,
    python: `def greet(name: str) -> str:
    return f"Hello, {name}!"

def fib(n: int) -> int:
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

print(greet("World"), "fib(8) =", fib(8))`,
    java: `static String greet(String name) {
    return "Hello, " + name + "!";
}

static int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}

System.out.println(greet("World") + " fib(8) = " + fib(8));`,
  },
};

const PILLARS = [
  {
    num: '01.',
    title: 'Readable syntax with data pipelines',
    body: 'Write top-to-bottom transformations with the |> pipe operator and inline fn(x) => expr arrow functions instead of deeply nested calls.',
  },
  {
    num: '02.',
    title: 'Optional static types',
    body: 'Prototype quickly with dynamic variables, then add : int, : str, : list, or -> returnType annotations as your scripts grow into applications.',
  },
  {
    num: '03.',
    title: 'Friendly, line-exact compiler errors',
    body: 'Every lex, parse, or runtime error shows the exact source line, a caret pointing at the mistake, and a plain-English hint to fix it.',
  },
  {
    num: '04.',
    title: 'Zero-dependency CLI and JavaScript output',
    body: 'Run .kst files directly with Node.js 18+, drop into an interactive kestrel> shell, or compile straight to clean ES2022 JavaScript.',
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
  const [compareTopic, setCompareTopic] = useState<CompareTopic>('pipeline');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const heroExec = useMemo(() => execute(HERO_SNIPPET, config).result, [config]);
  const errorExec = useMemo(() => execute(ERROR_EXAMPLE, config).result, [config]);
  const activeComp = COMPARISONS[compareTopic];

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText('node ./bin/kestrel.mjs examples/hello.kst');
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
                Kestrel {config.version} · MIT License · .kst files
              </div>
              <h1 className="text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-slate-900">
                A readable coding language that compiles to JavaScript.
              </h1>
              <p className="text-[16px] leading-relaxed text-slate-600 max-w-xl">
                Kestrel blends Python-style clarity, inline arrow functions, data pipelines,
                and optional static types with a standalone zero-dependency CLI that runs
                anywhere Node.js is installed.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenPlayground('pipeline', HERO_SNIPPET)}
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
                node ./bin/kestrel.mjs examples/hello.kst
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
                <span>pipeline.kst</span>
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
              How Kestrel compares
            </h2>
            <p className="text-sm text-slate-600">
              The same real programs side by side against Python and Java.
            </p>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 self-start sm:self-auto">
            {(['pipeline', 'classes', 'functions'] as CompareTopic[]).map((topic) => (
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
              <span className="text-xs font-semibold text-blue-900">Kestrel</span>
              <span className="font-mono text-[11px] text-blue-700">.kst</span>
            </div>
            <HighlightedCodeBlock
              code={activeComp.kestrel}
              config={config}
              className="!rounded-none !text-[12px] !leading-[1.6] !p-4 flex-1"
            />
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

          <div className="flex flex-col rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50">
              <span className="text-xs font-semibold text-slate-800">Java</span>
              <span className="font-mono text-[11px] text-slate-500">.java</span>
            </div>
            <pre className="bg-slate-900 text-slate-200 font-mono text-[12px] leading-[1.6] p-4 overflow-x-auto flex-1">
              {activeComp.java}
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
              Included in both the browser runtime and standalone <code className="font-mono text-slate-800">kestrel</code> CLI.
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="max-w-6xl mx-auto px-6 py-10 mt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
        <div>
          <span className="font-semibold text-slate-900">Kestrel</span> v{config.version} · {config.license} License
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" onClick={() => onOpenPlayground()} className="hover:text-slate-900">
            Playground
          </button>
          <button type="button" onClick={() => onNavigate('docs')} className="hover:text-slate-900">
            Docs
          </button>
          <button type="button" onClick={() => onNavigate('install')} className="hover:text-slate-900">
            Install &amp; Publish
          </button>
          <button type="button" onClick={() => onNavigate('launch')} className="hover:text-slate-900">
            Launch Plan
          </button>
        </div>
      </footer>
    </div>
  );
}

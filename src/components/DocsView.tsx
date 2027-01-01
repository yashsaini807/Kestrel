import { useMemo, useState } from 'react';
import { Download, Play, Search } from 'lucide-react';
import {
  KEYWORD_META,
  buildBackendApiExample,
  buildClassExample,
  buildErrorsAndTypesExample,
  buildFibonacciExample,
  buildFizzBuzzExample,
  buildHelloExample,
  buildModernV35Example,
  buildModulesDemoExample,
  buildPipelineExample,
  buildWebServerExample,
  sanitizeCli,
  sanitizeExtension,
} from '../lang/presets';
import { STDLIB_ENTRIES } from '../lang/stdlib';
import { buildLanguageSpec } from '../lang/exporter';
import type { LanguageConfig, StdlibEntry } from '../lang/types';
import { downloadTextFile } from '../utils/storage';
import { HighlightedCodeBlock } from './CodeEditor';

interface DocsViewProps {
  config: LanguageConfig;
  onTryCode: (title: string, code: string) => void;
}

const CATEGORIES: ('All' | StdlibEntry['category'])[] = ['All', 'Core', 'Math', 'Strings', 'Collections', 'Data', 'AI & Stats', 'System'];

export function DocsView({ config, onTryCode }: DocsViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | StdlibEntry['category']>('All');

  const k = config.keywords;
  const ext = sanitizeExtension(config.extension);
  const cli = sanitizeCli(config.cliCommand);

  const filteredStdlib = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STDLIB_ENTRIES.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.signature.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const sections = [
    { id: 'quick-start', title: 'Quick Start' },
    { id: 'keywords', title: 'Keywords' },
    { id: 'modern-v35', title: 'Defaults, Destructuring & Defer' },
    { id: 'backend-api', title: 'Router, Middleware & Validate' },
    { id: 'functions', title: 'Functions & Recursion' },
    { id: 'control-flow', title: 'Loops & Conditionals' },
    { id: 'classes', title: 'Classes & Objects' },
    { id: 'pipelines', title: 'Data Pipelines' },
    { id: 'errors-types', title: 'Errors & Types' },
    { id: 'modules-web', title: 'Modules & Web Server' },
    { id: 'stdlib', title: 'Standard Library' },
  ];

  const handleDownloadSpec = () => {
    downloadTextFile(`${cli}-language-spec.md`, buildLanguageSpec(config), 'text/markdown;charset=utf-8');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row bg-slate-50 overflow-y-auto lg:overflow-hidden">
      {/* Table of contents sidebar */}
      <aside className="w-full lg:w-[232px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white p-5 lg:overflow-y-auto foundry-scroll">
        <div className="text-xs font-semibold text-slate-900 mb-3">{config.name} Reference</div>
        <nav aria-label="Documentation sections" className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 whitespace-nowrap shrink-0 transition-colors"
            >
              {s.title}
            </a>
          ))}
        </nav>
        <div className="hidden lg:block mt-6 pt-5 border-t border-slate-100 space-y-2 text-xs text-slate-500">
          <div>Version {config.version}</div>
          <div>Extension .{ext}</div>
          <div>License {config.license}</div>
        </div>
      </aside>

      {/* Main documentation prose */}
      <main className="flex-1 min-w-0 lg:overflow-y-auto foundry-scroll">
        <div className="max-w-4xl mx-auto px-6 py-8 space-y-12">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="space-y-1.5">
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                {config.name} Documentation
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl">
                {config.tagline} Click Run or Try in Playground on any snippet to experiment live.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSpec}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download Spec (.md)
            </button>
          </header>

          {/* Quick Start */}
          <section id="quick-start" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Quick Start</h2>
              <button
                type="button"
                onClick={() => onTryCode('hello', buildHelloExample(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Save any {config.name} program with the <code className="font-mono text-slate-900">.{ext}</code> extension and execute it using the standalone <code className="font-mono text-slate-900">{cli}</code> CLI exported from the Install tab.
            </p>
            <HighlightedCodeBlock code={buildHelloExample(config)} config={config} />
          </section>

          {/* Keywords */}
          <section id="keywords" className="space-y-4 scroll-mt-6">
            <h2 className="text-xl font-semibold text-slate-900">Keywords</h2>
            <p className="text-sm text-slate-600">
              All reserved keywords configured for {config.name} v{config.version}.
            </p>
            <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <th className="py-2.5 px-4 font-medium">Keyword</th>
                    <th className="py-2.5 px-4 font-medium">Group</th>
                    <th className="py-2.5 px-4 font-medium">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {KEYWORD_META.map((meta) => (
                    <tr key={meta.key} className="hover:bg-slate-50/70">
                      <td className="py-2 px-4 font-mono text-xs font-semibold text-blue-700">
                        {k[meta.key]}
                      </td>
                      <td className="py-2 px-4 text-xs text-slate-500">{meta.group}</td>
                      <td className="py-2 px-4 text-xs text-slate-700">{meta.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* v3.5 Defaults, Destructuring & Defer */}
          <section id="modern-v35" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Defaults, Destructuring &amp; Defer</h2>
              <button
                type="button"
                onClick={() => onTryCode('modern_v35', buildModernV35Example(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Use default parameters (<code className="font-mono text-slate-900">port = 5432</code>), list/map destructuring (<code className="font-mono text-slate-900">{k.let} [a, _] = xs</code>, <code className="font-mono text-slate-900">{k.let} {'{'} ok, errors {'}'} = res</code>, <code className="font-mono text-slate-900">{k.for} [k, v] {k.in} entries(m)</code>), and Go-style <code className="font-mono text-slate-900">defer</code> cleanup executed LIFO on scope exit.
            </p>
            <HighlightedCodeBlock code={buildModernV35Example(config)} config={config} />
          </section>

          {/* Backend API, Middleware & Validation */}
          <section id="backend-api" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Router, Middleware &amp; Validation</h2>
              <button
                type="button"
                onClick={() => onTryCode('backend_api', buildBackendApiExample(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Compose request pipelines with <code className="font-mono text-slate-900">use(app, fn(req, next))</code>, organize endpoints under shared prefixes using <code className="font-mono text-slate-900">group(app, &quot;/api/v1&quot;, fn(sub))</code>, and enforce request schemas with <code className="font-mono text-slate-900">validate(body, rules)</code>.
            </p>
            <HighlightedCodeBlock code={buildBackendApiExample(config)} config={config} />
          </section>

          {/* Functions */}
          <section id="functions" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Functions &amp; Recursion</h2>
              <button
                type="button"
                onClick={() => onTryCode('fibonacci', buildFibonacciExample(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Functions are first-class values with full lexical closures and recursion, declared with <code className="font-mono text-slate-900">{k.fn}</code>.
            </p>
            <HighlightedCodeBlock code={buildFibonacciExample(config)} config={config} />
          </section>

          {/* Control Flow */}
          <section id="control-flow" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Loops &amp; Conditionals</h2>
              <button
                type="button"
                onClick={() => onTryCode('fizzbuzz', buildFizzBuzzExample(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <HighlightedCodeBlock code={buildFizzBuzzExample(config)} config={config} />
          </section>

          {/* Classes */}
          <section id="classes" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Classes &amp; Objects</h2>
              <button
                type="button"
                onClick={() => onTryCode('checklist', buildClassExample(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <HighlightedCodeBlock code={buildClassExample(config)} config={config} />
          </section>

          {/* Pipelines */}
          <section id="pipelines" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Data Pipelines</h2>
              <button
                type="button"
                onClick={() => onTryCode('pipeline', buildPipelineExample(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <HighlightedCodeBlock code={buildPipelineExample(config)} config={config} />
          </section>

          {/* Errors & Types */}
          <section id="errors-types" className="space-y-4 scroll-mt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-900">Errors, Types &amp; JSON</h2>
              <button
                type="button"
                onClick={() => onTryCode('errors_and_types', buildErrorsAndTypesExample(config))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <Play className="h-3 w-3 fill-current" />
                Try in Playground
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Type annotations (<code className="font-mono text-slate-900">: int</code>, <code className="font-mono text-slate-900">: str</code>, <code className="font-mono text-slate-900">: list</code>, <code className="font-mono text-slate-900">-&gt; returnType</code>) are checked at runtime, and <code className="font-mono text-slate-900">{k.try}</code> / <code className="font-mono text-slate-900">{k.catch}</code> / <code className="font-mono text-slate-900">{k.finally}</code> handles thrown or runtime errors cleanly.
            </p>
            <HighlightedCodeBlock code={buildErrorsAndTypesExample(config)} config={config} />
          </section>

          {/* Modules & Web Server */}
          <section id="modules-web" className="space-y-4 scroll-mt-6">
            <h2 className="text-xl font-semibold text-slate-900">Modules &amp; Web Server (CLI)</h2>
            <p className="text-sm text-slate-600">
              Split programs across files with <code className="font-mono text-slate-900">{k.import} "./math_utils.{ext}"</code>, read/write disk files with <code className="font-mono text-slate-900">read_file</code> and <code className="font-mono text-slate-900">write_file</code>, or launch a real HTTP server using <code className="font-mono text-slate-900">serve(port, handler)</code> in the standalone Node.js CLI.
            </p>
            <HighlightedCodeBlock code={buildModulesDemoExample(config)} config={config} />
            <HighlightedCodeBlock code={buildWebServerExample(config)} config={config} />
          </section>

          {/* Standard Library */}
          <section id="stdlib" className="space-y-4 scroll-mt-6 pb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Standard Library</h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {filteredStdlib.length} of {STDLIB_ENTRIES.length} built-in functions
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        category === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search built-ins..."
                    aria-label="Search standard library"
                    className="rounded-md border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-600 w-44"
                  />
                </div>
              </div>
            </div>

            {filteredStdlib.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
                <p className="text-sm text-slate-600">No standard library functions match "{query}".</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('All');
                  }}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                      <th className="py-2.5 px-4 font-medium">Signature</th>
                      <th className="py-2.5 px-4 font-medium">Category</th>
                      <th className="py-2.5 px-4 font-medium">Description</th>
                      <th className="py-2.5 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStdlib.map((entry) => {
                      const callExpr =
                        entry.name === 'print'
                          ? `${k.print}(${entry.exampleArgs})`
                          : `${k.print}(${entry.name}(${entry.exampleArgs}))`;
                      return (
                        <tr key={entry.name} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                            {entry.signature}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                            {entry.category}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-slate-700">
                            {entry.description}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onTryCode(`try_${entry.name}`, callExpr)}
                              className="text-xs font-medium text-blue-700 hover:underline"
                            >
                              Run
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

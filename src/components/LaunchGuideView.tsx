import { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { buildLaunchDrafts } from '../lang/exporter';
import type { LanguageConfig, PositioningState } from '../lang/types';

interface LaunchGuideViewProps {
  config: LanguageConfig;
  positioning: PositioningState;
  onUpdatePositioning: (next: PositioningState) => void;
  roadmapChecks: Record<string, boolean>;
  onToggleRoadmap: (id: string) => void;
}

const NICHES = [
  {
    name: 'Developer Automation',
    audience: 'Builders who want Python-level clarity with zero-setup JavaScript tooling',
    differentiator: 'Single-file CLI, readable JS output, and friendly line-exact error hints.',
  },
  {
    name: 'Teaching Beginners',
    audience: 'Students and educators learning programming fundamentals',
    differentiator: 'Approachable keywords, zero build steps, and plain-English compiler hints.',
  },
  {
    name: 'Web & CLI Scripting',
    audience: 'Full-stack engineers replacing brittle shell scripts',
    differentiator: 'Clean syntax with built-in collections, pipelines, and instant Node.js execution.',
  },
  {
    name: 'Game & Tooling DSLs',
    audience: 'Indie developers embedding custom scripting inside apps and games',
    differentiator: 'Small zero-dependency runtime with customizable syntax and clean AST.',
  },
];

const ADOPTION_LESSONS = [
  {
    lang: 'Python',
    hook: 'Readable syntax + huge standard library',
    takeaway: 'Optimize the first 10 lines a newcomer reads. Clear code beats clever syntax.',
  },
  {
    lang: 'Java',
    hook: 'Write once, run everywhere + enterprise stability',
    takeaway: 'Ship one dependable runtime target that runs anywhere without fragile setup.',
  },
  {
    lang: 'Rust',
    hook: 'Helpful compiler errors + Cargo package tool',
    takeaway: 'Invest in error messages that teach users how to fix the problem on line 1.',
  },
  {
    lang: 'TypeScript',
    hook: 'Gradual adoption + full JS ecosystem access',
    takeaway: 'Compiling to JavaScript lets developers adopt your language inside real projects today.',
  },
];

const ROADMAP = [
  { id: 'r1', phase: 'Week 1–2', task: 'Lock v0.1 syntax rules and write 10 real example programs' },
  { id: 'r2', phase: 'Week 3–4', task: 'Publish the CLI package to npm and verify install on a clean machine' },
  { id: 'r3', phase: 'Week 5–6', task: 'Ship a hosted playground link and concise getting-started tutorial' },
  { id: 'r4', phase: 'Week 7–8', task: 'Share on Show HN and r/ProgrammingLanguages with real benchmarks and examples' },
  { id: 'r5', phase: 'Week 9–10', task: 'Collect top 5 friction points from early users and fix error messages first' },
  { id: 'r6', phase: 'Week 11–12', task: 'Build a VS Code syntax highlighting extension and tag v0.2' },
];

type DraftKey = 'showHn' | 'reddit' | 'social' | 'releaseNotes';

export function LaunchGuideView({
  config,
  positioning,
  onUpdatePositioning,
  roadmapChecks,
  onToggleRoadmap,
}: LaunchGuideViewProps) {
  const [activeDraft, setActiveDraft] = useState<DraftKey>('showHn');
  const [copiedDraft, setCopiedDraft] = useState(false);

  const drafts = useMemo(() => buildLaunchDrafts(config, positioning), [config, positioning]);
  const completedRoadmap = ROADMAP.filter((r) => roadmapChecks[r.id]).length;

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(drafts[activeDraft]);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex-1 overflow-y-auto foundry-scroll bg-slate-50">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-10 pb-12">
        <header className="space-y-1.5 pb-6 border-b border-slate-200">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Grow &amp; Popularize {config.name}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Popular languages win on clarity, sharp positioning, great error messages, and low-friction onboarding.
            Use this workbench to sharpen your pitch and generate ready-to-post launch drafts.
          </p>
        </header>

        {/* Positioning Builder */}
        <section aria-labelledby="pos-heading" className="space-y-4">
          <h2 id="pos-heading" className="text-lg font-semibold text-slate-900">
            01. Positioning &amp; Target Audience
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {NICHES.map((niche) => {
              const active = positioning.niche === niche.name;
              return (
                <button
                  key={niche.name}
                  type="button"
                  onClick={() =>
                    onUpdatePositioning({
                      ...positioning,
                      niche: niche.name,
                      audience: niche.audience,
                      differentiator: niche.differentiator,
                    })
                  }
                  className={`text-left rounded-lg border p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active ? 'border-blue-700 bg-blue-50/40' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 mb-1">{niche.name}</div>
                  <div className="text-[11px] text-slate-600 leading-relaxed">{niche.audience}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label htmlFor="pos-pitch" className="block text-xs font-medium text-slate-700 mb-1">
                One-sentence pitch
              </label>
              <input
                id="pos-pitch"
                type="text"
                value={positioning.pitch}
                onChange={(e) => onUpdatePositioning({ ...positioning, pitch: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="pos-audience" className="block text-xs font-medium text-slate-700 mb-1">
                Primary audience
              </label>
              <input
                id="pos-audience"
                type="text"
                value={positioning.audience}
                onChange={(e) => onUpdatePositioning({ ...positioning, audience: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="pos-diff" className="block text-xs font-medium text-slate-700 mb-1">
                What makes {config.name} stand out?
              </label>
              <textarea
                id="pos-diff"
                rows={2}
                value={positioning.differentiator}
                onChange={(e) => onUpdatePositioning({ ...positioning, differentiator: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 resize-none"
              />
            </div>
          </div>
        </section>

        {/* Launch Kit Generator */}
        <section aria-labelledby="drafts-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 id="drafts-heading" className="text-lg font-semibold text-slate-900">
              02. Launch Announcement Drafts
            </h2>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 overflow-x-auto">
              {([
                ['showHn', 'Show HN'],
                ['reddit', 'Reddit'],
                ['social', 'Social Post'],
                ['releaseNotes', 'Release Notes'],
              ] as [DraftKey, string][]).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveDraft(key)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeDraft === key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
              <span className="text-xs text-slate-600">
                Tailored dynamically from {config.name}&apos;s live syntax and positioning
              </span>
              <button
                type="button"
                onClick={handleCopyDraft}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {copiedDraft ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedDraft ? 'Copied' : 'Copy Draft'}
              </button>
            </div>
            <pre className="p-5 font-mono text-[12.5px] leading-[1.65] text-slate-800 whitespace-pre-wrap break-words">
              {drafts[activeDraft]}
            </pre>
          </div>
        </section>

        {/* Lessons + 90-day Roadmap */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section aria-labelledby="lessons-heading" className="lg:col-span-6 space-y-4">
            <h2 id="lessons-heading" className="text-lg font-semibold text-slate-900 pb-2 border-b border-slate-200">
              03. Why Popular Languages Spread
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <th className="py-2.5 px-4 font-medium">Language</th>
                    <th className="py-2.5 px-4 font-medium">Key Hook</th>
                    <th className="py-2.5 px-4 font-medium">Takeaway</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ADOPTION_LESSONS.map((row) => (
                    <tr key={row.lang}>
                      <td className="py-3 px-4 font-semibold text-xs text-slate-900 whitespace-nowrap align-top">
                        {row.lang}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 align-top">{row.hook}</td>
                      <td className="py-3 px-4 text-xs text-slate-500 align-top">{row.takeaway}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="roadmap-heading" className="lg:col-span-6 space-y-4">
            <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-slate-200">
              <h2 id="roadmap-heading" className="text-lg font-semibold text-slate-900">
                04. 90-Day Adoption Plan
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {completedRoadmap} of {ROADMAP.length} done
              </span>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
              {ROADMAP.map((item) => {
                const done = Boolean(roadmapChecks[item.id]);
                return (
                  <label
                    key={item.id}
                    className="flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50/70 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => onToggleRoadmap(item.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-blue-700 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm ${done ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                        {item.task}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{item.phase}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

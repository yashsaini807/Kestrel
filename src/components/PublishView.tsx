import { useMemo, useState } from 'react';
import { Download, Copy, Check, FileText, Share2, Terminal } from 'lucide-react';
import { buildPackageFiles, createZipBytes } from '../lang/exporter';
import { sanitizeCli, sanitizeExtension } from '../lang/presets';
import type { LanguageConfig, PositioningState } from '../lang/types';
import { downloadBinaryFile, downloadTextFile } from '../utils/storage';

interface PublishViewProps {
  config: LanguageConfig;
  positioning: PositioningState;
  checklist: Record<string, boolean>;
  onToggleCheck: (id: string) => void;
  onCopyShareLink: () => Promise<string>;
}

const PUBLISH_STEPS = [
  {
    id: 'name',
    title: 'Confirm a memorable, unique package name',
    detail: 'Check npmjs.com and GitHub so your CLI command and repository share the same name.',
  },
  {
    id: 'export',
    title: 'Download the runnable package archive (.zip)',
    detail: 'Unzip locally and you already have package.json, a working zero-dependency CLI, docs, and examples.',
  },
  {
    id: 'smoke',
    title: 'Run the local smoke test in your terminal',
    detail: 'Verify the standalone binary executes cleanly on Node.js 18 or newer.',
  },
  {
    id: 'git',
    title: 'Push the project to a public GitHub repository',
    detail: 'Add a clear README and enable Issues so early users can report bugs and request features.',
  },
  {
    id: 'npm',
    title: 'Publish your package to npm',
    detail: 'Run npm login once, then npm publish --access public so anyone can install it globally.',
  },
  {
    id: 'share',
    title: 'Post a live playground link with your announcement',
    detail: 'Let people test your language in one click before asking them to install anything.',
  },
];

export function PublishView({
  config,
  positioning,
  checklist,
  onToggleCheck,
  onCopyShareLink,
}: PublishViewProps) {
  const files = useMemo(() => buildPackageFiles(config, positioning), [config, positioning]);
  const [selectedPath, setSelectedPath] = useState(files[0].path);
  const [copiedFile, setCopiedFile] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const doneCount = PUBLISH_STEPS.filter((s) => checklist[s.id]).length;

  const handleDownloadZip = () => {
    const bytes = createZipBytes(files);
    downloadBinaryFile(`${cli}-${config.version}.zip`, bytes, 'application/zip');
    if (!checklist.export) onToggleCheck('export');
  };

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedFile(true);
      setTimeout(() => setCopiedFile(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    const url = await onCopyShareLink();
    setShareUrl(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 1800);
  };

  return (
    <div className="flex-1 overflow-y-auto foundry-scroll bg-slate-50">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Publish {config.name}
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Export a complete, zero-dependency Node.js package ready for GitHub and npm. Anyone can run{' '}
              <code className="font-mono text-slate-900">{cli} hello.{ext}</code> immediately after unzipping.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors whitespace-nowrap"
            >
              {shareCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              {shareCopied ? 'Link Copied' : 'Copy Share Link'}
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 hover:bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Download {cli}-{config.version}.zip
            </button>
          </div>
        </header>

        {shareUrl && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-800 min-w-0">
              <span className="font-semibold text-blue-900">Shareable Playground URL ready: </span>
              <span className="font-mono text-slate-600 truncate block sm:inline">{shareUrl.slice(0, 96)}...</span>
            </div>
            <span className="text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
              Includes full language config
            </span>
          </div>
        )}

        {/* Package File Explorer */}
        <section aria-labelledby="bundle-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="bundle-heading" className="text-lg font-semibold text-slate-900">
              Generated Package Contents
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {files.length} files · Zero external dependencies
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg border border-slate-200 bg-white overflow-hidden">
            {/* File list */}
            <nav
              aria-label="Package files"
              className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 p-2 space-y-0.5"
            >
              {files.map((file) => {
                const active = file.path === activeFile.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full flex items-center gap-2 rounded-md px-3 py-2 text-left font-mono text-xs transition-colors ${
                      active
                        ? 'bg-white text-blue-700 font-semibold border border-slate-200'
                        : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <FileText className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                    <span className="truncate">{file.path}</span>
                  </button>
                );
              })}
            </nav>

            {/* File viewer */}
            <div className="lg:col-span-9 flex flex-col min-w-0">
              <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 bg-white">
                <div className="flex items-center gap-2 font-mono text-xs text-slate-900 min-w-0">
                  <span className="truncate font-semibold">{activeFile.path}</span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="text-slate-500 tabular-nums shrink-0">
                    {activeFile.content.split('\n').length} lines
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyFile}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {copiedFile ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedFile ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile(activeFile.path.split('/').pop() || activeFile.path, activeFile.content)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>
              <pre className="p-4 bg-slate-900 text-slate-100 font-mono text-[12px] leading-[1.6] overflow-auto max-h-[440px] foundry-scroll-dark">
                {activeFile.content}
              </pre>
            </div>
          </div>
        </section>

        {/* Publish Commands + Interactive Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-8">
          <section aria-labelledby="checklist-heading" className="lg:col-span-7 space-y-4">
            <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-slate-200">
              <h2 id="checklist-heading" className="text-lg font-semibold text-slate-900">
                Release Checklist
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {doneCount} of {PUBLISH_STEPS.length} complete
              </span>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
              {PUBLISH_STEPS.map((step) => {
                const checked = Boolean(checklist[step.id]);
                return (
                  <label
                    key={step.id}
                    className="flex items-start gap-3 px-4 py-3.5 cursor-pointer hover:bg-slate-50/70 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleCheck(step.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-blue-700 shrink-0"
                    />
                    <div className="space-y-0.5">
                      <div className={`text-sm font-medium ${checked ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                        {step.title}
                      </div>
                      <div className="text-xs text-slate-500 leading-relaxed">{step.detail}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="commands-heading" className="lg:col-span-5 space-y-4">
            <h2 id="commands-heading" className="text-lg font-semibold text-slate-900 pb-2 border-b border-slate-200">
              Terminal Commands
            </h2>
            <div className="rounded-lg bg-slate-900 text-slate-100 p-4 space-y-4 font-mono text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-400 font-sans text-[11px] font-medium">
                  <Terminal className="h-3.5 w-3.5" />
                  1. Verify, check, compile, and run the server
                </div>
                <pre className="text-sky-300 overflow-x-auto leading-relaxed">
{`unzip ${cli}-${config.version}.zip -d ${cli}
cd ${cli}
npm test
node ./bin/${cli}.mjs --check examples/tic_tac_toe.${ext}
node ./bin/${cli}.mjs --compile examples/hello.${ext}
node ./bin/${cli}.mjs examples/server.${ext}`}
                </pre>
              </div>
              <div className="space-y-1 pt-3 border-t border-slate-800">
                <div className="text-slate-400 font-sans text-[11px] font-medium">
                  2. Push to GitHub and tag release
                </div>
                <pre className="text-sky-300 overflow-x-auto leading-relaxed">
{`git init && git add .
git commit -m "Release ${config.name} v${config.version}"
git tag v${config.version}
git push -u origin main --tags`}
                </pre>
              </div>
              <div className="space-y-1 pt-3 border-t border-slate-800">
                <div className="text-slate-400 font-sans text-[11px] font-medium">
                  3. Link locally and publish to npm
                </div>
                <pre className="text-emerald-300 overflow-x-auto leading-relaxed">
{`npm link
${cli} --version
npm login
npm publish --dry-run
npm publish --access public`}
                </pre>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

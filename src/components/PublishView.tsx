import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Download, Copy, Check, FileText, Share2, Terminal, Package, Upload, X, ExternalLink } from 'lucide-react';
import { buildPackageFiles, buildVsCodeVsixBytes, createVsixBytes, createZipBytes, type ZipInputFile } from '../lang/exporter';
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
  const [vsixFiles, setVsixFiles] = useState<ZipInputFile[]>([]);
  const [vsixName, setVsixName] = useState('');
  const [vsixPublisher, setVsixPublisher] = useState('');
  const [vsixVersion, setVsixVersion] = useState('1.0.0');
  const [vsixNotice, setVsixNotice] = useState<string | null>(null);
  const [marketplacePublisher, setMarketplacePublisher] = useState(
    (config.author || '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40)
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];
  const cli = sanitizeCli(config.cliCommand);
  const ext = sanitizeExtension(config.extension);
  const doneCount = PUBLISH_STEPS.filter((s) => checklist[s.id]).length;
  const effectivePublisher =
    marketplacePublisher
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || cli;

  const handleDownloadZip = () => {
    const bytes = createZipBytes(files);
    downloadBinaryFile(`${cli}-${config.version}.zip`, bytes, 'application/zip');
    if (!checklist.export) onToggleCheck('export');
  };

  const handleDownloadVsix = () => {
    const bytes = buildVsCodeVsixBytes(config, effectivePublisher);
    downloadBinaryFile(`${cli}-vscode-${config.version}.vsix`, bytes, 'application/vsix');
  };

  const handlePickVsixFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    const loaded: ZipInputFile[] = [];
    for (const f of Array.from(list)) {
      const buf = new Uint8Array(await f.arrayBuffer());
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      loaded.push({ path: rel, content: buf });
    }
    setVsixFiles((prev) => {
      const map = new Map<string, ZipInputFile>();
      for (const item of prev) map.set(item.path, item);
      for (const item of loaded) map.set(item.path, item);
      return Array.from(map.values());
    });
    setVsixNotice(null);
    e.target.value = '';
  };

  const handleBuildCustomVsix = () => {
    if (vsixFiles.length === 0) return;
    const nameSlug =
      vsixName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'custom-extension';
    const pubSlug =
      vsixPublisher
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'local-dev';
    const ver = vsixVersion.trim() || '1.0.0';
    const bytes = createVsixBytes(vsixFiles, {
      id: vsixName.trim() ? nameSlug : undefined,
      publisher: vsixPublisher.trim() ? pubSlug : undefined,
      version: ver,
      displayName: vsixName.trim() || undefined,
    });
    const outFile = `${nameSlug}-${ver}.vsix`;
    downloadBinaryFile(outFile, bytes, 'application/vsix');
    setVsixNotice(`Packaged ${vsixFiles.length} file(s) into ${outFile}`);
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
              onClick={handleDownloadVsix}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap"
            >
              <Package className="h-3.5 w-3.5 text-blue-700" />
              Download .vsix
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

        {/* Publish to VS Code Marketplace */}
        <section aria-labelledby="marketplace-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 id="marketplace-heading" className="text-lg font-semibold text-slate-900">
                Publish to VS Code Marketplace
              </h2>
              <p className="text-xs text-slate-500">
                Packages a Marketplace-ready <code className="font-mono text-slate-700">.vsix</code> with a 128×128 PNG icon, <code className="font-mono text-slate-700">LICENSE</code>, <code className="font-mono text-slate-700">CHANGELOG.md</code>, TextMate grammar, and bundled <code className="font-mono text-slate-700">{cli} lsp</code> server.
              </p>
            </div>
            <a
              href="https://marketplace.visualstudio.com/manage"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5 text-blue-700" />
              Open Marketplace Portal
            </a>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <label className="space-y-1 flex-1 max-w-sm">
                <span className="text-xs font-medium text-slate-700">
                  VS Code Marketplace Publisher ID
                </span>
                <input
                  type="text"
                  value={marketplacePublisher}
                  onChange={(e) => setMarketplacePublisher(e.target.value)}
                  placeholder={cli}
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </label>
              <button
                type="button"
                onClick={handleDownloadVsix}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 hover:bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <Package className="h-3.5 w-3.5" />
                Download {cli}-vscode-{config.version}.vsix
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600">
              <div className="rounded-md bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                <div className="font-semibold text-slate-900">1. Create a publisher</div>
                <p>Sign in at <code className="font-mono text-slate-800">marketplace.visualstudio.com/manage</code> and copy your unique Publisher ID into the field above.</p>
              </div>
              <div className="rounded-md bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                <div className="font-semibold text-slate-900">2. Upload directly (easiest)</div>
                <p>Click <strong>New extension → Visual Studio Code</strong> and drag-and-drop <code className="font-mono text-slate-800">{cli}-vscode-{config.version}.vsix</code>.</p>
              </div>
              <div className="rounded-md bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                <div className="font-semibold text-slate-900">3. Or publish via CLI</div>
                <p>Run <code className="font-mono text-slate-800">npx @vscode/vsce publish --packagePath {cli}-vscode-{config.version}.vsix</code> with an Azure DevOps PAT.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Code Files to .vsix Converter */}
        <section aria-labelledby="vsix-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 id="vsix-heading" className="text-lg font-semibold text-slate-900">
                Convert Code Files to .vsix
              </h2>
              <p className="text-xs text-slate-500">
                Select any code files (or an extension folder with <code className="font-mono text-slate-700">package.json</code>) to package them into an installable VS Code <code className="font-mono text-slate-700">.vsix</code> archive with <code className="font-mono text-slate-700">[Content_Types].xml</code> and <code className="font-mono text-slate-700">extension.vsixmanifest</code>.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700">Extension ID / Name</span>
                <input
                  type="text"
                  value={vsixName}
                  onChange={(e) => setVsixName(e.target.value)}
                  placeholder="my-extension (or from package.json)"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700">Publisher</span>
                <input
                  type="text"
                  value={vsixPublisher}
                  onChange={(e) => setVsixPublisher(e.target.value)}
                  placeholder="local-dev (or from package.json)"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700">Version</span>
                <input
                  type="text"
                  value={vsixVersion}
                  onChange={(e) => setVsixVersion(e.target.value)}
                  placeholder="1.0.0"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handlePickVsixFiles}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800"
              >
                <Upload className="h-3.5 w-3.5" />
                Add Code Files
              </button>
              <button
                type="button"
                disabled={vsixFiles.length === 0}
                onClick={handleBuildCustomVsix}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 hover:bg-blue-600 disabled:bg-slate-300 disabled:cursor-not-allowed px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                <Package className="h-3.5 w-3.5" />
                Convert & Download .vsix
              </button>
              {vsixFiles.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setVsixFiles([]); setVsixNotice(null); }}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-2 text-xs text-slate-500 hover:text-slate-800"
                >
                  Clear ({vsixFiles.length})
                </button>
              )}
              {vsixNotice && (
                <span className="text-xs font-medium text-emerald-700">{vsixNotice}</span>
              )}
            </div>

            {vsixFiles.length > 0 && (
              <ul className="divide-y divide-slate-100 rounded-md border border-slate-200 bg-slate-50/60 max-h-40 overflow-y-auto">
                {vsixFiles.map((f) => (
                  <li key={f.path} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-mono text-slate-700">
                    <span className="truncate">{f.path}</span>
                    <button
                      type="button"
                      onClick={() => setVsixFiles((prev) => prev.filter((item) => item.path !== f.path))}
                      className="text-slate-400 hover:text-slate-700 shrink-0"
                      aria-label={`Remove ${f.path}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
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
              <div className="space-y-1 pt-3 border-t border-slate-800">
                <div className="text-slate-400 font-sans text-[11px] font-medium">
                  4. Publish extension to VS Code Marketplace
                </div>
                <pre className="text-amber-300 overflow-x-auto leading-relaxed">
{`code --install-extension ${cli}-vscode-${config.version}.vsix
npx @vscode/vsce login ${effectivePublisher}
npx @vscode/vsce publish --packagePath ${cli}-vscode-${config.version}.vsix`}
                </pre>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

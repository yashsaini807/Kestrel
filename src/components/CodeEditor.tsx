import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, UIEvent } from 'react';
import { highlightSource } from '../lang/engine';
import type { HighlightSpan } from '../lang/engine';
import { getCompletions } from '../lang/completions';
import type { CompletionItem } from '../lang/completions';
import type { LanguageConfig } from '../lang/types';

interface CodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  config: LanguageConfig;
  errorLine?: number | null;
  debugLine?: number | null;
  onRun?: () => void;
  ariaLabel?: string;
}

const TOKEN_COLORS: Record<HighlightSpan['kind'], string> = {
  keyword: 'text-sky-300 font-medium',
  type: 'text-cyan-200',
  string: 'text-emerald-300',
  number: 'text-amber-300',
  comment: 'text-slate-500 italic',
  op: 'text-slate-300',
  ident: 'text-slate-100',
  plain: 'text-slate-300',
};

function getPrefixBeforeCursor(text: string, cursor: number): { prefix: string; start: number } | null {
  const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
  const beforeOnLine = text.slice(lineStart, cursor);
  if (beforeOnLine.includes('//') || beforeOnLine.trimStart().startsWith('#')) return null;
  const quoteCount = (beforeOnLine.match(/"/g) || []).length;
  if (quoteCount % 2 === 1) return null;
  const match = beforeOnLine.match(/([a-zA-Z_][a-zA-Z0-9_]*)$/);
  if (!match) return null;
  return { prefix: match[1], start: cursor - match[1].length };
}

export function CodeEditor({
  value,
  onChange,
  config,
  errorLine = null,
  debugLine = null,
  onRun,
  ariaLabel = 'Source code editor',
}: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const debugBandRef = useRef<HTMLDivElement>(null);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestItems, setSuggestItems] = useState<CompletionItem[]>([]);
  const [suggestIndex, setSuggestIndex] = useState(0);
  const [suggestStart, setSuggestStart] = useState(0);

  const spans = useMemo(() => highlightSource(value, config), [value, config]);
  const lineCount = useMemo(() => Math.max(1, value.split('\n').length), [value]);

  const closeSuggestions = () => {
    setSuggestOpen(false);
    setSuggestItems([]);
    setSuggestIndex(0);
  };

  const refreshSuggestions = (text: string, cursor: number, force = false) => {
    const info = getPrefixBeforeCursor(text, cursor);
    if (!info) {
      if (force) {
        const items = getCompletions(text, '', config);
        setSuggestStart(cursor);
        setSuggestItems(items);
        setSuggestIndex(0);
        setSuggestOpen(items.length > 0);
      } else {
        closeSuggestions();
      }
      return;
    }
    if (!force && info.prefix.length < 2) {
      closeSuggestions();
      return;
    }
    const items = getCompletions(text, info.prefix, config).filter(
      (item) => force || item.label !== info.prefix
    );
    if (items.length === 0) {
      closeSuggestions();
      return;
    }
    setSuggestStart(info.start);
    setSuggestItems(items);
    setSuggestIndex(0);
    setSuggestOpen(true);
  };

  const applySuggestion = (item: CompletionItem) => {
    const el = textareaRef.current;
    const cursor = el ? el.selectionStart : value.length;
    const next = value.slice(0, suggestStart) + item.insertText + value.slice(cursor);
    const nextCursor = suggestStart + item.insertText.length;
    onChange(next);
    closeSuggestions();
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.selectionStart = textareaRef.current.selectionEnd = nextCursor;
      }
    });
  };

  const handleScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
    if (debugBandRef.current && debugLine !== null) {
      debugBandRef.current.style.transform = `translateY(${(debugLine - 1) * 22 - scrollTop}px)`;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      closeSuggestions();
      onRun?.();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === ' ') {
      e.preventDefault();
      refreshSuggestions(value, e.currentTarget.selectionStart, true);
      return;
    }
    if (suggestOpen && suggestItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggestIndex((i) => (i + 1) % suggestItems.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggestIndex((i) => (i - 1 + suggestItems.length) % suggestItems.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applySuggestion(suggestItems[suggestIndex]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSuggestions();
        return;
      }
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = value.slice(0, start) + '  ' + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const activeSuggestion = suggestItems[suggestIndex];

  return (
    <div className="relative flex flex-1 min-h-0 bg-slate-900 text-slate-100 overflow-hidden">
      {/* Line number gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-12 shrink-0 select-none overflow-hidden bg-slate-950/60 border-r border-slate-800 py-4 text-right pr-3 text-slate-500 font-mono text-[12px] leading-[22px] tabular-nums"
      >
        {Array.from({ length: lineCount }, (_, idx) => {
          const lineNum = idx + 1;
          const isError = errorLine === lineNum;
          const isDebug = debugLine === lineNum;
          return (
            <div
              key={lineNum}
              className={
                isError
                  ? 'text-rose-400 font-semibold'
                  : isDebug
                  ? 'text-sky-300 font-semibold bg-sky-500/20 pr-1 -mr-1 rounded-l'
                  : ''
              }
            >
              {lineNum}
            </div>
          );
        })}
      </div>

      {/* Synchronized highlight overlay + editable textarea */}
      <div className="relative flex-1 min-w-0 min-h-0">
        {debugLine !== null && (
          <div
            ref={debugBandRef}
            aria-hidden="true"
            style={{ top: '16px', height: '22px', transform: `translateY(${(debugLine - 1) * 22}px)` }}
            className="pointer-events-none absolute left-0 right-0 bg-sky-500/15 border-l-2 border-sky-400 transition-transform duration-100"
          />
        )}
        <pre
          ref={preRef}
          aria-hidden="true"
          className="code-editor-layer foundry-scroll-dark pointer-events-none absolute inset-0 m-0 overflow-auto p-4"
        >
          <code>
            {spans.map((span, idx) => (
              <span key={idx} className={TOKEN_COLORS[span.kind]}>
                {span.text}
              </span>
            ))}
            {'\n'}
          </code>
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            const pos = e.target.selectionStart;
            onChange(next);
            refreshSuggestions(next, pos, false);
          }}
          onBlur={() => setTimeout(closeSuggestions, 120)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          aria-label={ariaLabel}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          className="code-editor-layer foundry-scroll-dark absolute inset-0 h-full w-full resize-none bg-transparent p-4 text-transparent caret-sky-300 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 selection:bg-blue-500/30"
        />

        {/* Autocomplete popover */}
        {suggestOpen && suggestItems.length > 0 && (
          <div
            role="listbox"
            aria-label="Code autocomplete suggestions"
            className="absolute bottom-3 right-3 z-20 w-[min(360px,calc(100%-1.5rem))] rounded-lg border border-slate-700 bg-slate-950/95 shadow-xl overflow-hidden backdrop-blur-xs"
          >
            <div className="max-h-48 overflow-y-auto foundry-scroll-dark divide-y divide-slate-800/70">
              {suggestItems.map((item, idx) => {
                const selected = idx === suggestIndex;
                return (
                  <button
                    key={`${item.kind}-${item.label}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(item);
                    }}
                    className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left text-xs transition-colors ${
                      selected ? 'bg-blue-700/80 text-white' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="font-mono font-medium truncate">{item.label}</span>
                    <span className={`font-mono text-[11px] truncate ${selected ? 'text-blue-100' : 'text-slate-400'}`}>
                      {item.detail}
                    </span>
                  </button>
                );
              })}
            </div>
            {activeSuggestion && (
              <div className="px-3 py-2 border-t border-slate-800 bg-slate-900/90 text-[11px] text-slate-300 flex items-center justify-between gap-2">
                <span className="truncate">{activeSuggestion.documentation}</span>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">Tab ↵</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function HighlightedCodeBlock({
  code,
  config,
  className = '',
}: {
  code: string;
  config: LanguageConfig;
  className?: string;
}) {
  const spans = useMemo(() => highlightSource(code, config), [code, config]);
  return (
    <pre className={`font-mono [font-variant-ligatures:none] text-[13px] leading-[1.6] overflow-x-auto bg-slate-900 text-slate-100 p-4 rounded-lg ${className}`}>
      <code>
        {spans.map((span, idx) => (
          <span key={idx} className={TOKEN_COLORS[span.kind]}>
            {span.text}
          </span>
        ))}
      </code>
    </pre>
  );
}

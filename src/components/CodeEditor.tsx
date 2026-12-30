import { useMemo, useRef } from 'react';
import type { KeyboardEvent, UIEvent } from 'react';
import { highlightSource } from '../lang/engine';
import type { HighlightSpan } from '../lang/engine';
import type { LanguageConfig } from '../lang/types';

interface CodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  config: LanguageConfig;
  errorLine?: number | null;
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

export function CodeEditor({
  value,
  onChange,
  config,
  errorLine = null,
  onRun,
  ariaLabel = 'Source code editor',
}: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const spans = useMemo(() => highlightSource(value, config), [value, config]);
  const lineCount = useMemo(() => Math.max(1, value.split('\n').length), [value]);

  const handleScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun?.();
      return;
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
          return (
            <div
              key={lineNum}
              className={isError ? 'text-rose-400 font-semibold' : ''}
            >
              {lineNum}
            </div>
          );
        })}
      </div>

      {/* Synchronized highlight overlay + editable textarea */}
      <div className="relative flex-1 min-w-0 min-h-0">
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
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          aria-label={ariaLabel}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          className="code-editor-layer foundry-scroll-dark absolute inset-0 h-full w-full resize-none bg-transparent p-4 text-transparent caret-sky-300 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 selection:bg-blue-500/30"
        />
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

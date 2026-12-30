import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { Program } from '../lang/types';

interface AstNodeProps {
  label: string;
  value: unknown;
  depth?: number;
}

function summarizeNode(val: Record<string, unknown>): string {
  if (typeof val.name === 'string') return val.name;
  if (typeof val.op === 'string') return val.op;
  if (typeof val.varName === 'string') return val.varName;
  if (typeof val.prop === 'string') return `.${val.prop}`;
  if (typeof val.value === 'string') return JSON.stringify(val.value);
  if (typeof val.value === 'number' || typeof val.value === 'boolean') return String(val.value);
  return '';
}

function AstNode({ label, value, depth = 0 }: AstNodeProps) {
  const [open, setOpen] = useState(depth < 3);

  if (value === null || value === undefined || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return (
      <div className="flex items-baseline gap-2 py-0.5 font-mono text-[12px]" style={{ paddingLeft: depth * 14 }}>
        <span className="text-slate-500">{label}:</span>
        <span className={typeof value === 'string' ? 'text-emerald-700' : 'text-amber-700'}>
          {value === null ? 'null' : value === undefined ? 'none' : JSON.stringify(value)}
        </span>
      </div>
    );
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return (
        <div className="flex items-baseline gap-2 py-0.5 font-mono text-[12px]" style={{ paddingLeft: depth * 14 }}>
          <span className="text-slate-500">{label}:</span>
          <span className="text-slate-400">[]</span>
        </div>
      );
    }
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center gap-1.5 py-0.5 text-left font-mono text-[12px] text-slate-700 hover:bg-slate-100 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          style={{ paddingLeft: depth * 14 }}
        >
          {open ? <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
          <span>{label}</span>
          <span className="text-slate-400 tabular-nums">[{value.length}]</span>
        </button>
        {open && (
          <div>
            {value.map((item, idx) => (
              <AstNode key={idx} label={String(idx)} value={item} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const obj = value as Record<string, unknown>;
  const nodeKind = typeof obj.kind === 'string' ? obj.kind : label;
  const line = typeof obj.line === 'number' ? obj.line : null;
  const summary = summarizeNode(obj);
  const childEntries = Object.entries(obj).filter(([k, v]) => k !== 'kind' && k !== 'line' && k !== 'col' && v !== undefined);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-1.5 py-0.5 text-left font-mono text-[12px] hover:bg-slate-100 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        style={{ paddingLeft: depth * 14 }}
      >
        {childEntries.length > 0 ? (
          open ? <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        <span className="font-semibold text-blue-700">{nodeKind}</span>
        {summary && <span className="text-slate-700 truncate">{summary}</span>}
        {line !== null && (
          <span className="ml-auto pr-2 text-[11px] text-slate-400 tabular-nums">L{line}</span>
        )}
      </button>
      {open && childEntries.length > 0 && (
        <div>
          {childEntries.map(([k, v]) => (
            <AstNode key={k} label={k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AstTree({ ast }: { ast: Program | null }) {
  if (!ast) {
    return (
      <div className="p-6 text-sm text-slate-500">
        No syntax tree available yet. Fix any syntax error and run your program to inspect the AST.
      </div>
    );
  }
  return (
    <div className="p-3 select-text">
      <AstNode label="Program" value={ast} depth={0} />
    </div>
  );
}

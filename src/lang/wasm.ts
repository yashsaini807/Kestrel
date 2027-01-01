import type { Expr, FnStmt, Program, Stmt } from './types';

export interface WasmCompileResult {
  bytes: Uint8Array;
  exports: string[];
  watPreview: string;
}

// --- WebAssembly 1.0 Binary Encoding Helpers ---
function uleb128(n: number): number[] {
  const out: number[] = [];
  let v = n >>> 0;
  do {
    let byte = v & 0x7f;
    v >>>= 7;
    if (v !== 0) byte |= 0x80;
    out.push(byte);
  } while (v !== 0);
  return out;
}

function f64Bytes(n: number): number[] {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, n, true);
  return Array.from(new Uint8Array(buf));
}

function encodeStr(s: string): number[] {
  const utf8 = new TextEncoder().encode(s);
  return [...uleb128(utf8.length), ...Array.from(utf8)];
}

function section(id: number, payload: number[]): number[] {
  return [id, ...uleb128(payload.length), ...payload];
}

const VALTYPE_F64 = 0x7c;
const VALTYPE_VOID = 0x40;

const OP = {
  block: 0x02,
  loop: 0x03,
  if: 0x04,
  else: 0x05,
  end: 0x0b,
  br: 0x0c,
  br_if: 0x0d,
  return: 0x0f,
  call: 0x10,
  drop: 0x1a,
  local_get: 0x20,
  local_set: 0x21,
  i32_eqz: 0x45,
  i32_or: 0x72,
  i32_and: 0x71,
  f64_const: 0x44,
  f64_eq: 0x61,
  f64_ne: 0x62,
  f64_lt: 0x63,
  f64_gt: 0x64,
  f64_le: 0x65,
  f64_ge: 0x66,
  f64_neg: 0x9a,
  f64_add: 0xa0,
  f64_sub: 0xa1,
  f64_mul: 0xa2,
  f64_div: 0xa3,
  f64_convert_i32_u: 0xb8,
  i32_trunc_f64_s: 0xaa,
  f64_trunc: 0x9d,
  f64_nearest: 0x9e,
} as const;

/**
 * Compiles pure numeric Kestrel functions straight into a spec-compliant
 * WebAssembly 1.0 binary (.wasm) with zero external tools (no LLVM/wat2wasm).
 */
export function compileToWasm(program: Program): WasmCompileResult {
  const fns: FnStmt[] = program.body.filter((s): s is FnStmt => s.kind === 'FnDecl');
  if (fns.length === 0) {
    throw new Error('No top-level functions found to compile to WebAssembly.');
  }

  // Only compile pure numeric functions (skip ones referencing strings/lists/IO/DB)
  const compilable: FnStmt[] = [];
  const fnIndex = new Map<string, number>();
  const skipReasons: string[] = [];

  const isNumericStmtList = (stmts: Stmt[], localNames: Set<string>, knownFns: Set<string>): string | null => {
    const checkExpr = (e: Expr): string | null => {
      switch (e.kind) {
        case 'Number':
        case 'Bool':
        case 'Null':
          return null;
        case 'Ident':
          return localNames.has(e.name) ? null : `unknown variable "${e.name}"`;
        case 'Ternary':
          return checkExpr(e.test) ?? checkExpr(e.consequent) ?? checkExpr(e.alternate);
        case 'Unary':
          return checkExpr(e.operand);
        case 'Binary':
          if (!['+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', 'and', 'or'].includes(e.op)) {
            return `unsupported operator "${e.op}"`;
          }
          return checkExpr(e.left) ?? checkExpr(e.right);
        case 'Call':
          if (e.callee.kind !== 'Ident') return 'indirect calls are not supported in WASM yet';
          if (!knownFns.has(e.callee.name)) return `non-WASM call "${e.callee.name}()"`;
          for (const a of e.args) {
            const r = checkExpr(a);
            if (r) return r;
          }
          return null;
        default:
          return `unsupported expression "${e.kind}"`;
      }
    };

    for (const s of stmts) {
      switch (s.kind) {
        case 'VarDecl': {
          const r = checkExpr(s.init);
          if (r) return r;
          localNames.add(s.name);
          break;
        }
        case 'Assign': {
          if (s.target.kind !== 'Ident' || !localNames.has(s.target.name)) return 'only local variable assignment is supported';
          const r = checkExpr(s.value);
          if (r) return r;
          break;
        }
        case 'Return':
          if (s.value) {
            const r = checkExpr(s.value);
            if (r) return r;
          }
          break;
        case 'If':
          for (const br of s.branches) {
            const tr = checkExpr(br.test);
            if (tr) return tr;
            const brR = isNumericStmtList(br.body, localNames, knownFns);
            if (brR) return brR;
          }
          if (s.elseBody) {
            const er = isNumericStmtList(s.elseBody, localNames, knownFns);
            if (er) return er;
          }
          break;
        case 'While': {
          const tr = checkExpr(s.test);
          if (tr) return tr;
          const wr = isNumericStmtList(s.body, localNames, knownFns);
          if (wr) return wr;
          break;
        }
        case 'Break':
        case 'Continue':
          break;
        case 'ExprStmt': {
          const r = checkExpr(s.expr);
          if (r) return r;
          break;
        }
        default:
          return `unsupported statement "${s.kind}"`;
      }
    }
    return null;
  };

  // Fixed-point selection of mutually compatible numeric functions
  const candidateNames = new Set(fns.map((f) => f.name));
  let filtered = [...fns];
  let pruned = true;
  while (pruned) {
    pruned = false;
    const nextNames = new Set(filtered.map((f) => f.name));
    const next: FnStmt[] = [];
    for (const f of filtered) {
      const locals = new Set(f.params.map((p) => p.name));
      const reason = isNumericStmtList(f.body, locals, nextNames);
      if (reason) {
        skipReasons.push(`${f.name}(): ${reason}`);
        pruned = true;
      } else {
        next.push(f);
      }
    }
    filtered = next;
    if (!pruned) {
      void candidateNames;
    }
  }

  if (filtered.length === 0) {
    throw new Error(`No pure numeric functions can compile to WASM yet. (${skipReasons.join('; ')})`);
  }

  filtered.forEach((f, idx) => {
    compilable.push(f);
    fnIndex.set(f.name, idx);
  });

  // Type section: each function maps (f64 * arity) -> f64
  const typeEntries = compilable.map((f) => [
    0x60,
    ...uleb128(f.params.length),
    ...f.params.map(() => VALTYPE_F64),
    1,
    VALTYPE_F64,
  ]);
  const typeSec = section(1, [...uleb128(typeEntries.length), ...typeEntries.flat()]);

  // Function section
  const funcSec = section(3, [...uleb128(compilable.length), ...compilable.map((_, i) => uleb128(i)).flat()]);

  // Export section
  const exportEntries = compilable.map((f, i) => [...encodeStr(f.name), 0x00, ...uleb128(i)]);
  const exportSec = section(7, [...uleb128(exportEntries.length), ...exportEntries.flat()]);

  // Code section
  const bodies: number[][] = [];
  for (const fn of compilable) {
    const locals = new Map<string, number>();
    fn.params.forEach((p, idx) => locals.set(p.name, idx));

    const collectLocals = (stmts: Stmt[]) => {
      for (const s of stmts) {
        if (s.kind === 'VarDecl' && !locals.has(s.name)) {
          locals.set(s.name, locals.size);
        } else if (s.kind === 'If') {
          s.branches.forEach((b) => collectLocals(b.body));
          if (s.elseBody) collectLocals(s.elseBody);
        } else if (s.kind === 'While') {
          collectLocals(s.body);
        }
      }
    };
    collectLocals(fn.body);

    const extraLocals = locals.size - fn.params.length;
    // Reserve 2 scratch f64 locals for modulo (%) emulation
    const tmpA = locals.size;
    const tmpB = locals.size + 1;
    const totalExtra = extraLocals + 2;

    const code: number[] = [];
    // Loop nesting depth stack: each entry tracks current control depth relative to break/continue blocks
    const loopStack: { breakDepth: number; continueDepth: number }[] = [];
    let ctrlDepth = 0;

    const emitBoolCond = (e: Expr) => {
      if (e.kind === 'Binary' && ['==', '!=', '<', '<=', '>', '>='].includes(e.op)) {
        emitF64(e.left);
        emitF64(e.right);
        const cmpMap: Record<string, number> = {
          '==': OP.f64_eq,
          '!=': OP.f64_ne,
          '<': OP.f64_lt,
          '<=': OP.f64_le,
          '>': OP.f64_gt,
          '>=': OP.f64_ge,
        };
        code.push(cmpMap[e.op]);
        return;
      }
      if (e.kind === 'Binary' && e.op === 'and') {
        emitBoolCond(e.left);
        emitBoolCond(e.right);
        code.push(OP.i32_and);
        return;
      }
      if (e.kind === 'Binary' && e.op === 'or') {
        emitBoolCond(e.left);
        emitBoolCond(e.right);
        code.push(OP.i32_or);
        return;
      }
      if (e.kind === 'Unary' && (e.op === 'not' || e.op === '!')) {
        emitBoolCond(e.operand);
        code.push(OP.i32_eqz);
        return;
      }
      emitF64(e);
      code.push(OP.f64_const, ...f64Bytes(0), OP.f64_ne);
    };

    const emitF64 = (e: Expr) => {
      switch (e.kind) {
        case 'Number':
          code.push(OP.f64_const, ...f64Bytes(e.value));
          break;
        case 'Bool':
          code.push(OP.f64_const, ...f64Bytes(e.value ? 1 : 0));
          break;
        case 'Null':
          code.push(OP.f64_const, ...f64Bytes(0));
          break;
        case 'Ident':
          code.push(OP.local_get, ...uleb128(locals.get(e.name)!));
          break;
        case 'Unary':
          if (e.op === '-') {
            emitF64(e.operand);
            code.push(OP.f64_neg);
          } else {
            emitBoolCond(e.operand);
            code.push(OP.i32_eqz, OP.f64_convert_i32_u);
          }
          break;
        case 'Binary':
          if (e.op === '==') { emitF64(e.left); emitF64(e.right); code.push(OP.f64_eq, OP.f64_convert_i32_u); break; }
          if (e.op === '!=') { emitF64(e.left); emitF64(e.right); code.push(OP.f64_ne, OP.f64_convert_i32_u); break; }
          if (e.op === '<') { emitF64(e.left); emitF64(e.right); code.push(OP.f64_lt, OP.f64_convert_i32_u); break; }
          if (e.op === '<=') { emitF64(e.left); emitF64(e.right); code.push(OP.f64_le, OP.f64_convert_i32_u); break; }
          if (e.op === '>') { emitF64(e.left); emitF64(e.right); code.push(OP.f64_gt, OP.f64_convert_i32_u); break; }
          if (e.op === '>=') { emitF64(e.left); emitF64(e.right); code.push(OP.f64_ge, OP.f64_convert_i32_u); break; }
          if (e.op === 'and' || e.op === 'or') { emitBoolCond(e); code.push(OP.f64_convert_i32_u); break; }
          if (e.op === '%') {
            // a - trunc(a / b) * b
            emitF64(e.left);
            code.push(OP.local_set, ...uleb128(tmpA));
            emitF64(e.right);
            code.push(OP.local_set, ...uleb128(tmpB));
            code.push(OP.local_get, ...uleb128(tmpA));
            code.push(OP.local_get, ...uleb128(tmpA));
            code.push(OP.local_get, ...uleb128(tmpB));
            code.push(OP.f64_div, OP.f64_trunc);
            code.push(OP.local_get, ...uleb128(tmpB));
            code.push(OP.f64_mul, OP.f64_sub);
            break;
          }
          emitF64(e.left);
          emitF64(e.right);
          if (e.op === '+') code.push(OP.f64_add);
          else if (e.op === '-') code.push(OP.f64_sub);
          else if (e.op === '*') code.push(OP.f64_mul);
          else if (e.op === '/') code.push(OP.f64_div);
          break;
        case 'Ternary':
          emitBoolCond(e.test);
          code.push(OP.if, VALTYPE_F64);
          emitF64(e.consequent);
          code.push(OP.else);
          emitF64(e.alternate);
          code.push(OP.end);
          break;
        case 'Call':
          if (e.callee.kind === 'Ident') {
            e.args.forEach(emitF64);
            code.push(OP.call, ...uleb128(fnIndex.get(e.callee.name)!));
          }
          break;
        default:
          code.push(OP.f64_const, ...f64Bytes(0));
      }
    };

    const emitStmts = (stmts: Stmt[]) => {
      for (const s of stmts) {
        switch (s.kind) {
          case 'VarDecl':
            emitF64(s.init);
            code.push(OP.local_set, ...uleb128(locals.get(s.name)!));
            break;
          case 'Assign': {
            const idx = locals.get((s.target as { name: string }).name)!;
            if (s.op === '=') {
              emitF64(s.value);
            } else {
              code.push(OP.local_get, ...uleb128(idx));
              emitF64(s.value);
              if (s.op === '+=') code.push(OP.f64_add);
              else if (s.op === '-=') code.push(OP.f64_sub);
              else if (s.op === '*=') code.push(OP.f64_mul);
              else if (s.op === '/=') code.push(OP.f64_div);
            }
            code.push(OP.local_set, ...uleb128(idx));
            break;
          }
          case 'Return':
            if (s.value) emitF64(s.value);
            else code.push(OP.f64_const, ...f64Bytes(0));
            code.push(OP.return);
            break;
          case 'If': {
            const emitBranch = (idx: number) => {
              const br = s.branches[idx];
              emitBoolCond(br.test);
              code.push(OP.if, VALTYPE_VOID);
              ctrlDepth++;
              emitStmts(br.body);
              if (idx + 1 < s.branches.length) {
                code.push(OP.else);
                emitBranch(idx + 1);
              } else if (s.elseBody) {
                code.push(OP.else);
                emitStmts(s.elseBody);
              }
              ctrlDepth--;
              code.push(OP.end);
            };
            emitBranch(0);
            break;
          }
          case 'While': {
            // block $break { loop $continue { br_if $break (!cond); body; br $continue } }
            code.push(OP.block, VALTYPE_VOID);
            const breakTarget = ctrlDepth;
            ctrlDepth++;
            code.push(OP.loop, VALTYPE_VOID);
            const continueTarget = ctrlDepth;
            ctrlDepth++;
            loopStack.push({ breakDepth: breakTarget, continueDepth: continueTarget });

            emitBoolCond(s.test);
            code.push(OP.i32_eqz);
            code.push(OP.br_if, ...uleb128(1)); // branch out of enclosing block

            emitStmts(s.body);
            code.push(OP.br, ...uleb128(0)); // continue loop

            loopStack.pop();
            ctrlDepth -= 2;
            code.push(OP.end, OP.end);
            break;
          }
          case 'Break': {
            const top = loopStack[loopStack.length - 1];
            if (top) code.push(OP.br, ...uleb128(ctrlDepth - top.breakDepth - 1));
            break;
          }
          case 'Continue': {
            const top = loopStack[loopStack.length - 1];
            if (top) code.push(OP.br, ...uleb128(ctrlDepth - top.continueDepth - 1));
            break;
          }
          case 'ExprStmt':
            emitF64(s.expr);
            code.push(OP.drop);
            break;
        }
      }
    };

    emitStmts(fn.body);
    // Default return value 0.0 if function falls through
    code.push(OP.f64_const, ...f64Bytes(0), OP.end);

    const localDecls = totalExtra > 0 ? [...uleb128(1), ...uleb128(totalExtra), VALTYPE_F64] : [0];
    const fnBody = [...localDecls, ...code];
    bodies.push([...uleb128(fnBody.length), ...fnBody]);
  }

  const codeSec = section(10, [...uleb128(bodies.length), ...bodies.flat()]);
  const wasmBytes = new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, // \0asm
    0x01, 0x00, 0x00, 0x00, // version 1
    ...typeSec,
    ...funcSec,
    ...exportSec,
    ...codeSec,
  ]);

  const watLines = [
    '(module',
    ...compilable.map(
      (f, i) =>
        `  (func $${f.name} (export "${f.name}") ${f.params.map((p) => `(param $${p.name} f64)`).join(' ')} (result f64) ;; #${i})`
    ),
    ')',
  ];

  return {
    bytes: wasmBytes,
    exports: compilable.map((f) => f.name),
    watPreview: watLines.join('\n'),
  };
}

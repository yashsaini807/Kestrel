// Zero-dependency WebAssembly 1.0 binary compiler for pure numeric functions
function uleb128(n) {
  const out = [];
  let v = n >>> 0;
  do {
    let byte = v & 0x7f;
    v >>>= 7;
    if (v !== 0) byte |= 0x80;
    out.push(byte);
  } while (v !== 0);
  return out;
}

function f64Bytes(n) {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, n, true);
  return Array.from(new Uint8Array(buf));
}

function encodeStr(s) {
  const utf8 = new TextEncoder().encode(s);
  return [...uleb128(utf8.length), ...Array.from(utf8)];
}

function section(id, payload) {
  return [id, ...uleb128(payload.length), ...payload];
}

const VALTYPE_F64 = 0x7c;
const VALTYPE_VOID = 0x40;
const OP = {
  block: 0x02, loop: 0x03, if: 0x04, else: 0x05, end: 0x0b,
  br: 0x0c, br_if: 0x0d, return: 0x0f, call: 0x10, drop: 0x1a,
  local_get: 0x20, local_set: 0x21,
  i32_eqz: 0x45, i32_and: 0x71, i32_or: 0x72,
  f64_const: 0x44, f64_eq: 0x61, f64_ne: 0x62, f64_lt: 0x63, f64_gt: 0x64, f64_le: 0x65, f64_ge: 0x66,
  f64_neg: 0x9a, f64_trunc: 0x9d, f64_add: 0xa0, f64_sub: 0xa1, f64_mul: 0xa2, f64_div: 0xa3,
  f64_convert_i32_u: 0xb8,
};

const paramName = (p) => (typeof p === 'string' ? p : p.name);

export function compileCliAstToWasm(stmts) {
  const fns = (stmts || []).filter((s) => s.kind === 'Fn');
  if (fns.length === 0) throw new Error('No top-level functions found to compile to WebAssembly.');

  const skipReasons = [];
  const checkStmts = (list, locals, knownFns) => {
    const checkE = (e) => {
      if (!e) return 'empty expression';
      if (e.kind === 'Lit') return (typeof e.v === 'number' || typeof e.v === 'boolean' || e.v === null) ? null : 'unsupported literal';
      if (e.kind === 'Id') return locals.has(e.name) ? null : `unknown variable "${e.name}"`;
      if (e.kind === 'Un') return checkE(e.x);
      if (e.kind === 'Bin') {
        if (!['+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', 'and', 'or'].includes(e.op)) return `unsupported operator "${e.op}"`;
        return checkE(e.l) ?? checkE(e.r);
      }
      if (e.kind === 'Ternary') return checkE(e.test) ?? checkE(e.consequent) ?? checkE(e.alternate);
      if (e.kind === 'Call') {
        if (!e.fn || e.fn.kind !== 'Id') return 'indirect calls are not supported in WASM yet';
        if (!knownFns.has(e.fn.name)) return `non-WASM call "${e.fn.name}()"`;
        for (const a of (e.args || [])) { const r = checkE(a); if (r) return r; }
        return null;
      }
      return `unsupported expression "${e.kind}"`;
    };
    for (const s of (list || [])) {
      if (s.kind === 'Let') { const r = checkE(s.init); if (r) return r; locals.add(s.name); }
      else if (s.kind === 'Assign') {
        if (!s.target || s.target.kind !== 'Id' || !locals.has(s.target.name)) return 'only local variable assignment is supported';
        const r = checkE(s.val); if (r) return r;
      } else if (s.kind === 'Return') { if (s.val) { const r = checkE(s.val); if (r) return r; } }
      else if (s.kind === 'If') {
        for (const br of (s.branches || [])) {
          const tr = checkE(br.test); if (tr) return tr;
          const brR = checkStmts(br.body, locals, knownFns); if (brR) return brR;
        }
        if (s.elseBody) { const er = checkStmts(s.elseBody, locals, knownFns); if (er) return er; }
      } else if (s.kind === 'While') {
        const tr = checkE(s.test); if (tr) return tr;
        const wr = checkStmts(s.body, locals, knownFns); if (wr) return wr;
      } else if (s.kind === 'Break' || s.kind === 'Continue') {
        // valid inside loops
      } else if (s.kind === 'Expr' && s.expr) {
        const r = checkE(s.expr); if (r) return r;
      } else {
        return `unsupported statement "${s.kind}"`;
      }
    }
    return null;
  };

  let filtered = [...fns];
  let pruned = true;
  while (pruned) {
    pruned = false;
    const known = new Set(filtered.map((f) => f.name));
    const next = [];
    for (const f of filtered) {
      const locals = new Set((f.params || []).map(paramName));
      const reason = checkStmts(f.body, locals, known);
      if (reason) { skipReasons.push(`${f.name}(): ${reason}`); pruned = true; }
      else next.push(f);
    }
    filtered = next;
  }
  if (filtered.length === 0) {
    throw new Error(`No pure numeric functions can compile to WASM yet. (${skipReasons.join('; ')})`);
  }

  const fnIndex = new Map(filtered.map((f, i) => [f.name, i]));
  const typeEntries = filtered.map((f) => [0x60, ...uleb128(f.params.length), ...f.params.map(() => VALTYPE_F64), 1, VALTYPE_F64]);
  const typeSec = section(1, [...uleb128(typeEntries.length), ...typeEntries.flat()]);
  const funcSec = section(3, [...uleb128(filtered.length), ...filtered.map((_, i) => uleb128(i)).flat()]);
  const exportEntries = filtered.map((f, i) => [...encodeStr(f.name), 0x00, ...uleb128(i)]);
  const exportSec = section(7, [...uleb128(exportEntries.length), ...exportEntries.flat()]);

  const bodies = [];
  for (const fn of filtered) {
    const locals = new Map();
    fn.params.forEach((p, idx) => locals.set(paramName(p), idx));
    const collect = (list) => {
      for (const s of (list || [])) {
        if (s.kind === 'Let' && !locals.has(s.name)) locals.set(s.name, locals.size);
        else if (s.kind === 'If') { (s.branches || []).forEach((b) => collect(b.body)); if (s.elseBody) collect(s.elseBody); }
        else if (s.kind === 'While') collect(s.body);
      }
    };
    collect(fn.body);

    const tmpA = locals.size;
    const tmpB = locals.size + 1;
    const totalExtra = (locals.size - fn.params.length) + 2;
    const code = [];
    const loopStack = [];
    let ctrlDepth = 0;

    const cmpOps = { '==': OP.f64_eq, '!=': OP.f64_ne, '<': OP.f64_lt, '<=': OP.f64_le, '>': OP.f64_gt, '>=': OP.f64_ge };
    const emitBool = (e) => {
      if (e.kind === 'Bin' && cmpOps[e.op]) { emitF64(e.l); emitF64(e.r); code.push(cmpOps[e.op]); return; }
      if (e.kind === 'Bin' && e.op === 'and') { emitBool(e.l); emitBool(e.r); code.push(OP.i32_and); return; }
      if (e.kind === 'Bin' && e.op === 'or') { emitBool(e.l); emitBool(e.r); code.push(OP.i32_or); return; }
      if (e.kind === 'Un' && (e.op === 'not' || e.op === '!')) { emitBool(e.x); code.push(OP.i32_eqz); return; }
      emitF64(e);
      code.push(OP.f64_const, ...f64Bytes(0), OP.f64_ne);
    };

    const emitF64 = (e) => {
      if (e.kind === 'Lit') {
        const num = typeof e.v === 'number' ? e.v : e.v === true ? 1 : 0;
        code.push(OP.f64_const, ...f64Bytes(num));
      } else if (e.kind === 'Id') {
        code.push(OP.local_get, ...uleb128(locals.get(e.name)));
      } else if (e.kind === 'Un') {
        if (e.op === '-') { emitF64(e.x); code.push(OP.f64_neg); }
        else { emitBool(e.x); code.push(OP.i32_eqz, OP.f64_convert_i32_u); }
      } else if (e.kind === 'Bin') {
        if (cmpOps[e.op]) { emitF64(e.l); emitF64(e.r); code.push(cmpOps[e.op], OP.f64_convert_i32_u); return; }
        if (e.op === 'and' || e.op === 'or') { emitBool(e); code.push(OP.f64_convert_i32_u); return; }
        if (e.op === '%') {
          emitF64(e.l); code.push(OP.local_set, ...uleb128(tmpA));
          emitF64(e.r); code.push(OP.local_set, ...uleb128(tmpB));
          code.push(OP.local_get, ...uleb128(tmpA), OP.local_get, ...uleb128(tmpA), OP.local_get, ...uleb128(tmpB), OP.f64_div, OP.f64_trunc, OP.local_get, ...uleb128(tmpB), OP.f64_mul, OP.f64_sub);
          return;
        }
        emitF64(e.l); emitF64(e.r);
        if (e.op === '+') code.push(OP.f64_add);
        else if (e.op === '-') code.push(OP.f64_sub);
        else if (e.op === '*') code.push(OP.f64_mul);
        else if (e.op === '/') code.push(OP.f64_div);
      } else if (e.kind === 'Ternary') {
        emitBool(e.test);
        code.push(OP.if, VALTYPE_F64);
        emitF64(e.consequent);
        code.push(OP.else);
        emitF64(e.alternate);
        code.push(OP.end);
      } else if (e.kind === 'Call' && e.fn && e.fn.kind === 'Id') {
        (e.args || []).forEach(emitF64);
        code.push(OP.call, ...uleb128(fnIndex.get(e.fn.name)));
      } else {
        code.push(OP.f64_const, ...f64Bytes(0));
      }
    };

    const emitStmts = (list) => {
      for (const s of (list || [])) {
        if (s.kind === 'Let') { emitF64(s.init); code.push(OP.local_set, ...uleb128(locals.get(s.name))); }
        else if (s.kind === 'Assign') {
          const idx = locals.get(s.target.name);
          if (s.op === '=') emitF64(s.val);
          else {
            code.push(OP.local_get, ...uleb128(idx));
            emitF64(s.val);
            if (s.op === '+=') code.push(OP.f64_add);
            else if (s.op === '-=') code.push(OP.f64_sub);
            else if (s.op === '*=') code.push(OP.f64_mul);
            else if (s.op === '/=') code.push(OP.f64_div);
          }
          code.push(OP.local_set, ...uleb128(idx));
        } else if (s.kind === 'Return') {
          if (s.val) emitF64(s.val); else code.push(OP.f64_const, ...f64Bytes(0));
          code.push(OP.return);
        } else if (s.kind === 'If') {
          const emitBr = (i) => {
            const br = s.branches[i];
            emitBool(br.test);
            code.push(OP.if, VALTYPE_VOID);
            ctrlDepth++;
            emitStmts(br.body);
            if (i + 1 < s.branches.length) { code.push(OP.else); emitBr(i + 1); }
            else if (s.elseBody) { code.push(OP.else); emitStmts(s.elseBody); }
            ctrlDepth--;
            code.push(OP.end);
          };
          emitBr(0);
        } else if (s.kind === 'While') {
          code.push(OP.block, VALTYPE_VOID);
          const breakTarget = ctrlDepth++;
          code.push(OP.loop, VALTYPE_VOID);
          const continueTarget = ctrlDepth++;
          loopStack.push({ breakDepth: breakTarget, continueDepth: continueTarget });
          emitBool(s.test);
          code.push(OP.i32_eqz, OP.br_if, ...uleb128(1));
          emitStmts(s.body);
          code.push(OP.br, ...uleb128(0));
          loopStack.pop();
          ctrlDepth -= 2;
          code.push(OP.end, OP.end);
        } else if (s.kind === 'Break') {
          const top = loopStack[loopStack.length - 1];
          if (top) code.push(OP.br, ...uleb128(ctrlDepth - top.breakDepth - 1));
        } else if (s.kind === 'Continue') {
          const top = loopStack[loopStack.length - 1];
          if (top) code.push(OP.br, ...uleb128(ctrlDepth - top.continueDepth - 1));
        } else if (s.kind === 'Expr' && s.expr) {
          emitF64(s.expr);
          code.push(OP.drop);
        }
      }
    };

    emitStmts(fn.body);
    code.push(OP.f64_const, ...f64Bytes(0), OP.end);
    const localDecls = totalExtra > 0 ? [...uleb128(1), ...uleb128(totalExtra), VALTYPE_F64] : [0];
    const fnBody = [...localDecls, ...code];
    bodies.push([...uleb128(fnBody.length), ...fnBody]);
  }

  const codeSec = section(10, [...uleb128(bodies.length), ...bodies.flat()]);
  const bytes = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, ...typeSec, ...funcSec, ...exportSec, ...codeSec]);
  const exports = filtered.map((f) => f.name);
  const watPreview = ['(module', ...filtered.map((f, i) => `  (func $${f.name} (export "${f.name}") ${f.params.map((p) => `(param $${paramName(p)} f64)`).join(' ')} (result f64) ;; #${i})`), ')'].join('\n');
  return { bytes, exports, watPreview };
}

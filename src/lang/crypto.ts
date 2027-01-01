// Zero-dependency pure JavaScript SHA-256 & HMAC-SHA256 (FIPS 180-4 / RFC 2104)
// Shared as a single source of truth between the browser engine and exported CLI / bundler.

export const CRYPTO_JS_SOURCE = `function __sha256Bytes(bytes) {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  const ror = (x, n) => (x >>> n) | (x << (32 - n));
  const msg = new Uint8Array(bytes.length + 1 + ((55 - (bytes.length % 64) + 64) % 64) + 8);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const bitLen = bytes.length * 8;
  const dv = new DataView(msg.buffer);
  dv.setUint32(msg.length - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(msg.length - 4, bitLen >>> 0, false);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let i = 0; i < msg.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = ror(w[j - 15], 7) ^ ror(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = ror(w[j - 2], 17) ^ ror(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, idx) => odv.setUint32(idx * 4, v, false));
  return out;
}
function __toHex(bytes) { return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(''); }
function __sha256Hex(text) { return __toHex(__sha256Bytes(new TextEncoder().encode(String(text)))); }
function __hmacSha256Bytes(key, text) {
  const enc = new TextEncoder();
  let kb = enc.encode(String(key));
  if (kb.length > 64) kb = __sha256Bytes(kb);
  const ipad = new Uint8Array(64), opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) { const b = kb[i] || 0; ipad[i] = b ^ 0x36; opad[i] = b ^ 0x5c; }
  const mb = enc.encode(String(text));
  const inner = new Uint8Array(64 + mb.length); inner.set(ipad); inner.set(mb, 64);
  const ih = __sha256Bytes(inner);
  const outer = new Uint8Array(96); outer.set(opad); outer.set(ih, 64);
  return __sha256Bytes(outer);
}
function __hmacSha256Hex(key, text) { return __toHex(__hmacSha256Bytes(key, text)); }`;

const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const ror = (x: number, n: number) => (x >>> n) | (x << (32 - n));

function sha256Bytes(bytes: Uint8Array): Uint8Array {
  const padLen = (55 - (bytes.length % 64) + 64) % 64;
  const msg = new Uint8Array(bytes.length + 1 + padLen + 8);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const bitLen = bytes.length * 8;
  const dv = new DataView(msg.buffer);
  dv.setUint32(msg.length - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(msg.length - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let i = 0; i < msg.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = ror(w[j - 15], 7) ^ ror(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = ror(w[j - 2], 17) ^ ror(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, idx) => odv.setUint32(idx * 4, v, false));
  return out;
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export function sha256Hex(text: string): string {
  return toHex(sha256Bytes(new TextEncoder().encode(String(text))));
}

function hmacSha256Bytes(key: string, text: string): Uint8Array {
  const enc = new TextEncoder();
  let kb: Uint8Array = enc.encode(String(key));
  if (kb.length > 64) kb = sha256Bytes(kb);
  const ipad = new Uint8Array(64);
  const opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const b = kb[i] || 0;
    ipad[i] = b ^ 0x36;
    opad[i] = b ^ 0x5c;
  }
  const mb = enc.encode(String(text));
  const inner = new Uint8Array(64 + mb.length);
  inner.set(ipad);
  inner.set(mb, 64);
  const ih = sha256Bytes(inner);
  const outer = new Uint8Array(96);
  outer.set(opad);
  outer.set(ih, 64);
  return sha256Bytes(outer);
}

export function hmacSha256Hex(key: string, text: string): string {
  return toHex(hmacSha256Bytes(key, text));
}

export const BACKEND_JS_SOURCE = `function __b64UrlEncBytes(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  let b64 = btoa(bin).split('+').join('-').split('/').join('_');
  while (b64.endsWith('=')) b64 = b64.slice(0, -1);
  return b64;
}
function __b64UrlEncStr(str) { return __b64UrlEncBytes(new TextEncoder().encode(String(str))); }
function __b64UrlDecStr(str) {
  const pad = '==='.slice((str.length + 3) % 4);
  const bin = atob(String(str).replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function __constTimeEq(a, b) {
  const sa = String(a ?? ''), sb = String(b ?? '');
  let diff = sa.length ^ sb.length;
  const n = Math.max(sa.length, sb.length);
  for (let i = 0; i < n; i++) diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  return diff === 0;
}
function __hmacVerifyHex(secret, payload, sig) {
  return __constTimeEq(__hmacSha256Hex(secret, payload), String(sig ?? '').toLowerCase());
}
function __jwtSign(payload, secret, ttlSecs, nowMs) {
  const header = __b64UrlEncStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
  const claims = Object.assign({ iat: nowS }, (payload && typeof payload === 'object' && !Array.isArray(payload)) ? payload : { sub: payload });
  if (ttlSecs !== undefined && ttlSecs !== null) claims.exp = nowS + Math.trunc(Number(ttlSecs));
  const body = __b64UrlEncStr(JSON.stringify(claims));
  const sig = __b64UrlEncBytes(__hmacSha256Bytes(secret, header + '.' + body));
  return header + '.' + body + '.' + sig;
}
function __jwtVerify(token, secret, nowMs) {
  try {
    const parts = String(token ?? '').split('.');
    if (parts.length !== 3) return null;
    const expected = __b64UrlEncBytes(__hmacSha256Bytes(secret, parts[0] + '.' + parts[1]));
    if (!__constTimeEq(expected, parts[2])) return null;
    const hdr = JSON.parse(__b64UrlDecStr(parts[0]));
    if (hdr.alg !== 'HS256') return null;
    const claims = JSON.parse(__b64UrlDecStr(parts[1]));
    if (typeof claims.exp === 'number') {
      const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
      if (nowS >= claims.exp) return null;
    }
    return claims;
  } catch { return null; }
}
function __coerceFlagVal(v) {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?[0-9]+([.][0-9]+)?$/.test(v)) return Number(v);
  return v;
}
function __parseArgs(rawList, defaults) {
  const argv = Array.isArray(rawList) ? rawList.map(String) : [];
  const flags = (defaults && typeof defaults === 'object' && !Array.isArray(defaults)) ? { ...defaults } : {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { positional.push(...argv.slice(i + 1)); break; }
    if (a.startsWith('--no-') && a.length > 5) { flags[a.slice(5)] = false; continue; }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) { flags[a.slice(2, eq)] = __coerceFlagVal(a.slice(eq + 1)); }
      else {
        const key = a.slice(2), nxt = argv[i + 1];
        if (nxt !== undefined && !nxt.startsWith('-')) { flags[key] = __coerceFlagVal(nxt); i++; }
        else flags[key] = true;
      }
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      const key = a.slice(1), nxt = argv[i + 1];
      if (key.length === 1 && nxt !== undefined && !nxt.startsWith('-')) { flags[key] = __coerceFlagVal(nxt); i++; }
      else flags[key] = true;
      continue;
    }
    positional.push(a);
  }
  return { command: positional[0] ?? null, args: positional, flags };
}
function __jsonResponse(status, data, extraHeaders) {
  const headers = Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
  return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: JSON.stringify(data), json: data };
}
function __textResponse(status, text, extraHeaders) {
  const headers = Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
  return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: String(text ?? ''), json: null };
}
function __htmlResponse(status, html, extraHeaders) {
  const headers = Object.assign({ 'Content-Type': 'text/html; charset=utf-8' }, (extraHeaders && typeof extraHeaders === 'object') ? extraHeaders : {});
  return { status: Number(status || 200), type: String(headers['Content-Type']), headers, body: String(html ?? ''), json: null };
}
function __createRouter() { return { __kovrent_router: true, routes: [], middlewares: [] }; }
function __joinRoutePrefix(prefix, pattern) {
  const p = String(prefix || '').split('/').filter(Boolean);
  const pat = String(pattern || '').split('/').filter(Boolean);
  return '/' + p.concat(pat).join('/');
}
function __addRoute(r, method, pattern, handler) {
  if (!r || !r.__kovrent_router) throw new Error('route() expects a router created by router().');
  if (r.__target) return __addRoute(r.__target, method, __joinRoutePrefix(r.__prefix, pattern), handler), r;
  r.routes.push({ method: String(method || 'GET').toUpperCase(), pattern: String(pattern || '/'), handler });
  return r;
}
function __addMiddleware(r, handler) {
  if (!r || !r.__kovrent_router) throw new Error('use() expects a router created by router().');
  if (r.__target) return __addMiddlewareTarget(r.__target, r.__prefix || '', handler), r;
  return __addMiddlewareTarget(r, '', handler), r;
}
function __addMiddlewareTarget(target, prefix, handler) {
  if (!Array.isArray(target.middlewares)) target.middlewares = [];
  target.middlewares.push({ prefix: String(prefix || ''), handler });
  return target;
}
function __createGroup(r, prefix, setupFn, callFn) {
  if (!r || !r.__kovrent_router) throw new Error('group() expects a router created by router().');
  const target = r.__target || r;
  const fullPrefix = r.__prefix ? __joinRoutePrefix(r.__prefix, prefix) : __joinRoutePrefix(prefix, '');
  const grp = { __kovrent_router: true, __prefix: fullPrefix, __target: target };
  if (setupFn && callFn) callFn(setupFn, grp);
  return grp;
}
function __matchPath(pattern, actual) {
  const pSegs = pattern.split('/').filter(Boolean);
  const aSegs = actual.split('/').filter(Boolean);
  const params = {};
  for (let i = 0; i < pSegs.length; i++) {
    const p = pSegs[i];
    if (p === '*') { params['*'] = aSegs.slice(i).join('/'); return params; }
    if (i >= aSegs.length) return null;
    if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(aSegs[i]);
    else if (p !== aSegs[i]) return null;
  }
  return pSegs.length === aSegs.length ? params : null;
}
function __normalizeHttpOut(out) {
  if (out && typeof out === 'object' && !Array.isArray(out) && ('status' in out || 'body' in out)) {
    const headers = out.headers && typeof out.headers === 'object' ? { ...out.headers } : {};
    const ctype = String(out.type || headers['Content-Type'] || 'application/json; charset=utf-8');
    if (!headers['Content-Type']) headers['Content-Type'] = ctype;
    const bodyStr = typeof out.body === 'string' ? out.body : JSON.stringify(out.body ?? '');
    let resJson = out.json !== undefined ? out.json : null;
    if (resJson === null && typeof bodyStr === 'string' && (bodyStr.startsWith('{') || bodyStr.startsWith('['))) {
      try { resJson = JSON.parse(bodyStr); } catch { /* ignore */ }
    }
    return { status: Number(out.status || 200), type: ctype, headers, body: bodyStr, json: resJson };
  }
  if (out && typeof out === 'object') return __jsonResponse(200, out);
  return { status: 200, type: 'text/plain; charset=utf-8', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: String(out ?? ''), json: null };
}
function __dispatchRouter(r, reqInput, callFn) {
  if (!r || !r.__kovrent_router || !Array.isArray(r.routes)) throw new Error('dispatch() expects a router created by router().');
  const raw = typeof reqInput === 'string' ? { method: 'GET', path: reqInput } : (reqInput && typeof reqInput === 'object' ? { ...reqInput } : { method: 'GET', path: '/' });
  const rawUrl = String(raw.url || raw.path || '/');
  const qIdx = rawUrl.indexOf('?');
  const cleanPath = qIdx === -1 ? (raw.path || rawUrl) : rawUrl.slice(0, qIdx);
  const query = { ...(raw.query && typeof raw.query === 'object' ? raw.query : {}) };
  if (qIdx !== -1) {
    const usp = new URLSearchParams(rawUrl.slice(qIdx + 1));
    usp.forEach((v, k) => { query[k] = v; });
  }
  const method = String(raw.method || 'GET').toUpperCase();
  let parsedJson = raw.json ?? null;
  if (parsedJson === null && typeof raw.body === 'string') {
    const trimmed = raw.body.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) { try { parsedJson = JSON.parse(trimmed); } catch { /* ignore */ } }
  }
  const baseReq = { method, path: cleanPath, url: rawUrl, params: {}, query, headers: raw.headers || {}, body: raw.body ?? '', json: parsedJson };
  const runRoutes = (curReq) => {
    const curPath = String(curReq.path || cleanPath);
    const curMethod = String(curReq.method || method).toUpperCase();
    for (const rt of r.routes) {
      if (rt.method !== '*' && rt.method !== curMethod) continue;
      const params = __matchPath(rt.pattern, curPath);
      if (!params) continue;
      const matchedReq = Object.assign({}, curReq, { params });
      return __normalizeHttpOut(callFn(rt.handler, matchedReq));
    }
    return __jsonResponse(404, { error: 'Not Found', method: curMethod, path: curPath });
  };
  const allMws = Array.isArray(r.middlewares) ? r.middlewares : [];
  const activeMws = allMws.filter((m) => !m.prefix || m.prefix === '/' || cleanPath === m.prefix || cleanPath.startsWith(m.prefix + '/'));
  const step = (idx, curReq) => {
    if (idx >= activeMws.length) return runRoutes(curReq);
    const nextFn = (nextReq) => step(idx + 1, (nextReq && typeof nextReq === 'object' && !Array.isArray(nextReq)) ? nextReq : curReq);
    return __normalizeHttpOut(callFn(activeMws[idx].handler, curReq, nextFn));
  };
  return step(0, baseReq);
}
function __urlEncode(text) { return encodeURIComponent(String(text ?? '')); }
function __urlDecode(text) { return decodeURIComponent(String(text ?? '').split('+').join(' ')); }
function __queryParse(qs) {
  const raw = String(qs ?? '').trim();
  const clean = raw.startsWith('?') ? raw.slice(1) : raw;
  const out = {};
  if (!clean) return out;
  new URLSearchParams(clean).forEach((v, k) => { out[k] = v; });
  return out;
}
function __queryStringify(obj) {
  const usp = new URLSearchParams();
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined && v !== null) usp.set(k, String(v));
    }
  }
  return usp.toString();
}
function __validatePayload(data, schema) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    throw new Error('validate() expects (dataMap, schemaMap).');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, errors: ['Expected an object payload.'], data: {} };
  }
  const errors = [];
  for (const [field, rawRule] of Object.entries(schema)) {
    const rule = typeof rawRule === 'string' ? { type: rawRule, required: true } : (rawRule && typeof rawRule === 'object' ? rawRule : {});
    const val = Object.prototype.hasOwnProperty.call(data, field) ? data[field] : undefined;
    const missing = val === undefined || val === null || val === '';
    if (missing) {
      if (rule.required) errors.push(field + ' is required');
      continue;
    }
    if (rule.type) {
      let typeOk = true;
      if (rule.type === 'str') typeOk = typeof val === 'string';
      else if (rule.type === 'int') typeOk = typeof val === 'number' && Number.isInteger(val);
      else if (rule.type === 'float' || rule.type === 'num') typeOk = typeof val === 'number' && Number.isFinite(val);
      else if (rule.type === 'bool') typeOk = typeof val === 'boolean';
      else if (rule.type === 'list') typeOk = Array.isArray(val);
      else if (rule.type === 'map') typeOk = Boolean(val) && typeof val === 'object' && !Array.isArray(val);
      if (!typeOk) { errors.push(field + ' must be ' + rule.type); continue; }
    }
    if (typeof val === 'number') {
      if (rule.min !== undefined && val < Number(rule.min)) errors.push(field + ' must be >= ' + rule.min);
      if (rule.max !== undefined && val > Number(rule.max)) errors.push(field + ' must be <= ' + rule.max);
    }
    if (typeof val === 'string' || Array.isArray(val)) {
      if (rule.min_len !== undefined && val.length < Number(rule.min_len)) errors.push(field + ' length must be >= ' + rule.min_len);
      if (rule.max_len !== undefined && val.length > Number(rule.max_len)) errors.push(field + ' length must be <= ' + rule.max_len);
    }
    if (typeof val === 'string') {
      if (rule.contains !== undefined && !val.includes(String(rule.contains))) errors.push(field + ' must contain "' + rule.contains + '"');
      if (rule.pattern !== undefined && !(new RegExp(String(rule.pattern))).test(val)) errors.push(field + ' format is invalid');
    }
    if (Array.isArray(rule.enum) && !rule.enum.includes(val)) {
      errors.push(field + ' must be one of: ' + rule.enum.join(', '));
    }
  }
  return { ok: errors.length === 0, errors, data };
}`;

function b64UrlEncBytes(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64UrlEncStr(s: string): string {
  return b64UrlEncBytes(new TextEncoder().encode(String(s)));
}
function b64UrlDecStr(s: string): string {
  const pad = '==='.slice((s.length + 3) % 4);
  const bin = atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function constTimeEq(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export function hmacVerifyHex(secret: string, payload: string, sig: string): boolean {
  return constTimeEq(hmacSha256Hex(secret, payload), String(sig ?? '').toLowerCase());
}

export function jwtSignToken(payload: unknown, secret: string, ttlSecs?: number | null, nowMs?: number): string {
  const header = b64UrlEncStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
  const base = payload && typeof payload === 'object' && !Array.isArray(payload) ? (payload as Record<string, unknown>) : { sub: payload };
  const claims: Record<string, unknown> = { iat: nowS, ...base };
  if (ttlSecs !== undefined && ttlSecs !== null) claims.exp = nowS + Math.trunc(Number(ttlSecs));
  const body = b64UrlEncStr(JSON.stringify(claims));
  const sig = b64UrlEncBytes(hmacSha256Bytes(secret, `${header}.${body}`));
  return `${header}.${body}.${sig}`;
}

export function jwtVerifyToken(token: string, secret: string, nowMs?: number): Record<string, unknown> | null {
  try {
    const parts = String(token ?? '').split('.');
    if (parts.length !== 3) return null;
    const expected = b64UrlEncBytes(hmacSha256Bytes(secret, `${parts[0]}.${parts[1]}`));
    if (!constTimeEq(expected, parts[2])) return null;
    const hdr = JSON.parse(b64UrlDecStr(parts[0])) as { alg?: string };
    if (hdr.alg !== 'HS256') return null;
    const claims = JSON.parse(b64UrlDecStr(parts[1])) as Record<string, unknown>;
    if (typeof claims.exp === 'number') {
      const nowS = Math.floor((nowMs ?? Date.now()) / 1000);
      if (nowS >= claims.exp) return null;
    }
    return claims;
  } catch {
    return null;
  }
}

function coerceFlagVal(v: string): unknown {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

export function parseCliArgs(rawList: unknown[], defaults?: Record<string, unknown>) {
  const argv = Array.isArray(rawList) ? rawList.map(String) : [];
  const flags: Record<string, unknown> = defaults && typeof defaults === 'object' && !Array.isArray(defaults) ? { ...defaults } : {};
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') {
      positional.push(...argv.slice(i + 1));
      break;
    }
    if (a.startsWith('--no-') && a.length > 5) {
      flags[a.slice(5)] = false;
      continue;
    }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        flags[a.slice(2, eq)] = coerceFlagVal(a.slice(eq + 1));
      } else {
        const key = a.slice(2);
        const nxt = argv[i + 1];
        if (nxt !== undefined && !nxt.startsWith('-')) {
          flags[key] = coerceFlagVal(nxt);
          i++;
        } else {
          flags[key] = true;
        }
      }
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      const key = a.slice(1);
      const nxt = argv[i + 1];
      if (key.length === 1 && nxt !== undefined && !nxt.startsWith('-')) {
        flags[key] = coerceFlagVal(nxt);
        i++;
      } else {
        flags[key] = true;
      }
      continue;
    }
    positional.push(a);
  }
  return { command: positional[0] ?? null, args: positional, flags };
}

export interface KovrentRoute {
  method: string;
  pattern: string;
  handler: unknown;
}

export interface KovrentMiddleware {
  prefix: string;
  handler: unknown;
}

export interface KovrentRouter {
  __kovrent_router: true;
  routes: KovrentRoute[];
  middlewares?: KovrentMiddleware[];
  __prefix?: string;
  __target?: KovrentRouter;
}

function joinRoutePrefix(prefix: string, pattern: string): string {
  const p = String(prefix || '').split('/').filter(Boolean);
  const pat = String(pattern || '').split('/').filter(Boolean);
  return '/' + p.concat(pat).join('/');
}

export function createHttpRouter(): KovrentRouter {
  return { __kovrent_router: true, routes: [], middlewares: [] };
}

export function registerHttpRoute(r: unknown, method: string, pattern: string, handler: unknown): KovrentRouter {
  const router = r as KovrentRouter | null;
  if (!router || !router.__kovrent_router) {
    throw new Error('route() expects a router created by router().');
  }
  if (router.__target) {
    registerHttpRoute(router.__target, method, joinRoutePrefix(router.__prefix ?? '', pattern), handler);
    return router;
  }
  if (!Array.isArray(router.routes)) router.routes = [];
  router.routes.push({
    method: String(method || 'GET').toUpperCase(),
    pattern: String(pattern || '/'),
    handler,
  });
  return router;
}

export function registerHttpMiddleware(r: unknown, handler: unknown): KovrentRouter {
  const router = r as KovrentRouter | null;
  if (!router || !router.__kovrent_router) {
    throw new Error('use() expects a router created by router().');
  }
  const target = router.__target ?? router;
  if (!Array.isArray(target.middlewares)) target.middlewares = [];
  target.middlewares.push({ prefix: router.__prefix ?? '', handler });
  return router;
}

export function createRouteGroup(
  r: unknown,
  prefix: string,
  setupFn?: unknown,
  callGroup?: (fn: unknown, groupRouter: KovrentRouter) => void
): KovrentRouter {
  const router = r as KovrentRouter | null;
  if (!router || !router.__kovrent_router) {
    throw new Error('group() expects a router created by router().');
  }
  const target = router.__target ?? router;
  const fullPrefix = router.__prefix ? joinRoutePrefix(router.__prefix, prefix) : joinRoutePrefix(prefix, '');
  const grp: KovrentRouter = {
    __kovrent_router: true,
    routes: target.routes,
    __prefix: fullPrefix,
    __target: target,
  };
  if (setupFn && callGroup) callGroup(setupFn, grp);
  return grp;
}

export function makeJsonResponse(status: number, data: unknown, extraHeaders?: Record<string, unknown>) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' };
  if (extraHeaders && typeof extraHeaders === 'object' && !Array.isArray(extraHeaders)) {
    for (const [k, v] of Object.entries(extraHeaders)) headers[k] = String(v);
  }
  return {
    status: Number(status || 200),
    type: headers['Content-Type'],
    headers,
    body: JSON.stringify(data),
    json: data,
  };
}

export function makeTextResponse(status: number, text: unknown, extraHeaders?: Record<string, unknown>) {
  const headers: Record<string, string> = { 'Content-Type': 'text/plain; charset=utf-8' };
  if (extraHeaders && typeof extraHeaders === 'object' && !Array.isArray(extraHeaders)) {
    for (const [k, v] of Object.entries(extraHeaders)) headers[k] = String(v);
  }
  return {
    status: Number(status || 200),
    type: headers['Content-Type'],
    headers,
    body: String(text ?? ''),
    json: null,
  };
}

export function makeHtmlResponse(status: number, html: unknown, extraHeaders?: Record<string, unknown>) {
  const headers: Record<string, string> = { 'Content-Type': 'text/html; charset=utf-8' };
  if (extraHeaders && typeof extraHeaders === 'object' && !Array.isArray(extraHeaders)) {
    for (const [k, v] of Object.entries(extraHeaders)) headers[k] = String(v);
  }
  return {
    status: Number(status || 200),
    type: headers['Content-Type'],
    headers,
    body: String(html ?? ''),
    json: null,
  };
}

function matchRoutePath(pattern: string, actual: string): Record<string, string> | null {
  const pSegs = pattern.split('/').filter(Boolean);
  const aSegs = actual.split('/').filter(Boolean);
  const params: Record<string, string> = {};
  for (let i = 0; i < pSegs.length; i++) {
    const p = pSegs[i];
    if (p === '*') {
      params['*'] = aSegs.slice(i).join('/');
      return params;
    }
    if (i >= aSegs.length) return null;
    if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(aSegs[i]);
    else if (p !== aSegs[i]) return null;
  }
  return pSegs.length === aSegs.length ? params : null;
}

function normalizeHttpOutput(out: unknown) {
  if (out && typeof out === 'object' && !Array.isArray(out) && ('status' in out || 'body' in out)) {
    const rec = out as Record<string, unknown>;
    const headers =
      rec.headers && typeof rec.headers === 'object' ? { ...(rec.headers as Record<string, string>) } : {};
    const ctype = String(rec.type || headers['Content-Type'] || 'application/json; charset=utf-8');
    if (!headers['Content-Type']) headers['Content-Type'] = ctype;
    const bodyStr = typeof rec.body === 'string' ? rec.body : JSON.stringify(rec.body ?? '');
    let resJson: unknown = rec.json !== undefined ? rec.json : null;
    if (resJson === null && typeof bodyStr === 'string' && (bodyStr.startsWith('{') || bodyStr.startsWith('['))) {
      try {
        resJson = JSON.parse(bodyStr);
      } catch {
        // ignore
      }
    }
    return { status: Number(rec.status || 200), type: ctype, headers, body: bodyStr, json: resJson };
  }
  if (out && typeof out === 'object') return makeJsonResponse(200, out);
  return {
    status: 200,
    type: 'text/plain; charset=utf-8',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: String(out ?? ''),
    json: null,
  };
}

export function dispatchHttpRouter(
  r: unknown,
  reqInput: unknown,
  callFn: (handler: unknown, req: Record<string, unknown>, nextFn?: (nextReq?: Record<string, unknown>) => unknown) => unknown
) {
  const router = r as KovrentRouter | null;
  if (!router || !router.__kovrent_router || !Array.isArray(router.routes)) {
    throw new Error('dispatch() expects a router created by router().');
  }
  const raw: Record<string, unknown> =
    typeof reqInput === 'string'
      ? { method: 'GET', path: reqInput }
      : reqInput && typeof reqInput === 'object' && !Array.isArray(reqInput)
      ? { ...(reqInput as Record<string, unknown>) }
      : { method: 'GET', path: '/' };
  const rawUrl = String(raw.url || raw.path || '/');
  const qIdx = rawUrl.indexOf('?');
  const cleanPath = qIdx === -1 ? String(raw.path || rawUrl) : rawUrl.slice(0, qIdx);
  const query: Record<string, string> = {
    ...(raw.query && typeof raw.query === 'object' ? (raw.query as Record<string, string>) : {}),
  };
  if (qIdx !== -1) {
    const usp = new URLSearchParams(rawUrl.slice(qIdx + 1));
    usp.forEach((v, k) => {
      query[k] = v;
    });
  }
  const method = String(raw.method || 'GET').toUpperCase();
  let parsedJson: unknown = raw.json ?? null;
  if (parsedJson === null && typeof raw.body === 'string') {
    const trimmed = raw.body.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        parsedJson = JSON.parse(trimmed);
      } catch {
        // ignore invalid JSON body
      }
    }
  }
  const baseReq: Record<string, unknown> = {
    method,
    path: cleanPath,
    url: rawUrl,
    params: {},
    query,
    headers: raw.headers && typeof raw.headers === 'object' ? raw.headers : {},
    body: raw.body ?? '',
    json: parsedJson,
  };
  const runRoutes = (curReq: Record<string, unknown>) => {
    const curPath = String(curReq.path || cleanPath);
    const curMethod = String(curReq.method || method).toUpperCase();
    for (const rt of router.routes) {
      if (rt.method !== '*' && rt.method !== curMethod) continue;
      const params = matchRoutePath(rt.pattern, curPath);
      if (!params) continue;
      const matchedReq = { ...curReq, params };
      return normalizeHttpOutput(callFn(rt.handler, matchedReq));
    }
    return makeJsonResponse(404, { error: 'Not Found', method: curMethod, path: curPath });
  };
  const allMws = Array.isArray(router.middlewares) ? router.middlewares : [];
  const activeMws = allMws.filter(
    (m) => !m.prefix || m.prefix === '/' || cleanPath === m.prefix || cleanPath.startsWith(m.prefix + '/')
  );
  const step = (idx: number, curReq: Record<string, unknown>): ReturnType<typeof makeJsonResponse> => {
    if (idx >= activeMws.length) return runRoutes(curReq);
    const nextFn = (nextReq?: Record<string, unknown>) =>
      step(idx + 1, nextReq && typeof nextReq === 'object' && !Array.isArray(nextReq) ? nextReq : curReq);
    return normalizeHttpOutput(callFn(activeMws[idx].handler, curReq, nextFn));
  };
  return step(0, baseReq);
}

export function urlEncodeStr(text: unknown): string {
  return encodeURIComponent(String(text ?? ''));
}

export function urlDecodeStr(text: unknown): string {
  return decodeURIComponent(String(text ?? '').replace(/\+/g, ' '));
}

export function queryParseMap(qs: unknown): Record<string, string> {
  const raw = String(qs ?? '').trim();
  const clean = raw.startsWith('?') ? raw.slice(1) : raw;
  const out: Record<string, string> = {};
  if (!clean) return out;
  new URLSearchParams(clean).forEach((v, k) => {
    out[k] = v;
  });
  return out;
}

export function queryStringifyMap(obj: unknown): string {
  const usp = new URLSearchParams();
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined && v !== null) usp.set(k, String(v));
    }
  }
  return usp.toString();
}

export function validatePayload(data: unknown, schema: unknown) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    throw new Error('validate() expects (dataMap, schemaMap).');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, errors: ['Expected an object payload.'], data: {} };
  }
  const rec = data as Record<string, unknown>;
  const errors: string[] = [];
  for (const [field, rawRule] of Object.entries(schema as Record<string, unknown>)) {
    const rule: Record<string, unknown> =
      typeof rawRule === 'string'
        ? { type: rawRule, required: true }
        : rawRule && typeof rawRule === 'object'
        ? (rawRule as Record<string, unknown>)
        : {};
    const val = Object.prototype.hasOwnProperty.call(rec, field) ? rec[field] : undefined;
    const missing = val === undefined || val === null || val === '';
    if (missing) {
      if (rule.required) errors.push(`${field} is required`);
      continue;
    }
    if (rule.type) {
      let typeOk = true;
      if (rule.type === 'str') typeOk = typeof val === 'string';
      else if (rule.type === 'int') typeOk = typeof val === 'number' && Number.isInteger(val);
      else if (rule.type === 'float' || rule.type === 'num') typeOk = typeof val === 'number' && Number.isFinite(val);
      else if (rule.type === 'bool') typeOk = typeof val === 'boolean';
      else if (rule.type === 'list') typeOk = Array.isArray(val);
      else if (rule.type === 'map') typeOk = Boolean(val) && typeof val === 'object' && !Array.isArray(val);
      if (!typeOk) {
        errors.push(`${field} must be ${rule.type}`);
        continue;
      }
    }
    if (typeof val === 'number') {
      if (rule.min !== undefined && val < Number(rule.min)) errors.push(`${field} must be >= ${rule.min}`);
      if (rule.max !== undefined && val > Number(rule.max)) errors.push(`${field} must be <= ${rule.max}`);
    }
    if (typeof val === 'string' || Array.isArray(val)) {
      if (rule.min_len !== undefined && val.length < Number(rule.min_len)) errors.push(`${field} length must be >= ${rule.min_len}`);
      if (rule.max_len !== undefined && val.length > Number(rule.max_len)) errors.push(`${field} length must be <= ${rule.max_len}`);
    }
    if (typeof val === 'string') {
      if (rule.contains !== undefined && !val.includes(String(rule.contains))) errors.push(`${field} must contain "${rule.contains}"`);
      if (rule.pattern !== undefined && !new RegExp(String(rule.pattern)).test(val)) errors.push(`${field} format is invalid`);
    }
    if (Array.isArray(rule.enum) && !rule.enum.includes(val)) {
      errors.push(`${field} must be one of: ${rule.enum.join(', ')}`);
    }
  }
  return { ok: errors.length === 0, errors, data };
}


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
}
function __ok(value) { return { __tag: 'Ok', ok: true, value: value === undefined ? null : value }; }
function __err(error) { return { __tag: 'Err', ok: false, error: error === undefined ? null : error }; }
function __some(value) { return { __tag: 'Some', some: true, value: value === undefined ? null : value }; }
function __none() { return { __tag: 'None', some: false, value: null }; }
function __isOk(v) { return Boolean(v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')); }
function __isErr(v) { return Boolean(v && typeof v === 'object' && (v.__tag === 'Err' || v.__tag === 'None')); }
function __unwrapOr(v, fallback) {
  if (v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')) return v.value;
  return fallback === undefined ? null : fallback;
}
function __resultUnwrap(v) {
  if (v && typeof v === 'object' && (v.__tag === 'Ok' || v.__tag === 'Some')) return v.value;
  if (v && typeof v === 'object' && v.__tag === 'Err') throw new Error('Unwrapped Err: ' + String(v.error));
  if (v && typeof v === 'object' && v.__tag === 'None') throw new Error('Unwrapped None value.');
  throw new Error('result_unwrap() expects an Ok, Err, Some, or None value.');
}
function __rateLimiter(maxReqs, windowMs) {
  const max = Math.max(1, Math.trunc(Number(maxReqs || 1)));
  const win = Math.max(1, Math.trunc(Number(windowMs || 1000)));
  return { max, window_ms: win, hits: {} };
}
function __allowRequest(limiter, key, nowMs) {
  if (!limiter || typeof limiter !== 'object') throw new Error('allow_request() expects a limiter from rate_limiter().');
  const k = String(key === undefined || key === null ? 'global' : key);
  const now = nowMs === undefined || nowMs === null ? Date.now() : Number(nowMs);
  const win = Math.max(1, Number(limiter.window_ms || 1000));
  const max = Math.max(1, Number(limiter.max || 1));
  if (!limiter.hits || typeof limiter.hits !== 'object') limiter.hits = {};
  const cutoff = now - win;
  const prev = Array.isArray(limiter.hits[k]) ? limiter.hits[k] : [];
  const kept = prev.filter((ts) => ts > cutoff);
  if (kept.length >= max) {
    limiter.hits[k] = kept;
    const resetMs = Math.max(0, Math.round(kept[0] + win - now));
    return { allowed: false, remaining: 0, reset_ms: resetMs };
  }
  kept.push(now);
  limiter.hits[k] = kept;
  const resetMs = Math.max(0, Math.round(kept[0] + win - now));
  return { allowed: true, remaining: Math.max(0, max - kept.length), reset_ms: resetMs };
}
function __eventBus() { return { __bus: true, handlers: {} }; }
function __onEvent(bus, topic, handler) {
  if (!bus || typeof bus !== 'object') throw new Error('on_event() expects a bus from event_bus().');
  const t = String(topic || '');
  if (!bus.handlers || typeof bus.handlers !== 'object') bus.handlers = {};
  if (!Array.isArray(bus.handlers[t])) bus.handlers[t] = [];
  bus.handlers[t].push(handler);
  return bus;
}
function __emitEvent(bus, topic, payload, callFn) {
  if (!bus || typeof bus !== 'object') throw new Error('emit_event() expects a bus from event_bus().');
  const t = String(topic || '');
  const list = bus.handlers && Array.isArray(bus.handlers[t]) ? bus.handlers[t] : [];
  const results = [];
  for (let i = 0; i < list.length; i++) results.push(callFn(list[i], payload === undefined ? null : payload));
  return results;
}
function __percentile(list, p) {
  if (!Array.isArray(list) || list.length === 0) throw new Error('percentile() requires a non-empty list of numbers.');
  const sorted = list.map((x) => Number(x)).sort((a, b) => a - b);
  const clamped = Math.max(0, Math.min(100, Number(p)));
  if (sorted.length === 1) return sorted[0];
  const idx = (clamped / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return Number((sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)).toFixed(10));
}
function __freq(list) {
  if (!Array.isArray(list)) throw new Error('freq() requires a list.');
  const out = {};
  for (let i = 0; i < list.length; i++) {
    const k = String(list[i]);
    out[k] = (Object.prototype.hasOwnProperty.call(out, k) ? out[k] : 0) + 1;
  }
  return out;
}
function __take(list, n) {
  const count = Math.max(0, Math.trunc(Number(n || 0)));
  if (typeof list === 'string') return list.slice(0, count);
  if (!Array.isArray(list)) throw new Error('take() requires a list or string.');
  return list.slice(0, count);
}
function __drop(list, n) {
  const count = Math.max(0, Math.trunc(Number(n || 0)));
  if (typeof list === 'string') return list.slice(count);
  if (!Array.isArray(list)) throw new Error('drop() requires a list or string.');
  return list.slice(count);
}
function __escapeHtml(text) {
  return String(text === undefined || text === null ? '' : text)
    .split('&').join('&amp;')
    .split('<').join('&lt;')
    .split('>').join('&gt;')
    .split('"').join('&quot;')
    .split("'").join('&#39;');
}
function __template(str, vars) {
  const src = String(str === undefined || str === null ? '' : str);
  const data = vars && typeof vars === 'object' ? vars : {};
  let out = '';
  let i = 0;
  while (i < src.length) {
    const open = src.indexOf('{{', i);
    if (open === -1) { out += src.slice(i); break; }
    out += src.slice(i, open);
    const close = src.indexOf('}}', open + 2);
    if (close === -1) { out += src.slice(open); break; }
    const key = src.slice(open + 2, close).trim();
    const parts = key.split('.');
    let cur = data;
    for (let p = 0; p < parts.length; p++) {
      if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, parts[p])) cur = cur[parts[p]];
      else { cur = undefined; break; }
    }
    out += cur === undefined || cur === null ? '' : String(cur);
    i = close + 2;
  }
  return out;
}
function __pathJoin(parts) {
  const raw = [];
  for (let i = 0; i < parts.length; i++) {
    const s = String(parts[i] === undefined || parts[i] === null ? '' : parts[i]).split(String.fromCharCode(92)).join('/');
    if (s) raw.push(s);
  }
  if (raw.length === 0) return '.';
  const absolute = raw[0].startsWith('/');
  const segs = [];
  for (let i = 0; i < raw.length; i++) {
    const pieces = raw[i].split('/');
    for (let j = 0; j < pieces.length; j++) {
      const seg = pieces[j];
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        if (segs.length > 0 && segs[segs.length - 1] !== '..') segs.pop();
        else if (!absolute) segs.push('..');
      } else {
        segs.push(seg);
      }
    }
  }
  const joined = (absolute ? '/' : '') + segs.join('/');
  return joined || (absolute ? '/' : '.');
}
function __semverCompare(a, b) {
  const parse = (v) => {
    const s = String(v || '').trim();
    const noV = s.startsWith('v') || s.startsWith('V') ? s.slice(1) : s;
    const base = noV.split('-')[0].split('+')[0].split('.');
    return [Number(base[0] || 0), Number(base[1] || 0), Number(base[2] || 0)];
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
}
function __durationMs(spec) {
  if (typeof spec === 'number' && Number.isFinite(spec)) return Math.round(spec);
  const s = String(spec || '').trim().toLowerCase();
  if (!s) throw new Error('duration_ms() requires a duration string like "5s" or "2m".');
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if ((c >= '0' && c <= '9') || c === '.' || (i === 0 && c === '-')) i++;
    else break;
  }
  const num = Number(s.slice(0, i));
  const unit = s.slice(i).trim() || 'ms';
  if (!Number.isFinite(num)) throw new Error('Invalid duration value: "' + s + '".');
  const mult = unit === 'ms' ? 1 : unit === 's' ? 1000 : unit === 'm' ? 60000 : unit === 'h' ? 3600000 : unit === 'd' ? 86400000 : NaN;
  if (Number.isNaN(mult)) throw new Error('Unknown duration unit "' + unit + '". Use ms, s, m, h, or d.');
  return Math.round(num * mult);
}
function __bytesFormat(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0 B';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = abs;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) { val /= 1024; u++; }
  return sign + (u === 0 ? String(Math.round(val)) : val.toFixed(1)) + ' ' + units[u];
}
function __globMatch(pattern, text) {
  const p = String(pattern === undefined || pattern === null ? '' : pattern);
  const t = String(text === undefined || text === null ? '' : text);
  const memo = new Map();
  const dp = (pi, ti) => {
    const key = pi + ':' + ti;
    if (memo.has(key)) return memo.get(key);
    let res = false;
    if (pi === p.length) res = ti === t.length;
    else if (p[pi] === '*' && p[pi + 1] === '*') {
      let np = pi;
      while (p[np] === '*') np++;
      res = dp(np, ti) || (ti < t.length && dp(pi, ti + 1));
    } else if (p[pi] === '*') {
      res = dp(pi + 1, ti) || (ti < t.length && t[ti] !== '/' && dp(pi, ti + 1));
    } else if (p[pi] === '?') {
      res = ti < t.length && t[ti] !== '/' && dp(pi + 1, ti + 1);
    } else {
      res = ti < t.length && p[pi] === t[ti] && dp(pi + 1, ti + 1);
    }
    memo.set(key, res);
    return res;
  };
  return dp(0, 0);
}
function __tryProp(v) {
  if (v && typeof v === 'object') {
    if (v.__tag === 'Ok' || v.__tag === 'Some') return v.value;
    if (v.__tag === 'Err' || v.__tag === 'None') {
      const e = new Error('The "?" operator can only be used inside a function.');
      e.__kovrent_prop = true;
      e.value = v;
      throw e;
    }
  }
  throw new Error('The "?" operator requires a Result (ok/err) or Option (some/none) value.');
}
function __deepFreeze(val) {
  if (!val || typeof val !== 'object') return val;
  if (Object.isFrozen(val)) return val;
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) __deepFreeze(val[i]);
  } else {
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) __deepFreeze(val[keys[i]]);
  }
  return Object.freeze(val);
}
function __isFrozen(val) {
  if (!val || typeof val !== 'object') return true;
  return Object.isFrozen(val);
}
function __deepClone(val) {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(__deepClone);
  const out = {};
  const keys = Object.keys(val);
  for (let i = 0; i < keys.length; i++) out[keys[i]] = __deepClone(val[keys[i]]);
  return out;
}
function __deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!__deepEqual(a[i], b[i])) return false;
    return true;
  }
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
    if (!__deepEqual(a[k], b[k])) return false;
  }
  return true;
}
function __optionFrom(val) {
  return val === null || val === undefined ? __none() : __some(val);
}
function __tableCreate(name, columns) {
  const cols = Array.isArray(columns) ? columns.map((c) => String(c)) : [];
  return { __kovrent_table: true, name: String(name || 'table'), columns: cols, rows: [], next_id: 1 };
}
function __tableMatchWhere(row, where) {
  if (where === null || where === undefined) return true;
  if (typeof where === 'function') return Boolean(where(row));
  if (typeof where === 'object' && !Array.isArray(where)) {
    const keys = Object.keys(where);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!__deepEqual(row[k], where[k])) return false;
    }
    return true;
  }
  return false;
}
function __tableInsert(tbl, row) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_insert() expects a table created by table_create().');
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('table_insert() expects a row map.');
  const rec = {};
  const cols = Array.isArray(tbl.columns) ? tbl.columns : [];
  for (let i = 0; i < cols.length; i++) rec[cols[i]] = null;
  const keys = Object.keys(row);
  for (let i = 0; i < keys.length; i++) rec[keys[i]] = __deepClone(row[keys[i]]);
  if (rec.id === undefined || rec.id === null) {
    rec.id = tbl.next_id || 1;
    tbl.next_id = rec.id + 1;
  } else if (typeof rec.id === 'number' && rec.id >= (tbl.next_id || 1)) {
    tbl.next_id = rec.id + 1;
  }
  tbl.rows.push(rec);
  return __deepClone(rec);
}
function __tableSelect(tbl, opts) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_select() expects a table created by table_create().');
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
  let res = tbl.rows.filter((r) => __tableMatchWhere(r, o.where));
  if (o.order_by) {
    const col = String(o.order_by);
    const dir = o.desc ? -1 : 1;
    res = res.slice().sort((a, b) => {
      const va = a[col], vb = b[col];
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
  }
  const offset = typeof o.offset === 'number' && o.offset > 0 ? Math.trunc(o.offset) : 0;
  if (offset > 0) res = res.slice(offset);
  if (typeof o.limit === 'number' && o.limit >= 0) res = res.slice(0, Math.trunc(o.limit));
  if (Array.isArray(o.columns) && o.columns.length > 0) {
    const proj = o.columns.map((c) => String(c));
    return res.map((r) => {
      const out = {};
      for (let i = 0; i < proj.length; i++) out[proj[i]] = __deepClone(r[proj[i]] ?? null);
      return out;
    });
  }
  return res.map((r) => __deepClone(r));
}
function __tableUpdate(tbl, where, patch) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_update() expects a table created by table_create().');
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('table_update() expects a patch map.');
  let count = 0;
  const pkeys = Object.keys(patch);
  for (let i = 0; i < tbl.rows.length; i++) {
    const r = tbl.rows[i];
    if (__tableMatchWhere(r, where)) {
      for (let j = 0; j < pkeys.length; j++) r[pkeys[j]] = __deepClone(patch[pkeys[j]]);
      count++;
    }
  }
  return count;
}
function __tableDelete(tbl, where) {
  if (!tbl || !Array.isArray(tbl.rows)) throw new Error('table_delete() expects a table created by table_create().');
  const before = tbl.rows.length;
  tbl.rows = tbl.rows.filter((r) => !__tableMatchWhere(r, where));
  return before - tbl.rows.length;
}
function __tableJoin(leftTbl, rightTbl, leftKey, rightKey, kind) {
  if (!leftTbl || !Array.isArray(leftTbl.rows) || !rightTbl || !Array.isArray(rightTbl.rows)) {
    throw new Error('table_join() expects two tables created by table_create().');
  }
  const lk = String(leftKey), rk = String(rightKey || leftKey);
  const mode = kind ? String(kind).toLowerCase() : 'inner';
  const rPrefix = String(rightTbl.name || 'right') + '_';
  const out = [];
  for (let i = 0; i < leftTbl.rows.length; i++) {
    const lr = leftTbl.rows[i];
    let matched = false;
    for (let j = 0; j < rightTbl.rows.length; j++) {
      const rr = rightTbl.rows[j];
      if (__deepEqual(lr[lk], rr[rk])) {
        matched = true;
        const merged = __deepClone(lr);
        const rkeys = Object.keys(rr);
        for (let k = 0; k < rkeys.length; k++) {
          const key = rkeys[k];
          merged[Object.prototype.hasOwnProperty.call(merged, key) ? rPrefix + key : key] = __deepClone(rr[key]);
        }
        out.push(merged);
      }
    }
    if (!matched && mode === 'left') out.push(__deepClone(lr));
  }
  return out;
}
function __htmlRaw(html) {
  return { __raw_html: true, html: String(html ?? '') };
}
function __htmlRenderChild(c) {
  if (c === null || c === undefined || c === false) return '';
  if (Array.isArray(c)) return c.map(__htmlRenderChild).join('');
  if (typeof c === 'object' && c.__raw_html) return String(c.html);
  return __escapeHtml(String(c));
}
function __htmlEl(tag, attrs, children) {
  const rawTag = String(tag || 'div').toLowerCase();
  let safeTag = '';
  for (let i = 0; i < rawTag.length; i++) {
    const ch = rawTag[i];
    if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '-') safeTag += ch;
  }
  if (!safeTag) safeTag = 'div';
  let attrStr = '';
  if (attrs && typeof attrs === 'object' && !Array.isArray(attrs)) {
    const keys = Object.keys(attrs);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (v === true) attrStr += ' ' + __escapeHtml(k);
      else attrStr += ' ' + __escapeHtml(k) + '="' + __escapeHtml(String(v)) + '"';
    }
  }
  const voids = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  if (voids[safeTag]) return __htmlRaw('<' + safeTag + attrStr + '>');
  const inner = children === undefined ? '' : __htmlRenderChild(children);
  return __htmlRaw('<' + safeTag + attrStr + '>' + inner + '</' + safeTag + '>');
}
function __htmlDoc(title, body, opts) {
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
  const lang = o.lang ? __escapeHtml(String(o.lang)) : 'en';
  const desc = o.description ? '<meta name="description" content="' + __escapeHtml(String(o.description)) + '">' : '';
  const style = o.css ? '<style>' + String(o.css) + '</style>' : '';
  const script = o.script ? '<script>' + String(o.script) + '</script>' : '';
  const bodyHtml = body && typeof body === 'object' && body.__raw_html ? String(body.html) : __htmlRenderChild(body);
  return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + __escapeHtml(String(title ?? '')) + '</title>' + desc + style + '</head><body>' + bodyHtml + script + '</body></html>';
}
function __mdInline(src) {
  const bt = String.fromCharCode(96);
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === bt) {
      const end = src.indexOf(bt, i + 1);
      if (end > i) {
        out += '<code>' + __escapeHtml(src.slice(i + 1, end)) + '</code>';
        i = end + 1;
        continue;
      }
    }
    if (src[i] === '*' && src[i + 1] === '*') {
      const end = src.indexOf('**', i + 2);
      if (end > i + 1) {
        out += '<strong>' + __mdInline(src.slice(i + 2, end)) + '</strong>';
        i = end + 2;
        continue;
      }
    }
    if (src[i] === '*') {
      const end = src.indexOf('*', i + 1);
      if (end > i) {
        out += '<em>' + __mdInline(src.slice(i + 1, end)) + '</em>';
        i = end + 1;
        continue;
      }
    }
    if (src[i] === '[') {
      const mid = src.indexOf('](', i + 1);
      const end = mid > i ? src.indexOf(')', mid + 2) : -1;
      if (mid > i && end > mid + 1) {
        const label = src.slice(i + 1, mid);
        const rawUrl = src.slice(mid + 2, end).trim();
        const lower = rawUrl.toLowerCase();
        const safe = lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('/') || lower.startsWith('#') || lower.startsWith('./') || lower.startsWith('../');
        const href = safe ? __escapeHtml(rawUrl) : '#';
        out += '<a href="' + href + '">' + __mdInline(label) + '</a>';
        i = end + 1;
        continue;
      }
    }
    out += __escapeHtml(src[i]);
    i++;
  }
  return out;
}
function __markdownToHtml(md) {
  const nl = String.fromCharCode(10);
  const cr = String.fromCharCode(13);
  const fence = String.fromCharCode(96, 96, 96);
  const lines = String(md ?? '').split(cr).join('').split(nl);
  const out = [];
  let inCode = false;
  let codeLines = [];
  let inList = false;
  const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith(fence)) {
      closeList();
      if (!inCode) { inCode = true; codeLines = []; }
      else { inCode = false; out.push('<pre><code>' + __escapeHtml(codeLines.join(nl)) + '</code></pre>'); }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }
    const tr = line.trim();
    if (!tr) { closeList(); continue; }
    if (tr.startsWith('#### ')) { closeList(); out.push('<h4>' + __mdInline(tr.slice(5)) + '</h4>'); }
    else if (tr.startsWith('### ')) { closeList(); out.push('<h3>' + __mdInline(tr.slice(4)) + '</h3>'); }
    else if (tr.startsWith('## ')) { closeList(); out.push('<h2>' + __mdInline(tr.slice(3)) + '</h2>'); }
    else if (tr.startsWith('# ')) { closeList(); out.push('<h1>' + __mdInline(tr.slice(2)) + '</h1>'); }
    else if (tr.startsWith('- ') || tr.startsWith('* ')) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push('<li>' + __mdInline(tr.slice(2)) + '</li>');
    } else {
      closeList();
      out.push('<p>' + __mdInline(tr) + '</p>');
    }
  }
  closeList();
  if (inCode) out.push('<pre><code>' + __escapeHtml(codeLines.join(nl)) + '</code></pre>');
  return out.join(nl);
}
function __cssRule(selector, props) {
  const decls = [];
  if (props && typeof props === 'object' && !Array.isArray(props)) {
    const keys = Object.keys(props);
    for (let i = 0; i < keys.length; i++) {
      decls.push(String(keys[i]) + ': ' + String(props[keys[i]]) + ';');
    }
  }
  return String(selector) + ' { ' + decls.join(' ') + ' }';
}
function __csvEscapeCell(val) {
  const nl = String.fromCharCode(10);
  const cr = String.fromCharCode(13);
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes(nl) || s.includes(cr)) {
    return '"' + s.split('"').join('""') + '"';
  }
  return s;
}
function __csvStringify(rows, headers) {
  const nl = String.fromCharCode(10);
  if (!Array.isArray(rows) || rows.length === 0) {
    return Array.isArray(headers) ? headers.map(__csvEscapeCell).join(',') : '';
  }
  const first = rows[0];
  if (Array.isArray(first)) {
    const lines = [];
    if (Array.isArray(headers) && headers.length > 0) lines.push(headers.map(__csvEscapeCell).join(','));
    for (let i = 0; i < rows.length; i++) lines.push((Array.isArray(rows[i]) ? rows[i] : [rows[i]]).map(__csvEscapeCell).join(','));
    return lines.join(nl);
  }
  const cols = Array.isArray(headers) && headers.length > 0 ? headers.map(String) : Object.keys(first || {});
  const lines = [cols.map(__csvEscapeCell).join(',')];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] || {};
    lines.push(cols.map((c) => __csvEscapeCell(r[c])).join(','));
  }
  return lines.join(nl);
}
function __chunk(list, size) {
  if (!Array.isArray(list)) return [];
  const n = Math.max(1, Math.trunc(Number(size) || 1));
  const out = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}
function __pivotSum(rows, groupKey, valueKey) {
  const out = {};
  if (!Array.isArray(rows)) return out;
  const gk = String(groupKey), vk = String(valueKey);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || typeof r !== 'object') continue;
    const g = String(r[gk] ?? 'null');
    const v = Number(r[vk] ?? 0);
    out[g] = Number(((out[g] || 0) + (Number.isFinite(v) ? v : 0)).toFixed(10));
  }
  return out;
}
function __pluck(rows, key) {
  if (!Array.isArray(rows)) return [];
  const k = String(key);
  return rows.map((r) => (r && typeof r === 'object' ? (r[k] ?? null) : null));
}
function __flattenDeep(list) {
  if (!Array.isArray(list)) return [list];
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const el = list[i];
    if (Array.isArray(el)) {
      const sub = __flattenDeep(el);
      for (let j = 0; j < sub.length; j++) out.push(sub[j]);
    } else out.push(el);
  }
  return out;
}
function __slugify(text) {
  const s = String(text ?? '').toLowerCase();
  let out = '';
  let lastDash = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) { out += c; lastDash = false; }
    else if (!lastDash && out.length > 0) { out += '-'; lastDash = true; }
  }
  while (out.endsWith('-')) out = out.slice(0, -1);
  return out;
}
function __cronFieldVals(part, min, max) {
  const set = {};
  const chunks = String(part || '').split(',');
  for (let i = 0; i < chunks.length; i++) {
    const raw = chunks[i].trim();
    if (!raw) return null;
    let rangePart = raw;
    let step = 1;
    if (raw.includes('/')) {
      const sp = raw.split('/');
      if (sp.length !== 2) return null;
      rangePart = sp[0];
      step = Number(sp[1]);
      if (!Number.isInteger(step) || step <= 0) return null;
    }
    let lo = min, hi = max;
    if (rangePart !== '*') {
      if (rangePart.includes('-')) {
        const rp = rangePart.split('-');
        if (rp.length !== 2) return null;
        lo = Number(rp[0]); hi = Number(rp[1]);
      } else {
        lo = Number(rangePart); hi = raw.includes('/') ? max : lo;
      }
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) return null;
    }
    for (let v = lo; v <= hi; v += step) set[v] = true;
  }
  return Object.keys(set).map(Number).sort((a, b) => a - b);
}
function __cronParse(expr) {
  const parts = String(expr ?? '').trim().split(' ').filter((x) => x.length > 0);
  if (parts.length !== 5) return { valid: false, error: 'Cron expression must have 5 fields (min hour dom month dow).' };
  const minute = __cronFieldVals(parts[0], 0, 59);
  const hour = __cronFieldVals(parts[1], 0, 23);
  const dom = __cronFieldVals(parts[2], 1, 31);
  const month = __cronFieldVals(parts[3], 1, 12);
  const dow = __cronFieldVals(parts[4], 0, 6);
  if (!minute || !hour || !dom || !month || !dow) return { valid: false, error: 'Invalid cron field value.' };
  return { valid: true, minute, hour, dom, month, dow };
}
function __cronMatches(expr, isoOrMs) {
  const parsed = __cronParse(expr);
  if (!parsed.valid) return false;
  const d = isoOrMs === undefined || isoOrMs === null ? new Date() : new Date(isoOrMs);
  if (Number.isNaN(d.getTime())) return false;
  return (
    parsed.minute.includes(d.getUTCMinutes()) &&
    parsed.hour.includes(d.getUTCHours()) &&
    parsed.dom.includes(d.getUTCDate()) &&
    parsed.month.includes(d.getUTCMonth() + 1) &&
    parsed.dow.includes(d.getUTCDay())
  );
}
function __diffLines(oldText, newText) {
  const nl = String.fromCharCode(10);
  const cr = String.fromCharCode(13);
  const a = String(oldText ?? '').split(cr).join('').split(nl);
  const b = String(newText ?? '').split(cr).join('').split(nl);
  const m = a.length, n = b.length;
  const dp = [];
  for (let i = 0; i <= m; i++) dp.push(new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { out.push({ type: 'same', line: j + 1, text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
    else { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
  }
  while (i < m) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
  while (j < n) { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
  return out;
}
function __graphNew(directed) {
  return { __type: 'graph', directed: directed === undefined || directed === null ? true : Boolean(directed), nodes: [], adj: {} };
}
function __graphAddEdge(g, from, to, weight) {
  const u = String(from), v = String(to), w = weight === undefined || weight === null ? 1 : Number(weight);
  if (!g.nodes.includes(u)) g.nodes.push(u);
  if (!g.nodes.includes(v)) g.nodes.push(v);
  if (!g.adj[u]) g.adj[u] = [];
  if (!g.adj[v]) g.adj[v] = [];
  g.adj[u].push({ to: v, weight: w });
  if (!g.directed) g.adj[v].push({ to: u, weight: w });
  return g;
}
function __graphBfs(g, start) {
  const s = String(start);
  if (!g || !g.adj || !Object.prototype.hasOwnProperty.call(g.adj, s)) return g && g.nodes && g.nodes.includes(s) ? [s] : [];
  const seen = {};
  seen[s] = true;
  const q = [s], out = [];
  while (q.length > 0) {
    const cur = q.shift();
    out.push(cur);
    const edges = g.adj[cur] || [];
    for (let i = 0; i < edges.length; i++) {
      const nxt = edges[i].to;
      if (!seen[nxt]) { seen[nxt] = true; q.push(nxt); }
    }
  }
  return out;
}
function __graphShortestPath(g, start, goal) {
  const s = String(start), t = String(goal);
  if (!g || !g.nodes || !g.nodes.includes(s) || !g.nodes.includes(t)) return { found: false, distance: null, path: [] };
  const dist = {}, prev = {}, unvisited = g.nodes.slice();
  for (let i = 0; i < unvisited.length; i++) dist[unvisited[i]] = Infinity;
  dist[s] = 0;
  while (unvisited.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < unvisited.length; i++) {
      if (dist[unvisited[i]] < dist[unvisited[bestIdx]]) bestIdx = i;
    }
    const u = unvisited.splice(bestIdx, 1)[0];
    if (dist[u] === Infinity) break;
    if (u === t) break;
    const edges = g.adj[u] || [];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const alt = dist[u] + e.weight;
      if (alt < dist[e.to]) { dist[e.to] = alt; prev[e.to] = u; }
    }
  }
  if (dist[t] === Infinity) return { found: false, distance: null, path: [] };
  const path = [];
  let cur = t;
  while (cur !== undefined) {
    path.unshift(cur);
    cur = prev[cur];
  }
  return { found: true, distance: Math.round(dist[t] * 10000) / 10000, path };
}
function __graphTopoSort(g) {
  if (!g || !g.nodes) return __err('Invalid graph.');
  const indeg = {};
  for (let i = 0; i < g.nodes.length; i++) indeg[g.nodes[i]] = 0;
  for (let i = 0; i < g.nodes.length; i++) {
    const edges = g.adj[g.nodes[i]] || [];
    for (let j = 0; j < edges.length; j++) indeg[edges[j].to] = (indeg[edges[j].to] || 0) + 1;
  }
  const q = [];
  for (let i = 0; i < g.nodes.length; i++) { if (indeg[g.nodes[i]] === 0) q.push(g.nodes[i]); }
  const out = [];
  while (q.length > 0) {
    const u = q.shift();
    out.push(u);
    const edges = g.adj[u] || [];
    for (let j = 0; j < edges.length; j++) {
      const v = edges[j].to;
      indeg[v]--;
      if (indeg[v] === 0) q.push(v);
    }
  }
  if (out.length !== g.nodes.length) return __err('Cycle detected in graph.');
  return __ok(out);
}
function __fsmCreate(initial, transitions) {
  const init = String(initial);
  const tr = transitions && typeof transitions === 'object' ? __deepClone(transitions) : {};
  return { __type: 'fsm', state: init, transitions: tr, history: [init] };
}
function __fsmCan(fsm, event) {
  if (!fsm || !fsm.transitions) return false;
  const ev = String(event);
  const curMap = fsm.transitions[fsm.state];
  return Boolean(curMap && typeof curMap === 'object' && Object.prototype.hasOwnProperty.call(curMap, ev));
}
function __fsmSend(fsm, event) {
  const ev = String(event);
  if (!__fsmCan(fsm, ev)) return __err('No transition for event "' + ev + '" from state "' + String(fsm && fsm.state) + '".');
  const next = String(fsm.transitions[fsm.state][ev]);
  fsm.state = next;
  if (!Array.isArray(fsm.history)) fsm.history = [];
  fsm.history.push(next);
  return __ok(next);
}
function __cacheCreate(capacity) {
  const cap = Math.max(1, Math.trunc(Number(capacity) || 1));
  return { __type: 'cache', capacity: cap, order: [], data: {} };
}
function __cacheSet(cache, key, value) {
  const k = String(key);
  const idx = cache.order.indexOf(k);
  if (idx !== -1) cache.order.splice(idx, 1);
  cache.order.push(k);
  cache.data[k] = value;
  while (cache.order.length > cache.capacity) {
    const oldest = cache.order.shift();
    delete cache.data[oldest];
  }
  return value;
}
function __cacheGet(cache, key) {
  const k = String(key);
  if (!Object.prototype.hasOwnProperty.call(cache.data, k)) return null;
  const idx = cache.order.indexOf(k);
  if (idx !== -1) cache.order.splice(idx, 1);
  cache.order.push(k);
  return cache.data[k];
}
function __levenshtein(aRaw, bRaw) {
  const a = String(aRaw ?? ''), b = String(bRaw ?? '');
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev; prev = curr; curr = tmp;
  }
  return prev[n];
}
function __tokenizeWords(text) {
  const s = String(text ?? '').toLowerCase();
  const out = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const isAlnum = (c >= 97 && c <= 122) || (c >= 48 && c <= 57);
    if (isAlnum) cur += s[i];
    else if (cur.length > 0) { out.push(cur); cur = ''; }
  }
  if (cur.length > 0) out.push(cur);
  return out;
}
function __fuzzySearch(items, query, key) {
  const list = Array.isArray(items) ? items : [];
  const q = String(query ?? '').toLowerCase().trim();
  if (!q) return list.map((item) => ({ item, score: 1 }));
  const scored = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const text = String(key && item && typeof item === 'object' ? (item[key] ?? '') : item).toLowerCase();
    let score = 0;
    if (text === q) score = 100;
    else if (text.startsWith(q)) score = 80 + Math.round((q.length / Math.max(1, text.length)) * 15);
    else if (text.includes(q)) score = 55 + Math.round((q.length / Math.max(1, text.length)) * 20);
    else {
      let qi = 0;
      for (let ti = 0; ti < text.length && qi < q.length; ti++) { if (text[ti] === q[qi]) qi++; }
      if (qi === q.length) score = 30 + Math.round((q.length / Math.max(1, text.length)) * 15);
      else {
        const dist = __levenshtein(q, text);
        const maxLen = Math.max(q.length, text.length);
        const sim = 1 - dist / Math.max(1, maxLen);
        if (sim >= 0.45) score = Math.round(sim * 29);
      }
    }
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}
function __bm25Search(docs, query, limit) {
  const list = Array.isArray(docs) ? docs : [];
  const qTerms = __tokenizeWords(query);
  const k = limit === undefined || limit === null ? 10 : Math.max(1, Math.trunc(Number(limit)));
  if (list.length === 0 || qTerms.length === 0) return [];
  const tokenized = list.map((d) => __tokenizeWords(d));
  const avgLen = tokenized.reduce((s, t) => s + t.length, 0) / list.length || 1;
  const df = {};
  for (let i = 0; i < tokenized.length; i++) {
    const uniq = {};
    for (let j = 0; j < tokenized[i].length; j++) uniq[tokenized[i][j]] = true;
    for (const w of Object.keys(uniq)) df[w] = (df[w] || 0) + 1;
  }
  const N = list.length, k1 = 1.5, b = 0.75;
  const scored = [];
  for (let i = 0; i < tokenized.length; i++) {
    const toks = tokenized[i];
    const tf = {};
    for (let j = 0; j < toks.length; j++) tf[toks[j]] = (tf[toks[j]] || 0) + 1;
    let score = 0;
    for (let j = 0; j < qTerms.length; j++) {
      const term = qTerms[j];
      const f = tf[term] || 0;
      if (f === 0) continue;
      const n = df[term] || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (toks.length / avgLen))));
    }
    if (score > 0) scored.push({ index: i, score: Math.round(score * 10000) / 10000, doc: list[i] });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}
function __matMul(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) throw new Error('mat_mul() expects two non-empty 2D lists.');
  const rowsA = a.length, colsA = a[0].length, rowsB = b.length, colsB = b[0].length;
  if (colsA !== rowsB) throw new Error('mat_mul() dimension mismatch: ' + rowsA + 'x' + colsA + ' vs ' + rowsB + 'x' + colsB);
  const out = [];
  for (let i = 0; i < rowsA; i++) {
    const row = [];
    for (let j = 0; j < colsB; j++) {
      let sum = 0;
      for (let p = 0; p < colsA; p++) sum += Number(a[i][p]) * Number(b[p][j]);
      row.push(Math.round(sum * 1e10) / 1e10);
    }
    out.push(row);
  }
  return out;
}
function __matTranspose(m) {
  if (!Array.isArray(m) || m.length === 0) return [];
  const rows = m.length, cols = Array.isArray(m[0]) ? m[0].length : 0;
  const out = [];
  for (let j = 0; j < cols; j++) {
    const row = [];
    for (let i = 0; i < rows; i++) row.push(m[i][j]);
    out.push(row);
  }
  return out;
}
function __rleEncode(text) {
  const s = String(text ?? '');
  if (!s.length) return '';
  let out = '', count = 1;
  for (let i = 1; i <= s.length; i++) {
    if (i < s.length && s[i] === s[i - 1]) count++;
    else { out += String(count) + ':' + s[i - 1]; count = 1; }
  }
  return out;
}
function __rleDecode(encoded) {
  const s = String(encoded ?? '');
  let out = '', i = 0;
  while (i < s.length) {
    let numStr = '';
    while (i < s.length && s[i] >= '0' && s[i] <= '9') { numStr += s[i]; i++; }
    if (!numStr || s[i] !== ':' || i + 1 >= s.length) throw new Error('Invalid RLE encoded string.');
    i++;
    const ch = s[i++];
    const count = Number(numStr);
    out += ch.repeat(count);
  }
  return out;
}
function __histogram(nums, bins) {
  const arr = (Array.isArray(nums) ? nums : []).map(Number).filter((x) => !Number.isNaN(x));
  const bCount = Math.max(1, Math.trunc(Number(bins) || 5));
  if (arr.length === 0) return [];
  let mn = arr[0], mx = arr[0];
  for (let i = 1; i < arr.length; i++) { if (arr[i] < mn) mn = arr[i]; if (arr[i] > mx) mx = arr[i]; }
  if (mn === mx) return [{ min: mn, max: mx, count: arr.length }];
  const width = (mx - mn) / bCount;
  const counts = new Array(bCount).fill(0);
  for (let i = 0; i < arr.length; i++) {
    let idx = Math.floor((arr[i] - mn) / width);
    if (idx >= bCount) idx = bCount - 1;
    counts[idx]++;
  }
  const out = [];
  for (let i = 0; i < bCount; i++) {
    out.push({
      min: Math.round((mn + i * width) * 10000) / 10000,
      max: Math.round((mn + (i + 1) * width) * 10000) / 10000,
      count: counts[i],
    });
  }
  return out;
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

export function makeOk(value: unknown) {
  return { __tag: 'Ok' as const, ok: true, value: value === undefined ? null : value };
}

export function makeErr(error: unknown) {
  return { __tag: 'Err' as const, ok: false, error: error === undefined ? null : error };
}

export function makeSome(value: unknown) {
  return { __tag: 'Some' as const, some: true, value: value === undefined ? null : value };
}

export function makeNone() {
  return { __tag: 'None' as const, some: false, value: null };
}

export function isTaggedOk(v: unknown): boolean {
  return Boolean(v && typeof v === 'object' && ((v as { __tag?: string }).__tag === 'Ok' || (v as { __tag?: string }).__tag === 'Some'));
}

export function isTaggedErr(v: unknown): boolean {
  return Boolean(v && typeof v === 'object' && ((v as { __tag?: string }).__tag === 'Err' || (v as { __tag?: string }).__tag === 'None'));
}

export function unwrapTaggedOr(v: unknown, fallback: unknown): unknown {
  if (isTaggedOk(v)) return (v as { value: unknown }).value;
  return fallback === undefined ? null : fallback;
}

export function unwrapTagged(v: unknown): unknown {
  if (isTaggedOk(v)) return (v as { value: unknown }).value;
  if (v && typeof v === 'object' && (v as { __tag?: string }).__tag === 'Err') {
    throw new Error(`Unwrapped Err: ${String((v as { error?: unknown }).error)}`);
  }
  if (v && typeof v === 'object' && (v as { __tag?: string }).__tag === 'None') {
    throw new Error('Unwrapped None value.');
  }
  throw new Error('result_unwrap() expects an Ok, Err, Some, or None value.');
}

export function createRateLimiter(maxReqs: unknown, windowMs: unknown) {
  return {
    max: Math.max(1, Math.trunc(Number(maxReqs || 1))),
    window_ms: Math.max(1, Math.trunc(Number(windowMs || 1000))),
    hits: {} as Record<string, number[]>,
  };
}

export function checkRateLimit(limiter: unknown, key: unknown, nowMs?: unknown) {
  if (!limiter || typeof limiter !== 'object') {
    throw new Error('allow_request() expects a limiter from rate_limiter().');
  }
  const lim = limiter as { max?: number; window_ms?: number; hits?: Record<string, number[]> };
  const k = String(key === undefined || key === null ? 'global' : key);
  const now = nowMs === undefined || nowMs === null ? Date.now() : Number(nowMs);
  const win = Math.max(1, Number(lim.window_ms || 1000));
  const max = Math.max(1, Number(lim.max || 1));
  if (!lim.hits || typeof lim.hits !== 'object') lim.hits = {};
  const cutoff = now - win;
  const prev = Array.isArray(lim.hits[k]) ? lim.hits[k] : [];
  const kept = prev.filter((ts) => ts > cutoff);
  if (kept.length >= max) {
    lim.hits[k] = kept;
    return { allowed: false, remaining: 0, reset_ms: Math.max(0, Math.round(kept[0] + win - now)) };
  }
  kept.push(now);
  lim.hits[k] = kept;
  return { allowed: true, remaining: Math.max(0, max - kept.length), reset_ms: Math.max(0, Math.round(kept[0] + win - now)) };
}

export function createEventBus() {
  return { __bus: true as const, handlers: {} as Record<string, unknown[]> };
}

export function registerBusHandler(bus: unknown, topic: unknown, handler: unknown) {
  if (!bus || typeof bus !== 'object') throw new Error('on_event() expects a bus from event_bus().');
  const b = bus as { handlers?: Record<string, unknown[]> };
  const t = String(topic || '');
  if (!b.handlers || typeof b.handlers !== 'object') b.handlers = {};
  if (!Array.isArray(b.handlers[t])) b.handlers[t] = [];
  b.handlers[t].push(handler);
  return bus;
}

export function emitBusEvent(bus: unknown, topic: unknown, payload: unknown, callFn: (fn: unknown, ...args: unknown[]) => unknown) {
  if (!bus || typeof bus !== 'object') throw new Error('emit_event() expects a bus from event_bus().');
  const b = bus as { handlers?: Record<string, unknown[]> };
  const t = String(topic || '');
  const list = b.handlers && Array.isArray(b.handlers[t]) ? b.handlers[t] : [];
  const results: unknown[] = [];
  for (let i = 0; i < list.length; i++) results.push(callFn(list[i], payload === undefined ? null : payload));
  return results;
}

export function calcPercentile(list: unknown, p: unknown): number {
  if (!Array.isArray(list) || list.length === 0) throw new Error('percentile() requires a non-empty list of numbers.');
  const sorted = list.map((x) => Number(x)).sort((a, b) => a - b);
  const clamped = Math.max(0, Math.min(100, Number(p)));
  if (sorted.length === 1) return sorted[0];
  const idx = (clamped / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return Number((sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)).toFixed(10));
}

export function countFreq(list: unknown): Record<string, number> {
  if (!Array.isArray(list)) throw new Error('freq() requires a list.');
  const out: Record<string, number> = {};
  for (let i = 0; i < list.length; i++) {
    const k = String(list[i]);
    out[k] = (Object.prototype.hasOwnProperty.call(out, k) ? out[k] : 0) + 1;
  }
  return out;
}

export function takeItems(list: unknown, n: unknown) {
  const count = Math.max(0, Math.trunc(Number(n || 0)));
  if (typeof list === 'string') return list.slice(0, count);
  if (!Array.isArray(list)) throw new Error('take() requires a list or string.');
  return list.slice(0, count);
}

export function dropItems(list: unknown, n: unknown) {
  const count = Math.max(0, Math.trunc(Number(n || 0)));
  if (typeof list === 'string') return list.slice(count);
  if (!Array.isArray(list)) throw new Error('drop() requires a list or string.');
  return list.slice(count);
}

export function escapeHtmlStr(text: unknown): string {
  return String(text === undefined || text === null ? '' : text)
    .split('&').join('&amp;')
    .split('<').join('&lt;')
    .split('>').join('&gt;')
    .split('"').join('&quot;')
    .split("'").join('&#39;');
}

export function renderTemplate(str: unknown, vars: unknown): string {
  const src = String(str === undefined || str === null ? '' : str);
  const data = vars && typeof vars === 'object' ? (vars as Record<string, unknown>) : {};
  let out = '';
  let i = 0;
  while (i < src.length) {
    const open = src.indexOf('{{', i);
    if (open === -1) { out += src.slice(i); break; }
    out += src.slice(i, open);
    const close = src.indexOf('}}', open + 2);
    if (close === -1) { out += src.slice(open); break; }
    const key = src.slice(open + 2, close).trim();
    const parts = key.split('.');
    let cur: unknown = data;
    for (let p = 0; p < parts.length; p++) {
      if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, parts[p])) {
        cur = (cur as Record<string, unknown>)[parts[p]];
      } else {
        cur = undefined;
        break;
      }
    }
    out += cur === undefined || cur === null ? '' : String(cur);
    i = close + 2;
  }
  return out;
}

export function joinPaths(parts: unknown[]): string {
  const raw: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const s = String(parts[i] === undefined || parts[i] === null ? '' : parts[i]).split(String.fromCharCode(92)).join('/');
    if (s) raw.push(s);
  }
  if (raw.length === 0) return '.';
  const absolute = raw[0].startsWith('/');
  const segs: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const pieces = raw[i].split('/');
    for (let j = 0; j < pieces.length; j++) {
      const seg = pieces[j];
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        if (segs.length > 0 && segs[segs.length - 1] !== '..') segs.pop();
        else if (!absolute) segs.push('..');
      } else {
        segs.push(seg);
      }
    }
  }
  const joined = (absolute ? '/' : '') + segs.join('/');
  return joined || (absolute ? '/' : '.');
}

export function compareSemver(a: unknown, b: unknown): number {
  const parse = (v: unknown) => {
    const s = String(v || '').trim();
    const noV = s.startsWith('v') || s.startsWith('V') ? s.slice(1) : s;
    const base = noV.split('-')[0].split('+')[0].split('.');
    return [Number(base[0] || 0), Number(base[1] || 0), Number(base[2] || 0)];
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
}

export function parseDurationMs(spec: unknown): number {
  if (typeof spec === 'number' && Number.isFinite(spec)) return Math.round(spec);
  const s = String(spec || '').trim().toLowerCase();
  if (!s) throw new Error('duration_ms() requires a duration string like "5s" or "2m".');
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if ((c >= '0' && c <= '9') || c === '.' || (i === 0 && c === '-')) i++;
    else break;
  }
  const num = Number(s.slice(0, i));
  const unit = s.slice(i).trim() || 'ms';
  if (!Number.isFinite(num)) throw new Error(`Invalid duration value: "${s}".`);
  const mult = unit === 'ms' ? 1 : unit === 's' ? 1000 : unit === 'm' ? 60000 : unit === 'h' ? 3600000 : unit === 'd' ? 86400000 : NaN;
  if (Number.isNaN(mult)) throw new Error(`Unknown duration unit "${unit}". Use ms, s, m, h, or d.`);
  return Math.round(num * mult);
}

export function formatBytes(n: unknown): string {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0 B';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = abs;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) { val /= 1024; u++; }
  return `${sign}${u === 0 ? String(Math.round(val)) : val.toFixed(1)} ${units[u]}`;
}

export function matchGlob(pattern: unknown, text: unknown): boolean {
  const p = String(pattern === undefined || pattern === null ? '' : pattern);
  const t = String(text === undefined || text === null ? '' : text);
  const memo = new Map<string, boolean>();
  const dp = (pi: number, ti: number): boolean => {
    const key = `${pi}:${ti}`;
    if (memo.has(key)) return memo.get(key)!;
    let res = false;
    if (pi === p.length) res = ti === t.length;
    else if (p[pi] === '*' && p[pi + 1] === '*') {
      let np = pi;
      while (p[np] === '*') np++;
      res = dp(np, ti) || (ti < t.length && dp(pi, ti + 1));
    } else if (p[pi] === '*') {
      res = dp(pi + 1, ti) || (ti < t.length && t[ti] !== '/' && dp(pi, ti + 1));
    } else if (p[pi] === '?') {
      res = ti < t.length && t[ti] !== '/' && dp(pi + 1, ti + 1);
    } else {
      res = ti < t.length && p[pi] === t[ti] && dp(pi + 1, ti + 1);
    }
    memo.set(key, res);
    return res;
  };
  return dp(0, 0);
}

export function deepFreezeVal<T>(val: T): T {
  if (!val || typeof val !== 'object') return val;
  if (Object.isFrozen(val)) return val;
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) deepFreezeVal(val[i]);
  } else {
    const rec = val as Record<string, unknown>;
    const keys = Object.keys(rec);
    for (let i = 0; i < keys.length; i++) deepFreezeVal(rec[keys[i]]);
  }
  return Object.freeze(val);
}

export function isFrozenVal(val: unknown): boolean {
  if (!val || typeof val !== 'object') return true;
  return Object.isFrozen(val);
}

export function deepCloneVal<T>(val: T): T {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(deepCloneVal) as unknown as T;
  const out: Record<string, unknown> = {};
  const rec = val as Record<string, unknown>;
  const keys = Object.keys(rec);
  for (let i = 0; i < keys.length; i++) out[keys[i]] = deepCloneVal(rec[keys[i]]);
  return out as T;
}

export function deepEqualVal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!deepEqualVal(a[i], b[i])) return false;
    return true;
  }
  const ra = a as Record<string, unknown>;
  const rb = b as Record<string, unknown>;
  const ka = Object.keys(ra);
  const kb = Object.keys(rb);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!Object.prototype.hasOwnProperty.call(rb, k)) return false;
    if (!deepEqualVal(ra[k], rb[k])) return false;
  }
  return true;
}

export function optionFromVal(val: unknown) {
  return val === null || val === undefined ? makeNone() : makeSome(val);
}

// --- v3.8.0 Full-Stack, Relational Table, HTML/CSS/Markdown, ETL & Scheduling Helpers ---
export interface KovrentTable {
  __kovrent_table: true;
  name: string;
  columns: string[];
  rows: Record<string, unknown>[];
  next_id: number;
}

export function createTableVal(name: unknown, columns: unknown): KovrentTable {
  const cols = Array.isArray(columns) ? columns.map((c) => String(c)) : [];
  return { __kovrent_table: true, name: String(name || 'table'), columns: cols, rows: [], next_id: 1 };
}

function matchTableRow(row: Record<string, unknown>, where: unknown, callFn?: (fn: unknown, r: Record<string, unknown>) => unknown): boolean {
  if (where === null || where === undefined) return true;
  if (callFn && where && typeof where === 'object' && '__callable' in (where as Record<string, unknown>)) {
    return Boolean(callFn(where, row));
  }
  if (typeof where === 'function') return Boolean(where(row));
  if (typeof where === 'object' && !Array.isArray(where)) {
    const w = where as Record<string, unknown>;
    const keys = Object.keys(w);
    for (let i = 0; i < keys.length; i++) {
      if (!deepEqualVal(row[keys[i]], w[keys[i]])) return false;
    }
    return true;
  }
  return false;
}

export function insertTableRow(tbl: unknown, row: unknown): Record<string, unknown> {
  const t = tbl as KovrentTable;
  if (!t || !Array.isArray(t.rows)) throw new Error('table_insert() expects a table created by table_create().');
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('table_insert() expects a row map.');
  const rec: Record<string, unknown> = {};
  const cols = Array.isArray(t.columns) ? t.columns : [];
  for (let i = 0; i < cols.length; i++) rec[cols[i]] = null;
  const src = row as Record<string, unknown>;
  for (const k of Object.keys(src)) rec[k] = deepCloneVal(src[k]);
  if (rec.id === undefined || rec.id === null) {
    rec.id = t.next_id || 1;
    t.next_id = (rec.id as number) + 1;
  } else if (typeof rec.id === 'number' && rec.id >= (t.next_id || 1)) {
    t.next_id = rec.id + 1;
  }
  t.rows.push(rec);
  return deepCloneVal(rec);
}

export function selectTableRows(
  tbl: unknown,
  opts: unknown,
  callFn?: (fn: unknown, r: Record<string, unknown>) => unknown
): Record<string, unknown>[] {
  const t = tbl as KovrentTable;
  if (!t || !Array.isArray(t.rows)) throw new Error('table_select() expects a table created by table_create().');
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? (opts as Record<string, unknown>) : {};
  let res = t.rows.filter((r) => matchTableRow(r, o.where, callFn));
  if (o.order_by) {
    const col = String(o.order_by);
    const dir = o.desc ? -1 : 1;
    res = res.slice().sort((a, b) => {
      const va = a[col];
      const vb = b[col];
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
  }
  const offset = typeof o.offset === 'number' && o.offset > 0 ? Math.trunc(o.offset) : 0;
  if (offset > 0) res = res.slice(offset);
  if (typeof o.limit === 'number' && o.limit >= 0) res = res.slice(0, Math.trunc(o.limit));
  if (Array.isArray(o.columns) && o.columns.length > 0) {
    const proj = o.columns.map((c) => String(c));
    return res.map((r) => {
      const out: Record<string, unknown> = {};
      for (const col of proj) out[col] = deepCloneVal(r[col] ?? null);
      return out;
    });
  }
  return res.map((r) => deepCloneVal(r));
}

export function updateTableRows(
  tbl: unknown,
  where: unknown,
  patch: unknown,
  callFn?: (fn: unknown, r: Record<string, unknown>) => unknown
): number {
  const t = tbl as KovrentTable;
  if (!t || !Array.isArray(t.rows)) throw new Error('table_update() expects a table created by table_create().');
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('table_update() expects a patch map.');
  const p = patch as Record<string, unknown>;
  const pkeys = Object.keys(p);
  let count = 0;
  for (const r of t.rows) {
    if (matchTableRow(r, where, callFn)) {
      for (const k of pkeys) r[k] = deepCloneVal(p[k]);
      count++;
    }
  }
  return count;
}

export function deleteTableRows(
  tbl: unknown,
  where: unknown,
  callFn?: (fn: unknown, r: Record<string, unknown>) => unknown
): number {
  const t = tbl as KovrentTable;
  if (!t || !Array.isArray(t.rows)) throw new Error('table_delete() expects a table created by table_create().');
  const before = t.rows.length;
  t.rows = t.rows.filter((r) => !matchTableRow(r, where, callFn));
  return before - t.rows.length;
}

export function joinTableRows(
  leftTbl: unknown,
  rightTbl: unknown,
  leftKey: unknown,
  rightKey?: unknown,
  kind?: unknown
): Record<string, unknown>[] {
  const lt = leftTbl as KovrentTable;
  const rt = rightTbl as KovrentTable;
  if (!lt || !Array.isArray(lt.rows) || !rt || !Array.isArray(rt.rows)) {
    throw new Error('table_join() expects two tables created by table_create().');
  }
  const lk = String(leftKey);
  const rk = String(rightKey || leftKey);
  const mode = kind ? String(kind).toLowerCase() : 'inner';
  const rPrefix = String(rt.name || 'right') + '_';
  const out: Record<string, unknown>[] = [];
  for (const lr of lt.rows) {
    let matched = false;
    for (const rr of rt.rows) {
      if (deepEqualVal(lr[lk], rr[rk])) {
        matched = true;
        const merged = deepCloneVal(lr);
        for (const key of Object.keys(rr)) {
          merged[Object.prototype.hasOwnProperty.call(merged, key) ? rPrefix + key : key] = deepCloneVal(rr[key]);
        }
        out.push(merged);
      }
    }
    if (!matched && mode === 'left') out.push(deepCloneVal(lr));
  }
  return out;
}

export function makeHtmlRaw(html: unknown): { __raw_html: true; html: string } {
  return { __raw_html: true, html: String(html ?? '') };
}

function renderHtmlChild(c: unknown): string {
  if (c === null || c === undefined || c === false) return '';
  if (Array.isArray(c)) return c.map(renderHtmlChild).join('');
  if (typeof c === 'object' && (c as Record<string, unknown>).__raw_html) {
    return String((c as Record<string, unknown>).html);
  }
  return escapeHtmlStr(String(c));
}

const VOID_HTML_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

export function buildHtmlEl(tag: unknown, attrs?: unknown, children?: unknown): { __raw_html: true; html: string } {
  const rawTag = String(tag || 'div').toLowerCase();
  let safeTag = '';
  for (let i = 0; i < rawTag.length; i++) {
    const ch = rawTag[i];
    if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '-') safeTag += ch;
  }
  if (!safeTag) safeTag = 'div';
  let attrStr = '';
  if (attrs && typeof attrs === 'object' && !Array.isArray(attrs)) {
    const rec = attrs as Record<string, unknown>;
    for (const k of Object.keys(rec)) {
      const v = rec[k];
      if (v === null || v === undefined || v === false) continue;
      if (v === true) attrStr += ` ${escapeHtmlStr(k)}`;
      else attrStr += ` ${escapeHtmlStr(k)}="${escapeHtmlStr(String(v))}"`;
    }
  }
  if (VOID_HTML_TAGS.has(safeTag)) return makeHtmlRaw(`<${safeTag}${attrStr}>`);
  const inner = children === undefined ? '' : renderHtmlChild(children);
  return makeHtmlRaw(`<${safeTag}${attrStr}>${inner}</${safeTag}>`);
}

export function buildHtmlDoc(title: unknown, body: unknown, opts?: unknown): string {
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? (opts as Record<string, unknown>) : {};
  const lang = o.lang ? escapeHtmlStr(String(o.lang)) : 'en';
  const desc = o.description ? `<meta name="description" content="${escapeHtmlStr(String(o.description))}">` : '';
  const style = o.css ? `<style>${String(o.css)}</style>` : '';
  const script = o.script ? `<script>${String(o.script)}</script>` : '';
  const bodyHtml = body && typeof body === 'object' && (body as Record<string, unknown>).__raw_html
    ? String((body as Record<string, unknown>).html)
    : renderHtmlChild(body);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtmlStr(String(title ?? ''))}</title>${desc}${style}</head><body>${bodyHtml}${script}</body></html>`;
}

function renderMdInline(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === '`') {
      const end = src.indexOf('`', i + 1);
      if (end > i) {
        out += `<code>${escapeHtmlStr(src.slice(i + 1, end))}</code>`;
        i = end + 1;
        continue;
      }
    }
    if (src[i] === '*' && src[i + 1] === '*') {
      const end = src.indexOf('**', i + 2);
      if (end > i + 1) {
        out += `<strong>${renderMdInline(src.slice(i + 2, end))}</strong>`;
        i = end + 2;
        continue;
      }
    }
    if (src[i] === '*') {
      const end = src.indexOf('*', i + 1);
      if (end > i) {
        out += `<em>${renderMdInline(src.slice(i + 1, end))}</em>`;
        i = end + 1;
        continue;
      }
    }
    if (src[i] === '[') {
      const mid = src.indexOf('](', i + 1);
      const end = mid > i ? src.indexOf(')', mid + 2) : -1;
      if (mid > i && end > mid + 1) {
        const label = src.slice(i + 1, mid);
        const rawUrl = src.slice(mid + 2, end).trim();
        const lower = rawUrl.toLowerCase();
        const safe = lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('/') || lower.startsWith('#') || lower.startsWith('./') || lower.startsWith('../');
        const href = safe ? escapeHtmlStr(rawUrl) : '#';
        out += `<a href="${href}">${renderMdInline(label)}</a>`;
        i = end + 1;
        continue;
      }
    }
    out += escapeHtmlStr(src[i]);
    i++;
  }
  return out;
}

export function renderMarkdownToHtml(md: unknown): string {
  const lines = String(md ?? '').replace(/\r/g, '').split('\n');
  const out: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let inList = false;
  const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) { inCode = true; codeLines = []; }
      else { inCode = false; out.push(`<pre><code>${escapeHtmlStr(codeLines.join('\n'))}</code></pre>`); }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }
    const tr = line.trim();
    if (!tr) { closeList(); continue; }
    if (tr.startsWith('#### ')) { closeList(); out.push(`<h4>${renderMdInline(tr.slice(5))}</h4>`); }
    else if (tr.startsWith('### ')) { closeList(); out.push(`<h3>${renderMdInline(tr.slice(4))}</h3>`); }
    else if (tr.startsWith('## ')) { closeList(); out.push(`<h2>${renderMdInline(tr.slice(3))}</h2>`); }
    else if (tr.startsWith('# ')) { closeList(); out.push(`<h1>${renderMdInline(tr.slice(2))}</h1>`); }
    else if (tr.startsWith('- ') || tr.startsWith('* ')) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${renderMdInline(tr.slice(2))}</li>`);
    } else {
      closeList();
      out.push(`<p>${renderMdInline(tr)}</p>`);
    }
  }
  closeList();
  if (inCode) out.push(`<pre><code>${escapeHtmlStr(codeLines.join('\n'))}</code></pre>`);
  return out.join('\n');
}

export function formatCssRule(selector: unknown, props: unknown): string {
  const decls: string[] = [];
  if (props && typeof props === 'object' && !Array.isArray(props)) {
    const rec = props as Record<string, unknown>;
    for (const k of Object.keys(rec)) decls.push(`${k}: ${String(rec[k])};`);
  }
  return `${String(selector)} { ${decls.join(' ')} }`;
}

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.split('"').join('""')}"`;
  }
  return s;
}

export function stringifyCsvRows(rows: unknown, headers?: unknown): string {
  if (!Array.isArray(rows) || rows.length === 0) {
    return Array.isArray(headers) ? headers.map(escapeCsvCell).join(',') : '';
  }
  const first = rows[0];
  if (Array.isArray(first)) {
    const lines: string[] = [];
    if (Array.isArray(headers) && headers.length > 0) lines.push(headers.map(escapeCsvCell).join(','));
    for (const row of rows) lines.push((Array.isArray(row) ? row : [row]).map(escapeCsvCell).join(','));
    return lines.join('\n');
  }
  const cols = Array.isArray(headers) && headers.length > 0
    ? headers.map(String)
    : Object.keys((first as Record<string, unknown>) || {});
  const lines = [cols.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    const r = (row as Record<string, unknown>) || {};
    lines.push(cols.map((c) => escapeCsvCell(r[c])).join(','));
  }
  return lines.join('\n');
}

export function chunkList(list: unknown, size: unknown): unknown[][] {
  if (!Array.isArray(list)) return [];
  const n = Math.max(1, Math.trunc(Number(size) || 1));
  const out: unknown[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

export function calcPivotSum(rows: unknown, groupKey: unknown, valueKey: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!Array.isArray(rows)) return out;
  const gk = String(groupKey);
  const vk = String(valueKey);
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const g = String(r[gk] ?? 'null');
    const v = Number(r[vk] ?? 0);
    out[g] = Number(((out[g] || 0) + (Number.isFinite(v) ? v : 0)).toFixed(10));
  }
  return out;
}

export function pluckKey(rows: unknown, key: unknown): unknown[] {
  if (!Array.isArray(rows)) return [];
  const k = String(key);
  return rows.map((r) => (r && typeof r === 'object' ? ((r as Record<string, unknown>)[k] ?? null) : null));
}

export function flattenDeepList(list: unknown): unknown[] {
  if (!Array.isArray(list)) return [list];
  const out: unknown[] = [];
  for (const el of list) {
    if (Array.isArray(el)) out.push(...flattenDeepList(el));
    else out.push(el);
  }
  return out;
}

export function slugifyText(text: unknown): string {
  const s = String(text ?? '').toLowerCase();
  let out = '';
  let lastDash = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) {
      out += c;
      lastDash = false;
    } else if (!lastDash && out.length > 0) {
      out += '-';
      lastDash = true;
    }
  }
  while (out.endsWith('-')) out = out.slice(0, -1);
  return out;
}

function parseCronFieldVals(part: string, min: number, max: number): number[] | null {
  const set = new Set<number>();
  for (const rawItem of String(part || '').split(',')) {
    const raw = rawItem.trim();
    if (!raw) return null;
    let rangePart = raw;
    let step = 1;
    if (raw.includes('/')) {
      const sp = raw.split('/');
      if (sp.length !== 2) return null;
      rangePart = sp[0];
      step = Number(sp[1]);
      if (!Number.isInteger(step) || step <= 0) return null;
    }
    let lo = min;
    let hi = max;
    if (rangePart !== '*') {
      if (rangePart.includes('-')) {
        const rp = rangePart.split('-');
        if (rp.length !== 2) return null;
        lo = Number(rp[0]);
        hi = Number(rp[1]);
      } else {
        lo = Number(rangePart);
        hi = raw.includes('/') ? max : lo;
      }
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) return null;
    }
    for (let v = lo; v <= hi; v += step) set.add(v);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function parseCronExpr(expr: unknown) {
  const parts = String(expr ?? '').trim().split(' ').filter((x) => x.length > 0);
  if (parts.length !== 5) return { valid: false, error: 'Cron expression must have 5 fields (min hour dom month dow).' };
  const minute = parseCronFieldVals(parts[0], 0, 59);
  const hour = parseCronFieldVals(parts[1], 0, 23);
  const dom = parseCronFieldVals(parts[2], 1, 31);
  const month = parseCronFieldVals(parts[3], 1, 12);
  const dow = parseCronFieldVals(parts[4], 0, 6);
  if (!minute || !hour || !dom || !month || !dow) return { valid: false, error: 'Invalid cron field value.' };
  return { valid: true, minute, hour, dom, month, dow };
}

export function cronMatchesTime(expr: unknown, isoOrMs?: unknown): boolean {
  const parsed = parseCronExpr(expr);
  if (!parsed.valid || !('minute' in parsed) || !parsed.minute) return false;
  const d = isoOrMs === undefined || isoOrMs === null ? new Date() : new Date(isoOrMs as string | number);
  if (Number.isNaN(d.getTime())) return false;
  return (
    parsed.minute.includes(d.getUTCMinutes()) &&
    parsed.hour.includes(d.getUTCHours()) &&
    parsed.dom.includes(d.getUTCDate()) &&
    parsed.month.includes(d.getUTCMonth() + 1) &&
    parsed.dow.includes(d.getUTCDay())
  );
}

export function diffTextLines(oldText: unknown, newText: unknown): { type: 'same' | 'add' | 'del'; line: number; text: string }[] {
  const a = String(oldText ?? '').replace(/\r/g, '').split('\n');
  const b = String(newText ?? '').replace(/\r/g, '').split('\n');
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: { type: 'same' | 'add' | 'del'; line: number; text: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { out.push({ type: 'same', line: j + 1, text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
    else { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
  }
  while (i < m) { out.push({ type: 'del', line: i + 1, text: a[i] }); i++; }
  while (j < n) { out.push({ type: 'add', line: j + 1, text: b[j] }); j++; }
  return out;
}

export interface KovrentGraph {
  __type: 'graph';
  directed: boolean;
  nodes: string[];
  adj: Record<string, { to: string; weight: number }[]>;
}

export function createGraphVal(directed?: unknown): KovrentGraph {
  return { __type: 'graph', directed: directed === undefined || directed === null ? true : Boolean(directed), nodes: [], adj: {} };
}

export function addGraphEdge(g: KovrentGraph, from: unknown, to: unknown, weight?: unknown): KovrentGraph {
  const u = String(from);
  const v = String(to);
  const w = weight === undefined || weight === null ? 1 : Number(weight);
  if (!g.nodes.includes(u)) g.nodes.push(u);
  if (!g.nodes.includes(v)) g.nodes.push(v);
  if (!g.adj[u]) g.adj[u] = [];
  if (!g.adj[v]) g.adj[v] = [];
  g.adj[u].push({ to: v, weight: w });
  if (!g.directed) g.adj[v].push({ to: u, weight: w });
  return g;
}

export function graphBfsOrder(g: KovrentGraph, start: unknown): string[] {
  const s = String(start);
  if (!g || !g.adj || !Object.prototype.hasOwnProperty.call(g.adj, s)) return g?.nodes?.includes(s) ? [s] : [];
  const seen = new Set<string>([s]);
  const q: string[] = [s];
  const out: string[] = [];
  while (q.length > 0) {
    const cur = q.shift()!;
    out.push(cur);
    for (const e of g.adj[cur] || []) {
      if (!seen.has(e.to)) {
        seen.add(e.to);
        q.push(e.to);
      }
    }
  }
  return out;
}

export function graphShortestPath(g: KovrentGraph, start: unknown, goal: unknown): { found: boolean; distance: number | null; path: string[] } {
  const s = String(start);
  const t = String(goal);
  if (!g || !g.nodes || !g.nodes.includes(s) || !g.nodes.includes(t)) return { found: false, distance: null, path: [] };
  const dist: Record<string, number> = {};
  const prev: Record<string, string | undefined> = {};
  const unvisited = g.nodes.slice();
  for (const n of unvisited) dist[n] = Infinity;
  dist[s] = 0;
  while (unvisited.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < unvisited.length; i++) {
      if (dist[unvisited[i]] < dist[unvisited[bestIdx]]) bestIdx = i;
    }
    const u = unvisited.splice(bestIdx, 1)[0];
    if (dist[u] === Infinity || u === t) break;
    for (const e of g.adj[u] || []) {
      const alt = dist[u] + e.weight;
      if (alt < dist[e.to]) {
        dist[e.to] = alt;
        prev[e.to] = u;
      }
    }
  }
  if (dist[t] === Infinity) return { found: false, distance: null, path: [] };
  const path: string[] = [];
  let cur: string | undefined = t;
  while (cur !== undefined) {
    path.unshift(cur);
    cur = prev[cur];
  }
  return { found: true, distance: Math.round(dist[t] * 10000) / 10000, path };
}

export function graphTopoSort(g: KovrentGraph) {
  if (!g || !g.nodes) return makeErr('Invalid graph.');
  const indeg: Record<string, number> = {};
  for (const n of g.nodes) indeg[n] = 0;
  for (const n of g.nodes) {
    for (const e of g.adj[n] || []) indeg[e.to] = (indeg[e.to] || 0) + 1;
  }
  const q = g.nodes.filter((n) => indeg[n] === 0);
  const out: string[] = [];
  while (q.length > 0) {
    const u = q.shift()!;
    out.push(u);
    for (const e of g.adj[u] || []) {
      indeg[e.to]--;
      if (indeg[e.to] === 0) q.push(e.to);
    }
  }
  if (out.length !== g.nodes.length) return makeErr('Cycle detected in graph.');
  return makeOk(out);
}

export interface KovrentFsm {
  __type: 'fsm';
  state: string;
  transitions: Record<string, Record<string, string>>;
  history: string[];
}

export function createFsmVal(initial: unknown, transitions: unknown): KovrentFsm {
  const init = String(initial);
  const tr = transitions && typeof transitions === 'object' ? (deepCloneVal(transitions) as Record<string, Record<string, string>>) : {};
  return { __type: 'fsm', state: init, transitions: tr, history: [init] };
}

export function fsmCanSend(fsm: KovrentFsm, event: unknown): boolean {
  if (!fsm || !fsm.transitions) return false;
  const ev = String(event);
  const curMap = fsm.transitions[fsm.state];
  return Boolean(curMap && typeof curMap === 'object' && Object.prototype.hasOwnProperty.call(curMap, ev));
}

export function fsmSendEvent(fsm: KovrentFsm, event: unknown) {
  const ev = String(event);
  if (!fsmCanSend(fsm, ev)) return makeErr(`No transition for event "${ev}" from state "${String(fsm?.state)}".`);
  const next = String(fsm.transitions[fsm.state][ev]);
  fsm.state = next;
  if (!Array.isArray(fsm.history)) fsm.history = [];
  fsm.history.push(next);
  return makeOk(next);
}

export interface KovrentLruCache {
  __type: 'cache';
  capacity: number;
  order: string[];
  data: Record<string, unknown>;
}

export function createCacheVal(capacity: unknown): KovrentLruCache {
  return { __type: 'cache', capacity: Math.max(1, Math.trunc(Number(capacity) || 1)), order: [], data: {} };
}

export function cacheSetVal(cache: KovrentLruCache, key: unknown, value: unknown): unknown {
  const k = String(key);
  const idx = cache.order.indexOf(k);
  if (idx !== -1) cache.order.splice(idx, 1);
  cache.order.push(k);
  cache.data[k] = value;
  while (cache.order.length > cache.capacity) {
    const oldest = cache.order.shift()!;
    delete cache.data[oldest];
  }
  return value;
}

export function cacheGetVal(cache: KovrentLruCache, key: unknown): unknown {
  const k = String(key);
  if (!Object.prototype.hasOwnProperty.call(cache.data, k)) return null;
  const idx = cache.order.indexOf(k);
  if (idx !== -1) cache.order.splice(idx, 1);
  cache.order.push(k);
  return cache.data[k];
}

export function calcLevenshtein(aRaw: unknown, bRaw: unknown): number {
  const a = String(aRaw ?? '');
  const b = String(bRaw ?? '');
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

export function tokenizeWordsText(text: unknown): string[] {
  const s = String(text ?? '').toLowerCase();
  const out: string[] = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if ((c >= 97 && c <= 122) || (c >= 48 && c <= 57)) cur += s[i];
    else if (cur.length > 0) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

export function fuzzySearchList(items: unknown, query: unknown, key?: unknown): { item: unknown; score: number }[] {
  const list = Array.isArray(items) ? items : [];
  const q = String(query ?? '').toLowerCase().trim();
  const keyStr = key !== undefined && key !== null ? String(key) : '';
  if (!q) return list.map((item) => ({ item, score: 1 }));
  const scored: { item: unknown; score: number }[] = [];
  for (const item of list) {
    const text = String(keyStr && item && typeof item === 'object' ? ((item as Record<string, unknown>)[keyStr] ?? '') : item).toLowerCase();
    let score = 0;
    if (text === q) score = 100;
    else if (text.startsWith(q)) score = 80 + Math.round((q.length / Math.max(1, text.length)) * 15);
    else if (text.includes(q)) score = 55 + Math.round((q.length / Math.max(1, text.length)) * 20);
    else {
      let qi = 0;
      for (let ti = 0; ti < text.length && qi < q.length; ti++) if (text[ti] === q[qi]) qi++;
      if (qi === q.length) score = 30 + Math.round((q.length / Math.max(1, text.length)) * 15);
      else {
        const dist = calcLevenshtein(q, text);
        const sim = 1 - dist / Math.max(1, Math.max(q.length, text.length));
        if (sim >= 0.45) score = Math.round(sim * 29);
      }
    }
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function bm25SearchDocs(docs: unknown, query: unknown, limit?: unknown): { index: number; score: number; doc: unknown }[] {
  const list = Array.isArray(docs) ? docs : [];
  const qTerms = tokenizeWordsText(query);
  const k = limit === undefined || limit === null ? 10 : Math.max(1, Math.trunc(Number(limit)));
  if (list.length === 0 || qTerms.length === 0) return [];
  const tokenized = list.map((d) => tokenizeWordsText(d));
  const avgLen = tokenized.reduce((s, t) => s + t.length, 0) / list.length || 1;
  const df: Record<string, number> = {};
  for (const toks of tokenized) {
    const uniq = new Set(toks);
    uniq.forEach((w) => { df[w] = (df[w] || 0) + 1; });
  }
  const N = list.length;
  const k1 = 1.5;
  const b = 0.75;
  const scored: { index: number; score: number; doc: unknown }[] = [];
  for (let i = 0; i < tokenized.length; i++) {
    const toks = tokenized[i];
    const tf: Record<string, number> = {};
    for (const w of toks) tf[w] = (tf[w] || 0) + 1;
    let score = 0;
    for (const term of qTerms) {
      const f = tf[term] || 0;
      if (f === 0) continue;
      const n = df[term] || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (toks.length / avgLen))));
    }
    if (score > 0) scored.push({ index: i, score: Math.round(score * 10000) / 10000, doc: list[i] });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

export function matrixMul(a: unknown, b: unknown): number[][] {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) {
    throw new Error('mat_mul() expects two non-empty 2D lists.');
  }
  const rowsA = a.length;
  const colsA = (a[0] as unknown[]).length;
  const rowsB = b.length;
  const colsB = (b[0] as unknown[]).length;
  if (colsA !== rowsB) throw new Error(`mat_mul() dimension mismatch: ${rowsA}x${colsA} vs ${rowsB}x${colsB}`);
  const out: number[][] = [];
  for (let i = 0; i < rowsA; i++) {
    const row: number[] = [];
    for (let j = 0; j < colsB; j++) {
      let sum = 0;
      for (let p = 0; p < colsA; p++) sum += Number((a[i] as unknown[])[p]) * Number((b[p] as unknown[])[j]);
      row.push(Math.round(sum * 1e10) / 1e10);
    }
    out.push(row);
  }
  return out;
}

export function matrixTranspose(m: unknown): unknown[][] {
  if (!Array.isArray(m) || m.length === 0) return [];
  const rows = m.length;
  const cols = Array.isArray(m[0]) ? m[0].length : 0;
  const out: unknown[][] = [];
  for (let j = 0; j < cols; j++) {
    const row: unknown[] = [];
    for (let i = 0; i < rows; i++) row.push((m[i] as unknown[])[j]);
    out.push(row);
  }
  return out;
}

export function rleEncodeText(text: unknown): string {
  const s = String(text ?? '');
  if (!s.length) return '';
  let out = '';
  let count = 1;
  for (let i = 1; i <= s.length; i++) {
    if (i < s.length && s[i] === s[i - 1]) count++;
    else {
      out += `${count}:${s[i - 1]}`;
      count = 1;
    }
  }
  return out;
}

export function rleDecodeText(encoded: unknown): string {
  const s = String(encoded ?? '');
  let out = '';
  let i = 0;
  while (i < s.length) {
    let numStr = '';
    while (i < s.length && s[i] >= '0' && s[i] <= '9') {
      numStr += s[i];
      i++;
    }
    if (!numStr || s[i] !== ':' || i + 1 >= s.length) throw new Error('Invalid RLE encoded string.');
    i++;
    const ch = s[i++];
    out += ch.repeat(Number(numStr));
  }
  return out;
}

export function calcHistogram(nums: unknown, bins?: unknown): { min: number; max: number; count: number }[] {
  const arr = (Array.isArray(nums) ? nums : []).map(Number).filter((x) => !Number.isNaN(x));
  const bCount = Math.max(1, Math.trunc(Number(bins) || 5));
  if (arr.length === 0) return [];
  let mn = arr[0];
  let mx = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < mn) mn = arr[i];
    if (arr[i] > mx) mx = arr[i];
  }
  if (mn === mx) return [{ min: mn, max: mx, count: arr.length }];
  const width = (mx - mn) / bCount;
  const counts = new Array<number>(bCount).fill(0);
  for (const x of arr) {
    let idx = Math.floor((x - mn) / width);
    if (idx >= bCount) idx = bCount - 1;
    counts[idx]++;
  }
  return counts.map((count, i) => ({
    min: Math.round((mn + i * width) * 10000) / 10000,
    max: Math.round((mn + (i + 1) * width) * 10000) / 10000,
    count,
  }));
}

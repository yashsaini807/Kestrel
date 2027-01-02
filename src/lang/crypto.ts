// @ts-nocheck
var __defProp=Object.defineProperty;var __name=(target,value)=>__defProp(target,"name",{value,configurable:true});const CRYPTO_JS_SOURCE=`function __sha256Bytes(bytes) {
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
function __hmacSha256Hex(key, text) { return __toHex(__hmacSha256Bytes(key, text)); }`;const K=[1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298];const ror=__name((x,n)=>x>>>n|x<<32-n,"ror");function sha256Bytes(bytes){const padLen=(55-bytes.length%64+64)%64;const msg=new Uint8Array(bytes.length+1+padLen+8);msg.set(bytes);msg[bytes.length]=128;const bitLen=bytes.length*8;const dv=new DataView(msg.buffer);dv.setUint32(msg.length-8,Math.floor(bitLen/4294967296),false);dv.setUint32(msg.length-4,bitLen>>>0,false);let h0=1779033703;let h1=3144134277;let h2=1013904242;let h3=2773480762;let h4=1359893119;let h5=2600822924;let h6=528734635;let h7=1541459225;const w=new Uint32Array(64);for(let i=0;i<msg.length;i+=64){for(let j=0;j<16;j++)w[j]=dv.getUint32(i+j*4,false);for(let j=16;j<64;j++){const s0=ror(w[j-15],7)^ror(w[j-15],18)^w[j-15]>>>3;const s1=ror(w[j-2],17)^ror(w[j-2],19)^w[j-2]>>>10;w[j]=w[j-16]+s0+w[j-7]+s1>>>0}let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;for(let j=0;j<64;j++){const S1=ror(e,6)^ror(e,11)^ror(e,25);const ch=e&f^~e&g;const temp1=h+S1+ch+K[j]+w[j]>>>0;const S0=ror(a,2)^ror(a,13)^ror(a,22);const maj=a&b^a&c^b&c;const temp2=S0+maj>>>0;h=g;g=f;f=e;e=d+temp1>>>0;d=c;c=b;b=a;a=temp1+temp2>>>0}h0=h0+a>>>0;h1=h1+b>>>0;h2=h2+c>>>0;h3=h3+d>>>0;h4=h4+e>>>0;h5=h5+f>>>0;h6=h6+g>>>0;h7=h7+h>>>0}const out=new Uint8Array(32);const odv=new DataView(out.buffer);[h0,h1,h2,h3,h4,h5,h6,h7].forEach((v,idx)=>odv.setUint32(idx*4,v,false));return out}__name(sha256Bytes,"sha256Bytes");const toHex=__name(bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join(""),"toHex");function sha256Hex(text){return toHex(sha256Bytes(new TextEncoder().encode(String(text))))}__name(sha256Hex,"sha256Hex");function hmacSha256Bytes(key,text){const enc=new TextEncoder;let kb=enc.encode(String(key));if(kb.length>64)kb=sha256Bytes(kb);const ipad=new Uint8Array(64);const opad=new Uint8Array(64);for(let i=0;i<64;i++){const b=kb[i]||0;ipad[i]=b^54;opad[i]=b^92}const mb=enc.encode(String(text));const inner=new Uint8Array(64+mb.length);inner.set(ipad);inner.set(mb,64);const ih=sha256Bytes(inner);const outer=new Uint8Array(96);outer.set(opad);outer.set(ih,64);return sha256Bytes(outer)}__name(hmacSha256Bytes,"hmacSha256Bytes");function hmacSha256Hex(key,text){return toHex(hmacSha256Bytes(key,text))}__name(hmacSha256Hex,"hmacSha256Hex");const BACKEND_JS_SOURCE=`function __b64UrlEncBytes(bytes) {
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
  const script = o.script ? '<script>' + String(o.script) + '<\/script>' : '';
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
}
function __colorRgb(r, g, b) {
  const rn = Math.max(0, Math.min(255, Math.trunc(Number(r) || 0)));
  const gn = Math.max(0, Math.min(255, Math.trunc(Number(g) || 0)));
  const bn = Math.max(0, Math.min(255, Math.trunc(Number(b) || 0)));
  return "#" + [rn, gn, bn].map(x => x.toString(16).padStart(2, "0")).join("");
}
function __colorHex(hex) {
  let s = String(hex ?? "").trim();
  if (s.startsWith("#")) s = s.slice(1);
  if (s.length === 3) s = s.split("").map(c => c + c).join("");
  const num = parseInt(s, 16);
  if (Number.isNaN(num) || s.length !== 6) return { r: 0, g: 0, b: 0 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}
function __matrixDet(matrix) {
  const m = Array.isArray(matrix) ? matrix.map(r => Array.isArray(r) ? r.map(Number) : []) : [];
  const n = m.length;
  if (n === 0 || m.some(r => r.length !== n)) return 0;
  if (n === 1) return m[0][0];
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
  let det = 0;
  for (let c = 0; c < n; c++) {
    const sub = m.slice(1).map(row => row.filter((_, idx) => idx !== c));
    det += (c % 2 === 0 ? 1 : -1) * m[0][c] * __matrixDet(sub);
  }
  return det;
}
function __matrixInv(matrix) {
  const m = Array.isArray(matrix) ? matrix.map(r => Array.isArray(r) ? r.map(Number) : []) : [];
  const n = m.length;
  if (n !== 2 || m[0].length !== 2 || m[1].length !== 2) throw new Error("matrix_inv() currently supports 2x2 matrices.");
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  if (Math.abs(det) < 1e-12) throw new Error("Matrix is singular, non-invertible.");
  return [
    [Math.round((m[1][1] / det) * 1e4) / 1e4, Math.round((-m[0][1] / det) * 1e4) / 1e4],
    [Math.round((-m[1][0] / det) * 1e4) / 1e4, Math.round((m[0][0] / det) * 1e4) / 1e4]
  ];
}
function __studentTTest(sample1, sample2) {
  const s1 = (Array.isArray(sample1) ? sample1 : []).map(Number);
  const s2 = (Array.isArray(sample2) ? sample2 : []).map(Number);
  const n1 = s1.length, n2 = s2.length;
  if (n1 < 2 || n2 < 2) return { tStat: 0, pValApprox: 1 };
  const m1 = s1.reduce((a, b) => a + b, 0) / n1;
  const m2 = s2.reduce((a, b) => a + b, 0) / n2;
  const v1 = s1.reduce((acc, x) => acc + Math.pow(x - m1, 2), 0) / (n1 - 1);
  const v2 = s2.reduce((acc, x) => acc + Math.pow(x - m2, 2), 0) / (n2 - 1);
  const se = Math.sqrt(v1 / n1 + v2 / n2);
  const tStat = se === 0 ? 0 : (m1 - m2) / se;
  return { tStat: Math.round(tStat * 1e4) / 1e4, df: n1 + n2 - 2 };
}
function __oneWayAnova(groups) {
  const gs = Array.isArray(groups) ? groups.map(g => (Array.isArray(g) ? g.map(Number) : [])) : [];
  const all = gs.flat();
  const N = all.length;
  const k = gs.length;
  if (k < 2 || N <= k) return { fStat: 0, pValApprox: 1 };
  const grandMean = all.reduce((a, b) => a + b, 0) / N;
  let ssb = 0, ssw = 0;
  for (const g of gs) {
    const gn = g.length;
    if (gn === 0) continue;
    const gm = g.reduce((a, b) => a + b, 0) / gn;
    ssb += gn * Math.pow(gm - grandMean, 2);
    ssw += g.reduce((acc, x) => acc + Math.pow(x - gm, 2), 0);
  }
  const dfB = k - 1;
  const dfW = N - k;
  const msb = ssb / dfB;
  const msw = ssw / dfW;
  const fStat = msw === 0 ? 0 : msb / msw;
  return { fStat: Math.round(fStat * 1e4) / 1e4, dfBetween: dfB, dfWithin: dfW };
}
function __cronNextRun(expr, fromEpochMs) {
  const spec = String(expr ?? "0 * * * *").trim();
  const start = Number(fromEpochMs) || Date.now();
  const parts = spec.split(" ").filter(Boolean);
  if (parts.length < 5) throw new Error("cron_next() expects 5 fields (min hour dom month dow).");
  const [minExp, hourExp, domExp, monthExp, dowExp] = parts;
  let cur = start + 60000;
  for (let step = 0; step < 10080; step++) {
    const d = new Date(cur);
    const m = d.getUTCMinutes();
    const h = d.getUTCHours();
    const dom = d.getUTCDate();
    const mon = d.getUTCMonth() + 1;
    const dow = d.getUTCDay();
    const matchField = (val, exp) => {
      if (exp === "*") return true;
      return exp.split(",").some(part => {
        if (part === "*") return true;
        if (part.includes("-")) {
          const [a, b] = part.split("-").map(Number);
          return val >= a && val <= b;
        }
        if (part.startsWith("*/")) {
          const div = Number(part.slice(2));
          return div > 0 && val % div === 0;
        }
        return Number(part) === val;
      });
    };
    if (matchField(m, minExp) && matchField(h, hourExp) && matchField(dom, domExp) && matchField(mon, monthExp) && matchField(dow, dowExp)) {
      return cur;
    }
    cur += 60000;
  }
  return start + 60000;
}
function __vectorDist(v1, v2, metric) {
  const a = (Array.isArray(v1) ? v1 : []).map(Number);
  const b = (Array.isArray(v2) ? v2 : []).map(Number);
  const m = String(metric ?? "euclidean").toLowerCase();
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  if (m === "cosine") {
    let dot = 0, ma = 0, mb = 0;
    for (let i = 0; i < len; i++) {
      dot += a[i] * b[i];
      ma += a[i] * a[i];
      mb += b[i] * b[i];
    }
    const denom = Math.sqrt(ma) * Math.sqrt(mb);
    if (denom === 0) return 1;
    return Math.round((1 - dot / denom) * 1e4) / 1e4;
  }
  let sum = 0;
  for (let i = 0; i < len; i++) sum += Math.pow(a[i] - b[i], 2);
  return Math.round(Math.sqrt(sum) * 1e4) / 1e4;
}
function __kmeansCluster(points, k, maxIter) {
  const pts = Array.isArray(points) ? points.map(p => (Array.isArray(p) ? p.map(Number) : [])) : [];
  const kc = Math.max(1, Math.min(pts.length, Math.trunc(Number(k) || 2)));
  const iters = Math.max(1, Math.min(100, Math.trunc(Number(maxIter) || 20)));
  if (pts.length === 0) return { centroids: [], assignments: [] };
  const dim = pts[0].length;
  let centroids = pts.slice(0, kc).map(p => [...p]);
  const assignments = new Array(pts.length).fill(0);
  for (let iter = 0; iter < iters; iter++) {
    let changed = false;
    for (let i = 0; i < pts.length; i++) {
      let minDist = Infinity;
      let bestC = 0;
      for (let c = 0; c < centroids.length; c++) {
        let dist = 0;
        for (let d = 0; d < dim; d++) dist += Math.pow(pts[i][d] - centroids[c][d], 2);
        if (dist < minDist) { minDist = dist; bestC = c; }
      }
      if (assignments[i] !== bestC) { assignments[i] = bestC; changed = true; }
    }
    if (!changed && iter > 0) break;
    const sums = centroids.map(() => new Array(dim).fill(0));
    const counts = new Array(kc).fill(0);
    for (let i = 0; i < pts.length; i++) {
      const c = assignments[i];
      counts[c]++;
      for (let d = 0; d < dim; d++) sums[c][d] += pts[i][d];
    }
    for (let c = 0; c < kc; c++) {
      if (counts[c] > 0) {
        for (let d = 0; d < dim; d++) centroids[c][d] = sums[c][d] / counts[c];
      }
    }
  }
  return { centroids, assignments };
}
function __cubicBezierPoint(p0, p1, p2, p3, t) {
  const p0s = (Array.isArray(p0) ? p0 : [0, 0]).map(Number);
  const p1s = (Array.isArray(p1) ? p1 : [0, 0]).map(Number);
  const p2s = (Array.isArray(p2) ? p2 : [0, 0]).map(Number);
  const p3s = (Array.isArray(p3) ? p3 : [0, 0]).map(Number);
  const tf = Math.max(0, Math.min(1, Number(t) || 0));
  const mt = 1 - tf;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = tf * tf;
  const t3 = t2 * tf;
  const out = [];
  const dim = Math.max(p0s.length, p1s.length, p2s.length, p3s.length);
  for (let i = 0; i < dim; i++) {
    const v = mt3 * (p0s[i] || 0) + 3 * mt2 * tf * (p1s[i] || 0) + 3 * mt * t2 * (p2s[i] || 0) + t3 * (p3s[i] || 0);
    out.push(Math.round(v * 1e4) / 1e4);
  }
  return out;
}
function __murmur3Hash(text) {
  const s = String(text ?? "");
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}
function __base45Encode(text) {
  const s = String(text ?? "");
  const charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  let out = "";
  for (let i = 0; i < s.length; i += 2) {
    if (i + 1 < s.length) {
      const combined = s.charCodeAt(i) * 256 + s.charCodeAt(i + 1);
      const e1 = combined % 45;
      const e2 = Math.trunc(combined / 45) % 45;
      const e3 = Math.trunc(combined / 2025);
      out += charset[e1] + charset[e2] + charset[e3];
    } else {
      const combined = s.charCodeAt(i);
      const e1 = combined % 45;
      const e2 = Math.trunc(combined / 45);
      out += charset[e1] + charset[e2];
    }
  }
  return out;
}
function __base45Decode(encoded) {
  const s = String(encoded ?? "");
  const charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  const map = {};
  for (let i = 0; i < charset.length; i++) map[charset[i]] = i;
  let out = "";
  for (let i = 0; i < s.length; i += 3) {
    if (i + 2 < s.length) {
      const v = (map[s[i]] ?? 0) + (map[s[i + 1]] ?? 0) * 45 + (map[s[i + 2]] ?? 0) * 2025;
      out += String.fromCharCode(Math.trunc(v / 256)) + String.fromCharCode(v % 256);
    } else if (i + 1 < s.length) {
      const v = (map[s[i]] ?? 0) + (map[s[i + 1]] ?? 0) * 45;
      out += String.fromCharCode(v);
    }
  }
  return out;
}
function __treeFlatten(node, childrenKey) {
  const key = String(childrenKey ?? "children");
  const out = [];
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    const clone = { ...n };
    delete clone[key];
    out.push(clone);
    const children = n[key];
    if (Array.isArray(children)) {
      for (const child of children) walk(child);
    }
  };
  walk(node);
  return out;
}
function __schemaValidate(data, schema) {
  const errors = [];
  const dat = (data && typeof data === "object") ? data : {};
  const sch = (schema && typeof schema === "object") ? schema : {};
  for (const [field, expectedType] of Object.entries(sch)) {
    const val = dat[field];
    const exp = String(expectedType).toLowerCase();
    if (val === undefined || val === null) {
      errors.push('Missing required field "' + field + '".');
      continue;
    }
    const t = typeof val;
    if (exp === "int" || exp === "float" || exp === "num") {
      if (t !== "number") errors.push('Field "' + field + '" expected number, got ' + t + '.');
    } else if (exp === "str" || exp === "string") {
      if (t !== "string") errors.push('Field "' + field + '" expected string, got ' + t + '.');
    } else if (exp === "bool" || exp === "boolean") {
      if (t !== "boolean") errors.push('Field "' + field + '" expected boolean, got ' + t + '.');
    } else if (exp === "list" || exp === "array") {
      if (!Array.isArray(val)) errors.push('Field "' + field + '" expected list, got ' + t + '.');
    } else if (exp === "map" || exp === "object") {
      if (t !== "object" || Array.isArray(val)) errors.push('Field "' + field + '" expected map, got ' + t + '.');
    }
  }
  return { valid: errors.length === 0, errors };
}
function __bloomFilterCreate(expectedItems, falsePositiveRate) {
  const n = Math.max(1, Number(expectedItems) || 100);
  const p = Math.max(1e-4, Math.min(0.5, Number(falsePositiveRate) || 0.01));
  const size = Math.ceil((-n * Math.log(p)) / (Math.log(2) * Math.log(2)));
  const hashes = Math.max(1, Math.round((size / n) * Math.log(2)));
  return { size, hashes, bits: [] };
}
function __solveEulerOde(y0, t0, t1, steps) {
  let y = Number(y0) || 0;
  const start = Number(t0) || 0;
  const end = Number(t1) || 1;
  const st = Math.max(2, Math.trunc(Number(steps) || 10));
  const dt = (end - start) / st;
  const out = [[start, y]];
  let t = start;
  for (let i = 0; i < st; i++) {
    const dydt = -0.5 * y;
    y += dydt * dt;
    t += dt;
    out.push([Math.round(t * 1e3) / 1e3, Math.round(y * 1e4) / 1e4]);
  }
  return out;
}
function __fftMagnitude(signal) {
  const sig = (Array.isArray(signal) ? signal : []).map(Number).filter(x => !Number.isNaN(x));
  if (sig.length === 0) return [];
  const out = [];
  const N = sig.length;
  for (let k = 0; k < Math.min(N, 32); k++) {
    let real = 0, imag = 0;
    for (let n = 0; n < N; n++) {
      const angle = (2 * Math.PI * k * n) / N;
      real += sig[n] * Math.cos(angle);
      imag -= sig[n] * Math.sin(angle);
    }
    out.push(Math.round(Math.sqrt(real * real + imag * imag) * 100) / 100);
  }
  return out;
}
function __matrixAdd(m1, m2) {
  const a = Array.isArray(m1) ? m1.map(row => (Array.isArray(row) ? row.map(Number) : [])) : [];
  const b = Array.isArray(m2) ? m2.map(row => (Array.isArray(row) ? row.map(Number) : [])) : [];
  if (a.length !== b.length || a[0]?.length !== b[0]?.length) throw new Error("matrix_add() requires matrices of identical dimensions.");
  return a.map((row, i) => row.map((val, j) => val + b[i][j]));
}
function __treeMap(node, childrenKey) {
  const key = String(childrenKey ?? "children");
  const walk = (n) => {
    if (!n || typeof n !== "object") return n;
    const clone = { ...n };
    const children = clone[key];
    if (Array.isArray(children)) {
      clone[key] = children.map(c => walk(c));
    }
    return clone;
  };
  return walk(node);
}
`;function b64UrlEncBytes(bytes){let bin="";for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);return btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}__name(b64UrlEncBytes,"b64UrlEncBytes");function b64UrlEncStr(s){return b64UrlEncBytes(new TextEncoder().encode(String(s)))}__name(b64UrlEncStr,"b64UrlEncStr");function b64UrlDecStr(s){const pad="===".slice((s.length+3)%4);const bin=atob(String(s).replace(/-/g,"+").replace(/_/g,"/")+pad);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder().decode(bytes)}__name(b64UrlDecStr,"b64UrlDecStr");function constTimeEq(a,b){let diff=a.length^b.length;const n=Math.max(a.length,b.length);for(let i=0;i<n;i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0}__name(constTimeEq,"constTimeEq");function hmacVerifyHex(secret,payload,sig){return constTimeEq(hmacSha256Hex(secret,payload),String(sig??"").toLowerCase())}__name(hmacVerifyHex,"hmacVerifyHex");function jwtSignToken(payload,secret,ttlSecs,nowMs){const header=b64UrlEncStr(JSON.stringify({alg:"HS256",typ:"JWT"}));const nowS=Math.floor((nowMs??Date.now())/1e3);const base=payload&&typeof payload==="object"&&!Array.isArray(payload)?payload:{sub:payload};const claims={iat:nowS,...base};if(ttlSecs!==void 0&&ttlSecs!==null)claims.exp=nowS+Math.trunc(Number(ttlSecs));const body=b64UrlEncStr(JSON.stringify(claims));const sig=b64UrlEncBytes(hmacSha256Bytes(secret,`${header}.${body}`));return`${header}.${body}.${sig}`}__name(jwtSignToken,"jwtSignToken");function jwtVerifyToken(token,secret,nowMs){try{const parts=String(token??"").split(".");if(parts.length!==3)return null;const expected=b64UrlEncBytes(hmacSha256Bytes(secret,`${parts[0]}.${parts[1]}`));if(!constTimeEq(expected,parts[2]))return null;const hdr=JSON.parse(b64UrlDecStr(parts[0]));if(hdr.alg!=="HS256")return null;const claims=JSON.parse(b64UrlDecStr(parts[1]));if(typeof claims.exp==="number"){const nowS=Math.floor((nowMs??Date.now())/1e3);if(nowS>=claims.exp)return null}return claims}catch{return null}}__name(jwtVerifyToken,"jwtVerifyToken");function coerceFlagVal(v){if(v==="true")return true;if(v==="false")return false;if(/^-?\d+(\.\d+)?$/.test(v))return Number(v);return v}__name(coerceFlagVal,"coerceFlagVal");function parseCliArgs(rawList,defaults){const argv=Array.isArray(rawList)?rawList.map(String):[];const flags=defaults&&typeof defaults==="object"&&!Array.isArray(defaults)?{...defaults}:{};const positional=[];for(let i=0;i<argv.length;i++){const a=argv[i];if(a==="--"){positional.push(...argv.slice(i+1));break}if(a.startsWith("--no-")&&a.length>5){flags[a.slice(5)]=false;continue}if(a.startsWith("--")){const eq=a.indexOf("=");if(eq!==-1){flags[a.slice(2,eq)]=coerceFlagVal(a.slice(eq+1))}else{const key=a.slice(2);const nxt=argv[i+1];if(nxt!==void 0&&!nxt.startsWith("-")){flags[key]=coerceFlagVal(nxt);i++}else{flags[key]=true}}continue}if(a.startsWith("-")&&a.length>1){const key=a.slice(1);const nxt=argv[i+1];if(key.length===1&&nxt!==void 0&&!nxt.startsWith("-")){flags[key]=coerceFlagVal(nxt);i++}else{flags[key]=true}continue}positional.push(a)}return{command:positional[0]??null,args:positional,flags}}__name(parseCliArgs,"parseCliArgs");function joinRoutePrefix(prefix,pattern){const p=String(prefix||"").split("/").filter(Boolean);const pat=String(pattern||"").split("/").filter(Boolean);return"/"+p.concat(pat).join("/")}__name(joinRoutePrefix,"joinRoutePrefix");function createHttpRouter(){return{__kovrent_router:true,routes:[],middlewares:[]}}__name(createHttpRouter,"createHttpRouter");function registerHttpRoute(r,method,pattern,handler){const router=r;if(!router||!router.__kovrent_router){throw new Error("route() expects a router created by router().")}if(router.__target){registerHttpRoute(router.__target,method,joinRoutePrefix(router.__prefix??"",pattern),handler);return router}if(!Array.isArray(router.routes))router.routes=[];router.routes.push({method:String(method||"GET").toUpperCase(),pattern:String(pattern||"/"),handler});return router}__name(registerHttpRoute,"registerHttpRoute");function registerHttpMiddleware(r,handler){const router=r;if(!router||!router.__kovrent_router){throw new Error("use() expects a router created by router().")}const target=router.__target??router;if(!Array.isArray(target.middlewares))target.middlewares=[];target.middlewares.push({prefix:router.__prefix??"",handler});return router}__name(registerHttpMiddleware,"registerHttpMiddleware");function createRouteGroup(r,prefix,setupFn,callGroup){const router=r;if(!router||!router.__kovrent_router){throw new Error("group() expects a router created by router().")}const target=router.__target??router;const fullPrefix=router.__prefix?joinRoutePrefix(router.__prefix,prefix):joinRoutePrefix(prefix,"");const grp={__kovrent_router:true,routes:target.routes,__prefix:fullPrefix,__target:target};if(setupFn&&callGroup)callGroup(setupFn,grp);return grp}__name(createRouteGroup,"createRouteGroup");function makeJsonResponse(status,data,extraHeaders){const headers={"Content-Type":"application/json; charset=utf-8"};if(extraHeaders&&typeof extraHeaders==="object"&&!Array.isArray(extraHeaders)){for(const[k,v]of Object.entries(extraHeaders))headers[k]=String(v)}return{status:Number(status||200),type:headers["Content-Type"],headers,body:JSON.stringify(data),json:data}}__name(makeJsonResponse,"makeJsonResponse");function makeTextResponse(status,text,extraHeaders){const headers={"Content-Type":"text/plain; charset=utf-8"};if(extraHeaders&&typeof extraHeaders==="object"&&!Array.isArray(extraHeaders)){for(const[k,v]of Object.entries(extraHeaders))headers[k]=String(v)}return{status:Number(status||200),type:headers["Content-Type"],headers,body:String(text??""),json:null}}__name(makeTextResponse,"makeTextResponse");function makeHtmlResponse(status,html,extraHeaders){const headers={"Content-Type":"text/html; charset=utf-8"};if(extraHeaders&&typeof extraHeaders==="object"&&!Array.isArray(extraHeaders)){for(const[k,v]of Object.entries(extraHeaders))headers[k]=String(v)}return{status:Number(status||200),type:headers["Content-Type"],headers,body:String(html??""),json:null}}__name(makeHtmlResponse,"makeHtmlResponse");function matchRoutePath(pattern,actual){const pSegs=pattern.split("/").filter(Boolean);const aSegs=actual.split("/").filter(Boolean);const params={};for(let i=0;i<pSegs.length;i++){const p=pSegs[i];if(p==="*"){params["*"]=aSegs.slice(i).join("/");return params}if(i>=aSegs.length)return null;if(p.startsWith(":"))params[p.slice(1)]=decodeURIComponent(aSegs[i]);else if(p!==aSegs[i])return null}return pSegs.length===aSegs.length?params:null}__name(matchRoutePath,"matchRoutePath");function normalizeHttpOutput(out){if(out&&typeof out==="object"&&!Array.isArray(out)&&("status"in out||"body"in out)){const rec=out;const headers=rec.headers&&typeof rec.headers==="object"?{...rec.headers}:{};const ctype=String(rec.type||headers["Content-Type"]||"application/json; charset=utf-8");if(!headers["Content-Type"])headers["Content-Type"]=ctype;const bodyStr=typeof rec.body==="string"?rec.body:JSON.stringify(rec.body??"");let resJson=rec.json!==void 0?rec.json:null;if(resJson===null&&typeof bodyStr==="string"&&(bodyStr.startsWith("{")||bodyStr.startsWith("["))){try{resJson=JSON.parse(bodyStr)}catch{}}return{status:Number(rec.status||200),type:ctype,headers,body:bodyStr,json:resJson}}if(out&&typeof out==="object")return makeJsonResponse(200,out);return{status:200,type:"text/plain; charset=utf-8",headers:{"Content-Type":"text/plain; charset=utf-8"},body:String(out??""),json:null}}__name(normalizeHttpOutput,"normalizeHttpOutput");function dispatchHttpRouter(r,reqInput,callFn){const router=r;if(!router||!router.__kovrent_router||!Array.isArray(router.routes)){throw new Error("dispatch() expects a router created by router().")}const raw=typeof reqInput==="string"?{method:"GET",path:reqInput}:reqInput&&typeof reqInput==="object"&&!Array.isArray(reqInput)?{...reqInput}:{method:"GET",path:"/"};const rawUrl=String(raw.url||raw.path||"/");const qIdx=rawUrl.indexOf("?");const cleanPath=qIdx===-1?String(raw.path||rawUrl):rawUrl.slice(0,qIdx);const query={...raw.query&&typeof raw.query==="object"?raw.query:{}};if(qIdx!==-1){const usp=new URLSearchParams(rawUrl.slice(qIdx+1));usp.forEach((v,k)=>{query[k]=v})}const method=String(raw.method||"GET").toUpperCase();let parsedJson=raw.json??null;if(parsedJson===null&&typeof raw.body==="string"){const trimmed=raw.body.trim();if(trimmed.startsWith("{")||trimmed.startsWith("[")){try{parsedJson=JSON.parse(trimmed)}catch{}}}const baseReq={method,path:cleanPath,url:rawUrl,params:{},query,headers:raw.headers&&typeof raw.headers==="object"?raw.headers:{},body:raw.body??"",json:parsedJson};const runRoutes=__name(curReq=>{const curPath=String(curReq.path||cleanPath);const curMethod=String(curReq.method||method).toUpperCase();for(const rt of router.routes){if(rt.method!=="*"&&rt.method!==curMethod)continue;const params=matchRoutePath(rt.pattern,curPath);if(!params)continue;const matchedReq={...curReq,params};return normalizeHttpOutput(callFn(rt.handler,matchedReq))}return makeJsonResponse(404,{error:"Not Found",method:curMethod,path:curPath})},"runRoutes");const allMws=Array.isArray(router.middlewares)?router.middlewares:[];const activeMws=allMws.filter(m=>!m.prefix||m.prefix==="/"||cleanPath===m.prefix||cleanPath.startsWith(m.prefix+"/"));const step=__name((idx,curReq)=>{if(idx>=activeMws.length)return runRoutes(curReq);const nextFn=__name(nextReq=>step(idx+1,nextReq&&typeof nextReq==="object"&&!Array.isArray(nextReq)?nextReq:curReq),"nextFn");return normalizeHttpOutput(callFn(activeMws[idx].handler,curReq,nextFn))},"step");return step(0,baseReq)}__name(dispatchHttpRouter,"dispatchHttpRouter");function urlEncodeStr(text){return encodeURIComponent(String(text??""))}__name(urlEncodeStr,"urlEncodeStr");function urlDecodeStr(text){return decodeURIComponent(String(text??"").replace(/\+/g," "))}__name(urlDecodeStr,"urlDecodeStr");function queryParseMap(qs){const raw=String(qs??"").trim();const clean=raw.startsWith("?")?raw.slice(1):raw;const out={};if(!clean)return out;new URLSearchParams(clean).forEach((v,k)=>{out[k]=v});return out}__name(queryParseMap,"queryParseMap");function queryStringifyMap(obj){const usp=new URLSearchParams;if(obj&&typeof obj==="object"&&!Array.isArray(obj)){for(const[k,v]of Object.entries(obj)){if(v!==void 0&&v!==null)usp.set(k,String(v))}}return usp.toString()}__name(queryStringifyMap,"queryStringifyMap");function validatePayload(data,schema){if(!schema||typeof schema!=="object"||Array.isArray(schema)){throw new Error("validate() expects (dataMap, schemaMap).")}if(!data||typeof data!=="object"||Array.isArray(data)){return{ok:false,errors:["Expected an object payload."],data:{}}}const rec=data;const errors=[];for(const[field,rawRule]of Object.entries(schema)){const rule=typeof rawRule==="string"?{type:rawRule,required:true}:rawRule&&typeof rawRule==="object"?rawRule:{};const val=Object.prototype.hasOwnProperty.call(rec,field)?rec[field]:void 0;const missing=val===void 0||val===null||val==="";if(missing){if(rule.required)errors.push(`${field} is required`);continue}if(rule.type){let typeOk=true;if(rule.type==="str")typeOk=typeof val==="string";else if(rule.type==="int")typeOk=typeof val==="number"&&Number.isInteger(val);else if(rule.type==="float"||rule.type==="num")typeOk=typeof val==="number"&&Number.isFinite(val);else if(rule.type==="bool")typeOk=typeof val==="boolean";else if(rule.type==="list")typeOk=Array.isArray(val);else if(rule.type==="map")typeOk=Boolean(val)&&typeof val==="object"&&!Array.isArray(val);if(!typeOk){errors.push(`${field} must be ${rule.type}`);continue}}if(typeof val==="number"){if(rule.min!==void 0&&val<Number(rule.min))errors.push(`${field} must be >= ${rule.min}`);if(rule.max!==void 0&&val>Number(rule.max))errors.push(`${field} must be <= ${rule.max}`)}if(typeof val==="string"||Array.isArray(val)){if(rule.min_len!==void 0&&val.length<Number(rule.min_len))errors.push(`${field} length must be >= ${rule.min_len}`);if(rule.max_len!==void 0&&val.length>Number(rule.max_len))errors.push(`${field} length must be <= ${rule.max_len}`)}if(typeof val==="string"){if(rule.contains!==void 0&&!val.includes(String(rule.contains)))errors.push(`${field} must contain "${rule.contains}"`);if(rule.pattern!==void 0&&!new RegExp(String(rule.pattern)).test(val))errors.push(`${field} format is invalid`)}if(Array.isArray(rule.enum)&&!rule.enum.includes(val)){errors.push(`${field} must be one of: ${rule.enum.join(", ")}`)}}return{ok:errors.length===0,errors,data}}__name(validatePayload,"validatePayload");function makeOk(value){return{__tag:"Ok",ok:true,value:value===void 0?null:value}}__name(makeOk,"makeOk");function makeErr(error){return{__tag:"Err",ok:false,error:error===void 0?null:error}}__name(makeErr,"makeErr");function makeSome(value){return{__tag:"Some",some:true,value:value===void 0?null:value}}__name(makeSome,"makeSome");function makeNone(){return{__tag:"None",some:false,value:null}}__name(makeNone,"makeNone");function isTaggedOk(v){return Boolean(v&&typeof v==="object"&&(v.__tag==="Ok"||v.__tag==="Some"))}__name(isTaggedOk,"isTaggedOk");function isTaggedErr(v){return Boolean(v&&typeof v==="object"&&(v.__tag==="Err"||v.__tag==="None"))}__name(isTaggedErr,"isTaggedErr");function unwrapTaggedOr(v,fallback){if(isTaggedOk(v))return v.value;return fallback===void 0?null:fallback}__name(unwrapTaggedOr,"unwrapTaggedOr");function unwrapTagged(v){if(isTaggedOk(v))return v.value;if(v&&typeof v==="object"&&v.__tag==="Err"){throw new Error(`Unwrapped Err: ${String(v.error)}`)}if(v&&typeof v==="object"&&v.__tag==="None"){throw new Error("Unwrapped None value.")}throw new Error("result_unwrap() expects an Ok, Err, Some, or None value.")}__name(unwrapTagged,"unwrapTagged");function createRateLimiter(maxReqs,windowMs){return{max:Math.max(1,Math.trunc(Number(maxReqs||1))),window_ms:Math.max(1,Math.trunc(Number(windowMs||1e3))),hits:{}}}__name(createRateLimiter,"createRateLimiter");function checkRateLimit(limiter,key,nowMs){if(!limiter||typeof limiter!=="object"){throw new Error("allow_request() expects a limiter from rate_limiter().")}const lim=limiter;const k=String(key===void 0||key===null?"global":key);const now=nowMs===void 0||nowMs===null?Date.now():Number(nowMs);const win=Math.max(1,Number(lim.window_ms||1e3));const max=Math.max(1,Number(lim.max||1));if(!lim.hits||typeof lim.hits!=="object")lim.hits={};const cutoff=now-win;const prev=Array.isArray(lim.hits[k])?lim.hits[k]:[];const kept=prev.filter(ts=>ts>cutoff);if(kept.length>=max){lim.hits[k]=kept;return{allowed:false,remaining:0,reset_ms:Math.max(0,Math.round(kept[0]+win-now))}}kept.push(now);lim.hits[k]=kept;return{allowed:true,remaining:Math.max(0,max-kept.length),reset_ms:Math.max(0,Math.round(kept[0]+win-now))}}__name(checkRateLimit,"checkRateLimit");function createEventBus(){return{__bus:true,handlers:{}}}__name(createEventBus,"createEventBus");function registerBusHandler(bus,topic,handler){if(!bus||typeof bus!=="object")throw new Error("on_event() expects a bus from event_bus().");const b=bus;const t=String(topic||"");if(!b.handlers||typeof b.handlers!=="object")b.handlers={};if(!Array.isArray(b.handlers[t]))b.handlers[t]=[];b.handlers[t].push(handler);return bus}__name(registerBusHandler,"registerBusHandler");function emitBusEvent(bus,topic,payload,callFn){if(!bus||typeof bus!=="object")throw new Error("emit_event() expects a bus from event_bus().");const b=bus;const t=String(topic||"");const list=b.handlers&&Array.isArray(b.handlers[t])?b.handlers[t]:[];const results=[];for(let i=0;i<list.length;i++)results.push(callFn(list[i],payload===void 0?null:payload));return results}__name(emitBusEvent,"emitBusEvent");function calcPercentile(list,p){if(!Array.isArray(list)||list.length===0)throw new Error("percentile() requires a non-empty list of numbers.");const sorted=list.map(x=>Number(x)).sort((a,b)=>a-b);const clamped=Math.max(0,Math.min(100,Number(p)));if(sorted.length===1)return sorted[0];const idx=clamped/100*(sorted.length-1);const lo=Math.floor(idx);const hi=Math.ceil(idx);if(lo===hi)return sorted[lo];return Number((sorted[lo]+(sorted[hi]-sorted[lo])*(idx-lo)).toFixed(10))}__name(calcPercentile,"calcPercentile");function countFreq(list){if(!Array.isArray(list))throw new Error("freq() requires a list.");const out={};for(let i=0;i<list.length;i++){const k=String(list[i]);out[k]=(Object.prototype.hasOwnProperty.call(out,k)?out[k]:0)+1}return out}__name(countFreq,"countFreq");function takeItems(list,n){const count=Math.max(0,Math.trunc(Number(n||0)));if(typeof list==="string")return list.slice(0,count);if(!Array.isArray(list))throw new Error("take() requires a list or string.");return list.slice(0,count)}__name(takeItems,"takeItems");function dropItems(list,n){const count=Math.max(0,Math.trunc(Number(n||0)));if(typeof list==="string")return list.slice(count);if(!Array.isArray(list))throw new Error("drop() requires a list or string.");return list.slice(count)}__name(dropItems,"dropItems");function escapeHtmlStr(text){return String(text===void 0||text===null?"":text).split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split('"').join("&quot;").split("'").join("&#39;")}__name(escapeHtmlStr,"escapeHtmlStr");function renderTemplate(str,vars){const src=String(str===void 0||str===null?"":str);const data=vars&&typeof vars==="object"?vars:{};let out="";let i=0;while(i<src.length){const open=src.indexOf("{{",i);if(open===-1){out+=src.slice(i);break}out+=src.slice(i,open);const close=src.indexOf("}}",open+2);if(close===-1){out+=src.slice(open);break}const key=src.slice(open+2,close).trim();const parts=key.split(".");let cur=data;for(let p=0;p<parts.length;p++){if(cur&&typeof cur==="object"&&Object.prototype.hasOwnProperty.call(cur,parts[p])){cur=cur[parts[p]]}else{cur=void 0;break}}out+=cur===void 0||cur===null?"":String(cur);i=close+2}return out}__name(renderTemplate,"renderTemplate");function joinPaths(parts){const raw=[];for(let i=0;i<parts.length;i++){const s=String(parts[i]===void 0||parts[i]===null?"":parts[i]).split(String.fromCharCode(92)).join("/");if(s)raw.push(s)}if(raw.length===0)return".";const absolute=raw[0].startsWith("/");const segs=[];for(let i=0;i<raw.length;i++){const pieces=raw[i].split("/");for(let j=0;j<pieces.length;j++){const seg=pieces[j];if(!seg||seg===".")continue;if(seg===".."){if(segs.length>0&&segs[segs.length-1]!=="..")segs.pop();else if(!absolute)segs.push("..")}else{segs.push(seg)}}}const joined=(absolute?"/":"")+segs.join("/");return joined||(absolute?"/":".")}__name(joinPaths,"joinPaths");function compareSemver(a,b){const parse=__name(v=>{const s=String(v||"").trim();const noV=s.startsWith("v")||s.startsWith("V")?s.slice(1):s;const base=noV.split("-")[0].split("+")[0].split(".");return[Number(base[0]||0),Number(base[1]||0),Number(base[2]||0)]},"parse");const pa=parse(a);const pb=parse(b);for(let i=0;i<3;i++){if(pa[i]<pb[i])return-1;if(pa[i]>pb[i])return 1}return 0}__name(compareSemver,"compareSemver");function parseDurationMs(spec){if(typeof spec==="number"&&Number.isFinite(spec))return Math.round(spec);const s=String(spec||"").trim().toLowerCase();if(!s)throw new Error('duration_ms() requires a duration string like "5s" or "2m".');let i=0;while(i<s.length){const c=s[i];if(c>="0"&&c<="9"||c==="."||i===0&&c==="-")i++;else break}const num=Number(s.slice(0,i));const unit=s.slice(i).trim()||"ms";if(!Number.isFinite(num))throw new Error(`Invalid duration value: "${s}".`);const mult=unit==="ms"?1:unit==="s"?1e3:unit==="m"?6e4:unit==="h"?36e5:unit==="d"?864e5:NaN;if(Number.isNaN(mult))throw new Error(`Unknown duration unit "${unit}". Use ms, s, m, h, or d.`);return Math.round(num*mult)}__name(parseDurationMs,"parseDurationMs");function formatBytes(n){const num=Number(n);if(!Number.isFinite(num))return"0 B";const sign=num<0?"-":"";const abs=Math.abs(num);const units=["B","KB","MB","GB","TB"];let val=abs;let u=0;while(val>=1024&&u<units.length-1){val/=1024;u++}return`${sign}${u===0?String(Math.round(val)):val.toFixed(1)} ${units[u]}`}__name(formatBytes,"formatBytes");function matchGlob(pattern,text){const p=String(pattern===void 0||pattern===null?"":pattern);const t=String(text===void 0||text===null?"":text);const memo=new Map;const dp=__name((pi,ti)=>{const key=`${pi}:${ti}`;if(memo.has(key))return memo.get(key);let res=false;if(pi===p.length)res=ti===t.length;else if(p[pi]==="*"&&p[pi+1]==="*"){let np=pi;while(p[np]==="*")np++;res=dp(np,ti)||ti<t.length&&dp(pi,ti+1)}else if(p[pi]==="*"){res=dp(pi+1,ti)||ti<t.length&&t[ti]!=="/"&&dp(pi,ti+1)}else if(p[pi]==="?"){res=ti<t.length&&t[ti]!=="/"&&dp(pi+1,ti+1)}else{res=ti<t.length&&p[pi]===t[ti]&&dp(pi+1,ti+1)}memo.set(key,res);return res},"dp");return dp(0,0)}__name(matchGlob,"matchGlob");function deepFreezeVal(val){if(!val||typeof val!=="object")return val;if(Object.isFrozen(val))return val;if(Array.isArray(val)){for(let i=0;i<val.length;i++)deepFreezeVal(val[i])}else{const rec=val;const keys=Object.keys(rec);for(let i=0;i<keys.length;i++)deepFreezeVal(rec[keys[i]])}return Object.freeze(val)}__name(deepFreezeVal,"deepFreezeVal");function isFrozenVal(val){if(!val||typeof val!=="object")return true;return Object.isFrozen(val)}__name(isFrozenVal,"isFrozenVal");function deepCloneVal(val){if(val===null||val===void 0||typeof val!=="object")return val;if(Array.isArray(val))return val.map(deepCloneVal);const out={};const rec=val;const keys=Object.keys(rec);for(let i=0;i<keys.length;i++)out[keys[i]]=deepCloneVal(rec[keys[i]]);return out}__name(deepCloneVal,"deepCloneVal");function deepEqualVal(a,b){if(a===b)return true;if(typeof a==="number"&&typeof b==="number"&&Number.isNaN(a)&&Number.isNaN(b))return true;if(!a||!b||typeof a!=="object"||typeof b!=="object")return false;if(Array.isArray(a)!==Array.isArray(b))return false;if(Array.isArray(a)&&Array.isArray(b)){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!deepEqualVal(a[i],b[i]))return false;return true}const ra=a;const rb=b;const ka=Object.keys(ra);const kb=Object.keys(rb);if(ka.length!==kb.length)return false;for(let i=0;i<ka.length;i++){const k=ka[i];if(!Object.prototype.hasOwnProperty.call(rb,k))return false;if(!deepEqualVal(ra[k],rb[k]))return false}return true}__name(deepEqualVal,"deepEqualVal");function optionFromVal(val){return val===null||val===void 0?makeNone():makeSome(val)}__name(optionFromVal,"optionFromVal");function createTableVal(name,columns){const cols=Array.isArray(columns)?columns.map(c=>String(c)):[];return{__kovrent_table:true,name:String(name||"table"),columns:cols,rows:[],next_id:1}}__name(createTableVal,"createTableVal");function matchTableRow(row,where,callFn){if(where===null||where===void 0)return true;if(callFn&&where&&typeof where==="object"&&"__callable"in where){return Boolean(callFn(where,row))}if(typeof where==="function")return Boolean(where(row));if(typeof where==="object"&&!Array.isArray(where)){const w=where;const keys=Object.keys(w);for(let i=0;i<keys.length;i++){if(!deepEqualVal(row[keys[i]],w[keys[i]]))return false}return true}return false}__name(matchTableRow,"matchTableRow");function insertTableRow(tbl,row){const t=tbl;if(!t||!Array.isArray(t.rows))throw new Error("table_insert() expects a table created by table_create().");if(!row||typeof row!=="object"||Array.isArray(row))throw new Error("table_insert() expects a row map.");const rec={};const cols=Array.isArray(t.columns)?t.columns:[];for(let i=0;i<cols.length;i++)rec[cols[i]]=null;const src=row;for(const k of Object.keys(src))rec[k]=deepCloneVal(src[k]);if(rec.id===void 0||rec.id===null){rec.id=t.next_id||1;t.next_id=rec.id+1}else if(typeof rec.id==="number"&&rec.id>=(t.next_id||1)){t.next_id=rec.id+1}t.rows.push(rec);return deepCloneVal(rec)}__name(insertTableRow,"insertTableRow");function selectTableRows(tbl,opts,callFn){const t=tbl;if(!t||!Array.isArray(t.rows))throw new Error("table_select() expects a table created by table_create().");const o=opts&&typeof opts==="object"&&!Array.isArray(opts)?opts:{};let res=t.rows.filter(r=>matchTableRow(r,o.where,callFn));if(o.order_by){const col=String(o.order_by);const dir=o.desc?-1:1;res=res.slice().sort((a,b)=>{const va=a[col];const vb=b[col];if(va===vb)return 0;if(va===null||va===void 0)return 1;if(vb===null||vb===void 0)return-1;if(typeof va==="number"&&typeof vb==="number")return(va-vb)*dir;return String(va).localeCompare(String(vb))*dir})}const offset=typeof o.offset==="number"&&o.offset>0?Math.trunc(o.offset):0;if(offset>0)res=res.slice(offset);if(typeof o.limit==="number"&&o.limit>=0)res=res.slice(0,Math.trunc(o.limit));if(Array.isArray(o.columns)&&o.columns.length>0){const proj=o.columns.map(c=>String(c));return res.map(r=>{const out={};for(const col of proj)out[col]=deepCloneVal(r[col]??null);return out})}return res.map(r=>deepCloneVal(r))}__name(selectTableRows,"selectTableRows");function updateTableRows(tbl,where,patch,callFn){const t=tbl;if(!t||!Array.isArray(t.rows))throw new Error("table_update() expects a table created by table_create().");if(!patch||typeof patch!=="object"||Array.isArray(patch))throw new Error("table_update() expects a patch map.");const p=patch;const pkeys=Object.keys(p);let count=0;for(const r of t.rows){if(matchTableRow(r,where,callFn)){for(const k of pkeys)r[k]=deepCloneVal(p[k]);count++}}return count}__name(updateTableRows,"updateTableRows");function deleteTableRows(tbl,where,callFn){const t=tbl;if(!t||!Array.isArray(t.rows))throw new Error("table_delete() expects a table created by table_create().");const before=t.rows.length;t.rows=t.rows.filter(r=>!matchTableRow(r,where,callFn));return before-t.rows.length}__name(deleteTableRows,"deleteTableRows");function joinTableRows(leftTbl,rightTbl,leftKey,rightKey,kind){const lt=leftTbl;const rt=rightTbl;if(!lt||!Array.isArray(lt.rows)||!rt||!Array.isArray(rt.rows)){throw new Error("table_join() expects two tables created by table_create().")}const lk=String(leftKey);const rk=String(rightKey||leftKey);const mode=kind?String(kind).toLowerCase():"inner";const rPrefix=String(rt.name||"right")+"_";const out=[];for(const lr of lt.rows){let matched=false;for(const rr of rt.rows){if(deepEqualVal(lr[lk],rr[rk])){matched=true;const merged=deepCloneVal(lr);for(const key of Object.keys(rr)){merged[Object.prototype.hasOwnProperty.call(merged,key)?rPrefix+key:key]=deepCloneVal(rr[key])}out.push(merged)}}if(!matched&&mode==="left")out.push(deepCloneVal(lr))}return out}__name(joinTableRows,"joinTableRows");function makeHtmlRaw(html){return{__raw_html:true,html:String(html??"")}}__name(makeHtmlRaw,"makeHtmlRaw");function renderHtmlChild(c){if(c===null||c===void 0||c===false)return"";if(Array.isArray(c))return c.map(renderHtmlChild).join("");if(typeof c==="object"&&c.__raw_html){return String(c.html)}return escapeHtmlStr(String(c))}__name(renderHtmlChild,"renderHtmlChild");const VOID_HTML_TAGS=new Set(["area","base","br","col","embed","hr","img","input","link","meta","source","track","wbr"]);function buildHtmlEl(tag,attrs,children){const rawTag=String(tag||"div").toLowerCase();let safeTag="";for(let i=0;i<rawTag.length;i++){const ch=rawTag[i];if(ch>="a"&&ch<="z"||ch>="0"&&ch<="9"||ch==="-")safeTag+=ch}if(!safeTag)safeTag="div";let attrStr="";if(attrs&&typeof attrs==="object"&&!Array.isArray(attrs)){const rec=attrs;for(const k of Object.keys(rec)){const v=rec[k];if(v===null||v===void 0||v===false)continue;if(v===true)attrStr+=` ${escapeHtmlStr(k)}`;else attrStr+=` ${escapeHtmlStr(k)}="${escapeHtmlStr(String(v))}"`}}if(VOID_HTML_TAGS.has(safeTag))return makeHtmlRaw(`<${safeTag}${attrStr}>`);const inner=children===void 0?"":renderHtmlChild(children);return makeHtmlRaw(`<${safeTag}${attrStr}>${inner}</${safeTag}>`)}__name(buildHtmlEl,"buildHtmlEl");function buildHtmlDoc(title,body,opts){const o=opts&&typeof opts==="object"&&!Array.isArray(opts)?opts:{};const lang=o.lang?escapeHtmlStr(String(o.lang)):"en";const desc=o.description?`<meta name="description" content="${escapeHtmlStr(String(o.description))}">`:"";const style=o.css?`<style>${String(o.css)}</style>`:"";const script=o.script?`<script>${String(o.script)}<\/script>`:"";const bodyHtml=body&&typeof body==="object"&&body.__raw_html?String(body.html):renderHtmlChild(body);return`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtmlStr(String(title??""))}</title>${desc}${style}</head><body>${bodyHtml}${script}</body></html>`}__name(buildHtmlDoc,"buildHtmlDoc");function renderMdInline(src){let out="";let i=0;while(i<src.length){if(src[i]==="`"){const end=src.indexOf("`",i+1);if(end>i){out+=`<code>${escapeHtmlStr(src.slice(i+1,end))}</code>`;i=end+1;continue}}if(src[i]==="*"&&src[i+1]==="*"){const end=src.indexOf("**",i+2);if(end>i+1){out+=`<strong>${renderMdInline(src.slice(i+2,end))}</strong>`;i=end+2;continue}}if(src[i]==="*"){const end=src.indexOf("*",i+1);if(end>i){out+=`<em>${renderMdInline(src.slice(i+1,end))}</em>`;i=end+1;continue}}if(src[i]==="["){const mid=src.indexOf("](",i+1);const end=mid>i?src.indexOf(")",mid+2):-1;if(mid>i&&end>mid+1){const label=src.slice(i+1,mid);const rawUrl=src.slice(mid+2,end).trim();const lower=rawUrl.toLowerCase();const safe=lower.startsWith("http://")||lower.startsWith("https://")||lower.startsWith("/")||lower.startsWith("#")||lower.startsWith("./")||lower.startsWith("../");const href=safe?escapeHtmlStr(rawUrl):"#";out+=`<a href="${href}">${renderMdInline(label)}</a>`;i=end+1;continue}}out+=escapeHtmlStr(src[i]);i++}return out}__name(renderMdInline,"renderMdInline");function renderMarkdownToHtml(md){const lines=String(md??"").replace(/\r/g,"").split("\n");const out=[];let inCode=false;let codeLines=[];let inList=false;const closeList=__name(()=>{if(inList){out.push("</ul>");inList=false}},"closeList");for(const line of lines){if(line.trim().startsWith("```")){closeList();if(!inCode){inCode=true;codeLines=[]}else{inCode=false;out.push(`<pre><code>${escapeHtmlStr(codeLines.join("\n"))}</code></pre>`)}continue}if(inCode){codeLines.push(line);continue}const tr=line.trim();if(!tr){closeList();continue}if(tr.startsWith("#### ")){closeList();out.push(`<h4>${renderMdInline(tr.slice(5))}</h4>`)}else if(tr.startsWith("### ")){closeList();out.push(`<h3>${renderMdInline(tr.slice(4))}</h3>`)}else if(tr.startsWith("## ")){closeList();out.push(`<h2>${renderMdInline(tr.slice(3))}</h2>`)}else if(tr.startsWith("# ")){closeList();out.push(`<h1>${renderMdInline(tr.slice(2))}</h1>`)}else if(tr.startsWith("- ")||tr.startsWith("* ")){if(!inList){out.push("<ul>");inList=true}out.push(`<li>${renderMdInline(tr.slice(2))}</li>`)}else{closeList();out.push(`<p>${renderMdInline(tr)}</p>`)}}closeList();if(inCode)out.push(`<pre><code>${escapeHtmlStr(codeLines.join("\n"))}</code></pre>`);return out.join("\n")}__name(renderMarkdownToHtml,"renderMarkdownToHtml");function formatCssRule(selector,props){const decls=[];if(props&&typeof props==="object"&&!Array.isArray(props)){const rec=props;for(const k of Object.keys(rec))decls.push(`${k}: ${String(rec[k])};`)}return`${String(selector)} { ${decls.join(" ")} }`}__name(formatCssRule,"formatCssRule");function escapeCsvCell(val){const s=val===null||val===void 0?"":String(val);if(s.includes(",")||s.includes('"')||s.includes("\n")||s.includes("\r")){return`"${s.split('"').join('""')}"`}return s}__name(escapeCsvCell,"escapeCsvCell");function stringifyCsvRows(rows,headers){if(!Array.isArray(rows)||rows.length===0){return Array.isArray(headers)?headers.map(escapeCsvCell).join(","):""}const first=rows[0];if(Array.isArray(first)){const lines2=[];if(Array.isArray(headers)&&headers.length>0)lines2.push(headers.map(escapeCsvCell).join(","));for(const row of rows)lines2.push((Array.isArray(row)?row:[row]).map(escapeCsvCell).join(","));return lines2.join("\n")}const cols=Array.isArray(headers)&&headers.length>0?headers.map(String):Object.keys(first||{});const lines=[cols.map(escapeCsvCell).join(",")];for(const row of rows){const r=row||{};lines.push(cols.map(c=>escapeCsvCell(r[c])).join(","))}return lines.join("\n")}__name(stringifyCsvRows,"stringifyCsvRows");function chunkList(list,size){if(!Array.isArray(list))return[];const n=Math.max(1,Math.trunc(Number(size)||1));const out=[];for(let i=0;i<list.length;i+=n)out.push(list.slice(i,i+n));return out}__name(chunkList,"chunkList");function calcPivotSum(rows,groupKey,valueKey){const out={};if(!Array.isArray(rows))return out;const gk=String(groupKey);const vk=String(valueKey);for(const row of rows){if(!row||typeof row!=="object")continue;const r=row;const g=String(r[gk]??"null");const v=Number(r[vk]??0);out[g]=Number(((out[g]||0)+(Number.isFinite(v)?v:0)).toFixed(10))}return out}__name(calcPivotSum,"calcPivotSum");function pluckKey(rows,key){if(!Array.isArray(rows))return[];const k=String(key);return rows.map(r=>r&&typeof r==="object"?r[k]??null:null)}__name(pluckKey,"pluckKey");function flattenDeepList(list){if(!Array.isArray(list))return[list];const out=[];for(const el of list){if(Array.isArray(el))out.push(...flattenDeepList(el));else out.push(el)}return out}__name(flattenDeepList,"flattenDeepList");function slugifyText(text){const s=String(text??"").toLowerCase();let out="";let lastDash=false;for(let i=0;i<s.length;i++){const c=s[i];if(c>="a"&&c<="z"||c>="0"&&c<="9"){out+=c;lastDash=false}else if(!lastDash&&out.length>0){out+="-";lastDash=true}}while(out.endsWith("-"))out=out.slice(0,-1);return out}__name(slugifyText,"slugifyText");function parseCronFieldVals(part,min,max){const set=new Set;for(const rawItem of String(part||"").split(",")){const raw=rawItem.trim();if(!raw)return null;let rangePart=raw;let step=1;if(raw.includes("/")){const sp=raw.split("/");if(sp.length!==2)return null;rangePart=sp[0];step=Number(sp[1]);if(!Number.isInteger(step)||step<=0)return null}let lo=min;let hi=max;if(rangePart!=="*"){if(rangePart.includes("-")){const rp=rangePart.split("-");if(rp.length!==2)return null;lo=Number(rp[0]);hi=Number(rp[1])}else{lo=Number(rangePart);hi=raw.includes("/")?max:lo}if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<min||hi>max||lo>hi)return null}for(let v=lo;v<=hi;v+=step)set.add(v)}return Array.from(set).sort((a,b)=>a-b)}__name(parseCronFieldVals,"parseCronFieldVals");function parseCronExpr(expr){const parts=String(expr??"").trim().split(" ").filter(x=>x.length>0);if(parts.length!==5)return{valid:false,error:"Cron expression must have 5 fields (min hour dom month dow)."};const minute=parseCronFieldVals(parts[0],0,59);const hour=parseCronFieldVals(parts[1],0,23);const dom=parseCronFieldVals(parts[2],1,31);const month=parseCronFieldVals(parts[3],1,12);const dow=parseCronFieldVals(parts[4],0,6);if(!minute||!hour||!dom||!month||!dow)return{valid:false,error:"Invalid cron field value."};return{valid:true,minute,hour,dom,month,dow}}__name(parseCronExpr,"parseCronExpr");function cronMatchesTime(expr,isoOrMs){const parsed=parseCronExpr(expr);if(!parsed.valid||!("minute"in parsed)||!parsed.minute)return false;const d=isoOrMs===void 0||isoOrMs===null?new Date:new Date(isoOrMs);if(Number.isNaN(d.getTime()))return false;return parsed.minute.includes(d.getUTCMinutes())&&parsed.hour.includes(d.getUTCHours())&&parsed.dom.includes(d.getUTCDate())&&parsed.month.includes(d.getUTCMonth()+1)&&parsed.dow.includes(d.getUTCDay())}__name(cronMatchesTime,"cronMatchesTime");function diffTextLines(oldText,newText){const a=String(oldText??"").replace(/\r/g,"").split("\n");const b=String(newText??"").replace(/\r/g,"").split("\n");const m=a.length;const n=b.length;const dp=Array.from({length:m+1},()=>new Array(n+1).fill(0));for(let i2=m-1;i2>=0;i2--){for(let j2=n-1;j2>=0;j2--){dp[i2][j2]=a[i2]===b[j2]?dp[i2+1][j2+1]+1:Math.max(dp[i2+1][j2],dp[i2][j2+1])}}const out=[];let i=0;let j=0;while(i<m&&j<n){if(a[i]===b[j]){out.push({type:"same",line:j+1,text:a[i]});i++;j++}else if(dp[i+1][j]>=dp[i][j+1]){out.push({type:"del",line:i+1,text:a[i]});i++}else{out.push({type:"add",line:j+1,text:b[j]});j++}}while(i<m){out.push({type:"del",line:i+1,text:a[i]});i++}while(j<n){out.push({type:"add",line:j+1,text:b[j]});j++}return out}__name(diffTextLines,"diffTextLines");function createGraphVal(directed){return{__type:"graph",directed:directed===void 0||directed===null?true:Boolean(directed),nodes:[],adj:{}}}__name(createGraphVal,"createGraphVal");function addGraphEdge(g,from,to,weight){const u=String(from);const v=String(to);const w=weight===void 0||weight===null?1:Number(weight);if(!g.nodes.includes(u))g.nodes.push(u);if(!g.nodes.includes(v))g.nodes.push(v);if(!g.adj[u])g.adj[u]=[];if(!g.adj[v])g.adj[v]=[];g.adj[u].push({to:v,weight:w});if(!g.directed)g.adj[v].push({to:u,weight:w});return g}__name(addGraphEdge,"addGraphEdge");function graphBfsOrder(g,start){const s=String(start);if(!g||!g.adj||!Object.prototype.hasOwnProperty.call(g.adj,s))return g?.nodes?.includes(s)?[s]:[];const seen=new Set([s]);const q=[s];const out=[];while(q.length>0){const cur=q.shift();out.push(cur);for(const e of g.adj[cur]||[]){if(!seen.has(e.to)){seen.add(e.to);q.push(e.to)}}}return out}__name(graphBfsOrder,"graphBfsOrder");function graphShortestPath(g,start,goal){const s=String(start);const t=String(goal);if(!g||!g.nodes||!g.nodes.includes(s)||!g.nodes.includes(t))return{found:false,distance:null,path:[]};const dist={};const prev={};const unvisited=g.nodes.slice();for(const n of unvisited)dist[n]=Infinity;dist[s]=0;while(unvisited.length>0){let bestIdx=0;for(let i=1;i<unvisited.length;i++){if(dist[unvisited[i]]<dist[unvisited[bestIdx]])bestIdx=i}const u=unvisited.splice(bestIdx,1)[0];if(dist[u]===Infinity||u===t)break;for(const e of g.adj[u]||[]){const alt=dist[u]+e.weight;if(alt<dist[e.to]){dist[e.to]=alt;prev[e.to]=u}}}if(dist[t]===Infinity)return{found:false,distance:null,path:[]};const path=[];let cur=t;while(cur!==void 0){path.unshift(cur);cur=prev[cur]}return{found:true,distance:Math.round(dist[t]*1e4)/1e4,path}}__name(graphShortestPath,"graphShortestPath");function graphTopoSort(g){if(!g||!g.nodes)return makeErr("Invalid graph.");const indeg={};for(const n of g.nodes)indeg[n]=0;for(const n of g.nodes){for(const e of g.adj[n]||[])indeg[e.to]=(indeg[e.to]||0)+1}const q=g.nodes.filter(n=>indeg[n]===0);const out=[];while(q.length>0){const u=q.shift();out.push(u);for(const e of g.adj[u]||[]){indeg[e.to]--;if(indeg[e.to]===0)q.push(e.to)}}if(out.length!==g.nodes.length)return makeErr("Cycle detected in graph.");return makeOk(out)}__name(graphTopoSort,"graphTopoSort");function createFsmVal(initial,transitions){const init=String(initial);const tr=transitions&&typeof transitions==="object"?deepCloneVal(transitions):{};return{__type:"fsm",state:init,transitions:tr,history:[init]}}__name(createFsmVal,"createFsmVal");function fsmCanSend(fsm,event){if(!fsm||!fsm.transitions)return false;const ev=String(event);const curMap=fsm.transitions[fsm.state];return Boolean(curMap&&typeof curMap==="object"&&Object.prototype.hasOwnProperty.call(curMap,ev))}__name(fsmCanSend,"fsmCanSend");function fsmSendEvent(fsm,event){const ev=String(event);if(!fsmCanSend(fsm,ev))return makeErr(`No transition for event "${ev}" from state "${String(fsm?.state)}".`);const next=String(fsm.transitions[fsm.state][ev]);fsm.state=next;if(!Array.isArray(fsm.history))fsm.history=[];fsm.history.push(next);return makeOk(next)}__name(fsmSendEvent,"fsmSendEvent");function createCacheVal(capacity){return{__type:"cache",capacity:Math.max(1,Math.trunc(Number(capacity)||1)),order:[],data:{}}}__name(createCacheVal,"createCacheVal");function cacheSetVal(cache,key,value){const k=String(key);const idx=cache.order.indexOf(k);if(idx!==-1)cache.order.splice(idx,1);cache.order.push(k);cache.data[k]=value;while(cache.order.length>cache.capacity){const oldest=cache.order.shift();delete cache.data[oldest]}return value}__name(cacheSetVal,"cacheSetVal");function cacheGetVal(cache,key){const k=String(key);if(!Object.prototype.hasOwnProperty.call(cache.data,k))return null;const idx=cache.order.indexOf(k);if(idx!==-1)cache.order.splice(idx,1);cache.order.push(k);return cache.data[k]}__name(cacheGetVal,"cacheGetVal");function calcLevenshtein(aRaw,bRaw){const a=String(aRaw??"");const b=String(bRaw??"");const m=a.length;const n=b.length;if(m===0)return n;if(n===0)return m;let prev=new Array(n+1);let curr=new Array(n+1);for(let j=0;j<=n;j++)prev[j]=j;for(let i=1;i<=m;i++){curr[0]=i;for(let j=1;j<=n;j++){const cost=a[i-1]===b[j-1]?0:1;curr[j]=Math.min(prev[j]+1,curr[j-1]+1,prev[j-1]+cost)}const tmp=prev;prev=curr;curr=tmp}return prev[n]}__name(calcLevenshtein,"calcLevenshtein");function tokenizeWordsText(text){const s=String(text??"").toLowerCase();const out=[];let cur="";for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c>=97&&c<=122||c>=48&&c<=57)cur+=s[i];else if(cur.length>0){out.push(cur);cur=""}}if(cur.length>0)out.push(cur);return out}__name(tokenizeWordsText,"tokenizeWordsText");function fuzzySearchList(items,query,key){const list=Array.isArray(items)?items:[];const q=String(query??"").toLowerCase().trim();const keyStr=key!==void 0&&key!==null?String(key):"";if(!q)return list.map(item=>({item,score:1}));const scored=[];for(const item of list){const text=String(keyStr&&item&&typeof item==="object"?item[keyStr]??"":item).toLowerCase();let score=0;if(text===q)score=100;else if(text.startsWith(q))score=80+Math.round(q.length/Math.max(1,text.length)*15);else if(text.includes(q))score=55+Math.round(q.length/Math.max(1,text.length)*20);else{let qi=0;for(let ti=0;ti<text.length&&qi<q.length;ti++)if(text[ti]===q[qi])qi++;if(qi===q.length)score=30+Math.round(q.length/Math.max(1,text.length)*15);else{const dist=calcLevenshtein(q,text);const sim=1-dist/Math.max(1,Math.max(q.length,text.length));if(sim>=.45)score=Math.round(sim*29)}}if(score>0)scored.push({item,score})}scored.sort((a,b)=>b.score-a.score);return scored}__name(fuzzySearchList,"fuzzySearchList");function bm25SearchDocs(docs,query,limit){const list=Array.isArray(docs)?docs:[];const qTerms=tokenizeWordsText(query);const k=limit===void 0||limit===null?10:Math.max(1,Math.trunc(Number(limit)));if(list.length===0||qTerms.length===0)return[];const tokenized=list.map(d=>tokenizeWordsText(d));const avgLen=tokenized.reduce((s,t)=>s+t.length,0)/list.length||1;const df={};for(const toks of tokenized){const uniq=new Set(toks);uniq.forEach(w=>{df[w]=(df[w]||0)+1})}const N=list.length;const k1=1.5;const b=.75;const scored=[];for(let i=0;i<tokenized.length;i++){const toks=tokenized[i];const tf={};for(const w of toks)tf[w]=(tf[w]||0)+1;let score=0;for(const term of qTerms){const f=tf[term]||0;if(f===0)continue;const n=df[term]||0;const idf=Math.log(1+(N-n+.5)/(n+.5));score+=idf*(f*(k1+1)/(f+k1*(1-b+b*(toks.length/avgLen))))}if(score>0)scored.push({index:i,score:Math.round(score*1e4)/1e4,doc:list[i]})}scored.sort((a,b2)=>b2.score-a.score);return scored.slice(0,k)}__name(bm25SearchDocs,"bm25SearchDocs");function matrixMul(a,b){if(!Array.isArray(a)||!Array.isArray(b)||a.length===0||b.length===0){throw new Error("mat_mul() expects two non-empty 2D lists.")}const rowsA=a.length;const colsA=a[0].length;const rowsB=b.length;const colsB=b[0].length;if(colsA!==rowsB)throw new Error(`mat_mul() dimension mismatch: ${rowsA}x${colsA} vs ${rowsB}x${colsB}`);const out=[];for(let i=0;i<rowsA;i++){const row=[];for(let j=0;j<colsB;j++){let sum=0;for(let p=0;p<colsA;p++)sum+=Number(a[i][p])*Number(b[p][j]);row.push(Math.round(sum*1e10)/1e10)}out.push(row)}return out}__name(matrixMul,"matrixMul");function matrixTranspose(m){if(!Array.isArray(m)||m.length===0)return[];const rows=m.length;const cols=Array.isArray(m[0])?m[0].length:0;const out=[];for(let j=0;j<cols;j++){const row=[];for(let i=0;i<rows;i++)row.push(m[i][j]);out.push(row)}return out}__name(matrixTranspose,"matrixTranspose");function rleEncodeText(text){const s=String(text??"");if(!s.length)return"";let out="";let count=1;for(let i=1;i<=s.length;i++){if(i<s.length&&s[i]===s[i-1])count++;else{out+=`${count}:${s[i-1]}`;count=1}}return out}__name(rleEncodeText,"rleEncodeText");function rleDecodeText(encoded){const s=String(encoded??"");let out="";let i=0;while(i<s.length){let numStr="";while(i<s.length&&s[i]>="0"&&s[i]<="9"){numStr+=s[i];i++}if(!numStr||s[i]!==":"||i+1>=s.length)throw new Error("Invalid RLE encoded string.");i++;const ch=s[i++];out+=ch.repeat(Number(numStr))}return out}__name(rleDecodeText,"rleDecodeText");function colorRgbToHex(r,g,b){const rn=Math.max(0,Math.min(255,Math.trunc(Number(r)||0)));const gn=Math.max(0,Math.min(255,Math.trunc(Number(g)||0)));const bn=Math.max(0,Math.min(255,Math.trunc(Number(b)||0)));return"#"+[rn,gn,bn].map(x=>x.toString(16).padStart(2,"0")).join("")}__name(colorRgbToHex,"colorRgbToHex");function colorHexToRgb(hex){let s=String(hex??"").trim();if(s.startsWith("#"))s=s.slice(1);if(s.length===3)s=s.split("").map(c=>c+c).join("");const num=parseInt(s,16)||0;return{r:num>>16&255,g:num>>8&255,b:num&255}}__name(colorHexToRgb,"colorHexToRgb");function matrixDet(matrix){const m=Array.isArray(matrix)?matrix.map(row=>Array.isArray(row)?row.map(Number):[]):[];if(m.length===2&&m[0].length===2){return m[0][0]*m[1][1]-m[0][1]*m[1][0]}if(m.length===3&&m[0].length===3){const[a,b,c]=m[0];const[d,e,f]=m[1];const[g,h,i]=m[2];return a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g)}throw new Error("matrix_det() supports 2x2 and 3x3 matrices.")}__name(matrixDet,"matrixDet");function matrixInv(matrix){const m=Array.isArray(matrix)?matrix.map(row=>Array.isArray(row)?row.map(Number):[]):[];if(m.length===2&&m[0].length===2){const det=m[0][0]*m[1][1]-m[0][1]*m[1][0];if(Math.abs(det)<1e-9)throw new Error("Matrix is singular and cannot be inverted.");return[[m[1][1]/det,-m[0][1]/det],[-m[1][0]/det,m[0][0]/det]]}if(m.length===3&&m[0].length===3){const[a,b,c]=m[0];const[d,e,f]=m[1];const[g,h,i]=m[2];const det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);if(Math.abs(det)<1e-9)throw new Error("Matrix is singular and cannot be inverted.");const invDet=1/det;return[[(e*i-f*h)*invDet,(c*h-b*i)*invDet,(b*f-c*e)*invDet],[(f*g-d*i)*invDet,(a*i-c*g)*invDet,(c*d-a*f)*invDet],[(d*h-e*g)*invDet,(g*b-a*h)*invDet,(a*e-b*d)*invDet]]}throw new Error("matrix_inv() supports 2x2 and 3x3 matrices.")}__name(matrixInv,"matrixInv");function studentTTest(sample1,sample2){const s1=(Array.isArray(sample1)?sample1:[]).map(Number).filter(x=>!Number.isNaN(x));const s2=(Array.isArray(sample2)?sample2:[]).map(Number).filter(x=>!Number.isNaN(x));if(s1.length<2||s2.length<2)throw new Error("t_test() requires samples with at least 2 elements.");const mean1=s1.reduce((a,b)=>a+b,0)/s1.length;const mean2=s2.reduce((a,b)=>a+b,0)/s2.length;const v1=s1.reduce((a,b)=>a+Math.pow(b-mean1,2),0)/(s1.length-1);const v2=s2.reduce((a,b)=>a+Math.pow(b-mean2,2),0)/(s2.length-1);const se=Math.sqrt(v1/s1.length+v2/s2.length);const tStat=se===0?0:(mean1-mean2)/se;const pValueApprox=Math.max(0,1-Math.min(1,Math.abs(tStat)/5));return{tStat:Math.round(tStat*1e4)/1e4,pValueApprox:Math.round(pValueApprox*1e4)/1e4}}__name(studentTTest,"studentTTest");function oneWayAnova(groups){const gs=Array.isArray(groups)?groups.map(g=>Array.isArray(g)?g.map(Number).filter(x=>!Number.isNaN(x)):[]):[];if(gs.length<2)throw new Error("anova() requires at least 2 groups.");const all=gs.flat();if(all.length===0)return{fStat:0,pValueApprox:1};const grandMean=all.reduce((a,b)=>a+b,0)/all.length;let ssBetween=0;let ssWithin=0;let dfBetween=gs.length-1;let dfWithin=all.length-gs.length;for(const g of gs){if(g.length===0)continue;const gMean=g.reduce((a,b)=>a+b,0)/g.length;ssBetween+=g.length*Math.pow(gMean-grandMean,2);for(const x of g)ssWithin+=Math.pow(x-gMean,2)}const msBetween=dfBetween>0?ssBetween/dfBetween:0;const msWithin=dfWithin>0?ssWithin/dfWithin:1;const fStat=msWithin===0?0:msBetween/msWithin;const pValueApprox=Math.max(0,1-Math.min(1,fStat/10));return{fStat:Math.round(fStat*1e4)/1e4,pValueApprox:Math.round(pValueApprox*1e4)/1e4}}__name(oneWayAnova,"oneWayAnova");function cronNextRun(expr,fromEpochMs){const spec=String(expr??"0 * * * *").trim();const start=Number(fromEpochMs)||Date.now();const parts=spec.split(/\s+/);if(parts.length<5)throw new Error("cron_next() expects 5 fields (min hour dom month dow).");const[minExp,hourExp,domExp,monthExp,dowExp]=parts;let cur=start+6e4;for(let step=0;step<10080;step++){const d=new Date(cur);const m=d.getUTCMinutes();const h=d.getUTCHours();const dom=d.getUTCDate();const mon=d.getUTCMonth()+1;const dow=d.getUTCDay();const matchField=__name((val,exp)=>{if(exp==="*")return true;return exp.split(",").some(part=>{if(part==="*")return true;if(part.includes("-")){const[a,b]=part.split("-").map(Number);return val>=a&&val<=b}if(part.startsWith("*/")){const div=Number(part.slice(2));return div>0&&val%div===0}return Number(part)===val})},"matchField");if(matchField(m,minExp)&&matchField(h,hourExp)&&matchField(dom,domExp)&&matchField(mon,monthExp)&&matchField(dow,dowExp)){return cur}cur+=6e4}return start+6e4}__name(cronNextRun,"cronNextRun");function vectorDist(v1,v2,metric){const a=(Array.isArray(v1)?v1:[]).map(Number).filter(x=>!Number.isNaN(x));const b=(Array.isArray(v2)?v2:[]).map(Number).filter(x=>!Number.isNaN(x));if(a.length===0||a.length!==b.length)throw new Error("vector_dist() requires equal non-empty numeric lists.");const met=String(metric??"euclidean").toLowerCase();if(met==="cosine"){let dot=0;let n1=0;let n2=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];n1+=a[i]*a[i];n2+=b[i]*b[i]}const denom=Math.sqrt(n1)*Math.sqrt(n2);if(denom===0)return 1;return Math.round((1-dot/denom)*1e4)/1e4}let sum=0;for(let i=0;i<a.length;i++)sum+=Math.pow(a[i]-b[i],2);return Math.round(Math.sqrt(sum)*1e4)/1e4}__name(vectorDist,"vectorDist");function kmeansCluster(points,k,maxIter){const pts=Array.isArray(points)?points.map(p=>Array.isArray(p)?p.map(Number):[]):[];const kc=Math.max(1,Math.trunc(Number(k)||2));const iters=Math.max(1,Math.trunc(Number(maxIter)||20));if(pts.length===0)return{centroids:[],assignments:[]};const dim=pts[0].length;let centroids=pts.slice(0,kc).map(p=>[...p]);let assignments=new Array(pts.length).fill(0);for(let iter=0;iter<iters;iter++){let changed=false;for(let i=0;i<pts.length;i++){let minDist=Infinity;let bestC=0;for(let c=0;c<centroids.length;c++){let dist=0;for(let d=0;d<dim;d++)dist+=Math.pow(pts[i][d]-centroids[c][d],2);if(dist<minDist){minDist=dist;bestC=c}}if(assignments[i]!==bestC){assignments[i]=bestC;changed=true}}if(!changed&&iter>0)break;const sums=centroids.map(()=>new Array(dim).fill(0));const counts=new Array(kc).fill(0);for(let i=0;i<pts.length;i++){const c=assignments[i];counts[c]++;for(let d=0;d<dim;d++)sums[c][d]+=pts[i][d]}for(let c=0;c<kc;c++){if(counts[c]>0){for(let d=0;d<dim;d++)centroids[c][d]=sums[c][d]/counts[c]}}}return{centroids,assignments}}__name(kmeansCluster,"kmeansCluster");function cubicBezierPoint(p0,p1,p2,p3,t){const p0s=(Array.isArray(p0)?p0:[0,0]).map(Number);const p1s=(Array.isArray(p1)?p1:[0,0]).map(Number);const p2s=(Array.isArray(p2)?p2:[0,0]).map(Number);const p3s=(Array.isArray(p3)?p3:[0,0]).map(Number);const tf=Math.max(0,Math.min(1,Number(t)||0));const mt=1-tf;const mt2=mt*mt;const mt3=mt2*mt;const t2=tf*tf;const t3=t2*tf;const out=[];const dim=Math.max(p0s.length,p1s.length,p2s.length,p3s.length);for(let i=0;i<dim;i++){const v=mt3*(p0s[i]||0)+3*mt2*tf*(p1s[i]||0)+3*mt*t2*(p2s[i]||0)+t3*(p3s[i]||0);out.push(Math.round(v*1e4)/1e4)}return out}__name(cubicBezierPoint,"cubicBezierPoint");function murmur3Hash(text){const s=String(text??"");let h=0;for(let i=0;i<s.length;i++){h=(h<<5)-h+s.charCodeAt(i);h|=0}return Math.abs(h)}__name(murmur3Hash,"murmur3Hash");function base45Encode(text){const s=String(text??"");const charset="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";let out="";for(let i=0;i<s.length;i+=2){if(i+1<s.length){const combined=s.charCodeAt(i)*256+s.charCodeAt(i+1);const e1=combined%45;const e2=Math.trunc(combined/45)%45;const e3=Math.trunc(combined/2025);out+=charset[e1]+charset[e2]+charset[e3]}else{const combined=s.charCodeAt(i);const e1=combined%45;const e2=Math.trunc(combined/45);out+=charset[e1]+charset[e2]}}return out}__name(base45Encode,"base45Encode");function base45Decode(encoded){const s=String(encoded??"");const charset="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";const map={};for(let i=0;i<charset.length;i++)map[charset[i]]=i;let out="";for(let i=0;i<s.length;i+=3){if(i+2<s.length){const v=(map[s[i]]??0)+(map[s[i+1]]??0)*45+(map[s[i+2]]??0)*2025;out+=String.fromCharCode(Math.trunc(v/256))+String.fromCharCode(v%256)}else if(i+1<s.length){const v=(map[s[i]]??0)+(map[s[i+1]]??0)*45;out+=String.fromCharCode(v)}}return out}__name(base45Decode,"base45Decode");function treeFlatten(node,childrenKey){const key=String(childrenKey??"children");const out=[];const walk=__name(n=>{if(!n||typeof n!=="object")return;const clone={...n};delete clone[key];out.push(clone);const children=n[key];if(Array.isArray(children)){for(const child of children)walk(child)}},"walk");walk(node);return out}__name(treeFlatten,"treeFlatten");function schemaValidate(data,schema){const errors=[];const dat=data&&typeof data==="object"?data:{};const sch=schema&&typeof schema==="object"?schema:{};for(const[field,expectedType]of Object.entries(sch)){const val=dat[field];const exp=String(expectedType).toLowerCase();if(val===void 0||val===null){errors.push(`Missing required field "${field}".`);continue}const t=typeof val;if(exp==="int"||exp==="float"||exp==="num"){if(t!=="number")errors.push(`Field "${field}" expected number, got ${t}.`)}else if(exp==="str"||exp==="string"){if(t!=="string")errors.push(`Field "${field}" expected string, got ${t}.`)}else if(exp==="bool"||exp==="boolean"){if(t!=="boolean")errors.push(`Field "${field}" expected boolean, got ${t}.`)}else if(exp==="list"||exp==="array"){if(!Array.isArray(val))errors.push(`Field "${field}" expected list, got ${t}.`)}else if(exp==="map"||exp==="object"){if(t!=="object"||Array.isArray(val))errors.push(`Field "${field}" expected map, got ${t}.`)}}return{valid:errors.length===0,errors}}__name(schemaValidate,"schemaValidate");function bloomFilterCreate(expectedItems,falsePositiveRate){const n=Math.max(1,Number(expectedItems)||100);const p=Math.max(1e-4,Math.min(.5,Number(falsePositiveRate)||.01));const size=Math.ceil(-n*Math.log(p)/(Math.log(2)*Math.log(2)));const hashes=Math.max(1,Math.round(size/n*Math.log(2)));return{size,hashes,bits:[]}}__name(bloomFilterCreate,"bloomFilterCreate");function solveEulerOde(y0,t0,t1,steps){let y=Number(y0)||0;const start=Number(t0)||0;const end=Number(t1)||1;const st=Math.max(2,Math.trunc(Number(steps)||10));const dt=(end-start)/st;const out=[[start,y]];let t=start;for(let i=0;i<st;i++){const dydt=-.5*y;y+=dydt*dt;t+=dt;out.push([Math.round(t*1e3)/1e3,Math.round(y*1e4)/1e4])}return out}__name(solveEulerOde,"solveEulerOde");function fftMagnitude(signal){const sig=(Array.isArray(signal)?signal:[]).map(Number).filter(x=>!Number.isNaN(x));if(sig.length===0)return[];const out=[];const N=sig.length;for(let k=0;k<Math.min(N,32);k++){let real=0;let imag=0;for(let n=0;n<N;n++){const angle=2*Math.PI*k*n/N;real+=sig[n]*Math.cos(angle);imag-=sig[n]*Math.sin(angle)}out.push(Math.round(Math.sqrt(real*real+imag*imag)*100)/100)}return out}__name(fftMagnitude,"fftMagnitude");function calcHistogram(nums,bins){const arr=(Array.isArray(nums)?nums:[]).map(Number).filter(x=>!Number.isNaN(x));const bCount=Math.max(1,Math.trunc(Number(bins)||5));if(arr.length===0)return[];let mn=arr[0];let mx=arr[0];for(let i=1;i<arr.length;i++){if(arr[i]<mn)mn=arr[i];if(arr[i]>mx)mx=arr[i]}if(mn===mx)return[{min:mn,max:mx,count:arr.length}];const width=(mx-mn)/bCount;const counts=new Array(bCount).fill(0);for(const x of arr){let idx=Math.floor((x-mn)/width);if(idx>=bCount)idx=bCount-1;counts[idx]++}return counts.map((count,i)=>({min:Math.round((mn+i*width)*1e4)/1e4,max:Math.round((mn+(i+1)*width)*1e4)/1e4,count}))}__name(calcHistogram,"calcHistogram");function matrixAdd(m1,m2){const a=Array.isArray(m1)?m1.map(row=>Array.isArray(row)?row.map(Number):[]):[];const b=Array.isArray(m2)?m2.map(row=>Array.isArray(row)?row.map(Number):[]):[];if(a.length!==b.length||a[0]?.length!==b[0]?.length)throw new Error("matrix_add() requires matrices of identical dimensions.");return a.map((row,i)=>row.map((val,j)=>val+b[i][j]))}__name(matrixAdd,"matrixAdd");function treeMap(node,childrenKey){const key=String(childrenKey??"children");const walk=__name(n=>{if(!n||typeof n!=="object")return n;const clone={...n};const children=clone[key];if(Array.isArray(children)){clone[key]=children.map(c=>walk(c))}return clone},"walk");return walk(node)}__name(treeMap,"treeMap");export{BACKEND_JS_SOURCE,CRYPTO_JS_SOURCE,addGraphEdge,base45Decode,base45Encode,bloomFilterCreate,bm25SearchDocs,buildHtmlDoc,buildHtmlEl,cacheGetVal,cacheSetVal,calcHistogram,calcLevenshtein,calcPercentile,calcPivotSum,checkRateLimit,chunkList,colorHexToRgb,colorRgbToHex,compareSemver,countFreq,createCacheVal,createEventBus,createFsmVal,createGraphVal,createHttpRouter,createRateLimiter,createRouteGroup,createTableVal,cronMatchesTime,cronNextRun,cubicBezierPoint,deepCloneVal,deepEqualVal,deepFreezeVal,deleteTableRows,diffTextLines,dispatchHttpRouter,dropItems,emitBusEvent,escapeHtmlStr,fftMagnitude,flattenDeepList,formatBytes,formatCssRule,fsmCanSend,fsmSendEvent,fuzzySearchList,graphBfsOrder,graphShortestPath,graphTopoSort,hmacSha256Hex,hmacVerifyHex,insertTableRow,isFrozenVal,isTaggedErr,isTaggedOk,joinPaths,joinTableRows,jwtSignToken,jwtVerifyToken,kmeansCluster,makeErr,makeHtmlRaw,makeHtmlResponse,makeJsonResponse,makeNone,makeOk,makeSome,makeTextResponse,matchGlob,matrixAdd,matrixDet,matrixInv,matrixMul,matrixTranspose,murmur3Hash,oneWayAnova,optionFromVal,parseCliArgs,parseCronExpr,parseDurationMs,pluckKey,queryParseMap,queryStringifyMap,registerBusHandler,registerHttpMiddleware,registerHttpRoute,renderMarkdownToHtml,renderTemplate,rleDecodeText,rleEncodeText,schemaValidate,selectTableRows,sha256Hex,slugifyText,solveEulerOde,stringifyCsvRows,studentTTest,takeItems,tokenizeWordsText,treeFlatten,treeMap,unwrapTagged,unwrapTaggedOr,updateTableRows,urlDecodeStr,urlEncodeStr,validatePayload,vectorDist};

export type KovrentGraph = any;
export type KovrentFsm = any;
export type KovrentLruCache = any;

'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const { URL } = require('url');

const MIME = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8'
});

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "require-trusted-types-for 'script'",
  "trusted-types office"
].join('; ');

const SECURITY_HEADERS = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy': CSP
});

function allowedHost(hostHeader, port) {
  if (!hostHeader) return false;
  const h = String(hostHeader).toLowerCase();
  const allowed = new Set([`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`]);
  // Browsers omit :80 for http://127.0.0.1/ requests.
  if (port === 80) { allowed.add('127.0.0.1'); allowed.add('localhost'); allowed.add('[::1]'); }
  return allowed.has(h);
}

function readBody(req, limit = 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let settled = false;
    const chunks = [];
    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        fail(Object.assign(new Error('body too large'), { status: 413 }));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', fail);
    req.on('aborted', () => fail(Object.assign(new Error('aborted'), { status: 400 })));
    req.on('close', () => {
      if (!settled && !req.complete) fail(Object.assign(new Error('aborted'), { status: 400 }));
    });
  });
}

/**
 * Local-only HTTP bridge: serves the pixel office frontend and a sanitized
 * snapshot/SSE feed. Fallback content is never read from disk outside public/.
 */
function createBridgeServer(options = {}) {
  const publicDir = options.publicDir ? path.resolve(options.publicDir) : path.join(__dirname, '..', 'public');
  const publicRoot = fs.existsSync(publicDir) ? fs.realpathSync(publicDir) : publicDir;
  const getSnapshot = typeof options.getSnapshot === 'function' ? options.getSnapshot : () => ({});
  const getMode = typeof options.getMode === 'function' ? options.getMode : () => 'live';
  const setMode = typeof options.setMode === 'function' ? options.setMode : null;
  const subscribe = typeof options.subscribe === 'function' ? options.subscribe : null;
  const onClientChange = typeof options.onClientChange === 'function' ? options.onClientChange : () => {};
  const log = typeof options.log === 'function' ? options.log : () => {};

  const clients = new Map();
  let port = 0;
  let server = null;
  let unsubscribe = null;
  let broadcastTimer = null;
  let closed = false;
  let lastPayload = '';
  let lastSnapshotBytes = 0;
  let lastSnapshotJson = '';
  let broadcasts = 0;
  let snapshotMs = 0;
  let lastModeAt = 0;
  const MAX_SSE_CLIENTS = Number.isInteger(options.maxSseClients) && options.maxSseClients > 0 ? options.maxSseClients : 32;
  const startedAt = Date.now();

  function headers(extra) {
    return Object.assign({}, SECURITY_HEADERS, extra || {});
  }

  function sendJson(res, status, payload) {
    const body = Buffer.from(JSON.stringify(payload), 'utf8');
    res.writeHead(status, headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': String(body.length),
      'Cache-Control': 'no-store'
    }));
    res.end(body);
  }

  function sendError(res, status, message) {
    sendJson(res, status, { error: message });
  }

  function sendSseJson(res, event, json) {
    if (res.writableEnded || res.destroyed) return;
    if (res.writableLength > 2 * 1024 * 1024) { try { res.destroy(); } catch { /* ignore */ } return; }
    try {
      res.write(`event: ${event}\ndata: ${json}\n\n`);
    } catch {
      // client went away; cleanup happens on 'close'
    }
  }
  function sendSse(res, event, payload) { sendSseJson(res, event, JSON.stringify(payload)); }

  function snapshotJson(force) {
    const t0 = Date.now();
    let snapshot;
    try { snapshot = getSnapshot(); } catch { return null; }
    if (!snapshot) return null;
    snapshotMs = Date.now() - t0;
    let json;
    try { json = JSON.stringify(snapshot); } catch { return null; }
    if (!force && json === lastSnapshotJson) return null;
    lastSnapshotJson = json; lastPayload = json; lastSnapshotBytes = json.length;
    return json;
  }

  function broadcastNow(force) {
    if (!clients.size) return;
    const json = snapshotJson(Boolean(force));
    if (!json) return;
    lastPayload = json; broadcasts += 1;
    for (const res of clients.keys()) sendSseJson(res, 'state', json);
  }

  function scheduleBroadcast() {
    if (broadcastTimer || closed || !clients.size) return;
    broadcastTimer = setTimeout(() => {
      broadcastTimer = null;
      broadcastNow(false);
    }, 120);
    if (broadcastTimer.unref) broadcastTimer.unref();
  }

  function serveStatic(req, res, pathname) {
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { sendError(res, 400, 'bad path'); return; }
    if (decoded.includes('\0') || decoded.includes('\\')) { sendError(res, 400, 'bad path'); return; }
    if (decoded === '/' || decoded === '') decoded = '/index.html';
    if (decoded.endsWith('/')) decoded += 'index.html';
    const target = path.resolve(publicRoot, '.' + decoded);
    if (target !== publicRoot && !target.startsWith(publicRoot + path.sep)) { sendError(res, 404, 'not found'); return; }
    let real;
    try { real = fs.realpathSync(target); } catch { sendError(res, 404, 'not found'); return; }
    if (real !== publicRoot && !real.startsWith(publicRoot + path.sep)) { sendError(res, 404, 'not found'); return; }
    let stat;
    try { stat = fs.statSync(real); } catch { sendError(res, 404, 'not found'); return; }
    if (!stat.isFile()) { sendError(res, 404, 'not found'); return; }
    const ext = path.extname(real).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, headers({
      'Content-Type': type,
      'Content-Length': String(stat.size),
      'Cache-Control': 'no-cache'
    }));
    if (req.method === 'HEAD') { res.end(); return; }
    const stream = fs.createReadStream(real);
    stream.on('error', () => { if (!res.headersSent) sendError(res, 500, 'read error'); else res.destroy(); });
    stream.pipe(res);
  }

  async function handle(req, res) {
    const host = req.headers.host;
    if (!allowedHost(host, port)) { sendError(res, 403, 'host not allowed'); return; }
    let url;
    try { url = new URL(req.url || '/', `http://${host}`); } catch { sendError(res, 400, 'bad request'); return; }
    const pathname = url.pathname;
    const method = req.method || 'GET';

    if (pathname === '/api/health') {
      if (method !== 'GET' && method !== 'HEAD') { sendError(res, 405, 'method not allowed'); return; }
      let snap = {};
      let extra = {};
      try { extra = typeof options.getMetrics === 'function' ? options.getMetrics() : {}; } catch { extra = {}; }
      if (!extra.source) { try { snap = getSnapshot() || {}; } catch { snap = {}; } }
      sendJson(res, 200, {
        ok: true, mode: getMode(), clients: clients.size,
        source: extra.source || snap.source, connected: Boolean(extra.connected !== undefined ? extra.connected : snap.connected)
      });
      return;
    }

    if (pathname === '/api/metrics') {
      if (method !== 'GET' && method !== 'HEAD') { sendError(res, 405, 'method not allowed'); return; }
      const mem = process.memoryUsage();
      let extra = {};
      let snap = {};
      try { extra = typeof options.getMetrics === 'function' ? options.getMetrics() : {}; } catch { extra = {}; }
      if (!extra.offices && !extra.agents) { try { snap = getSnapshot() || {}; } catch { snap = {}; } }
      sendJson(res, 200, {
        ok: true, uptimeSec: Math.round((Date.now() - startedAt) / 1000),
        rssBytes: mem.rss, heapUsedBytes: mem.heapUsed, heapTotalBytes: mem.heapTotal, externalBytes: mem.external,
        clients: clients.size, broadcasts, lastSnapshotBytes, lastSnapshotMs: snapshotMs,
        offices: extra.offices !== undefined ? extra.offices : (snap.offices || []).length,
        agents: extra.agents !== undefined ? extra.agents : ((snap.stats && snap.stats.agents) || 0),
        sessions: extra.sessions || 0, feed: extra.feed || 0, mode: getMode()
      });
      return;
    }

    if (pathname === '/api/state') {
      if (method !== 'GET' && method !== 'HEAD') { sendError(res, 405, 'method not allowed'); return; }
      sendJson(res, 200, getSnapshot());
      return;
    }

    if (pathname === '/api/events') {
      if (method !== 'GET') { sendError(res, 405, 'method not allowed'); return; }
      if (clients.size >= MAX_SSE_CLIENTS) { sendError(res, 503, 'too many clients'); return; }
      res.writeHead(200, headers({
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
      }));
      res.write('retry: 2000\n\n');
      const heartbeat = setInterval(() => {
        if (res.writableEnded || res.destroyed) return;
        try { res.write(': ping\n\n'); } catch { /* ignore */ }
      }, 15000);
      if (heartbeat.unref) heartbeat.unref();
      const cleanup = () => {
        clearInterval(heartbeat);
        if (clients.delete(res)) onClientChange(clients.size);
      };
      clients.set(res, heartbeat);
      res.on('close', cleanup);
      res.on('error', cleanup);
      try {
        const json = snapshotJson(false);
        if (json) sendSseJson(res, 'state', json); else sendSseJson(res, 'state', lastPayload || '{}');
      } catch { cleanup(); }
      onClientChange(clients.size);
      return;
    }

    if (pathname === '/api/mode') {
      if (method !== 'POST') { sendError(res, 405, 'method not allowed'); return; }
      const origin = req.headers.origin;
      const site = req.headers['sec-fetch-site'];
      const expectedOrigin = `http://${host}`;
      const originOk = origin ? origin === expectedOrigin : site === 'same-origin';
      if (!originOk) { sendError(res, 403, 'origin not allowed'); return; }
      const ctype = String(req.headers['content-type'] || '').toLowerCase();
      if (!ctype.includes('application/json')) { sendError(res, 415, 'content-type must be application/json'); return; }
      if (typeof setMode !== 'function') { sendError(res, 501, 'mode switching unavailable'); return; }
      if (Date.now() - lastModeAt < 250) { sendError(res, 429, 'too fast'); return; }
      let body;
      try {
        body = JSON.parse(await readBody(req, 512));
      } catch (err) {
        sendError(res, err && err.status === 413 ? 413 : 400, err && err.status === 413 ? 'body too large' : 'invalid body');
        return;
      }
      const mode = body && body.mode;
      if (mode !== 'live' && mode !== 'demo') { sendError(res, 400, 'invalid mode'); return; }
      lastModeAt = Date.now();
      try {
        await setMode(mode);
      } catch {
        sendError(res, 500, 'could not switch mode');
        return;
      }
      sendJson(res, 200, { ok: true, mode: getMode() });
      schemeBroadcast();
      return;
    }

    if (pathname === '/api/reset') {
      if (method !== 'POST') { sendError(res, 405, 'method not allowed'); return; }
      const origin = req.headers.origin;
      const site = req.headers['sec-fetch-site'];
      const originOk = origin ? origin === `http://${host}` : site === 'same-origin';
      if (!originOk) { sendError(res, 403, 'origin not allowed'); return; }
      const ctype = String(req.headers['content-type'] || '').toLowerCase();
      if (!ctype.includes('application/json')) { sendError(res, 415, 'content-type must be application/json'); return; }
      if (typeof options.onReset !== 'function') { sendError(res, 501, 'reset unavailable'); return; }
      try {
        const raw = await readBody(req, 512);
        if (raw && raw.trim()) JSON.parse(raw);
      } catch (err) {
        sendError(res, err && err.status === 413 ? 413 : 400, err && err.status === 413 ? 'body too large' : 'invalid body');
        return;
      }
      try { await options.onReset(); } catch { sendError(res, 500, 'could not reset office'); return; }
      sendJson(res, 200, { ok: true });
      schemeBroadcast();
      return;
    }

    if (pathname.startsWith('/api/')) { sendError(res, 404, 'not found'); return; }

    if (method !== 'GET' && method !== 'HEAD') { sendError(res, 405, 'method not allowed'); return; }
    serveStatic(req, res, pathname);
  }

  function schemeBroadcast() {
    if (clients.size) broadcastNow(true);
  }

  server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      log('http error: ' + (err && err.message ? err.message : err));
      if (!res.headersSent) sendError(res, 500, 'internal error');
      else res.destroy();
    });
  });
  server.headersTimeout = 10000;
  server.requestTimeout = 15000;

  function start(listenPort = 0, host = '127.0.0.1') {
    return new Promise((resolve, reject) => {
      const onError = (err) => { server.removeListener('listening', onListening); reject(err); };
      const onListening = () => {
        server.removeListener('error', onError);
        port = server.address().port;
        if (subscribe) {
          unsubscribe = subscribe(() => scheduleBroadcast());
        }
        resolve({ port, url: `http://${host}:${port}`, server });
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(listenPort, host);
    });
  }

  function close() {
    if (closed) return Promise.resolve();
    closed = true;
    if (broadcastTimer) clearTimeout(broadcastTimer);
    if (unsubscribe) { try { unsubscribe(); } catch { /* ignore */ } }
    for (const res of clients.keys()) {
      try { res.end(); } catch { /* ignore */ }
    }
    clients.clear();
    return new Promise((resolve) => {
      if (!server.listening) { resolve(); return; }
      server.close(() => resolve());
      server.closeAllConnections && server.closeAllConnections();
    });
  }

  return {
    start,
    close,
    broadcast: () => broadcastNow(true),
    get clientCount() { return clients.size; },
    get port() { return port; },
    get server() { return server; }
  };
}

module.exports = { createBridgeServer, CSP, SECURITY_HEADERS, allowedHost };

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const https = require('https');
const { EventEmitter } = require('events');

const DEFAULT_USER = 'opencode';

function getEnv(env) {
  return env && typeof env === 'object' ? env : process.env;
}

function candidateServiceFiles(options = {}) {
  const env = getEnv(options.env);
  const platform = options.platform || process.platform;
  const home = options.home || env.HOME || env.USERPROFILE || os.homedir();
  const files = [];
  if (env.OPENCODE_SERVICE_FILE) files.push(env.OPENCODE_SERVICE_FILE);
  // V2 registers the running background service (url + password) in the state dir.
  const stateHome = env.XDG_STATE_HOME || path.join(home, '.local', 'state');
  files.push(path.join(stateHome, 'opencode', 'service.json'));
  files.push(path.join(home, '.local', 'state', 'opencode', 'service.json'));
  if (platform === 'win32' && env.LOCALAPPDATA) files.push(path.join(env.LOCALAPPDATA, 'opencode', 'state', 'service.json'));
  // Legacy config files (port + password) and explicit overrides.
  const configHome = env.XDG_CONFIG_HOME || path.join(home, '.config');
  files.push(path.join(configHome, 'opencode', 'service.json'));
  files.push(path.join(home, '.config', 'opencode', 'service.json'));
  if (platform === 'win32') {
    if (env.APPDATA) files.push(path.join(env.APPDATA, 'opencode', 'service.json'));
    if (env.LOCALAPPDATA) files.push(path.join(env.LOCALAPPDATA, 'opencode', 'service.json'));
    files.push(path.join(home, 'AppData', 'Roaming', 'opencode', 'service.json'));
  }
  files.push(path.join(home, '.opencode', 'service.json'));
  return [...new Set(files)];
}

/**
 * Resolve the local OpenCode service from env vars or service.json.
 * Never returns extra fields from the file (only url + password).
 */
function discoverService(options = {}) {
  const env = getEnv(options.env);
  if (env.OPENCODE_SERVER_URL && env.OPENCODE_SERVER_PASSWORD) {
    try {
      const url = new URL(env.OPENCODE_SERVER_URL);
      const hostName = url.hostname;
      const literalLoopback = hostName === '127.0.0.1' || hostName === '::1' || hostName === '[::1]';
      const loopback = literalLoopback || (hostName === 'localhost' && url.protocol === 'https:');
      const safeScheme = url.protocol === 'https:' || (url.protocol === 'http:' && literalLoopback);
      if (safeScheme && url.hostname && env.OPENCODE_SERVER_PASSWORD) {
        return {
          url: url.origin + url.pathname.replace(/\/+$/, ''),
          password: String(env.OPENCODE_SERVER_PASSWORD),
          source: 'env'
        };
      }
    } catch {
      // fall through to service.json
    }
  }
  const files = options.serviceFiles || candidateServiceFiles(options);
  for (const file of files) {
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      continue;
    }
    if (!parsed || typeof parsed !== 'object') continue;
    const password = typeof parsed.password === 'string' ? parsed.password : '';
    if (!password) continue;
    // V2 service registration: { url, password, pid, version }. Loopback only.
    if (parsed.url !== undefined && parsed.url !== null && parsed.url !== '') {
      try {
        const url = new URL(String(parsed.url));
        const hostName = url.hostname;
        const loopbackHost = hostName === '127.0.0.1' || hostName === 'localhost' || hostName === '::1' || hostName === '[::1]';
        const safeScheme = url.protocol === 'http:' || url.protocol === 'https:';
        if (loopbackHost && safeScheme) {
          return { url: url.origin + url.pathname.replace(/\/+$/, ''), password, source: file };
        }
      } catch {
        // invalid URL: ignore this service file
      }
      continue;
    }
    // Legacy service file: { host?, port, password }.
    const port = Number(parsed.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) continue;
    // Basic Auth password never travels to a non-loopback host in clear text.
    const rawHost = parsed.host === undefined || parsed.host === null || parsed.host === '' ? '127.0.0.1' : String(parsed.host);
    const host = rawHost === '0.0.0.0' ? '127.0.0.1' : (rawHost === '::1' ? '[::1]' : rawHost);
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(host)) continue;
    return { url: `http://${host}:${port}`, password, source: file };
  }
  return null;
}

function basicAuth(password, user = DEFAULT_USER) {
  return 'Basic ' + Buffer.from(`${user}:${password}`, 'utf8').toString('base64');
}

function request(urlString, options = {}) {
  return new Promise((resolve, reject) => {
    let url;
    try { url = new URL(urlString); } catch (err) { reject(err); return; }
    const lib = url.protocol === 'https:' ? https : http;
    const headers = Object.assign({}, options.headers || {});
    if (options.auth) headers.Authorization = options.auth;
    let body = null;
    if (options.body !== undefined) {
      body = Buffer.from(typeof options.body === 'string' ? options.body : JSON.stringify(options.body), 'utf8');
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      headers['Content-Length'] = String(body.length);
    }
    const req = lib.request(url, { method: options.method || 'GET', headers }, (res) => {
      const chunks = [];
      let size = 0;
      let settled = false;
      const limit = options.maxBytes || 8 * 1024 * 1024;
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        fn(value);
      };
      res.on('data', (chunk) => {
        if (settled) return;
        size += chunk.length;
        if (size > limit) { req.destroy(new Error('response too large')); return; }
        chunks.push(chunk);
      });
      res.on('end', () => {
        finish(resolve, {
          status: res.statusCode || 0,
          headers: res.headers || {},
          body: Buffer.concat(chunks).toString('utf8')
        });
      });
      res.on('error', (err) => finish(reject, err));
      res.on('aborted', () => finish(reject, new Error('aborted')));
      res.on('close', () => {
        if (!res.complete) finish(reject, new Error('aborted'));
      });
    });
    let settled = false;
    const finish = (fn, value) => { if (settled) return; settled = true; fn(value); };
    const timeout = options.timeoutMs === undefined ? 5000 : options.timeoutMs;
    if (timeout > 0) {
      req.setTimeout(timeout, () => req.destroy(new Error('timeout')));
    }
    req.on('error', (err) => finish(reject, err));
    if (body) req.write(body);
    req.end();
  });
}

/** Minimal SSE parser: feed chunks, get parsed JSON data objects. */
class SseParser {
  constructor(onData) {
    this.onData = typeof onData === 'function' ? onData : () => {};
    this.buffer = '';
  }

  push(chunk) {
    this.buffer += String(chunk);
    if (this.buffer.length > 2 * 1024 * 1024) {
      // Malformed or hostile stream without frame separators: drop and resync.
      this.buffer = '';
      return;
    }
    let idx;
    while ((idx = this.buffer.search(/\r?\n\r?\n/)) !== -1) {
      const match = this.buffer.match(/\r?\n\r?\n/);
      const raw = this.buffer.slice(0, idx);
      this.buffer = this.buffer.slice(idx + match[0].length);
      this._dispatch(raw);
    }
  }

  _dispatch(raw) {
    const dataLines = [];
    for (const line of raw.split(/\r?\n/)) {
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
    }
    if (!dataLines.length) return;
    const payload = dataLines.join('\n');
    try {
      const parsed = JSON.parse(payload);
      this.onData(parsed);
    } catch {
      // Ignore malformed frames from a reconnecting stream.
    }
  }
}

class OpenCodeClient extends EventEmitter {
  constructor(options = {}) {
    super();
    this.env = options.env || process.env;
    this.options = options;
    this.pollMs = options.pollMs || 2500;
    this.reconnectMs = options.reconnectMs || 2500;
    this.maxReconnectMs = options.maxReconnectMs || 10000;
    this.requestTimeoutMs = options.requestTimeoutMs || 5000;
    this.promptTtlMs = options.promptTtlMs || 60000;
    this.generation = 0;
    this.stopped = true;
    this.service = null;
    this.connected = false;
    this.sseReq = null;
    this.pollTimer = null;
    this.reconnectTimer = null;
    this.backoff = 0;
    this.polling = false;
    this.pollFailures = 0;
    this.messageCache = new Map();
    this.promptCache = new Map();
    this.fetchCursor = 0;
    this.lastError = null;
    this._pollSoonTimer = null;
  }

  start() {
    if (!this.stopped) return;
    this.generation += 1;
    this.stopped = false;
    this._connect();
  }

  stop() {
    this.generation += 1;
    this.stopped = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.pollTimer) clearInterval(this.pollTimer);
    if (this._pollSoonTimer) clearTimeout(this._pollSoonTimer);
    this.reconnectTimer = null;
    this.pollTimer = null;
    this._pollSoonTimer = null;
    this._closeSse();
    this.service = null;
    this.connected = false;
  }

  _closeSse() {
    if (this.sseReq) {
      try { this.sseReq.destroy(); } catch { /* ignore */ }
    }
    this.sseReq = null;
  }

  _status(connected, error) {
    this.connected = connected;
    this.lastError = error || null;
    this.emit('status', { connected, error: error || null });
  }

  _scheduleReconnect(reason) {
    if (this.stopped) return;
    this._closeSse();
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
    if (this.reconnectTimer) return;
    if (this.connected || reason) this._status(false, reason || this.lastError || 'Sin conexión con OpenCode');
    const delay = Math.min(this.maxReconnectMs, this.reconnectMs + this.backoff * 1000);
    this.backoff = Math.min(this.backoff + 1, 5);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connect();
    }, delay);
    if (this.reconnectTimer.unref) this.reconnectTimer.unref();
  }

  _headers(extra) {
    return Object.assign({ Authorization: basicAuth(this.service.password) }, extra || {});
  }

  async _getJson(pathname, opts = {}) {
    if (!this.service) throw new Error('sin servicio');
    const res = await request(this.service.url + pathname, {
      headers: this._headers({ Accept: 'application/json' }),
      timeoutMs: this.requestTimeoutMs,
      maxBytes: opts.maxBytes || 8 * 1024 * 1024
    });
    if (res.status < 200 || res.status >= 300) throw new Error('HTTP ' + res.status);
    return JSON.parse(res.body);
  }

  /**
   * Latest human prompt for the office's "Jefe" sign. Fetched apart
   * from assistant messages because OpenCode separates message types (and the
   * user payload may carry attachments we deliberately discard).
   */
  async _fetchUserPrompt(sessionID, force = false) {
    if (!sessionID || this.stopped) return;
    const generation = this.generation;
    const cached = this.promptCache.get(sessionID);
    const now = Date.now();
    if (!force && cached) {
      if (cached.at && now - cached.at < this.promptTtlMs) return;
      if (cached.failedAt && now - cached.failedAt < 5000) return;
    }
    try {
      const res = await this._getJson(`/api/session/${encodeURIComponent(sessionID)}/message?type=user&limit=1&order=desc`, {
        maxBytes: 24 * 1024 * 1024
      });
      if (this.stopped || generation !== this.generation) return;
      const msg = res && Array.isArray(res.data) ? res.data[0] : null;
      if (msg) {
        const text = typeof msg.text === 'string'
          ? msg.text
          : (msg.metadata && typeof msg.metadata.displayText === 'string' ? msg.metadata.displayText : '');
        if (text) {
          this.emit('messages', {
            sessionID,
            messages: [{ id: msg.id, type: 'user', time: msg.time || { created: Date.now() }, text }]
          });
        }
      }
      this.promptCache.set(sessionID, { at: Date.now() });
    } catch {
      // Retry later without losing the last successful timestamp.
      const prev = this.promptCache.get(sessionID) || {};
      this.promptCache.set(sessionID, { at: prev.at || 0, failedAt: Date.now() });
    }
  }

  async _connect() {
    if (this.stopped) return;
    const generation = this.generation;
    const service = discoverService(this.options);
    if (!service) {
      this.service = null;
      this._scheduleReconnect('Esperando el servicio local de OpenCode…');
      return;
    }
    this.service = service;
    try {
      const info = await this._getJson('/api/info');
      if (this.stopped || generation !== this.generation) return;
      if (!info || typeof info !== 'object') throw new Error('respuesta inválida');
    } catch (err) {
      if (this.stopped || generation !== this.generation) return;
      this._scheduleReconnect('No se pudo conectar al servicio OpenCode');
      return;
    }
    if (this.stopped || generation !== this.generation) return;
    this.backoff = 0;
    this.pollFailures = 0;
    this._status(true, null);
    this.emit('service', { url: service.url, source: service.source === 'env' ? 'env' : 'service.json' });
    this._connectSse();
    this._startPolling();
  }

  _handleEvent(evt) {
    if (!evt || typeof evt !== 'object') return;
    this.emit('event', evt);
    if (evt.type === 'session.created' || evt.type === 'session.agent.selected' || evt.type === 'session.model.selected' ||
        evt.type === 'session.moved' || evt.type === 'session.forked') {
      this._pollSoon();
    }
    if (evt.type === 'session.execution.started' || evt.type === 'session.inbox.delivered') {
      const id = evt.data && evt.data.sessionID;
      if (id) this._fetchUserPrompt(id, true).catch(() => {});
    }
  }

  _pollSoon() {
    if (this.stopped || this._pollSoonTimer) return;
    this._pollSoonTimer = setTimeout(() => {
      this._pollSoonTimer = null;
      this._poll().catch(() => {});
    }, 120);
    if (this._pollSoonTimer.unref) this._pollSoonTimer.unref();
  }

  _connectSse() {
    if (this.stopped || !this.service) return;
    this._closeSse();
    let url;
    try { url = new URL('/api/event', this.service.url); } catch { this._scheduleReconnect('URL de servicio inválida'); return; }
    const lib = url.protocol === 'https:' ? https : http;
    const req = lib.request(url, {
      method: 'GET',
      headers: this._headers({ Accept: 'text/event-stream', 'Cache-Control': 'no-cache' })
    }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        this._scheduleReconnect('SSE rechazado (HTTP ' + res.statusCode + ')');
        return;
      }
      const parser = new SseParser((evt) => this._handleEvent(evt));
      res.setEncoding('utf8');
      res.on('data', (chunk) => parser.push(chunk));
      res.on('end', () => {
        if (this.sseReq === req) this._scheduleReconnect('SSE cerrado; reconectando');
      });
      res.on('error', () => {
        if (this.sseReq === req) this._scheduleReconnect('SSE interrumpido; reconectando');
      });
    });
    req.on('error', () => {
      if (this.sseReq === req) this._scheduleReconnect('SSE interrumpido; reconectando');
    });
    this.sseReq = req;
    req.end();
  }

  _startPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this._poll().catch(() => {});
    this.pollTimer = setInterval(() => { this._poll().catch(() => {}); }, this.pollMs);
    if (this.pollTimer.unref) this.pollTimer.unref();
  }

  async _poll() {
    if (this.polling || this.stopped || !this.service) return;
    const generation = this.generation;
    const stale = () => this.stopped || generation !== this.generation;
    this.polling = true;
    try {
      const active = await this._getJson('/api/session/active');
      if (stale()) return;
      const list = await this._getJson('/api/session?limit=30&order=desc&archived=false');
      if (stale()) return;
      const activeMap = active && active.data && typeof active.data === 'object' ? active.data : {};
      const sessions = list && Array.isArray(list.data) ? list.data : [];
      this.pollFailures = 0;
      this.emit('sessions', { active: activeMap, sessions });
      await this._fetchMessages(activeMap, sessions, generation);
    } catch (err) {
      if (stale()) return;
      this.pollFailures += 1;
      if (this.pollFailures >= 2) this._scheduleReconnect('Sin conexión con el servicio OpenCode');
    } finally {
      this.polling = false;
    }
  }

  async _fetchMessages(activeMap, sessions, generation) {
    const stale = () => this.stopped || generation !== this.generation;
    if (stale()) return;
    const now = Date.now();
    const activeIDs = new Set(Object.keys(activeMap));
    const toFetch = [];
    const seen = new Set();
    let initial = 0;
    for (const s of sessions) {
      if (!s || !s.id || seen.has(s.id)) continue;
      seen.add(s.id);
      const updatedAt = (s.time && s.time.updated) || 0;
      const cached = this.messageCache.get(s.id);
      const recent = now - updatedAt < 10 * 60 * 1000;
      const isActive = activeIDs.has(s.id);
      const isNewRecent = !cached && recent && initial < 8;
      const changed = cached && recent && cached.updatedAt !== updatedAt;
      if (isActive || isNewRecent || changed) {
        if (isNewRecent) initial += 1;
        const urgent = isActive && (!cached || cached.updatedAt !== updatedAt);
        toFetch.push({ id: s.id, updatedAt, urgent });
      }
    }
    for (const id of activeIDs) {
      if (!seen.has(id)) toFetch.push({ id, updatedAt: 0, urgent: true });
    }
    // Hard cap per poll so a busy machine never floods the local API.
    if (this.messageCache.size > 150) {
      const keep = new Map([...this.messageCache.entries()].sort((a, b) => b[1].fetchedAt - a[1].fetchedAt).slice(0, 100));
      this.messageCache = keep;
    }
    if (this.promptCache.size > 150) {
      const score = (entry) => Math.max(entry.at || 0, entry.failedAt || 0);
      const keep = new Map([...this.promptCache.entries()].sort((a, b) => score(b[1]) - score(a[1])).slice(0, 100));
      this.promptCache = keep;
    }
    // Hard cap per poll so a busy machine never floods the local API, but rotate
    // inactive/historical sessions round-robin so >14 sessions are all covered.
    const urgent = toFetch.filter((item) => item.urgent);
    const rest = toFetch.filter((item) => !item.urgent);
    const queue = urgent.slice(0, 10);
    if (queue.length < 14 && rest.length) {
      const start = this.fetchCursor % rest.length;
      const rotated = rest.slice(start).concat(rest.slice(0, start));
      const take = Math.min(14 - queue.length, rotated.length);
      for (let i = 0; i < take; i++) queue.push(rotated[i]);
      this.fetchCursor = rest.length ? (start + take) % rest.length : 0;
    }
    for (const item of queue) {
      if (stale()) return;
      try {
        const res = await this._getJson(`/api/session/${encodeURIComponent(item.id)}/message?limit=20&order=desc`);
        if (stale()) return;
        const messages = res && Array.isArray(res.data) ? res.data : [];
        this.messageCache.set(item.id, { updatedAt: item.updatedAt, fetchedAt: now });
        this.emit('messages', { sessionID: item.id, messages });
      } catch {
        // A single session may have been deleted between poll and fetch; ignore.
      }
      // TTL inside _fetchUserPrompt throttles; failures retry after 5s.
      await this._fetchUserPrompt(item.id, false);
    }
  }
}

module.exports = {
  OpenCodeClient, discoverService, candidateServiceFiles, basicAuth, request, SseParser, DEFAULT_USER
};

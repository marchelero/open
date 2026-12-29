'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  OpenCodeClient, discoverService, candidateServiceFiles, basicAuth, request, SseParser
} = require('../lib/service');

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function waitFor(fn, timeout = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await wait(25);
  }
  return fn();
}

test('discoverService reads env override, service files and ignores invalid data', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-svc-'));
  const good = path.join(dir, 'service.json');
  fs.writeFileSync(good, JSON.stringify({ port: 43210, password: 'secret-value', extra: 'ignored' }));
  const bad = path.join(dir, 'bad.json');
  fs.writeFileSync(bad, '{not json');
  const invalid = path.join(dir, 'invalid.json');
  fs.writeFileSync(invalid, JSON.stringify({ port: 70000, password: 'x' }));

  const fromEnv = discoverService({ env: { OPENCODE_SERVER_URL: 'http://127.0.0.1:9999/base/', OPENCODE_SERVER_PASSWORD: 'pw' } });
  assert.deepEqual(fromEnv, { url: 'http://127.0.0.1:9999/base', password: 'pw', source: 'env' });

  const fromFile = discoverService({ env: {}, serviceFiles: [bad, invalid, good] });
  assert.deepEqual(fromFile, { url: 'http://127.0.0.1:43210', password: 'secret-value', source: good });
  assert.equal(discoverService({ env: {}, serviceFiles: [bad, invalid, path.join(dir, 'missing.json')] }), null);

  // V2 service registration uses { url, password } in the state directory.
  const v2 = path.join(dir, 'state-service.json');
  fs.writeFileSync(v2, JSON.stringify({ id: 'x', version: '2.6.7', url: 'http://127.0.0.1:28894', pid: 1, password: 'v2pw' }));
  assert.deepEqual(discoverService({ env: {}, serviceFiles: [bad, invalid, good, v2] }), { url: 'http://127.0.0.1:43210', password: 'secret-value', source: good });
  assert.deepEqual(discoverService({ env: {}, serviceFiles: [bad, v2] }), { url: 'http://127.0.0.1:28894', password: 'v2pw', source: v2 });
  const v2Remote = path.join(dir, 'state-remote.json');
  fs.writeFileSync(v2Remote, JSON.stringify({ url: 'http://10.0.0.5:28894', password: 'pw' }));
  assert.equal(discoverService({ env: {}, serviceFiles: [v2Remote] }), null);

  // Credentials never go in clear text to non-loopback hosts.
  assert.equal(discoverService({ env: { OPENCODE_SERVER_URL: 'http://192.168.1.50:4096', OPENCODE_SERVER_PASSWORD: 'pw' }, serviceFiles: [] }), null);
  assert.deepEqual(
    discoverService({ env: { OPENCODE_SERVER_URL: 'https://remote.example:4096', OPENCODE_SERVER_PASSWORD: 'pw' }, serviceFiles: [] }),
    { url: 'https://remote.example:4096', password: 'pw', source: 'env' }
  );
  const remoteFile = path.join(dir, 'remote.json');
  fs.writeFileSync(remoteFile, JSON.stringify({ host: 'evil.example', port: 4096, password: 'pw' }));
  const ipv6File = path.join(dir, 'ipv6.json');
  fs.writeFileSync(ipv6File, JSON.stringify({ host: '::1', port: 4097, password: 'pw' }));
  assert.deepEqual(discoverService({ env: {}, serviceFiles: [remoteFile, ipv6File] }), { url: 'http://[::1]:4097', password: 'pw', source: ipv6File });
  assert.equal(discoverService({ env: {}, serviceFiles: [remoteFile] }), null);

  const posix = (p) => p.replace(/\\/g, '/');
  const candidates = candidateServiceFiles({ env: { HOME: '/home/x', XDG_CONFIG_HOME: '/cfg' }, platform: 'linux', home: '/home/x' }).map(posix);
  assert.ok(candidates.includes('/cfg/opencode/service.json'));
  assert.ok(candidates.includes('/home/x/.config/opencode/service.json'));
  assert.ok(candidates.includes('/home/x/.local/state/opencode/service.json'));
  assert.equal(candidates[0], '/home/x/.local/state/opencode/service.json');
  const xdgState = candidateServiceFiles({ env: { HOME: '/home/x', XDG_STATE_HOME: '/state' }, platform: 'linux', home: '/home/x' }).map(posix);
  assert.equal(xdgState[0], '/state/opencode/service.json');
  const win = candidateServiceFiles({ env: { HOME: 'C:\\Users\\x', APPDATA: 'C:\\Users\\x\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\x\\AppData\\Local' }, platform: 'win32', home: 'C:\\Users\\x' }).map(posix);
  assert.ok(win.some((p) => p.includes('Roaming') && p.includes('service.json')));
  assert.ok(win.some((p) => p.includes('.local/state') && p.includes('service.json')));
});

test('SseParser handles chunk boundaries, CRLF, comments and bad frames', () => {
  const out = [];
  const p = new SseParser((obj) => out.push(obj));
  p.push(': heartbeat\r\n\r\nda');
  p.push('ta: {"a":1}\r\n\r\n');
  p.push('data: not-json\n\n');
  p.push('data: {"b":2}\n\ndata: {"c":3}\n\n');
  assert.deepEqual(out, [{ a: 1 }, { b: 2 }, { c: 3 }]);
  // Oversized buffered garbage is dropped instead of growing unbounded.
  p.push('x'.repeat(2 * 1024 * 1024 + 10));
  p.push('\n\ndata: {"d":4}\n\n');
  assert.deepEqual(out, [{ a: 1 }, { b: 2 }, { c: 3 }, { d: 4 }]);
});

test('request helper handles auth, JSON, HTTP errors, timeouts and aborted streams', async () => {
  const server = http.createServer((req, res) => {
    if (req.url === '/slow') { setTimeout(() => { res.end('late'); }, 300); return; }
    if (req.url === '/abort') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': '1000' });
      res.write('{"partial":');
      setTimeout(() => { try { res.socket.destroy(); } catch { /* ignore */ } }, 20);
      return;
    }
    if (req.headers.authorization !== basicAuth('pw')) { res.writeHead(401); res.end('no'); return; }
    let body = '';
    req.on('data', (d) => body += d);
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ method: req.method, body }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try {
    const ok = await request(`http://127.0.0.1:${port}/echo`, { method: 'POST', auth: basicAuth('pw'), body: { a: 1 } });
    assert.equal(ok.status, 200);
    assert.deepEqual(JSON.parse(ok.body), { method: 'POST', body: '{"a":1}' });
    const unauthorized = await request(`http://127.0.0.1:${port}/echo`, { auth: basicAuth('bad') });
    assert.equal(unauthorized.status, 401);
    await assert.rejects(() => request(`http://127.0.0.1:${port}/slow`, { auth: basicAuth('pw'), timeoutMs: 40 }), /timeout/);
    await assert.rejects(() => request(`http://127.0.0.1:${port}/abort`, { timeoutMs: 1000 }), /aborted|hang up|ECONNRESET/);
  } finally {
    server.close();
  }
});

test('OpenCodeClient connects, consumes SSE, polls sessions/messages and refreshes prompts', async () => {
  let sseRes = null;
  let userText = 'Construye la oficina';
  const now = Date.now();
  const auth = basicAuth('pw-test');
  const mock = http.createServer((req, res) => {
    if (req.headers.authorization !== auth) { res.writeHead(401); res.end('{"error":"auth"}'); return; }
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/api/info') {
      res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ version: '2.5.1' })); return;
    }
    if (u.pathname === '/api/session/active') {
      res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ data: { ses_live: { type: 'running' } } })); return;
    }
    if (u.pathname === '/api/session') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ data: [
        { id: 'ses_live', agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' }, title: 'Vivo', location: { directory: '/tmp/proj' }, time: { created: now, updated: now } },
        { id: 'ses_idle', agent: 'explore', model: { id: 'mimo-v2.5', providerID: 'xiaomi' }, title: 'Viejo', location: { directory: '/tmp/proj' }, time: { created: now - 999999, updated: now - 999999 } }
      ] })); return;
    }
    if (u.pathname === '/api/session/ses_live/message' && u.searchParams.get('type') === 'user') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ data: [{ id: 'msg_u', type: 'user', time: { created: now }, text: userText, files: [{ data: 'BASE64-NO-DEBE-SALIR' }] }] })); return;
    }
    if (u.pathname === '/api/session/ses_live/message') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ data: [{ id: 'msg_a', type: 'assistant', agent: 'build', time: { created: now + 1 }, content: [{ type: 'tool', id: 'call_1', name: 'write', state: { status: 'completed', input: { filePath: '/tmp/proj/src/app.js' } } }] }] })); return;
    }
    if (u.pathname === '/api/session/ses_idle/message') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ data: [] })); return; }
    if (u.pathname === '/api/event') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      res.write(': connected\n\n');
      res.write(`data: ${JSON.stringify({ type: 'server.connected', data: {} })}\n\n`);
      sseRes = res;
      return;
    }
    res.writeHead(404); res.end('{}');
  });
  await new Promise((r) => mock.listen(0, '127.0.0.1', r));
  const mockPort = mock.address().port;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-client-'));
  const serviceFile = path.join(dir, 'service.json');
  fs.writeFileSync(serviceFile, JSON.stringify({ port: mockPort, password: 'pw-test' }));

  const client = new OpenCodeClient({ env: {}, serviceFiles: [serviceFile], pollMs: 100, reconnectMs: 100, requestTimeoutMs: 1000, promptTtlMs: 30 });
  const events = []; const statuses = []; const messages = []; const sessions = [];
  client.on('event', (e) => events.push(e));
  client.on('status', (s) => statuses.push(s));
  client.on('messages', (m) => messages.push(m));
  client.on('sessions', (s) => sessions.push(s));
  client.start();
  try {
    assert.ok(await waitFor(() => statuses.some((s) => s.connected)), 'client should connect');
    assert.ok(await waitFor(() => events.some((e) => e.type === 'server.connected')), 'SSE frame should arrive');
    assert.ok(await waitFor(() => sessions.length > 0), 'sessions poll should arrive');
    assert.equal(sessions[0].active.ses_live.type, 'running');
    assert.equal(sessions[0].sessions.length, 2);
    assert.ok(await waitFor(() => messages.some((m) => m.sessionID === 'ses_live' && m.messages.some((x) => x.type === 'assistant'))), 'assistant messages should arrive');
    assert.ok(await waitFor(() => messages.some((m) => m.sessionID === 'ses_live' && m.messages.some((x) => x.type === 'user'))), 'user prompt should arrive');
    const userMsg = messages.find((m) => m.sessionID === 'ses_live' && m.messages.some((x) => x.type === 'user')).messages[0];
    assert.equal(userMsg.text, 'Construye la oficina');
    assert.ok(!JSON.stringify(userMsg).includes('BASE64'), 'attachments/files must be discarded');
    assert.ok(userMsg.text.length < 200);
    const statusPayloads = JSON.stringify(statuses);
    assert.ok(!statusPayloads.includes('pw-test'), 'password must never be emitted');

    // Live event over SSE is forwarded and triggers a prompt refresh.
    assert.ok(sseRes, 'mock SSE stream open');
    const userFetchesBefore = messages.filter((m) => m.sessionID === 'ses_live' && m.messages.some((x) => x.type === 'user')).length;
    sseRes.write(`data: ${JSON.stringify({ type: 'session.execution.started', created: now + 2, data: { sessionID: 'ses_live' } })}\n\n`);
    assert.ok(await waitFor(() => events.some((e) => e.type === 'session.execution.started')));
    assert.ok(await waitFor(() => messages.filter((m) => m.sessionID === 'ses_live' && m.messages.some((x) => x.type === 'user')).length > userFetchesBefore), 'execution.started should refresh prompt');

    // Without SSE, polling refreshes the prompt once the TTL expires.
    userText = 'Segunda orden para el equipo';
    assert.ok(await waitFor(() => messages.some((m) => m.sessionID === 'ses_live' && m.messages.some((x) => x.type === 'user' && x.text === 'Segunda orden para el equipo')), 2000), 'polling should refresh prompt after TTL');
  } finally {
    client.stop();
    try { if (sseRes) sseRes.end(); } catch { /* ignore */ }
    mock.close();
    await wait(30);
  }
});

test('stopping an in-flight connect prevents late events after restart', async () => {
  let releaseInfo;
  const gate = new Promise((resolve) => { releaseInfo = resolve; });
  const auth = basicAuth('pw-test');
  const mock = http.createServer(async (req, res) => {
    if (req.headers.authorization !== auth) { res.writeHead(401); res.end('{}'); return; }
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/api/info') {
      await gate;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ version: '2.5.1' }));
      return;
    }
    if (u.pathname === '/api/session/active') { res.setHeader('Content-Type', 'application/json'); res.end('{"data":{}}'); return; }
    if (u.pathname === '/api/session') { res.setHeader('Content-Type', 'application/json'); res.end('{"data":[]}'); return; }
    if (u.pathname === '/api/event') { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.write(': x\n\n'); return; }
    res.writeHead(404); res.end('{}');
  });
  await new Promise((r) => mock.listen(0, '127.0.0.1', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-race-'));
  const serviceFile = path.join(dir, 'service.json');
  fs.writeFileSync(serviceFile, JSON.stringify({ port: mock.address().port, password: 'pw-test' }));
  const client = new OpenCodeClient({ env: {}, serviceFiles: [serviceFile], pollMs: 50, reconnectMs: 50, requestTimeoutMs: 500 });
  const statuses = []; const sessions = [];
  client.on('status', (s) => statuses.push(s));
  client.on('sessions', (s) => sessions.push(s));
  client.start();
  await wait(20);
  client.stop();
  const afterStop = statuses.length;
  releaseInfo();
  await wait(180);
  assert.equal(statuses.length, afterStop, 'no status event from the cancelled connection');
  assert.equal(statuses.some((s) => s.connected), false);
  assert.equal(sessions.length, 0);
  mock.close();
  await wait(20);
});

test('OpenCodeClient reports offline when service disappears and reconnects', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-off-'));
  const missing = path.join(dir, 'missing.json');
  const client = new OpenCodeClient({ env: {}, serviceFiles: [missing], reconnectMs: 60, maxReconnectMs: 80, pollMs: 60 });
  const statuses = [];
  client.on('status', (s) => statuses.push(s));
  client.start();
  try {
    assert.ok(await waitFor(() => statuses.some((s) => !s.connected)), 'should report offline');
    assert.match(statuses[0].error, /OpenCode/);
    assert.equal(client.connected, false);
  } finally {
    client.stop();
  }
});

test('v8: env URL hardening rejects plaintext localhost and non-loopback http', () => {
  const envUrl = (url) => discoverService({ env: { OPENCODE_SERVER_URL: url, OPENCODE_SERVER_PASSWORD: 'pw' }, serviceFiles: [] });
  assert.equal(envUrl('http://localhost:4096'), null);
  assert.equal(envUrl('http://192.168.1.50:4096'), null);
  assert.equal(envUrl('ftp://127.0.0.1:4096'), null);
  assert.deepEqual(envUrl('http://[::1]:4096'), { url: 'http://[::1]:4096', password: 'pw', source: 'env' });
  assert.deepEqual(envUrl('https://localhost:4096'), { url: 'https://localhost:4096', password: 'pw', source: 'env' });
});

test('v8: history polling rotates beyond 14 sessions instead of starving them', async () => {
  const client = new OpenCodeClient({ env: {}, serviceFiles: [], pollMs: 100000 });
  client.service = { url: 'http://127.0.0.1:9', password: 'pw' };
  client.generation = 0;
  client.stopped = false;
  const fetched = [];
  client._getJson = async (pathname) => {
    if (pathname.includes('/message?')) {
      const id = decodeURIComponent(pathname.split('/session/')[1].split('/message')[0]);
      fetched.push(id);
      return { data: [] };
    }
    return { data: [] };
  };
  client._fetchUserPrompt = async () => {};
  const now = Date.now();
  const sessions = Array.from({ length: 20 }, (_, i) => ({ id: 's' + i, time: { updated: now - 1000 } }));
  for (const s of sessions) client.messageCache.set(s.id, { updatedAt: now - 2000, fetchedAt: now - 500 });
  await client._fetchMessages({}, sessions, 0);
  const firstWave = fetched.length;
  assert.ok(firstWave > 0 && firstWave <= 14, 'first wave capped: ' + firstWave);
  await client._fetchMessages({}, sessions, 0);
  await client._fetchMessages({}, sessions, 0);
  assert.equal(new Set(fetched).size, 20, 'all historical sessions eventually polled: ' + new Set(fetched).size);
});

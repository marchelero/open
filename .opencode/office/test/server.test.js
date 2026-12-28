'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { createBridgeServer, CSP, allowedHost } = require('../lib/server');

function req(port, method, pathname, options = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request({
      host: '127.0.0.1', port, method, path: pathname,
      headers: Object.assign({ Host: `127.0.0.1:${port}` }, options.headers || {})
    }, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    r.on('error', reject);
    if (options.body) r.write(options.body);
    r.end();
  });
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

test('allowedHost accepts loopback with or without :80 and rejects everything else', () => {
  assert.equal(allowedHost('127.0.0.1:4789', 4789), true);
  assert.equal(allowedHost('localhost:4789', 4789), true);
  assert.equal(allowedHost('[::1]:4789', 4789), true);
  assert.equal(allowedHost('127.0.0.1:80', 80), true);
  assert.equal(allowedHost('127.0.0.1', 80), true);
  assert.equal(allowedHost('127.0.0.1', 4789), false);
  assert.equal(allowedHost('evil.example:4789', 4789), false);
  assert.equal(allowedHost('', 4789), false);
});

test('bridge server: static, state, health, CSP and security headers', async () => {
  let snapshot = { source: 'live', connected: true, offices: [{ id: 'o1', name: 'uno' }], stats: { offices: 1 } };
  const bridge = createBridgeServer({
    publicDir: path.join(__dirname, '..', 'public'),
    getSnapshot: () => snapshot,
    getMode: () => 'live',
    setMode: async () => {}
  });
  const { port } = await bridge.start(0);
  try {
    const health = await req(port, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(JSON.parse(health.body).ok, true);
    assert.equal(JSON.parse(health.body).source, 'live');

    const state = await req(port, 'GET', '/api/state');
    assert.equal(state.status, 200);
    assert.deepEqual(JSON.parse(state.body), snapshot);
    assert.equal(state.headers['cache-control'], 'no-store');
    assert.equal(state.headers['x-content-type-options'], 'nosniff');
    assert.equal(state.headers['x-frame-options'], 'DENY');

    const html = await req(port, 'GET', '/');
    assert.equal(html.status, 200);
    assert.match(html.headers['content-type'], /text\/html/);
    assert.equal(html.headers['content-security-policy'], CSP);
    assert.match(html.body, /OFICINA PIXEL/);
    assert.ok(!html.body.includes('http://') && !html.body.includes('https://'), 'no external resources in HTML');

    const js = await req(port, 'GET', '/js/app.js');
    assert.equal(js.status, 200);
    assert.match(js.headers['content-type'], /text\/javascript/);
    const css = await req(port, 'GET', '/styles.css');
    assert.equal(css.status, 200);
    assert.match(css.headers['content-type'], /text\/css/);
    const favicon = await req(port, 'GET', '/favicon.svg');
    assert.equal(favicon.status, 200);
    assert.match(favicon.headers['content-type'], /image\/svg\+xml/);

    const missing = await req(port, 'GET', '/nope.js');
    assert.equal(missing.status, 404);
  } finally {
    await bridge.close();
  }
});

test('bridge server blocks traversal, bad hosts, bad methods and foreign origins', async () => {
  let mode = 'live';
  let snapshot = { source: 'live', connected: true, offices: [] };
  const bridge = createBridgeServer({
    publicDir: path.join(__dirname, '..', 'public'),
    getSnapshot: () => snapshot,
    getMode: () => mode,
    setMode: async (m) => { mode = m; snapshot = { source: m, connected: m === 'demo', offices: [] }; }
  });
  const { port } = await bridge.start(0);
  try {
    for (const raw of ['/../office.js', '/..%2f..%2foffice.js', '/%2e%2e/%2e%2e/office.js', '/..%5c..%5coffice.js', '/js/..%2f..%2f..%2foffice.js']) {
      const res = await req(port, 'GET', raw);
      assert.ok([400, 404].includes(res.status), raw + ' -> ' + res.status);
      assert.ok(!res.body.includes('OpenCode Office - pixel-art'), 'must not leak bridge source');
    }
    const badHost = await req(port, 'GET', '/api/state', { headers: { Host: 'evil.example' } });
    assert.equal(badHost.status, 403);
    const postState = await req(port, 'POST', '/api/state', { body: '{}' });
    assert.equal(postState.status, 405);
    const getMode = await req(port, 'GET', '/api/mode');
    assert.equal(getMode.status, 405);
    const badOrigin = await req(port, 'POST', '/api/mode', {
      headers: { Origin: 'http://evil.example', 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'demo' })
    });
    assert.equal(badOrigin.status, 403);
    assert.equal(mode, 'live');
    const badMode = await req(port, 'POST', '/api/mode', {
      headers: { Origin: `http://127.0.0.1:${port}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'root' })
    });
    assert.equal(badMode.status, 400);
    const huge = await req(port, 'POST', '/api/mode', {
      headers: { Origin: `http://127.0.0.1:${port}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'demo', pad: 'x'.repeat(2000) })
    });
    assert.equal(huge.status, 413);
    const good = await req(port, 'POST', '/api/mode', {
      headers: { Origin: `http://127.0.0.1:${port}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'demo' })
    });
    assert.equal(good.status, 200);
    assert.equal(JSON.parse(good.body).mode, 'demo');
    assert.equal(mode, 'demo');
  } finally {
    await bridge.close();
  }
});

test('bridge server streams SSE state and broadcasts updates', async () => {
  let snapshot = { source: 'demo', connected: true, tick: 1, offices: [] };
  const bridge = createBridgeServer({
    publicDir: path.join(__dirname, '..', 'public'),
    getSnapshot: () => snapshot,
    getMode: () => 'demo'
  });
  const { port } = await bridge.start(0);
  try {
    const events = [];
    const headers = await new Promise((resolve, reject) => {
      const r = http.request({ host: '127.0.0.1', port, path: '/api/events', headers: { Host: `127.0.0.1:${port}`, Accept: 'text/event-stream' } }, (res) => {
        assert.equal(res.statusCode, 200);
        assert.match(res.headers['content-type'], /text\/event-stream/);
        let buf = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          buf += chunk;
          let idx;
          while ((idx = buf.indexOf('\n\n')) !== -1) {
            const frame = buf.slice(0, idx); buf = buf.slice(idx + 2);
            const dataLine = frame.split('\n').find((l) => l.startsWith('data: '));
            if (dataLine) events.push(JSON.parse(dataLine.slice(6)));
          }
        });
        resolve(res);
      });
      r.on('error', reject);
      r.end();
    });
    await wait(60);
    assert.equal(events.length, 1);
    assert.equal(events[0].tick, 1);
    assert.equal(bridge.clientCount, 1);
    snapshot = { source: 'demo', connected: true, tick: 2, offices: [] };
    bridge.broadcast();
    await wait(80);
    assert.ok(events.some((e) => e.tick === 2));
    headers.destroy();
    await wait(50);
    assert.equal(bridge.clientCount, 0);
  } finally {
    await bridge.close();
  }
});

test('bridge server subscribes to change notifications and debounces broadcasts', async () => {
  let snapshot = { source: 'live', connected: true, n: 0, offices: [] };
  let listener = null;
  const bridge = createBridgeServer({
    publicDir: path.join(__dirname, '..', 'public'),
    getSnapshot: () => snapshot,
    getMode: () => 'live',
    subscribe: (fn) => { listener = fn; return () => { listener = null; }; }
  });
  const { port } = await bridge.start(0);
  try {
    assert.equal(typeof listener, 'function');
    snapshot = { source: 'live', connected: true, n: 1, offices: [] };
    listener();
    snapshot = { source: 'live', connected: true, n: 2, offices: [] };
    listener();
    await wait(20);
    assert.equal(bridge.clientCount, 0);
  } finally {
    await bridge.close();
  }
});

test('v8: health/metrics do not build snapshots and CSP enables Trusted Types + COOP', async () => {
  let snapCalls = 0;
  const bridge = createBridgeServer({
    publicDir: path.join(__dirname, '..', 'public'),
    log: () => {},
    getMode: () => 'demo',
    getSnapshot: () => { snapCalls += 1; return { source: 'demo', connected: true, offices: [{}], stats: { agents: 1 } }; },
    getMetrics: () => ({ sessions: 3, feed: 2, source: 'demo', connected: true, offices: 1, agents: 3 })
  });
  const { port } = await bridge.start(0);
  try {
    const health = await req(port, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(JSON.parse(health.body).source, 'demo');
    const metrics = await req(port, 'GET', '/api/metrics');
    assert.equal(metrics.status, 200);
    const m = JSON.parse(metrics.body);
    assert.equal(m.sessions, 3);
    assert.equal(m.offices, 1);
    assert.equal(snapCalls, 0, 'health/metrics must not build snapshot');
    const state = await req(port, 'GET', '/api/state');
    assert.equal(state.status, 200);
    assert.ok(snapCalls >= 1);
    assert.match(health.headers['content-security-policy'], /require-trusted-types-for 'script'/);
    assert.match(health.headers['content-security-policy'], /trusted-types office/);
    assert.equal(health.headers['cross-origin-opener-policy'], 'same-origin');
  } finally {
    await bridge.close();
  }
});

test('v8: reset/mode CSRF, JSON content-type, rate limit and reset callback', async () => {
  let mode = 'demo';
  let resets = 0;
  const bridge = createBridgeServer({
    publicDir: path.join(__dirname, '..', 'public'),
    log: () => {},
    getMode: () => mode,
    getSnapshot: () => ({ source: mode, connected: true, offices: [] }),
    setMode: async (m) => { mode = m; },
    onReset: async () => { resets += 1; }
  });
  const { port } = await bridge.start(0);
  const origin = { Origin: `http://127.0.0.1:${port}`, 'Content-Type': 'application/json' };
  try {
    for (const p of ['/api/reset', '/api/mode']) {
      const noOrigin = await req(port, 'POST', p, { headers: { 'Content-Type': 'application/json' }, body: '{}' });
      assert.equal(noOrigin.status, 403, p + ' no origin');
      const foreign = await req(port, 'POST', p, { headers: { Origin: 'http://evil.example', 'Content-Type': 'application/json' }, body: '{}' });
      assert.equal(foreign.status, 403, p + ' foreign origin');
      const plain = await req(port, 'POST', p, { headers: { Origin: origin.Origin, 'Content-Type': 'text/plain' }, body: '{}' });
      assert.equal(plain.status, 415, p + ' content type');
    }
    const reset = await req(port, 'POST', '/api/reset', { headers: origin, body: '{}' });
    assert.equal(reset.status, 200);
    assert.equal(resets, 1);
    const badReset = await req(port, 'POST', '/api/reset', { headers: origin, body: 'not-json' });
    assert.equal(badReset.status, 400);
    const first = await req(port, 'POST', '/api/mode', { headers: origin, body: JSON.stringify({ mode: 'live' }) });
    assert.equal(first.status, 200);
    const second = await req(port, 'POST', '/api/mode', { headers: origin, body: JSON.stringify({ mode: 'demo' }) });
    assert.equal(second.status, 429);
    await wait(280);
    const third = await req(port, 'POST', '/api/mode', { headers: origin, body: JSON.stringify({ mode: 'demo' }) });
    assert.equal(third.status, 200);
  } finally {
    await bridge.close();
  }
});

test('v8: SSE cap returns 503 and multiple clients all receive state', async () => {
  let snapshot = { source: 'demo', connected: true, n: 1, offices: [] };
  const bridge = createBridgeServer({
    publicDir: path.join(__dirname, '..', 'public'),
    log: () => {},
    getMode: () => 'demo',
    getSnapshot: () => snapshot,
    maxSseClients: 2
  });
  const { port } = await bridge.start(0);
  const openStream = () => new Promise((resolve, reject) => {
    const r = http.get({ host: '127.0.0.1', port, path: '/api/events', headers: { Host: `127.0.0.1:${port}`, Accept: 'text/event-stream' } }, (res) => {
      const events = [];
      let buf = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        buf += chunk;
        let idx;
        while ((idx = buf.indexOf('\n\n')) !== -1) {
          const frame = buf.slice(0, idx); buf = buf.slice(idx + 2);
          const line = frame.split('\n').find((l) => l.startsWith('data: '));
          if (line) { try { events.push(JSON.parse(line.slice(6))); } catch { /* ignore */ } }
        }
      });
      resolve({ res, events, status: res.statusCode });
    });
    r.on('error', reject);
  });
  try {
    const a = await openStream();
    const b = await openStream();
    await wait(80);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(bridge.clientCount, 2);
    assert.equal(a.events.length, 1);
    assert.equal(b.events.length, 1);
    snapshot = { source: 'demo', connected: true, n: 2, offices: [] };
    bridge.broadcast();
    await wait(80);
    assert.ok(a.events.some((e) => e.n === 2));
    assert.ok(b.events.some((e) => e.n === 2));
    const third = await req(port, 'GET', '/api/events');
    assert.equal(third.status, 503);
    a.res.destroy(); b.res.destroy();
    await wait(60);
    assert.equal(bridge.clientCount, 0);
  } finally {
    await bridge.close();
  }
});

#!/usr/bin/env node
'use strict';

/**
 * Soak / memory bounds check for the office bridge model (no browser needed).
 * Verifies session caps/TTL, feed/actions caps, snapshot size and a long demo run.
 */
const { OfficeModel } = require('../lib/model');
const { DemoSource } = require('../lib/demo');

let failures = 0;
function check(name, ok, detail) {
  console.log((ok ? '  ok   ' : '  FAIL ') + name + (detail !== undefined ? '  [' + detail + ']' : ''));
  if (!ok) failures += 1;
}

let now = 1700000000000;
const model = new OfficeModel({ now: () => now, maxSessions: 60, sessionTtlMs: 10 * 60 * 1000, source: 'live' });
for (let i = 0; i < 180; i++) {
  const id = 'ses_' + i;
  const dir = '/p/' + (i % 9);
  model.upsertSession({ id, agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'p' }, location: { directory: dir }, time: { created: now, updated: now } });
  model.applyEvent({ type: 'session.tool.input.started', created: now, location: { directory: dir }, data: { sessionID: id, id: 'call_' + i, name: 'shell', assistantMessageID: 'm' } });
  model.applyEvent({ type: 'session.tool.called', created: now, location: { directory: dir }, data: { sessionID: id, id: 'call_' + i, input: { command: 'echo x' } } });
  now += 1000;
  if (i % 20 === 0) model.snapshot();
}
for (let i = 0; i < 400; i++) {
  model.applyEvent({ type: 'session.tool.input.started', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0', id: 'c' + i, name: 'read', assistantMessageID: 'm' } });
  model.applyEvent({ type: 'session.tool.success', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0', id: 'c' + i } });
  now += 1000;
  if (i % 10 === 0) model.snapshot();
}
const snap = model.snapshot();
check('sesiones acotadas por maxSessions', model.sessions.size <= 60, model.sessions.size);
check('feed acotado', model.feed.size <= 240, model.feed.size);
check('acciones por sesión acotadas', [...model.sessions.values()].every((s) => s.actions.size <= 40));
const bytes = Buffer.byteLength(JSON.stringify(snap));
check('snapshot acotado', bytes < 300000, bytes);
check('snapshot incluye updatedAt para deduplicar SSE', snap.updatedAt === model.lastUpdated && Number.isFinite(snap.updatedAt), snap.updatedAt);

// v8 bounds: skillKeys cap, pendingTools TTL, hard tool TTL, redaction
const s0 = model.sessions.get('ses_0');
if (s0) {
  for (let i = 0; i < 120; i++) model._addSkill(s0, 'skill-' + i, { key: 'soak-key-' + i, at: now + i });
  check('skillKeys acotado', s0.skillKeys.size <= 80 && s0.skillKeys.size > 0, s0.skillKeys.size);
}
model.applyEvent({ type: 'session.tool.input.started', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0', id: 'call_pending_soak', name: 'read', assistantMessageID: 'm' } });
check('pendingTools registra llamada pendiente', model.pendingTools.has('ses_0:call_pending_soak'));
model.applyEvent({ type: 'session.tool.input.started', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0', id: 'call_hard_ttl', name: 'write', assistantMessageID: 'm' } });
model.applyEvent({ type: 'session.tool.called', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0', id: 'call_hard_ttl', input: { filePath: 'a.js', content: 'x' } } });
const sHard = model.sessions.get('ses_0');
if (sHard) {
  sHard.updatedAt = now + 9 * 60 * 1000;
  model.expire(now + 9 * 60 * 1000);
  const liveAt9 = [...sHard.actions.values()].some((a) => a.status === 'running' && a.kind === 'write');
  check('herramienta viva antes del TTL duro de 10 min', liveAt9);
  sHard.updatedAt = now + 11 * 60 * 1000;
  model.expire(now + 11 * 60 * 1000);
  const liveAt11 = [...sHard.actions.values()].some((a) => a.status === 'running' && a.kind === 'write');
  check('TTL duro cierra herramienta a los 10 min', liveAt11 === false && sHard.currentKey === null);
}
now += 6 * 60 * 1000;
model.expire(now);
check('pendingTools viejas se podan', !model.pendingTools.has('ses_0:call_pending_soak'));
model.applyEvent({ type: 'session.execution.started', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0' } });
model.applyEvent({ type: 'session.tool.input.started', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0', id: 'call_secret', name: 'shell', assistantMessageID: 'm' } });
model.applyEvent({ type: 'session.tool.called', created: now, location: { directory: '/p/0' }, data: { sessionID: 'ses_0', id: 'call_secret', input: { command: 'curl -H "Authorization: Bearer soaksecret123" "https://x.test/?token=soakquery456"' } } });
const leaked = JSON.stringify(model.snapshot());
check('secretos redactados en feed/targets', !leaked.includes('soaksecret123') && !leaked.includes('soakquery456'));
now += 30 * 60 * 1000;
model.snapshot();
check('TTL poda sesiones viejas', model.sessions.size <= 60, model.sessions.size);
model.applyEvent({ type: 'session.execution.started', created: now, location: { directory: '/p/0' }, data: { sessionID: 'nonexistent' } });

const dm = new OfficeModel({ source: 'demo' });
let dn = 1700000000000;
const demo = new DemoSource(dm, { now: () => dn });
demo.init();
let maxBytes = 0;
for (let i = 0; i < 3000; i++) {
  dn += 1400; demo.tick();
  if (i % 25 === 0) {
    const b = Buffer.byteLength(JSON.stringify(dm.snapshot()));
    if (b > maxBytes) maxBytes = b;
  }
}
check('demo 3000 ticks estable', dm.sessions.size === 16 && maxBytes < 120000, 'sessions=' + dm.sessions.size + ' maxBytes=' + maxBytes);
const heapMB = (process.memoryUsage().heapUsed / 1048576).toFixed(1);
console.log(`soak: ${failures ? 'FAIL' : 'PASS'} | ${heapMB} MB heap`);
process.exit(failures ? 1 : 0);

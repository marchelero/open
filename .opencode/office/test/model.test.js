'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { OfficeModel, extractUserText, normalizeTokens, isFemaleName } = require('../lib/model');
const { DemoSource } = require('../lib/demo');

function makeModel(opts = {}) {
  let now = 1000000;
  const model = new OfficeModel(Object.assign({ now: () => now }, opts));
  const setNow = (v) => { now = v; };
  const advance = (ms) => { now += ms; };
  const evt = (type, data, extra = {}) => model.applyEvent(Object.assign({
    type, created: now, location: { directory: '/proj/uno' }, data: Object.assign({ sessionID: 'ses_1' }, data)
  }, extra));
  return { model, evt, advance, setNow, getNow: () => now };
}

function baseSession(model, over = {}) {
  return model.upsertSession(Object.assign({
    id: 'ses_1', parentID: null, projectID: 'p1', agent: 'build',
    model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    title: 'Oficina', cost: 0, tokens: { input: 10, output: 5, reasoning: 2, cache: { read: 100, write: 0 } },
    location: { directory: '/proj/uno' }, time: { created: 1000000, updated: 1000000 }
  }, over));
}

test('user text extraction supports API text, content arrays and truncation', () => {
  assert.equal(extractUserText({ type: 'user', text: 'Hola' }), 'Hola');
  assert.equal(extractUserText({ type: 'user', content: [{ type: 'text', text: 'A' }, { type: 'text', text: 'B' }] }), 'A B');
  assert.equal(extractUserText({ type: 'assistant', content: [{ type: 'text', text: 'x' }] }), 'x');
  assert.equal(extractUserText(null), '');
  assert.deepEqual(normalizeTokens({ input: 1, cache: { read: 3 } }), { input: 1, output: 0, reasoning: 0, cacheRead: 3, cacheWrite: 0 });
});

test('live flow: step -> write tool -> success -> done, with feed and target', () => {
  const { model, evt } = makeModel({ preferredDirectory: '/proj/uno' });
  baseSession(model);
  evt('session.execution.started', {});
  evt('session.step.started', { agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' } });
  let snap = model.snapshot();
  assert.equal(snap.connected, false);
  assert.equal(snap.source, 'live');
  assert.equal(snap.defaultOfficeId, '/proj/uno');
  let office = snap.offices[0];
  assert.equal(office.name, 'uno');
  assert.equal(office.active, true);
  assert.equal(office.bosses[0].name, 'DeepSeek');
  assert.equal(office.bosses[0].status, 'active');
  let agent = office.agents[0];
  assert.equal(agent.status, 'running');
  assert.equal(agent.action.kind, 'think'); // synthetic "pensando…" while waiting
  assert.equal(agent.action.synthetic, true);

  evt('session.tool.input.started', { id: 'call_1', name: 'write', assistantMessageID: 'm1' });
  evt('session.tool.called', { id: 'call_1', input: { filePath: '/proj/uno/src/app.js' }, assistantMessageID: 'm1' });
  snap = model.snapshot();
  office = snap.offices[0];
  agent = office.agents[0];
  assert.equal(agent.action.kind, 'write');
  assert.equal(agent.action.target, 'app.js');
  assert.equal(agent.action.partner, null);
  assert.equal(agent.action.line, 'escribe app.js');
  assert.equal(agent.action.status, 'running');
  assert.equal(agent.action.internAppearance.role, 'intern');
  assert.equal(agent.action.internAppearance.hat, 'cap');
  assert.equal(office.feed[0].line, 'escribe app.js');
  assert.equal(office.feed[0].status, 'running');

  evt('session.tool.success', { id: 'call_1' });
  snap = model.snapshot();
  agent = snap.offices[0].agents[0];
  assert.equal(agent.action.kind, 'think'); // back to thinking between tools
  assert.equal(agent.recentActions[0].kind, 'write');
  assert.equal(agent.recentActions[0].status, 'done');
  assert.equal(snap.offices[0].feed[0].status, 'done');

  evt('session.execution.succeeded', {});
  snap = model.snapshot();
  assert.equal(snap.offices[0].active, false);
  assert.equal(snap.offices[0].agents[0].status, 'idle');
  assert.equal(snap.offices[0].agents[0].action, null);
});

test('input.ended JSON is used when tool.called has no input', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.tool.input.started', { id: 'call_r', name: 'read', assistantMessageID: 'm1' });
  evt('session.tool.input.ended', { id: 'call_r', text: JSON.stringify({ filePath: '/x/README.md' }) });
  evt('session.tool.called', { id: 'call_r', input: {} });
  const agent = model.snapshot().offices[0].agents[0];
  assert.equal(agent.action.kind, 'read');
  assert.equal(agent.action.target, 'README.md');
});

test('tool.called without input.started infers tool from input shape', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.tool.called', { id: 'c1', input: { command: 'npm test' } });
  assert.equal(model.snapshot().offices[0].agents[0].action.kind, 'shell');
  evt('session.tool.success', { id: 'c1' });
});

test('skill flow: librarian partner, deduped skill registration, transient expiry', () => {
  const { model, evt, advance } = makeModel();
  baseSession(model);
  evt('session.tool.input.started', { id: 's1', name: 'skill', assistantMessageID: 'm1' });
  evt('session.tool.called', { id: 's1', input: { id: 'caveman' } });
  evt('session.skill.activated', { id: 'caveman', name: 'Caveman', text: 'ignored' }, { id: 'evt_skill_1' });
  let office = model.snapshot().offices[0];
  assert.equal(office.agents[0].action.kind, 'skill');
  assert.equal(office.agents[0].action.partner, 'librarian');
  assert.equal(office.agents[0].action.skill, 'caveman');
  assert.equal(office.skills.length, 1);
  assert.equal(office.skills[0].name, 'caveman');
  assert.equal(office.skills[0].count, 1);
  evt('session.tool.success', { id: 's1' });

  // A skill activation without a tool call creates a transient action that expires.
  advance(100);
  evt('session.skill.activated', { id: 'docs-writing', name: 'Docs Writing', text: 'ignored' }, { id: 'evt_skill_2' });
  office = model.snapshot().offices[0];
  assert.equal(office.agents[0].action.kind, 'skill');
  assert.equal(office.agents[0].action.skill, 'docs-writing');
  assert.equal(office.skills.length, 2);
  advance(5000);
  assert.equal(model.expire(), true);
  office = model.snapshot().offices[0];
  assert.notEqual(office.agents[0].action && office.agents[0].action.kind, 'skill');
  assert.ok(office.agents[0].recentActions.some((a) => a.kind === 'skill' && a.status === 'done'));
});

test('delegation to subagent: boss partner and subagent employee', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.tool.input.started', { id: 'd1', name: 'subagent', assistantMessageID: 'm1' });
  evt('session.tool.called', { id: 'd1', input: { agent: 'code-reviewer', description: 'Revisar escena' } });
  let office = model.snapshot().offices[0];
  assert.equal(office.agents[0].action.kind, 'delegate');
  assert.equal(office.agents[0].action.partner, 'boss');
  assert.match(office.agents[0].action.line, /delega code-reviewer/);
  evt('session.tool.success', { id: 'd1' });

  model.upsertSession({
    id: 'ses_child', parentID: 'ses_1', agent: 'code-reviewer',
    model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    location: { directory: '/proj/uno' }, time: { created: 1000200, updated: 1000200 }
  });
  evt('session.execution.started', { sessionID: 'ses_child' });
  office = model.snapshot().offices[0];
  const child = office.agents.find((a) => a.id === 'ses_child');
  assert.equal(child.role, 'subagent');
  assert.equal(child.parentID, 'ses_1');
  assert.equal(office.bosses[0].totalAgents, 2);
});

test('reading uses no partner; generated appearances vary with glasses on and off', () => {
  const { model, evt } = makeModel();
  for (let i = 0; i < 40; i++) {
    const id = 'ses_' + i;
    model.upsertSession({
      id, agent: 'read-' + i, model: { id: 'mimo-v2.5', providerID: 'xiaomi' },
      location: { directory: '/proj/uno' }, time: { created: 1000000 + i, updated: 1000000 + i }
    });
    evt('session.tool.input.started', { sessionID: id, id: 'r' + i, name: 'read', assistantMessageID: 'm' + i });
    evt('session.tool.called', { sessionID: id, id: 'r' + i, input: { filePath: 'doc-' + i + '.md' } });
  }
  const office = model.snapshot().offices[0];
  assert.equal(office.agents.length, 18); // display cap
  assert.equal(office.hiddenAgents, 22);
  assert.ok(office.agents.every((a) => a.action.kind === 'read' && a.action.partner === null));
  const allApps = Array.from({ length: 40 }, (_, i) => require('../lib/appearance').appearanceFor('agent:ses_' + i, 'employee'));
  assert.ok(allApps.some((a) => a.glasses) && allApps.some((a) => !a.glasses));
  assert.ok(office.agents.every((a) => a.appearance && typeof a.appearance.skin === 'string'));
});

test('two models of the same family become distinct bosses', () => {
  const { model } = makeModel();
  model.upsertSession({ id: 'a', agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'p' }, location: { directory: '/p/x' }, time: { created: 1, updated: 1 } });
  model.upsertSession({ id: 'b', agent: 'build', model: { id: 'deepseek-r1', providerID: 'p' }, location: { directory: '/p/x' }, time: { created: 2, updated: 2 } });
  model.upsertSession({ id: 'c', agent: 'build', model: { id: 'gpt-6-luna', providerID: 'q' }, location: { directory: '/p/x' }, time: { created: 3, updated: 3 } });
  const office = model.snapshot().offices[0];
  const names = office.bosses.map((b) => b.name).sort();
  assert.equal(new Set(names).size, 3);
  assert.ok(names.includes('GPT'));
  assert.ok(names.some((n) => n.startsWith('DeepSeek')));
});

test('offices are grouped by directory and sessions can have several; setActive is authoritative', () => {
  const { model, evt } = makeModel({ preferredDirectory: '/proj/dos/' });
  baseSession(model);
  model.upsertSession({ id: 'ses_2', agent: 'explore', model: { id: 'mimo-v2.5', providerID: 'xiaomi' }, location: { directory: '/proj/dos' }, time: { created: 1000100, updated: 1000100 } });
  evt('session.execution.started', {});
  evt('session.execution.started', { sessionID: 'ses_2' });
  model.setActive({ ses_1: { type: 'running' }, ses_2: { type: 'running' } });
  let snap = model.snapshot();
  assert.equal(snap.offices.length, 2);
  assert.equal(snap.defaultOfficeId, '/proj/dos');
  assert.equal(snap.offices.find((o) => o.id === '/proj/dos').bosses[0].name, 'MiMo');

  model.setActive({ ses_2: { type: 'running' } });
  snap = model.snapshot();
  const uno = snap.offices.find((o) => o.id === '/proj/uno');
  assert.equal(uno.agents[0].status, 'idle');
  assert.equal(snap.offices.find((o) => o.id === '/proj/dos').agents[0].status, 'running');
});

test('messages ingestion reconstructs historical tools, user prompt and skills', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.execution.succeeded', {});
  model.ingestMessages('ses_1', [
    { type: 'user', time: { created: 1000010 }, text: 'Arregla el bug del carrito con tarjeta' },
    { type: 'assistant', time: { created: 1000020 }, agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' }, content: [
      { type: 'reasoning', text: 'razonamiento privado que no debe salir' },
      { type: 'tool', id: 't1', name: 'read', time: { created: 1000030, completed: 1000040 }, state: { status: 'completed', input: { filePath: '/x/cart.js' } } },
      { type: 'tool', id: 't2', name: 'write', time: { created: 1000050, completed: 1000060 }, state: { status: 'completed', input: { filePath: '/x/cart.js' } } },
      { type: 'tool', id: 't3', name: 'skill', time: { created: 1000070, completed: 1000080 }, state: { status: 'completed', input: { id: 'caveman' } } },
      { type: 'text', text: 'Listo, el bug quedó corregido y probado.' }
    ] }
  ]);
  const office = model.snapshot().offices[0];
  assert.equal(office.supreme.prompt, 'Arregla el bug del carrito con tarjeta');
  assert.equal(office.agents[0].status, 'idle');
  assert.equal(office.agents[0].recentActions.length, 3);
  assert.deepEqual(office.agents[0].recentActions.map((a) => a.kind), ['skill', 'write', 'read']);
  assert.equal(office.skills[0].name, 'caveman');
  assert.ok(office.feed.length >= 3);
  const serialized = JSON.stringify(model.snapshot());
  assert.ok(!serialized.includes('razonamiento privado'), 'reasoning must never reach the UI state');
  assert.ok(!serialized.includes('Listo, el bug'), 'reply text is not part of the snapshot');
});

test('user prompt is truncated and sanitized; feed excludes thinking/speaking noise', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  model.ingestMessages('ses_1', [{ type: 'user', time: { created: 1000010 }, text: 'x'.repeat(500) + '\u0000\u202E' }]);
  let office = model.snapshot().offices[0];
  assert.equal(office.supreme.prompt.length, 200);
  assert.ok(!office.supreme.prompt.includes('\u0000'));
  assert.ok(!office.supreme.prompt.includes('\u202E'));
  evt('session.execution.started', {});
  evt('session.reasoning.started', { assistantMessageID: 'm1', ordinal: 0 });
  evt('session.text.started', { assistantMessageID: 'm1', ordinal: 0 });
  evt('session.text.ended', { assistantMessageID: 'm1', ordinal: 0, text: 'respuesta' });
  office = model.snapshot().offices[0];
  assert.equal(office.feed.length, 0);
  assert.equal(model.sessions.get('ses_1').lastReply, 'respuesta');
});

test('usage and session lifecycle events update totals and archive state', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.usage.updated', { cost: 0.0123, tokens: { input: 100, output: 20, reasoning: 5, cache: { read: 300, write: 10 } } });
  let office = model.snapshot().offices[0];
  assert.equal(office.bosses[0].tokens, 125);
  assert.equal(office.bosses[0].cost, 0.0123);
  evt('session.renamed', { title: 'Nuevo título <b>' });
  evt('session.execution.failed', {});
  office = model.snapshot().offices[0];
  assert.equal(office.agents[0].status, 'idle');
  evt('session.archived', {});
  assert.equal(model.snapshot().offices.length, 0);
  evt('session.unarchived', {});
  assert.equal(model.snapshot().offices.length, 1);
  evt('session.deleted', {});
  assert.equal(model.snapshot().offices.length, 0);
});

test('unknown SSE events and malformed messages are ignored safely', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.unknown.event', { foo: 'bar' });
  evt('session.tool.success', { id: 'nope' });
  model.ingestMessages('nope', []);
  model.ingestMessages('ses_1', [null, 5, { type: 'assistant', content: [null, { type: 'tool' }] }]);
  model.applyEvent(null);
  assert.equal(model.snapshot().offices.length, 1);
});

test('expire closes stale running tools and never leaves idle status with a live action', () => {
  const { model, evt, advance } = makeModel();
  baseSession(model);
  evt('session.execution.started', {});
  evt('session.tool.input.started', { id: 'call_stuck', name: 'shell', assistantMessageID: 'm1' });
  evt('session.tool.called', { id: 'call_stuck', input: { command: 'sleep 999' } });
  let agent = model.snapshot().offices[0].agents[0];
  assert.equal(agent.status, 'running');
  assert.equal(agent.action.kind, 'shell');
  advance(61000);
  assert.equal(model.expire(), true);
  const office = model.snapshot().offices[0];
  agent = office.agents[0];
  assert.equal(agent.status, 'idle');
  assert.equal(agent.action, null);
  assert.equal(office.active, false);
  assert.equal(agent.recentActions[0].kind, 'shell');
  assert.equal(agent.recentActions[0].status, 'done');
  assert.equal(model.expire(), false);
});

test('invalid ids are rejected and model/directory fields are sanitized', () => {
  const { model, evt } = makeModel();
  assert.equal(model.upsertSession({ id: 'bad id!', location: { directory: '/x' } }), null);
  assert.equal(model.upsertSession({ id: 'x'.repeat(200), location: { directory: '/x' } }), null);
  evt('session.execution.started', { sessionID: 'bad id!' });
  model.setActive({ 'bad id!': { type: 'running' } });
  assert.equal(model.sessions.size, 0);
  model.upsertSession({
    id: 'ses_ok', agent: 'build', model: { id: 'modelo\u0000\u202E<script>', providerID: 'prov\u0007', variant: 'v\u200B1' },
    location: { directory: '/proj/\u0000malo' }, time: { created: 1, updated: 1 }
  });
  const office = model.snapshot().offices[0];
  assert.equal(office.directory.includes('\u0000'), false);
  assert.equal(office.agents[0].model.includes('\u0000'), false);
  assert.equal(office.agents[0].provider.includes('\u0007'), false);
  const serialized = JSON.stringify(model.snapshot());
  assert.equal(/[\u0000\u202E\u200B]/.test(serialized), false);
});

test('boss display names stay unique for same-family models and natural collisions', () => {
  const { model } = makeModel();
  const ids = ['deepseek-v4.1-flash', 'deepseek-v4.1-pro', 'deepseek-r1'];
  ids.forEach((id, i) => {
    model.upsertSession({ id: 'ses_' + i, agent: 'build', model: { id, providerID: 'p' }, location: { directory: '/p/x' }, time: { created: i + 1, updated: i + 1 } });
  });
  const names = model.snapshot().offices[0].bosses.map((b) => b.name);
  assert.equal(names.length, 3);
  assert.equal(new Set(names).size, 3);
  assert.ok(names.every((n) => n.length <= 17));
});

test('cada personaje tiene nombre y cargo; el Jefe no tiene avatar (solo telefono)', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  model.upsertSession({
    id: 'ses_2', parentID: 'ses_1', agent: 'docs-writer', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    location: { directory: '/proj/uno' }, time: { created: 1000001, updated: 1000001 }
  });
  evt('session.tool.input.started', { id: 'c1', name: 'write', assistantMessageID: 'm1' });
  evt('session.tool.called', { id: 'c1', input: { filePath: 'docs/x.md' }, assistantMessageID: 'm1' });
  const office = model.snapshot().offices[0];
  assert.equal(office.supreme.appearance, undefined);
  const boss = office.bosses[0];
  assert.ok(boss.firstName && boss.firstName.length >= 2 && boss.firstName !== boss.name);
  assert.equal(boss.cargo, 'Jefe');
  assert.equal(office.agents.length, 2);
  const cargos = new Map(office.agents.map((a) => [a.name, a.cargo]));
  assert.equal(cargos.get('build'), 'Builder');
  assert.equal(cargos.get('docs-writer'), 'Docs Writer');
  const names = [boss.firstName, ...office.agents.map((a) => a.firstName), office.staffNames.librarian, office.staffNames.operator];
  assert.equal(names.filter(Boolean).length, names.length);
  assert.equal(new Set(names).size, names.length);
  const writeAction = office.agents.find((a) => a.action && a.action.kind === 'write');
  assert.ok(writeAction && writeAction.action.internName && writeAction.action.internAppearance);
  assert.ok(office.feed[0].agentFirstName && office.feed[0].agentCargo);
});

test('planner partner and review action', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.tool.input.started', { id: 'p1', name: 'todowrite', assistantMessageID: 'm1' });
  evt('session.tool.called', { id: 'p1', input: { todos: [{ content: 'Planificar', status: 'pending' }] } });
  let agent = model.snapshot().offices[0].agents[0];
  assert.equal(agent.action.kind, 'plan');
  assert.equal(agent.action.partner, 'assistant');
  assert.equal(agent.action.target, 'Planificar');
});

test('v8: generations rotate names/appearance and female names are never bearded', () => {
  const model = new OfficeModel({ source: 'demo' });
  const demo = new DemoSource(model, { now: () => 1700000000000 });
  demo.init();
  const first = model.snapshot();
  const firstNames = first.offices.flatMap((o) => [...o.bosses.map((b) => b.firstName), ...o.agents.map((a) => a.firstName)]).join(',');
  for (const office of first.offices) {
    for (const b of office.bosses) assert.equal(b.appearance.female, isFemaleName(b.firstName));
    for (const a of office.agents) assert.equal(a.appearance.female, isFemaleName(a.firstName));
    assert.equal(office.staff.librarian.female, isFemaleName(office.staffNames.librarian));
  }
  model.bumpGeneration();
  const second = model.snapshot();
  const secondNames = second.offices.flatMap((o) => [...o.bosses.map((b) => b.firstName), ...o.agents.map((a) => a.firstName)]).join(',');
  assert.notEqual(secondNames, firstNames);
  assert.equal(second.offices.length, first.offices.length);
});

test('v8: session.moved sanitizes directory and invisible characters', () => {
  const { model, evt } = makeModel();
  baseSession(model);
  evt('session.moved', { directory: '/nuevo/\u0000\u202Eproj\u200B' });
  let office = model.snapshot().offices[0];
  assert.ok(office.directory.includes('nuevo'));
  assert.equal(/[\u0000\u202E\u200B]/.test(office.directory), false);
  evt('session.moved', { directory: { evil: true } });
  office = model.snapshot().offices[0];
  assert.ok(office.directory.includes('nuevo'));
});

test('v8: hard tool TTL, pendingTools pruning, skillKeys cap and snapshot updatedAt', () => {
  const { model, evt, advance, getNow } = makeModel();
  baseSession(model);
  evt('session.tool.input.started', { id: 'call_long', name: 'write', assistantMessageID: 'm1' });
  evt('session.tool.called', { id: 'call_long', input: { filePath: '/x/a.js' } });
  const s = model.sessions.get('ses_1');
  const start = getNow();
  s.updatedAt = start + 9 * 60 * 1000;
  assert.equal(model.expire(start + 9 * 60 * 1000), false);
  s.updatedAt = start + 11 * 60 * 1000;
  assert.equal(model.expire(start + 11 * 60 * 1000), true);
  assert.equal(s.currentKey, null);
  evt('session.tool.input.started', { id: 'call_pending', name: 'read', assistantMessageID: 'm1' });
  assert.ok(model.pendingTools.size >= 1);
  advance(6 * 60 * 1000);
  model.expire(getNow());
  assert.equal(model.pendingTools.size, 0);
  for (let i = 0; i < 120; i++) model._addSkill(s, 'skill' + i, { key: 'k' + i, at: getNow() + i });
  assert.ok(s.skillKeys.size <= 80 && s.skillKeys.size > 0);
  const snap = model.snapshot();
  assert.equal(snap.updatedAt, model.lastUpdated);
});

test('v8: housekeep reports pruning and redacts secrets in supreme prompt/title', () => {
  let now = 5000000;
  const model = new OfficeModel({ now: () => now, sessionTtlMs: 1000, maxSessions: 1 });
  model.upsertSession({ id: 'ses_a', agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'p' }, location: { directory: '/p/a' }, time: { created: now, updated: now } });
  model.ingestMessages('ses_a', [{ type: 'user', time: { created: now }, text: 'curl -H "Authorization: Bearer topsecret123" https://x.test/?token=abc999' }]);
  model.applyEvent({ type: 'session.renamed', created: now, location: { directory: '/p/a' }, data: { sessionID: 'ses_a', title: 'API_KEY=sk-verysecret999' } });
  now += 5000;
  assert.equal(model.housekeep(now), true);
  assert.equal(model.housekeep(now), false);
  assert.equal(model.sessions.size, 0);

  const model2 = new OfficeModel({ now: () => now });
  model2.upsertSession({ id: 'ses_b', agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'p' }, location: { directory: '/p/b' }, time: { created: now, updated: now } });
  model2.ingestMessages('ses_b', [{ type: 'user', time: { created: now }, text: 'curl -H "Authorization: Bearer topsecret123" https://x.test/?token=abc999' }]);
  const office = model2.snapshot().offices[0];
  assert.ok(!office.supreme.prompt.includes('topsecret123'));
  assert.ok(!office.supreme.prompt.includes('abc999'));
});

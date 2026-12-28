'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { OfficeModel } = require('../lib/model');
const { DemoSource, EMPLOYEES } = require('../lib/demo');

test('demo has several offices, model bosses and team sizes', () => {
  const model = new OfficeModel({ preferredDirectory: 'demo/estudio-pixel', source: 'demo' });
  let now = 1700000000000;
  const demo = new DemoSource(model, { now: () => now });
  demo.init();
  const snap = model.snapshot();
  assert.equal(snap.source, 'demo');
  assert.equal(snap.connected, true);
  assert.equal(snap.defaultOfficeId, 'demo/estudio-pixel');
  assert.equal(snap.offices.length, 4);
  const studio = snap.offices.find((o) => o.id === 'demo/estudio-pixel');
  assert.equal(studio.bosses.length, 3);
  assert.deepEqual(studio.bosses.map((b) => b.name).sort(), ['DeepSeek', 'GPT', 'MiMo']);
  assert.equal(studio.agents.length, 7);
  assert.match(studio.supreme.prompt, /oficina pixel/i);
  assert.ok(studio.agents.some((a) => a.role === 'subagent'));
  assert.ok(studio.staff.librarian && studio.staff.operator);
  const idle = snap.offices.find((o) => o.id === 'demo/descanso');
  assert.ok(idle);
  assert.equal(idle.activeCount, 0);
  assert.equal(idle.agents.length, 4);
  assert.ok(idle.agents.every((a) => a.status === 'idle'));
});

test('demo ticks drive write, read, skill, delegate and shell interactions deterministically', () => {
  const model = new OfficeModel({ preferredDirectory: 'demo/estudio-pixel', source: 'demo' });
  let now = 1700000000000;
  const demo = new DemoSource(model, { now: () => now });
  demo.init();
  const seen = new Set();
  const partners = new Set();
  const skills = new Set();
  for (let i = 0; i < 40; i++) {
    now += 1400;
    demo.tick();
    const studio = model.snapshot().offices.find((o) => o.id === 'demo/estudio-pixel');
    for (const a of studio.agents) {
      if (a.action) { seen.add(a.action.kind); if (a.action.partner) partners.add(a.action.partner); }
    }
    for (const s of studio.skills) skills.add(s.name);
  }
  for (const kind of ['write', 'read', 'skill', 'delegate', 'shell', 'think', 'speak']) {
    assert.ok(seen.has(kind), 'expected to see action kind ' + kind + ' in demo');
  }
  for (const partner of ['librarian', 'boss', 'operator', 'scout', 'assistant']) {
    assert.ok(partners.has(partner), 'expected to see partner ' + partner + ' in demo');
  }
  assert.ok(skills.size >= 3);
  assert.ok(EMPLOYEES.length >= 10);
});

test('demo is deterministic for the same tick count and clock', () => {
  function run() {
    const model = new OfficeModel({ source: 'demo' });
    let now = 1700000000000;
    const demo = new DemoSource(model, { now: () => now });
    demo.init();
    for (let i = 0; i < 12; i++) { now += 1400; demo.tick(); }
    return model.snapshot();
  }
  const a = run(); const b = run();
  const strip = (s) => JSON.parse(JSON.stringify(s, (k, v) => (k === 'updatedAt' || k === 'at' || k === 'startedAt' || k === 'endedAt' || k === 'lastActivity' ? undefined : v)));
  assert.deepEqual(strip(a), strip(b));
});

test('demo usage accumulates and includes an idle employee', () => {
  const model = new OfficeModel({ source: 'demo' });
  let now = 1700000000000;
  const demo = new DemoSource(model, { now: () => now });
  demo.init();
  for (let i = 0; i < 8; i++) { now += 1400; demo.tick(); }
  const snap = model.snapshot();
  const api = snap.offices.find((o) => o.id === 'demo/api-pagos');
  const resting = api.agents.find((a) => a.id === 'demo-api-security');
  assert.ok(resting);
  assert.equal(resting.status, 'idle');
  assert.equal(resting.action, null);
  const boss = api.bosses.find((b) => b.name === 'Gemini');
  assert.ok(boss.tokens > 0);
  assert.ok(boss.cost > 0);
});

test('demo startAuto/stopAuto does not keep the process alive', () => {
  const model = new OfficeModel({ source: 'demo' });
  const demo = new DemoSource(model, { intervalMs: 10000 });
  demo.startAuto();
  assert.ok(demo.timer);
  demo.stopAuto();
  assert.equal(demo.timer, null);
});

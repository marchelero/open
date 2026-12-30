'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const drawnText = [];
global.PixelFont = {
  measure: (s, scale = 1) => String(s).length * (5 * scale + scale),
  truncate: (s, n) => String(s).slice(0, n),
  wrap: (s) => [String(s)],
  normalize: (s) => String(s).toUpperCase(),
  draw(ctx, text) { drawnText.push(String(text)); }
};
require(path.join(__dirname, '..', 'public', 'js', 'sprites.js'));
require(path.join(__dirname, '..', 'public', 'js', 'models.js'));
require(path.join(__dirname, '..', 'public', 'js', 'closeup.js'));
require(path.join(__dirname, '..', 'public', 'js', 'office.js'));
const SP = global.PixelSprites;
const OM = global.OfficeModels;
const CU = global.OfficeCloseup;
const OR = global.OfficeRenderer;
const { OfficeModel } = require(path.join(__dirname, '..', 'lib', 'model.js'));
const { DemoSource } = require(path.join(__dirname, '..', 'lib', 'demo.js'));
const A = require(path.join(__dirname, '..', 'lib', 'appearance.js'));

function makeCtx() {
  const ops = []; const colors = new Map(); const stack = [];
  const tf = { a: 1, d: 1, e: 0, f: 0 };
  const ctx = {
    fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1,
    globalCompositeOperation: 'source-over', imageSmoothingEnabled: true,
    _ops: ops, _colors: colors,
    fillRect(x, y, w, h) {
      const x0 = x * tf.a + tf.e; const y0 = y * tf.d + tf.f;
      const x1 = (x + w) * tf.a + tf.e; const y1 = (y + h) * tf.d + tf.f;
      const ix = Math.round(Math.min(x0, x1)); const iy = Math.round(Math.min(y0, y1));
      const iw = Math.round(Math.abs(x1 - x0)); const ih = Math.round(Math.abs(y1 - y0));
      const col = String(this.fillStyle);
      colors.set(col, (colors.get(col) || 0) + 1);
      if (iw <= 0 || ih <= 0) return;
      ops.push([ix, iy, iw, ih, col, this.globalAlpha]);
    },
    clearRect() { ops.length = 0; colors.clear(); },
    save() { stack.push({ a: tf.a, d: tf.d, e: tf.e, f: tf.f }); },
    restore() { const s = stack.pop(); if (s) { tf.a = s.a; tf.d = s.d; tf.e = s.e; tf.f = s.f; } },
    translate(x, y) { tf.e += x * tf.a; tf.f += y * tf.d; },
    scale(sx, sy) { tf.a *= sx; tf.d *= sy; },
    beginPath() {}, rect() {}, clip() {}, closePath() {}, arc() {}, moveTo() {}, lineTo() {}, fill() {}, stroke() {}, strokeRect() {}, setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; }
  };
  return ctx;
}
function hashCtx(ctx) {
  let h = 2166136261 >>> 0;
  for (const op of ctx._ops) { const v = op.join(','); for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } }
  return h;
}
function rgb(hex) {
  const h = String(hex).replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function luma(hex) { const c = rgb(hex); return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255; }
function makeRenderer() {
  const ctx = makeCtx();
  const r = new OR({ getContext: () => ctx });
  r.reducedMotion = false; r._ctx = ctx;
  return r;
}

// ---------------------------------------------------------------- appearance
test('v13 skin palette: no near-black tones, all luma >= 0.45, light majority with soft tan minority', () => {
  for (const bad of ['#70472c', '#4f3222', '#96603d']) {
    assert.ok(!A.SKIN.includes(bad) && !A.SKIN_TAN.includes(bad), bad + ' removed from skin palette');
  }
  for (const c of A.SKIN) assert.ok(luma(c) >= 0.45, c + ' luma ' + luma(c).toFixed(2));
  const apps = Array.from({ length: 400 }, (_, i) => A.appearanceFor('skin:' + i, 'employee'));
  const light = apps.filter((a) => A.SKIN_LIGHT.includes(a.skin)).length;
  const tan = apps.filter((a) => A.SKIN_TAN.includes(a.skin)).length;
  assert.ok(light / apps.length >= 0.92, 'light share ' + (light / apps.length));
  assert.ok(tan / apps.length >= 0.01 && tan / apps.length <= 0.08, 'tan share ' + (tan / apps.length));
  assert.equal(light + tan, apps.length);
  assert.ok(apps.every((a) => luma(a.skin) >= 0.45));
});
test('v13 outfits: no pure black garments, catalog minimums intact, every look has a light/medium piece', () => {
  const cats = { hair: A.HAIR, shirts: A.SHIRTS, pants: A.PANTS, shoes: A.SHOES };
  for (const [name, list] of Object.entries(cats)) {
    assert.ok(list.every((c) => c.toLowerCase() !== '#000000'), name + ' has pure black');
  }
  assert.ok(new Set(A.HAIR_STYLES).size >= 16 && new Set(A.EMPLOYEE_HATS).size >= 10);
  assert.ok(new Set(A.GLASSES_STYLES).size >= 6 && new Set(A.FACIAL_POOL.filter((f) => f !== 'none')).size >= 6);
  assert.ok(new Set(A.SHIRTS).size >= 26 && new Set(A.HAIR).size >= 18 && new Set(A.ACCESSORY_POOL.filter((a) => a !== 'none')).size >= 8);
  const apps = Array.from({ length: 400 }, (_, i) => A.appearanceFor('outfit:' + i, 'employee'));
  for (const app of apps) {
    const pieceLumas = [app.shirt, app.hairColor, app.pants, app.shoes].map(luma);
    assert.ok(pieceLumas.some((v) => v >= 0.30), 'visible light/medium piece for ' + app.seed);
    assert.ok(luma(app.shirt) >= 0.22, 'shirt is never near black: ' + app.shirt);
  }
});

// ---------------------------------------------------------------- stable flow
function makeModel() {
  let now = 1000000;
  const model = new OfficeModel({ now: () => now });
  const evt = (type, data, extra = {}) => model.applyEvent(Object.assign({
    type, created: now, location: { directory: '/proj/uno' }, data: Object.assign({ sessionID: 'ses_1' }, data)
  }, extra));
  return { model, evt, advance: (ms) => { now += ms; }, getNow: () => now };
}
function seedOffice(model) {
  const modelSpecs = [
    ['ses_parent', null, 'build', { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' }, 1000],
    ['ses_child', 'ses_parent', 'code-reviewer', { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' }, 1100],
    ['ses_mimo', null, 'explore', { id: 'mimo-v2.5', providerID: 'xiaomi' }, 900],
    ['ses_gpt', null, 'architect', { id: 'gpt-6-luna', providerID: 'openai' }, 800]
  ];
  for (const [id, parentID, agent, modelInfo, created] of modelSpecs) {
    model.upsertSession({ id, parentID, agent, model: modelInfo, title: 'Tarea ' + id, location: { directory: '/proj/uno' }, time: { created, updated: created } });
  }
}
test('v13 model order: state/updatedAt/tokens/title bursts never reorder characters or bosses', () => {
  const { model, evt, advance } = makeModel();
  seedOffice(model);
  evt('session.execution.started', { sessionID: 'ses_mimo' });
  evt('session.tool.input.started', { sessionID: 'ses_mimo', id: 't1', name: 'read', assistantMessageID: 'm1' });
  evt('session.tool.called', { sessionID: 'ses_mimo', id: 't1', input: { filePath: 'a.md' } });
  const before = model.snapshot().offices[0];
  const idsBefore = before.agents.map((a) => a.id);
  const bossesBefore = before.bosses.map((b) => b.id);
  for (let i = 0; i < 12; i++) {
    advance(700);
    evt('session.execution.started', { sessionID: 'ses_gpt' });
    evt('session.tool.input.started', { sessionID: 'ses_gpt', id: 'g' + i, name: 'write', assistantMessageID: 'gm' + i });
    evt('session.tool.called', { sessionID: 'ses_gpt', id: 'g' + i, input: { filePath: 'f' + i + '.js' } });
    evt('session.tool.success', { sessionID: 'ses_gpt', id: 'g' + i });
    evt('session.execution.succeeded', { sessionID: 'ses_gpt' });
    evt('session.usage.updated', { sessionID: 'ses_mimo', cost: i * 0.1, tokens: { input: i * 100, output: i * 20, reasoning: 5, cache: { read: 9, write: 0 } } });
    evt('session.renamed', { sessionID: 'ses_mimo', title: 'Nuevo titulo ' + i });
    evt('session.idle', { sessionID: 'ses_mimo' });
  }
  const after = model.snapshot().offices[0];
  assert.deepEqual(after.agents.map((a) => a.id), idsBefore);
  assert.deepEqual(after.bosses.map((b) => b.id), bossesBefore);
  const renderer = makeRenderer();
  renderer.setOffice(before); renderer._syncActors(renderer.office, renderer.layout);
  const seatsBefore = new Map([...renderer.actors.values()].map((a) => [a.key, { x: a.desk.seat.x, y: a.desk.seat.y, order: a.order }]));
  renderer.setOffice(after); renderer._syncActors(renderer.office, renderer.layout);
  for (const a of renderer.actors.values()) {
    const prev = seatsBefore.get(a.key);
    assert.ok(prev, 'actor kept: ' + a.key);
    assert.deepEqual({ x: a.desk.seat.x, y: a.desk.seat.y, order: a.order }, prev, 'desk/order stable for ' + a.key);
  }
  // reverse arrival order with the same identity/time metadata yields the same stable order
  const m2 = makeModel();
  const specs = [
    ['ses_parent', null, 'build', { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' }, 1000, 'ses_child'],
    ['ses_child', 'ses_parent', 'code-reviewer', { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' }, 1100, 'ses_child'],
    ['ses_mimo', null, 'explore', { id: 'mimo-v2.5', providerID: 'xiaomi' }, 900, 'ses_mimo'],
    ['ses_gpt', null, 'architect', { id: 'gpt-6-luna', providerID: 'openai' }, 800, 'ses_gpt']
  ];
  for (const [id, parentID, agent, modelInfo, created, childID] of specs.reverse()) {
    m2.model.upsertSession({ id, parentID: id === 'ses_child' ? 'ses_parent' : parentID, agent, model: modelInfo, title: 'Tarea ' + id, location: { directory: '/proj/uno' }, time: { created, updated: created } });
  }
  assert.deepEqual(m2.model.snapshot().offices[0].agents.map((a) => a.id), idsBefore, 'arrival order does not affect identity order');
});
test('v13 model team metadata: parent/subagent grouping and shared task without backend changes', () => {
  const { model, evt } = makeModel();
  seedOffice(model);
  evt('session.execution.started', { sessionID: 'ses_parent' });
  evt('session.tool.input.started', { sessionID: 'ses_parent', id: 'd1', name: 'subagent', assistantMessageID: 'dm1' });
  evt('session.tool.called', { sessionID: 'ses_parent', id: 'd1', input: { agent: 'code-reviewer', description: 'Revisar escena' } });
  evt('session.execution.started', { sessionID: 'ses_child' });
  evt('session.tool.input.started', { sessionID: 'ses_child', id: 'r1', name: 'read', assistantMessageID: 'rm1' });
  evt('session.tool.called', { sessionID: 'ses_child', id: 'r1', input: { filePath: 'scene.js' } });
  const office = model.snapshot().offices[0];
  const parent = office.agents.find((a) => a.id === 'ses_parent');
  const child = office.agents.find((a) => a.id === 'ses_child');
  assert.equal(child.role, 'subagent');
  assert.equal(child.parentID, 'ses_parent');
  assert.equal(child.parentFirstName, parent.firstName);
  assert.equal(child.teamKey, 'ses_parent');
  assert.equal(parent.teamKey, 'ses_parent');
  assert.equal(child.teamSize, 2);
  assert.ok(child.teamModels.includes('deepseek-v4.1-flash'));
  assert.ok(child.teamRunning >= 2);
  assert.match(parent.teamTask, /Revisar escena|delega/i);
  assert.ok(child.createdAt >= 1100);
});
test('v13 arrival: staggered entrance with reduced-motion instant settle', () => {
  const r = makeRenderer();
  r.reducedMotion = false; r.t = 1000; r.enterSeq = 0;
  const a = {}; const b = {};
  r._markEnter(a); r._markEnter(b);
  assert.equal(r._actorAppear(a), 0);
  assert.ok(b.enterAt > a.enterAt, 'staggered enterAt');
  r.t = 1160; assert.ok(r._actorAppear(a) > 0.3 && r._actorAppear(a) < 0.9);
  r.t = 1400; assert.equal(r._actorAppear(a), 1);
  r.reducedMotion = true; r.t = 1000; assert.equal(r._actorAppear(b), 1);
});
test('v13 labels: priority places selected/boss first and rejects overlaps with labels and sprites', () => {
  const r = makeRenderer();
  const ctx = makeCtx();
  r._resetLabels(null, null); r._labelDefer = true;
  r._trackSprite('agent:a', 100, 100);
  r._drawNameSmart(ctx, 100, 110, 'LOW', { maxChars: 8, priority: 1, owner: 'agent:a' });
  r._drawNameSmart(ctx, 100, 110, 'BOSS', { maxChars: 8, priority: 5, owner: 'agent:boss' });
  r._drawNameSmart(ctx, 100, 110, 'SEL', { maxChars: 8, priority: 4, owner: 'agent:sel' });
  r._drawNameSmart(ctx, 100, 60, 'COVER', { maxChars: 8, priority: 3, owner: 'agent:other' });
  r._drawNameSmart(ctx, 100, 200, 'TEAM', { maxChars: 8, priority: 4, owner: 'agent:team' });
  r._drawBadgeSmart(ctx, 'ARCHIVANDO', 300, 200, { align: 'center', priority: 3, owner: 'cart' });
  r._flushLabels(ctx);
  const dbg = r.lastLabelDebug;
  assert.ok(dbg.labels.some((l) => l.text === 'BOSS'), 'jefe priority 5 placed first');
  assert.ok(!dbg.labels.some((l) => l.text === 'LOW' || l.text === 'SEL'), 'overlapping lower priority labels rejected');
  assert.ok(dbg.labels.some((l) => l.text === 'TEAM'), 'non-overlapping selected/team label placed');
  assert.ok(dbg.rejected >= 2, 'overlaps rejected: ' + dbg.rejected);
  assert.ok(dbg.labels.every((l) => l.priority >= 1 && l.x >= 0 && l.y >= 0));
  for (let i = 0; i < dbg.labels.length; i++) for (let j = i + 1; j < dbg.labels.length; j++) {
    const a = dbg.labels[i]; const b = dbg.labels[j];
    assert.ok(!(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y), 'labels do not overlap');
  }
  const spriteBlocked = dbg.labels.find((l) => l.text === 'COVER');
  assert.ok(!spriteBlocked, 'label overlapping foreign sprite is rejected');
});

// ---------------------------------------------------------------- collaboration
function demoOffice(tickCount, directory = 'demo/estudio-pixel') {
  const model = new OfficeModel({ preferredDirectory: directory, source: 'demo' });
  let now = 1700000000000;
  const demo = new DemoSource(model, { now: () => now });
  demo.init();
  for (let i = 0; i < tickCount; i++) { now += 1400; demo.tick(); }
  const snap = model.snapshot();
  return { model, demo, snap, office: snap.offices.find((o) => o.id === directory) };
}
function runCollabUntil(r, office, from, steps, dt = 0.12) {
  let t = from;
  for (let i = 0; i < steps; i++) { t += dt; r._updateDirector(dt, t, t * 1000, r.layout); }
  return t;
}
test('v13 demo collaboration window: delegate + parallel child and two models running within <=12 ticks', () => {
  const model = new OfficeModel({ preferredDirectory: 'demo/estudio-pixel', source: 'demo' });
  let now = 1700000000000;
  const demo = new DemoSource(model, { now: () => now });
  demo.init();
  let delegateParallel = false; let crossModel = false; let delegateTick = 0;
  for (let i = 1; i <= 12; i++) {
    now += 1400; demo.tick();
    const studio = model.snapshot().offices.find((o) => o.id === 'demo/estudio-pixel');
    const byId = new Map(studio.agents.map((a) => [a.id, a]));
    for (const a of studio.agents) {
      if (a.action && a.action.kind === 'delegate' && a.parentID === null) {
        const kids = studio.agents.filter((c) => c.parentID === a.id && c.status === 'running');
        if (kids.length) { delegateParallel = true; delegateTick = delegateTick || i; }
      }
    }
    const runningModels = new Set(studio.agents.filter((a) => a.status === 'running').map((a) => a.model));
    if (runningModels.size >= 2 && studio.agents.some((a) => a.parentID) && byId.size >= 2) crossModel = true;
  }
  assert.ok(delegateParallel, 'parent delegate + running subagent within 12 ticks');
  assert.ok(delegateTick <= 12);
  assert.ok(crossModel, 'two different models running together within 12 ticks');
  const a = demoOffice(9); const b = demoOffice(9);
  const strip = (s) => JSON.parse(JSON.stringify(s, (k, v) => (k === 'updatedAt' || k === 'at' || k === 'startedAt' || k === 'endedAt' || k === 'lastActivity' ? undefined : v)));
  assert.deepEqual(strip(a.snap), strip(b.snap), 'demo deterministic');
});
test('v13 collaboration renderer: parent/subagent sync at meeting table, partner info, link animation, return to desk', () => {
  const r = makeRenderer();
  const { office } = demoOffice(5);
  r.setOffice(office); r._syncActors(r.office, r.layout);
  const layout = r.layout;
  r.nextCollabAt = 1.0; r.collabTurn = 0;
  r._updateDirector(0.1, 1.05, 1050, layout);
  assert.ok(r.lastCollab, 'collab started at ~1s');
  assert.equal(r.lastCollab.kind, 'delegate');
  const [cidA, cidB] = r.lastCollab.ids;
  const host = [...r.actors.values()].find((a) => a.id === cidA);
  const guest = [...r.actors.values()].find((a) => a.id === cidB);
  const active = [...r.actors.values()].filter((a) => a.task && a.task.type === 'collab');
  assert.ok(active.length >= 2, 'two actors in collab');
  assert.ok(host.task && host.task.pairKey && guest.task && guest.task.pairKey, 'tasks attached');
  assert.ok(host.task.partnerKey === guest.key && guest.task.partnerKey === host.key);
  assert.ok(host.parentKey === guest.key || guest.parentKey === host.key, 'delegate pair is parent/subagent');
  const partner = r.actorPartner(host.id, 'agent');
  assert.equal(partner.reason, 'team');
  assert.equal(partner.team, true);
  assert.equal(partner.line, 'EN EQUIPO');
  assert.ok(partner.task && partner.task.length > 0);
  // walk until seated
  let t = runCollabUntil(r, office, 1.05, 25, 0.2);
  assert.equal(host.mode, 'atSpot'); assert.equal(guest.mode, 'atSpot');
  assert.equal(host.activity, 'meet'); assert.equal(guest.activity, 'meet');
  // link drawing frozen under reduced motion and animated otherwise
  const a = makeCtx(); const b = makeCtx(); const c = makeCtx();
  r.reducedMotion = true; r._drawTeamLinks(a, SP.THEMES.day, 100); r._drawTeamLinks(b, SP.THEMES.day, 900);
  r.reducedMotion = false; r._drawTeamLinks(c, SP.THEMES.day, 200);
  assert.equal(hashCtx(a), hashCtx(b), 'team link frozen with reduced motion');
  assert.notEqual(hashCtx(a), hashCtx(c), 'team link animates with motion');
  // finish and return to desk, no extra pair scheduled
  r.nextCollabAt = 9999;
  t = runCollabUntil(r, office, t, 70, 0.25);
  assert.equal(host.task, null); assert.equal(guest.task, null);
  assert.equal(host.mode, 'desk'); assert.equal(guest.mode, 'desk');
});
test('v13 collaboration cross-model: two different-model agents sync with shared task', () => {
  const r = makeRenderer();
  const { office } = demoOffice(5);
  r.setOffice(office); r._syncActors(r.office, r.layout);
  r.nextCollabAt = 1.0; r.collabTurn = 1; // prefer sync
  r._updateDirector(0.1, 1.05, 1050, r.layout);
  assert.ok(r.lastCollab, 'sync started');
  assert.equal(r.lastCollab.kind, 'sync');
  const [idA, idB] = r.lastCollab.ids;
  const a = [...r.actors.values()].find((x) => x.id === idA);
  const b = [...r.actors.values()].find((x) => x.id === idB);
  assert.notEqual(a.def.agent.model + '|' + a.def.agent.provider, b.def.agent.model + '|' + b.def.agent.provider);
  assert.equal(a.task.type, 'collab'); assert.equal(b.task.type, 'collab');
  const pa = r.actorPartner(idA, 'agent');
  assert.equal(pa.reason, 'team'); assert.equal(pa.team, true);
  assert.ok(pa.task && pa.task.length > 0);
  assert.ok(r.collabHistory.some((h) => h.kind === 'sync'));
});
test('v13 cast selector markup: 4th menu with search, listbox, ARIA and CSP-safe classes', () => {
  const fs = require('node:fs');
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'styles.css'), 'utf8');
  assert.ok(html.includes('id="menuCast"') && html.includes('id="menuCastBtn"') && html.includes('aria-controls="menuCastPop"'));
  assert.ok(html.includes('id="castSearch"') && html.includes('id="castList"') && html.includes('id="castEmpty"'));
  assert.ok(html.includes('role="listbox"') && html.includes('aria-label="Selector de personajes"'));
  assert.ok(html.indexOf('id="menuControl"') < html.indexOf('id="menuCast"'), 'PERSONAJES is the 4th menu');
  assert.ok(app.includes('data-cast-kind') && app.includes('aria-current="true"') && app.includes('renderCastMenu'));
  assert.ok(app.includes('cast-subagent') && app.includes('subagente de '));
  assert.ok(css.includes('.cast-item') && css.includes('min-height: 32px') && css.includes('.cast-subagent'));
  assert.ok(!/style="/.test(html.slice(html.indexOf('id="menuCast"'), html.indexOf('id="menuCast"') + 900)), 'no inline styles in cast menu');
});
test('v13 collab determinism and 4 demo offices expose team metadata', () => {
  const run = () => {
    const r = makeRenderer();
    const { office } = demoOffice(5);
    r.setOffice(office); r._syncActors(r.office, r.layout);
    r.nextCollabAt = 1.0; r.collabTurn = 0;
    runCollabUntil(r, office, 1.0, 15, 0.12);
    return { last: r.lastCollab, tasks: [...r.actors.values()].filter((a) => a.task && a.task.type === 'collab').map((a) => a.key + ':' + a.task.phase).sort() };
  };
  const a = run(); const b = run();
  assert.deepEqual(a, b, 'collaboration deterministic for same steps');
  const model = new OfficeModel({ source: 'demo' });
  const demo = new DemoSource(model, {});
  demo.init();
  const snap = model.snapshot();
  assert.equal(snap.offices.length, 4);
  for (const office of snap.offices) {
    for (const ag of office.agents) {
      assert.ok(ag.teamKey && ag.rootID && ag.teamKey === ag.rootID, office.id + ' team keys');
      assert.ok(ag.teamSize >= 1);
      if (ag.role === 'subagent') assert.equal(ag.teamSize >= 2, true, 'subagent shares root team');
    }
  }
});
test('v13 close-up team scene: EN EQUIPO CON <name> with partner and shared task, frozen with reduced motion', () => {
  const app = A.appearanceFor('v13:closeup', 'employee');
  const app2 = A.appearanceFor('v13:closeup2', 'employee');
  const info = {
    kind: 'agent', name: 'Agente', roleLabel: 'EN EQUIPO', sub: 'equipo', appearance: app, action: null,
    partner: { id: 'p2', name: 'Colega', firstName: 'Colega', cargo: 'QA', seed: 2, appearance: app2, reason: 'team', line: 'EN EQUIPO', task: 'Revisar escena', team: true, teamKind: 'sync' },
    runtime: { mode: 'atSpot', activity: 'meet', spot: { zone: 'meeting', pose: 'sit' }, team: { kind: 'sync', sharedTask: 'Revisar escena' }, task: { type: 'collab', phase: 'talk', sharedTask: 'Revisar escena' } }
  };
  const render = (t) => {
    drawnText.length = 0;
    const ctx = makeCtx();
    CU.render({ getContext: () => ctx }, info, 'day', 'clasica', t);
    return { texts: drawnText.slice(), hash: hashCtx(ctx), colors: new Set(ctx._colors.keys()).size };
  };
  SP.setReducedMotion(false);
  const r1 = render(500);
  assert.ok(r1.texts.includes('EN EQUIPO CON COLEGA'), 'team title rendered: ' + r1.texts.slice(0, 6).join('|'));
  assert.ok(r1.colors >= 25, 'team closeup colors ' + r1.colors);
  const r2 = render(1400);
  assert.notEqual(r1.hash, r2.hash, 'team scene animates');
  SP.setReducedMotion(true);
  const s1 = render(500); const s2 = render(1400);
  assert.equal(s1.hash, s2.hash, 'team scene frozen with reduced motion');
  SP.setReducedMotion(false);
});

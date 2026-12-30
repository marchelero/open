'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.PixelFont = {
  measure: (s, scale = 1) => String(s).length * (5 * scale + scale),
  truncate: (s, n) => String(s).slice(0, n),
  wrap: (s) => [String(s)],
  normalize: (s) => String(s).toUpperCase(),
  draw() {}
};
require(path.join(__dirname, '..', 'public', 'js', 'sprites.js'));
require(path.join(__dirname, '..', 'public', 'js', 'models.js'));
require(path.join(__dirname, '..', 'public', 'js', 'closeup.js'));
require(path.join(__dirname, '..', 'public', 'js', 'office.js'));
require(path.join(__dirname, '..', 'public', 'js', 'customize.js'));
const SP = global.PixelSprites;
const CU = global.OfficeCloseup;
const CUST = global.OfficeCustomize;
const OR = global.OfficeRenderer;
const { OfficeModel, isFemaleName } = require(path.join(__dirname, '..', 'lib', 'model.js'));
const { DemoSource } = require(path.join(__dirname, '..', 'lib', 'demo.js'));
const A = require(path.join(__dirname, '..', 'lib', 'appearance.js'));

function makeCtx() {
  const ops = []; const stack = [];
  const tf = { a: 1, d: 1, e: 0, f: 0 };
  const ctx = {
    fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1,
    globalCompositeOperation: 'source-over', imageSmoothingEnabled: true,
    _ops: ops,
    fillRect(x, y, w, h) {
      const x0 = x * tf.a + tf.e; const y0 = y * tf.d + tf.f;
      const x1 = (x + w) * tf.a + tf.e; const y1 = (y + h) * tf.d + tf.f;
      const ix = Math.round(Math.min(x0, x1)); const iy = Math.round(Math.min(y0, y1));
      const iw = Math.round(Math.abs(x1 - x0)); const ih = Math.round(Math.abs(y1 - y0));
      if (iw <= 0 || ih <= 0) return;
      ops.push([ix, iy, iw, ih, String(this.fillStyle), this.globalAlpha]);
    },
    clearRect() { ops.length = 0; },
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
function drawSprite(app, opts) {
  const ctx = makeCtx();
  SP.drawCharacter(ctx, 80, 70, app, Object.assign({ t: 0, reducedMotion: true, seed: 1 }, opts || {}));
  return { hash: hashCtx(ctx), ops: ctx._ops.slice() };
}
function drawFace(app, opts) {
  const ctx = makeCtx();
  const merged = Object.assign({ skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, shirt: '#3f7cac', accent: '#3f7cac', female: false, face: 'oval', seed: 3, eyeColor: '#2b1d14', role: 'employee', facialHair: 'none' }, app || {});
  CU.drawBigFace(ctx, 160, 140, merged, Object.assign({ t: 0, mood: 'calm' }, opts || {}));
  return { hash: hashCtx(ctx), ops: ctx._ops.slice() };
}
function memoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    _map: map
  };
}
function baseApp(over) {
  return Object.assign({
    role: 'employee', skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, capColor: '#b33a3a',
    hatColor: null, shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#3f7cac', glasses: false,
    glassesStyle: 'round', suit: false, tie: null, badge: 'code', height: 1, eyeColor: '#2b1d14', accessory: 'none',
    accessoryColor: '#c0504d', facialHair: 'full', shirtPattern: 'plain', face: 'oval', seed: 42
  }, over || {});
}
function makeOffice(over) {
  return Object.assign({
    id: 'demo/estudio-pixel',
    bosses: [{ id: 'boss-1', name: 'opencode-go/deepseek', firstName: 'Elena', appearance: baseApp({ role: 'boss', facialHair: 'mustache', female: true }) }],
    agents: [
      { id: 'a-rest', firstName: 'Marco', name: 'explore', cargo: 'Explorer', model: 'm1', role: 'agent', bossID: 'boss-1', appearance: baseApp({ hairStyle: 'long' }) },
      { id: 'a-build', firstName: 'Rex', name: 'build', cargo: 'Builder', model: 'm2', role: 'agent', bossID: 'boss-1', appearance: baseApp({ shirt: '#c0504d' }) },
      { id: 'a-sub', firstName: 'Nora', name: 'review', cargo: 'Code Reviewer', model: 'm2', role: 'subagent', parentFirstName: 'Rex', bossID: 'boss-1', appearance: baseApp({ face: 'round' }) }
    ],
    staff: { librarian: baseApp({ role: 'librarian', hairStyle: 'bun' }), operator: baseApp({ role: 'operator' }) },
    staffNames: { librarian: 'Clara', operator: 'Max' }
  }, over || {});
}

// ---------------------------------------------------------------- appearance
test('v14 appearance: deterministic face across 6 shapes and catalog minimums intact', () => {
  assert.deepEqual(A.FACE_SHAPES, ['oval', 'round', 'square', 'soft', 'heart', 'long']);
  const a = A.appearanceFor('face:test:1', 'employee');
  const b = A.appearanceFor('face:test:1', 'employee');
  assert.deepEqual(a, b);
  assert.ok(A.FACE_SHAPES.includes(a.face));
  const shapes = new Set();
  for (let i = 0; i < 400; i++) {
    const app = A.appearanceFor('face:' + i, 'employee');
    assert.ok(A.FACE_SHAPES.includes(app.face));
    shapes.add(app.face);
  }
  assert.equal(shapes.size, 6);
  assert.ok(new Set(A.HAIR_STYLES).size >= 16 && new Set(A.EMPLOYEE_HATS).size >= 10);
  assert.ok(new Set(A.GLASSES_STYLES).size >= 6 && new Set(A.FACIAL_POOL.filter((f) => f !== 'none')).size >= 6);
  assert.ok(new Set(A.SHIRTS).size >= 26 && new Set(A.HAIR).size >= 18 && new Set(A.ACCESSORY_POOL.filter((x) => x !== 'none')).size >= 8);
});

test('v14 name→gender: normalized female names, accents/case/spaces, unisex resolved male', () => {
  for (const n of ['Ana', '  MARÍA ', 'maria', 'Inés', 'INES', 'Sofía', 'Elena', 'Nora', 'Mía', 'Lucía']) assert.equal(isFemaleName(n), true, n);
  for (const n of ['Kai', 'Sam', 'Dani', 'Ari', 'Rex', 'Marco', '', null, undefined, 'Rex Builder']) assert.equal(isFemaleName(n), false, String(n));
  assert.equal(isFemaleName('  ines  '), isFemaleName('INÉS'));
});

test('v14 model: every role syncs female name with female appearance, face shape and no facial hair', () => {
  const seen = { agent: { f: 0, m: 0 }, boss: { f: 0, m: 0 }, librarian: { f: 0, m: 0 } };
  let internFemale = 0; let internMale = 0;
  for (let i = 0; i < 70; i++) {
    let now = 2000000 + i * 1000;
    const model = new OfficeModel({ now: () => now, preferredDirectory: '/proj/p' + i, source: 'demo' });
    const dir = '/proj/p' + i;
    const mk = (id, parentID, agent, modelInfo) => model.upsertSession({
      id, parentID, agent, model: modelInfo, title: 'T ' + i, location: { directory: dir }, time: { created: now, updated: now }
    });
    mk('ses_' + i + '_a', null, 'build', { id: 'm-a', providerID: 'p' });
    mk('ses_' + i + '_b', null, 'explore', { id: 'm-b', providerID: 'p' });
    // simulate delegation to expose intern name/appearance
    model.applyEvent({ type: 'session.execution.started', created: now, location: { directory: dir }, data: { sessionID: 'ses_' + i + '_a' } });
    model.applyEvent({ type: 'session.tool.input.started', created: now + 1, location: { directory: dir }, data: { sessionID: 'ses_' + i + '_a', id: 'd' + i, name: 'subagent', assistantMessageID: 'dm' + i } });
    model.applyEvent({ type: 'session.tool.called', created: now + 2, location: { directory: dir }, data: { sessionID: 'ses_' + i + '_a', id: 'd' + i, input: { agent: 'code-reviewer', description: 'Revisar caso ' + i } } });
    const off = model.snapshot().offices[0];
    for (const boss of off.bosses) {
      assert.equal(boss.appearance.female, isFemaleName(boss.firstName), 'boss ' + boss.firstName);
      assert.ok(A.FACE_SHAPES.includes(boss.appearance.face));
      if (boss.appearance.female) { assert.equal(boss.appearance.facialHair, 'none'); seen.boss.f++; } else seen.boss.m++;
    }
    for (const ag of off.agents) {
      assert.equal(ag.appearance.female, isFemaleName(ag.firstName), 'agent ' + ag.firstName);
      assert.ok(A.FACE_SHAPES.includes(ag.appearance.face));
      if (ag.appearance.female) { assert.equal(ag.appearance.facialHair, 'none'); seen.agent.f++; } else seen.agent.m++;
      if (ag.action && ag.action.internAppearance) {
        assert.equal(ag.action.internAppearance.female, isFemaleName(ag.action.internName));
        if (ag.action.internAppearance.female) { assert.equal(ag.action.internAppearance.facialHair, 'none'); internFemale++; } else internMale++;
      }
    }
    assert.equal(off.staff.librarian.female, isFemaleName(off.staffNames.librarian), 'librarian ' + off.staffNames.librarian);
    if (off.staff.librarian.female) { assert.equal(off.staff.librarian.facialHair, 'none'); seen.librarian.f++; } else seen.librarian.m++;
  }
  assert.ok(seen.agent.f > 0 && seen.agent.m > 0, JSON.stringify(seen));
  assert.ok(seen.boss.f > 0 && seen.boss.m > 0, JSON.stringify(seen));
  assert.ok(seen.librarian.f > 0 && seen.librarian.m > 0, JSON.stringify(seen));
  assert.ok(internFemale > 0 && internMale > 0, 'interns f=' + internFemale + ' m=' + internMale);
});

test('v14 model demo snapshot: no female name ever shows facial hair or a male resolution', () => {
  const model = new OfficeModel({ preferredDirectory: 'demo/estudio-pixel', source: 'demo' });
  const demo = new DemoSource(model, { now: () => 1700000000000 });
  let snaps = 0;
  for (let i = 0; i < 40; i++) {
    demo.tick();
    const off = model.snapshot().offices[0];
    for (const a of off.agents) {
      assert.equal(a.appearance.female, isFemaleName(a.firstName));
      if (a.appearance.female) assert.equal(a.appearance.facialHair, 'none');
    }
    for (const b of off.bosses) {
      assert.equal(b.appearance.female, isFemaleName(b.firstName));
      if (b.appearance.female) assert.equal(b.appearance.facialHair, 'none');
    }
    snaps++;
  }
  assert.ok(snaps === 40);
});

// ---------------------------------------------------------------- store / editor helpers
test('v14 customize: sanitize rejects unknown/invalid values and enforces gender/hat coherence', () => {
  const clean = CUST.sanitizeOverride({
    female: true, face: 'heart', hairStyle: 'long', hat: 'none', shirt: '#c0504d', skin: '#eab88f',
    facialHair: 'full', accessory: 'scarf', shirtPattern: 'dots', glasses: true, glassesStyle: 'cateye',
    evil: '<script>', accent: '#123456'
  });
  assert.equal(clean.female, true);
  assert.equal(clean.facialHair, 'none');
  assert.equal(clean.face, 'heart');
  assert.equal(clean.hat, null);
  assert.equal(clean.evil, undefined);
  assert.deepEqual(CUST.sanitizeOverride({ face: 'triangle', hairStyle: 'mullet', shirt: '#000000', female: 'yes' }), {});
  assert.deepEqual(CUST.sanitizeOverride({ face: 'heart', hairStyle: 'short' }), { face: 'heart', hairStyle: 'short' });
  const hatLong = CUST.sanitizeOverride({ hat: 'cowboy', hairStyle: 'bun' });
  assert.equal(hatLong.hat, 'cowboy');
  assert.equal(hatLong.hairStyle, 'short');
});

test('v14 customize: store persists by office+character, clear only target, clearAll resets all', () => {
  const storage = memoryStorage();
  const store = CUST.loadStore(storage);
  assert.deepEqual(store, { version: 1, overrides: {} });
  CUST.setOverride(store, 'of-a', 'agent', 'a-build', { female: true, face: 'heart', hairStyle: 'bob' });
  CUST.setOverride(store, 'of-a', 'agent', 'a-rest', { face: 'long' });
  CUST.setOverride(store, 'of-b', 'agent', 'a-build', { face: 'square' });
  assert.equal(CUST.saveStore(storage, store), true);
  const reloaded = CUST.loadStore(storage);
  assert.equal(reloaded.overrides[CUST.overrideKey('of-a', 'agent', 'a-build')].female, true);
  assert.equal(reloaded.overrides[CUST.overrideKey('of-a', 'agent', 'a-build')].hairStyle, 'bob');
  assert.equal(reloaded.overrides[CUST.overrideKey('of-b', 'agent', 'a-build')].face, 'square');
  CUST.clearOverride(reloaded, 'of-a', 'agent', 'a-build');
  assert.equal(CUST.getOverride(reloaded, 'of-a', 'agent', 'a-build'), null);
  assert.ok(CUST.getOverride(reloaded, 'of-a', 'agent', 'a-rest'));
  assert.ok(CUST.getOverride(reloaded, 'of-b', 'agent', 'a-build'));
  CUST.clearAll(reloaded);
  assert.equal(CUST.overrideCount(reloaded), 0);
  assert.deepEqual(CUST.loadStore(storage).overrides[CUST.overrideKey('of-a', 'agent', 'a-rest')], { face: 'long' }, 'saved store unaffected by in-memory clear');
});

test('v14 customize: corrupt JSON, bad version/shape and quota errors fall back safely', () => {
  const corrupt = memoryStorage({ [CUST.CUSTOM_KEY]: '{not json' });
  assert.deepEqual(CUST.loadStore(corrupt), { version: 1, overrides: {} });
  const wrong = memoryStorage({ [CUST.CUSTOM_KEY]: JSON.stringify({ version: 2, overrides: {} }) });
  assert.deepEqual(CUST.loadStore(wrong), { version: 1, overrides: {} });
  const mixed = memoryStorage({ [CUST.CUSTOM_KEY]: JSON.stringify({ version: 1, overrides: {
    good: { face: 'soft', evil: 1 }, bad: { face: 'nope', shirt: '#000000' }, long: 'x'
  } }) });
  const loaded = CUST.loadStore(mixed);
  assert.deepEqual(loaded.overrides.good, { face: 'soft' });
  assert.equal(loaded.overrides.bad, undefined);
  let threw = false;
  const quota = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
  try { threw = !CUST.saveStore(quota, { version: 1, overrides: { x: { face: 'heart' } } }); } catch { threw = false; }
  assert.equal(threw, true, 'saveStore swallows quota error and returns false');
  assert.equal(CUST.saveStore(null, loaded), false);
});

test('v14 customize: listCharacters puts Builder first, groups deterministically and includes apoyo', () => {
  const off = makeOffice();
  const list = CUST.listCharacters(off);
  assert.equal(list[0].id, 'a-build');
  assert.equal(list[0].kind, 'agent');
  assert.equal(list[0].builder, true);
  assert.equal(list[0].group, 'builder');
  assert.deepEqual(list.slice(1).map((x) => x.group), ['jefes', 'agentes', 'agentes', 'apoyo']);
  assert.deepEqual(list.slice(1).map((x) => x.id), ['boss-1', 'a-rest', 'a-sub', 'librarian']);
  assert.deepEqual(CUST.listCharacters(off).map((x) => x.key), list.map((x) => x.key));
  assert.equal(list[0].key, 'demo/estudio-pixel|agent:a-build');
  assert.equal(CUST.listCharacters(null).length, 0);
});

test('v14 customize: applyToOffice overrides appearance, reset restores base and offices stay isolated', () => {
  const office = makeOffice();
  const baseBuild = Object.assign({}, office.agents[1].appearance);
  const baseRest = Object.assign({}, office.agents[0].appearance);
  const baseFor = (officeId, kind, id) => {
    if (officeId !== office.id) return null;
    if (kind === 'agent' && id === 'a-build') return baseBuild;
    if (kind === 'agent' && id === 'a-rest') return baseRest;
    if (kind === 'boss') return baseApp({ role: 'boss', facialHair: 'mustache', female: true });
    return null;
  };
  const store = CUST.emptyStore();
  CUST.setOverride(store, office.id, 'agent', 'a-build', { female: true, face: 'heart', hairStyle: 'bob', shirt: '#c0504d', facialHair: 'full' });
  CUST.applyToOffice(office, store, baseFor);
  assert.equal(office.agents[1].appearance.female, true);
  assert.equal(office.agents[1].appearance.face, 'heart');
  assert.equal(office.agents[1].appearance.hairStyle, 'bob');
  assert.equal(office.agents[1].appearance.facialHair, 'none');
  assert.equal(office.agents[0].appearance, baseRest, 'untouched uses base object');
  assert.deepEqual(office.bosses[0].appearance, baseFor(office.id, 'boss', 'boss-1'), 'reset semantics for boss');
  CUST.clearOverride(store, office.id, 'agent', 'a-build');
  CUST.applyToOffice(office, store, baseFor);
  assert.deepEqual(office.agents[1].appearance, baseBuild, 'base restored exactly');
  assert.equal(baseBuild.female, undefined, 'base object never mutated');
  assert.equal(CUST.mergeAppearance({ female: true, facialHair: 'full', hat: null, shirt: '#3f7cac' }, { female: false }).facialHair, 'full');
});

// ---------------------------------------------------------------- rendering
test('v14 sprite: six face shapes render distinctly for both genders', () => {
  for (const female of [false, true]) {
    const hashes = new Set(A.FACE_SHAPES.map((face) => drawSprite(baseApp({ female, face, facialHair: 'none' })).hash));
    assert.equal(hashes.size, A.FACE_SHAPES.length, 'distinct faces for female=' + female);
  }
});

test('v14 sprite: male vs female faces differ clearly, female lashes/lips and no facial hair', () => {
  const male = drawSprite(baseApp({ female: false, face: 'square', facialHair: 'none' }));
  const female = drawSprite(baseApp({ female: true, face: 'soft', facialHair: 'none' }));
  assert.notEqual(male.hash, female.hash);
  const beard = drawSprite(baseApp({ female: false, face: 'square', facialHair: 'full' }));
  assert.notEqual(beard.hash, male.hash, 'male facial hair draws');
  const femaleBeard = drawSprite(baseApp({ female: true, face: 'soft', facialHair: 'full' }));
  assert.equal(femaleBeard.hash, female.hash, 'female never draws facial hair even with override');
  const lip = female.ops.filter((op) => /^#(b84556|c45a68|d97886|ec9aa4)$/i.test(String(op[4])));
  assert.ok(lip.length >= 2, 'female lips drawn');
  const maleLip = male.ops.filter((op) => /^#(b84556|c45a68|d97886|ec9aa4)$/i.test(String(op[4])));
  assert.equal(maleLip.length, 0, 'male does not use feminine lip palette');
});

test('v14 close-up: drawBigFace distinguishes male/female, faces and lips; overrides survive merge', () => {
  const base = { face: 'oval' };
  const male = drawFace(Object.assign({}, base, { female: false, face: 'square', facialHair: 'none' }));
  const female = drawFace(Object.assign({}, base, { female: true, face: 'soft', facialHair: 'none' }));
  assert.notEqual(male.hash, female.hash);
  assert.equal(new Set(A.FACE_SHAPES.map((face) => drawFace({ female: false, face, facialHair: 'none' }).hash)).size, 6);
  assert.equal(new Set(A.FACE_SHAPES.map((face) => drawFace({ female: true, face, facialHair: 'none' }).hash)).size, 6);
  assert.ok(female.ops.some((op) => op[4] === '#b84556' || op[4] === '#c45a68'), 'female lips in close-up');
  assert.ok(female.ops.some((op) => /^#2b1d14$/i.test(String(op[4]))), 'female lashes/liner in close-up');
  assert.equal(male.ops.some((op) => op[4] === '#b84556' || op[4] === '#c45a68'), false);
  const baseAppC = baseApp({ face: 'oval', hairColor: '#3b2416', hairStyle: 'short' });
  const mergedF = CUST.mergeAppearance(baseAppC, { female: true, face: 'heart', hairStyle: 'bob', facialHair: 'goatee' });
  assert.notEqual(drawFace(mergedF).hash, drawFace(baseAppC).hash);
  assert.equal(mergedF.facialHair, 'none');
});

test('v14 live apply: renderer keeps actor slots/order/z-order when appearance overridden', () => {
  const office = makeOffice();
  const baseOffice = JSON.parse(JSON.stringify(office));
  const r1 = new OR({ getContext: () => makeCtx() });
  r1.reducedMotion = false; r1.setTheme('day'); r1.setOffice(baseOffice); r1._syncActors(r1.office, r1.layout);
  const before = new Map([...r1.actors.values()].map((a) => [a.key, { x: a.desk.seat.x, y: a.desk.seat.y, order: a.order, z: a.z }]));
  const baseFor = (officeId, kind, id) => {
    if (kind === 'agent') { const ag = baseOffice.agents.find((x) => x.id === id); return ag ? ag.appearance : null; }
    if (kind === 'boss') return baseOffice.bosses[0].appearance;
    if (kind === 'staff' && id === 'librarian') return baseOffice.staff.librarian;
    return null;
  };
  const store = CUST.emptyStore();
  CUST.setOverride(store, office.id, 'agent', 'a-build', { female: true, face: 'heart', hairStyle: 'bob', shirt: '#c96b8e' });
  CUST.applyToOffice(office, store, baseFor);
  const r2 = new OR({ getContext: () => makeCtx() });
  r2.reducedMotion = false; r2.setTheme('day'); r2.setOffice(office); r2._syncActors(r2.office, r2.layout);
  assert.equal(r2.actors.size, r1.actors.size);
  for (const [key, pos] of before) {
    const a = r2.actors.get(key);
    assert.ok(a, 'actor kept ' + key);
    assert.deepEqual({ x: a.desk.seat.x, y: a.desk.seat.y, order: a.order, z: a.z }, pos, 'slot stable ' + key);
  }
  const actor = r2.actors.get('agent:a-build');
  assert.equal(actor.appearance.female, true);
  assert.equal(actor.appearance.face, 'heart');
});

test('v14 UI statics: customize script loads before app, modal ARIA/controls present without inline styles', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'styles.css'), 'utf8');
  const custIdx = html.indexOf('/js/customize.js');
  const appIdx = html.indexOf('/js/app.js');
  assert.ok(custIdx > 0 && appIdx > custIdx, 'customize.js before app.js');
  const modalStart = html.indexOf('id="welcomeModal"');
  assert.ok(modalStart > 0);
  const modal = html.slice(modalStart, html.indexOf('</body>'));
  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(modal, /aria-labelledby="welcomeTitle"/);
  assert.match(modal, /aria-describedby="welcomeDesc"/);
  for (const id of ['welcomeTitle', 'welcomeDesc', 'welcomeClose', 'customSearch', 'customCast', 'customEmpty', 'customPortrait',
    'customFaceCanvas', 'customStatus', 'customMale', 'customFemale', 'customFace', 'customHairStyle', 'customHairColor', 'customSkin',
    'customHat', 'customGlassesStyle', 'customFacial', 'customShirt', 'customAccessory', 'customPattern', 'customReset', 'customResetAll', 'btnCustomize']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing #' + id);
  }
  assert.equal(/id="welcomeModal"[^>]*style=/.test(modal), false, 'no inline style on modal');
  assert.equal(modal.includes(' style="'), false, 'no inline style attributes inside modal');
  assert.match(css, /\.welcome-modal\s*\{[^}]*position:\s*fixed/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.custom-item\s*\{[^}]*min-height:\s*32px/);
});

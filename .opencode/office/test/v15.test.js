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
const OR = global.OfficeRenderer;
const CUST = global.OfficeCustomize;
const { OfficeModel } = require(path.join(__dirname, '..', 'lib', 'model.js'));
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
function colors(ctx) { return new Set(ctx._ops.map((op) => String(op[4]).toLowerCase())); }
function baseApp(over) {
  return Object.assign({
    role: 'employee', skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, capColor: '#b33a3a',
    hatColor: null, shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#3f7cac', glasses: false,
    glassesStyle: 'round', suit: false, tie: null, badge: 'code', height: 1, eyeColor: '#2b1d14', accessory: 'none',
    accessoryColor: '#c0504d', facialHair: 'none', shirtPattern: 'plain', face: 'oval', special: null, seed: 5
  }, over || {});
}
function sprite(app, opts) {
  const ctx = makeCtx();
  SP.drawCharacter(ctx, 80, 70, app, Object.assign({ t: 0, reducedMotion: true, seed: 1 }, opts || {}));
  return { ctx, hash: hashCtx(ctx), cols: colors(ctx), ops: ctx._ops };
}
function face(app, opts) {
  const ctx = makeCtx();
  CU.drawBigFace(ctx, 160, 140, Object.assign(baseApp(), app || {}), Object.assign({ t: 0, mood: 'calm', talking: false }, opts || {}));
  return { ctx, hash: hashCtx(ctx), cols: colors(ctx), ops: ctx._ops };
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

// ---------------------------------------------------------------- hats / catalog
test('v15 office hats: regular pool is modern (10), old hats excluded, bosses avoid crown/tophat', () => {
  assert.deepEqual(A.OFFICE_HATS, ['cap', 'capback', 'beanie', 'visor', 'bandana', 'beret', 'headphones', 'headset', 'glasseshead', 'headband']);
  assert.equal(new Set(A.OFFICE_HATS).size, 10);
  assert.deepEqual(new Set(A.EMPLOYEE_HATS.filter((h) => h !== 'none')), new Set(A.OFFICE_HATS));
  for (const old of ['cowboy', 'strawhat', 'bucket', 'flower']) {
    assert.ok(!A.OFFICE_HATS.includes(old), old + ' not in regular pool');
    assert.ok(A.LEGACY_HATS.includes(old), old + ' kept in legacy catalog');
  }
  const apps = Array.from({ length: 700 }, (_, i) => A.appearanceFor('v15:hats:' + i, 'employee'));
  const seenHats = new Set(apps.map((a) => a.hat).filter(Boolean));
  for (const old of A.LEGACY_HATS) assert.ok(!seenHats.has(old), 'regular employee never gets ' + old);
  for (const h of A.OFFICE_HATS) assert.ok(seenHats.has(h), 'office hat covered: ' + h);
  assert.ok(apps.every((a) => a.hat === null || A.OFFICE_HATS.includes(a.hat)));
  for (let i = 0; i < 80; i++) {
    const boss = A.appearanceFor('v15:boss:' + i, 'boss');
    assert.ok(boss.hat === null || boss.hat === 'glasseshead', 'boss modern hat: ' + boss.hat);
    assert.ok(!['crown', 'tophat', 'cowboy', 'strawhat'].includes(boss.hat));
    const lib = A.appearanceFor('v15:lib:' + i, 'librarian');
    assert.ok(lib.hat === null || ['glasseshead', 'headband'].includes(lib.hat), 'librarian modern hat: ' + lib.hat);
    assert.equal(A.appearanceFor('v15:op:' + i, 'operator').hat, 'headset');
  }
});

test('v15 catalog: new office accessories/patterns and specials exported, no pure-black garments', () => {
  for (const acc of ['lanyard', 'cardigan', 'bomber']) assert.ok(A.ACCESSORY_POOL.includes(acc), acc);
  for (const pat of ['plaid', 'vstripe']) assert.ok(A.SHIRT_PATTERNS.includes(pat), pat);
  assert.deepEqual(A.SPECIALS, ['luchador', 'mago', 'astronauta', 'detective']);
  assert.ok(new Set(A.ACCESSORY_POOL.filter((a) => a !== 'none')).size >= 11);
  assert.ok(new Set(A.SHIRT_PATTERNS).size >= 7);
  for (const [name, list] of Object.entries({ hair: A.HAIR, shirts: A.SHIRTS, pants: A.PANTS, shoes: A.SHOES })) {
    assert.ok(list.every((c) => c.toLowerCase() !== '#000000'), name + ' has #000000');
  }
});

// ---------------------------------------------------------------- specials
test('v15 specials rarity: deterministic ~5.5%, all four archetypes, only employees get random specials', () => {
  const seen = {}; let count = 0;
  const N = 5000;
  for (let i = 0; i < N; i++) {
    const app = A.appearanceFor('v15:special:' + i, 'employee');
    assert.equal(app.special, A.appearanceFor('v15:special:' + i, 'employee').special);
    if (app.special) {
      count += 1;
      assert.ok(A.SPECIALS.includes(app.special));
      seen[app.special] = (seen[app.special] || 0) + 1;
    }
  }
  const rate = count / N;
  assert.ok(rate >= 0.04 && rate <= 0.075, 'special rate ' + rate);
  for (const sp of A.SPECIALS) assert.ok(seen[sp] > 0, 'missing special ' + sp);
  for (const role of ['boss', 'supreme', 'librarian', 'operator', 'scout', 'intern']) {
    for (let i = 0; i < 120; i++) {
      assert.equal(A.appearanceFor('v15:role:' + role + ':' + i, role).special, null, role + ' must not roll special');
    }
  }
  // Deterministic hash does not alter the v13 skin split or legacy fields.
  const skins = Array.from({ length: 400 }, (_, i) => A.appearanceFor('skin:' + i, 'employee'));
  const light = skins.filter((a) => A.SKIN_LIGHT.includes(a.skin)).length;
  assert.ok(light / skins.length >= 0.92);
  assert.ok(skins.every((a) => a.face && A.FACE_SHAPES.includes(a.face)));
});

test('v15 demo snapshot guarantees luchador + mago in main office and all four specials across demo', () => {
  const model = new OfficeModel({ preferredDirectory: 'demo/estudio-pixel', source: 'demo' });
  const demo = new DemoSource(model, { now: () => 1700000000000 });
  demo.tick();
  const snap = model.snapshot();
  const main = snap.offices.find((o) => o.id === 'demo/estudio-pixel');
  const mainSpecials = new Set((main.agents || []).map((a) => a.appearance.special).filter(Boolean));
  assert.ok(mainSpecials.has('luchador') && mainSpecials.has('mago'), [...mainSpecials].join(','));
  const allSpecials = new Set();
  for (const off of snap.offices) for (const a of off.agents || []) if (a.appearance.special) allSpecials.add(a.appearance.special);
  for (const sp of A.SPECIALS) assert.ok(allSpecials.has(sp), 'demo covers ' + sp);
  // names and order remain stable with specials
  const idsA = main.agents.map((a) => a.id); const namesA = main.agents.map((a) => a.firstName);
  demo.tick();
  const main2 = model.snapshot().offices.find((o) => o.id === 'demo/estudio-pixel');
  assert.deepEqual(main2.agents.map((a) => a.id), idsA);
  assert.deepEqual(main2.agents.map((a) => a.firstName), namesA);
  for (const a of main2.agents) if (a.appearance.special) assert.ok(A.SPECIALS.includes(a.appearance.special));
});

test('v15 sprite specials: four distinct extravagant costumes, feature colors, override base outfit', () => {
  const plain = sprite(baseApp());
  const hashes = new Set([plain.hash]);
  const luch = sprite(baseApp({ special: 'luchador' }));
  const mago = sprite(baseApp({ special: 'mago' }));
  const astro = sprite(baseApp({ special: 'astronauta' }));
  const det = sprite(baseApp({ special: 'detective' }));
  for (const r of [luch, mago, astro, det]) { hashes.add(r.hash); assert.ok(r.cols.size >= 12, 'special colors ' + r.cols.size); }
  assert.equal(hashes.size, 5, 'special costumes distinct from each other and plain');
  assert.ok(luch.cols.has('#1b8a94') && luch.cols.has('#b83a4a'), 'luchador mask + cape');
  assert.ok(mago.cols.has('#4b3a8f') && mago.cols.has('#f4f0e6') && mago.cols.has('#3a2d78'), 'mago robe + white beard + pointed hat');
  assert.ok(astro.cols.has('#163a5c') && astro.cols.has('#e7edf4'), 'astronauta visor + suit');
  assert.ok(det.cols.has('#a07b54') && det.cols.has('#6b4d35'), 'detective coat + fedora');
  // costume overrides base hat/shirt/facial hair
  assert.equal(sprite(baseApp({ special: 'mago', hat: 'cowboy', hairStyle: 'bun', shirt: '#c0504d', facialHair: 'full', accessory: 'scarf' })).hash, mago.hash);
  // wizard costume includes white beard even on female; facialHair field remains ignored
  const magoF = sprite(baseApp({ special: 'mago', female: true, facialHair: 'none' }));
  assert.ok(magoF.cols.has('#f4f0e6'), 'female mago costume beard');
  assert.ok(luch.cols.has('#f2c14e'), 'luchador gold trim');
});

test('v15 close-up specials: drawBigFace renders four distinct costumes with iconic colors and freezes with reduced-motion', () => {
  const plain = face({ special: null });
  const variants = ['luchador', 'mago', 'astronauta', 'detective'].map((sp) => ({ sp, r: face({ special: sp }) }));
  const hashes = new Set([plain.hash, ...variants.map((v) => v.r.hash)]);
  assert.equal(hashes.size, 5, 'bigface specials distinct from plain/each other');
  for (const { sp, r } of variants) assert.ok(r.cols.size >= 20, sp + ' colors ' + r.cols.size);
  const by = Object.fromEntries(variants.map((v) => [v.sp, v.r]));
  assert.ok(by.luchador.cols.has('#1b8a94') && by.luchador.cols.has('#f2c14e'));
  assert.ok(by.mago.cols.has('#f4f0e6') && by.mago.cols.has('#3a2d78') && by.mago.cols.has('#4b3a8f'));
  assert.ok(by.astronauta.cols.has('#163a5c') && by.astronauta.cols.has('#e7edf4'));
  assert.ok(by.detective.cols.has('#a07b54') && by.detective.cols.has('#6b4d35'));
  // reduced motion freezes the special face between frames
  SP.setReducedMotion(true);
  const a = face({ special: 'mago' }, { t: 0, mood: 'talk', look: 1 });
  const b = face({ special: 'mago' }, { t: 1100, mood: 'talk', look: 1 });
  SP.setReducedMotion(false);
  assert.equal(a.hash, b.hash);
  // female magician keeps the white costume beard
  assert.ok(face({ special: 'mago', female: true }).cols.has('#f4f0e6'));
});

// ---------------------------------------------------------------- hats / items / faces
test('v15 new office hats draw distinctly in sprite and drawBigFace', () => {
  const plainS = sprite(baseApp({ hat: null })).hash;
  const plainB = face({ hat: null }).hash;
  const sHashes = new Set([plainS]); const bHashes = new Set([plainB]);
  for (const hat of ['capback', 'glasseshead', 'headband']) {
    const s = sprite(baseApp({ hat, capColor: '#3d7d4f', hatColor: '#3d7d4f' }));
    const b = face({ hat, capColor: '#3d7d4f', hatColor: '#3d7d4f' });
    assert.ok(s.cols.size >= 14, hat + ' sprite colors');
    assert.ok(b.cols.size >= 24, hat + ' bigface colors');
    sHashes.add(s.hash); bHashes.add(b.hash);
  }
  assert.equal(sHashes.size, 4);
  assert.equal(bHashes.size, 4);
  // every catalog office hat still renders differently in bigface
  const all = new Set([plainB]); for (const hat of A.OFFICE_HATS) all.add(face({ hat, capColor: '#3d7d4f', hatColor: '#3d7d4f' }).hash);
  assert.equal(all.size, 1 + A.OFFICE_HATS.length);
});

test('v15 new accessories render distinctly in sprite and drawBigFace', () => {
  const plainS = sprite(baseApp({ accessory: 'none' })).hash;
  const plainB = face({ accessory: 'none' }).hash;
  const sHashes = new Set([plainS]); const bHashes = new Set([plainB]);
  for (const acc of ['lanyard', 'cardigan', 'bomber']) {
    const s = sprite(baseApp({ accessory: acc, accessoryColor: '#c0504d' }));
    const b = face({ accessory: acc, accessoryColor: '#c0504d' });
    assert.notEqual(s.hash, plainS, acc + ' sprite distinct');
    assert.notEqual(b.hash, plainB, acc + ' bigface distinct');
    assert.ok(b.cols.size >= 24, acc + ' bigface colors');
    sHashes.add(s.hash); bHashes.add(b.hash);
  }
  assert.equal(sHashes.size, 4); assert.equal(bHashes.size, 4);
  const lan = face({ accessory: 'lanyard', accessoryColor: '#2f8f8a' });
  assert.ok(lan.cols.has('#fff7e6'), 'lanyard credential white');
  const car = face({ accessory: 'cardigan', accessoryColor: '#7a5ca8' });
  assert.ok(car.cols.has('#7a5ca8'), 'cardigan color');
  const bom = face({ accessory: 'bomber', accessoryColor: '#d08a2e' });
  assert.ok(bom.cols.has('#d08a2e'), 'bomber color');
});

test('v15 new shirt patterns plaid/vstripe render distinctly in sprite and drawBigFace', () => {
  const plainS = sprite(baseApp({ shirtPattern: 'plain' })).hash;
  const plainB = face({ shirtPattern: 'plain' }).hash;
  const plaidS = sprite(baseApp({ shirtPattern: 'plaid' })).hash;
  const vS = sprite(baseApp({ shirtPattern: 'vstripe' })).hash;
  const plaidB = face({ shirtPattern: 'plaid' }).hash;
  const vB = face({ shirtPattern: 'vstripe' }).hash;
  assert.equal(new Set([plainS, plaidS, vS]).size, 3);
  assert.equal(new Set([plainB, plaidB, vB]).size, 3);
  for (const pat of A.SHIRT_PATTERNS) assert.ok(face({ shirtPattern: pat }).cols.size >= 20, pat);
});

test('v15 faces: freckles are deterministic by seed and v14 gender/face distinctions remain', () => {
  const frS = SP.shade('#eab88f', -0.25);
  const freckled = sprite(baseApp({ seed: 4, face: 'oval' }));
  const plain = sprite(baseApp({ seed: 5, face: 'oval' }));
  assert.ok(freckled.cols.has(frS), 'sprite freckles color for seed%4==0');
  assert.ok(!plain.cols.has(frS), 'no freckles for seed%4!=0');
  const frB = SP.shade('#eab88f', -0.24);
  const fBig = face({ seed: 4 });
  const pBig = face({ seed: 5 });
  const countFr = (r) => r.ops.filter((op) => String(op[4]) === frB).length;
  assert.ok(countFr(fBig) > countFr(pBig), 'bigface freckles add pixels: ' + countFr(fBig) + ' vs ' + countFr(pBig));
  assert.notEqual(fBig.hash, pBig.hash, 'bigface freckles change output');
  assert.equal(sprite(baseApp({ seed: 4 })).hash, sprite(baseApp({ seed: 4 })).hash);
  // v14: female vs male faces still distinct in both surfaces; 6 face shapes
  assert.notEqual(sprite(baseApp({ female: true, face: 'soft' })).hash, sprite(baseApp({ female: false, face: 'square' })).hash);
  assert.notEqual(face({ female: true, face: 'soft' }).hash, face({ female: false, face: 'square' }).hash);
  assert.equal(new Set(A.FACE_SHAPES.map((f) => sprite(baseApp({ female: true, face: f })).hash)).size, 6);
});

// ---------------------------------------------------------------- customize / live
test('v15 customize: sanitize/merge/store accept special and new items, reject invalid values', () => {
  assert.deepEqual(CUST.SPECIALS, ['luchador', 'mago', 'astronauta', 'detective']);
  for (const hat of ['capback', 'glasseshead', 'headband', ...A.LEGACY_HATS]) {
    assert.equal(CUST.sanitizeOverride({ hat }).hat, hat, 'hat accepted ' + hat);
  }
  for (const acc of ['lanyard', 'cardigan', 'bomber']) assert.equal(CUST.sanitizeOverride({ accessory: acc }).accessory, acc);
  for (const pat of ['plaid', 'vstripe']) assert.equal(CUST.sanitizeOverride({ shirtPattern: pat }).shirtPattern, pat);
  assert.equal(CUST.sanitizeOverride({ special: 'mago' }).special, 'mago');
  assert.equal(CUST.sanitizeOverride({ special: 'pirata' }).special, undefined);
  assert.deepEqual(CUST.sanitizeOverride({ special: 'pirata' }), {});
  assert.equal(CUST.sanitizeOverride({ special: 'none' }).special, null);
  assert.equal(CUST.sanitizeOverride({ special: null }).special, null);
  for (const sp of CUST.SPECIALS) assert.equal(CUST.optionLabel('special', sp).length > 2, true);
  const base = baseApp({ special: null });
  const merged = CUST.mergeAppearance(base, { special: 'luchador', hat: 'capback' });
  assert.equal(merged.special, 'luchador'); assert.equal(merged.hat, 'capback');
  assert.equal(base.special, null, 'base not mutated');
  const cleared = CUST.mergeAppearance(base, { special: null });
  assert.equal(cleared.special, null);
  const storage = memoryStorage();
  const store = CUST.loadStore(storage);
  CUST.setOverride(store, 'of-x', 'agent', 'a1', { special: 'astronauta', accessory: 'lanyard', shirtPattern: 'plaid', hat: 'glasseshead' });
  CUST.saveStore(storage, store);
  const reloaded = CUST.loadStore(storage);
  const ov = CUST.getOverride(reloaded, 'of-x', 'agent', 'a1');
  assert.deepEqual(ov, { special: 'astronauta', accessory: 'lanyard', shirtPattern: 'plaid', hat: 'glasseshead' });
});

test('v15 customize: special override applies by office+character and reset restores base', () => {
  const office = {
    id: 'demo/estudio-pixel',
    bosses: [{ id: 'boss-1', firstName: 'Elena', appearance: baseApp({ role: 'boss', special: null }) }],
    agents: [
      { id: 'a-build', firstName: 'Rex', name: 'build', cargo: 'Builder', model: 'm', role: 'agent', appearance: baseApp({ special: null }) },
      { id: 'a-rest', firstName: 'Nico', name: 'explore', cargo: 'Explorer', model: 'm', role: 'agent', appearance: baseApp({ special: null }) }
    ],
    staff: { librarian: baseApp({ role: 'librarian', special: null }) }
  };
  const baseFor = (officeId, kind, id) => {
    if (kind === 'agent' && id === 'a-build') return baseApp({ special: null });
    if (kind === 'agent' && id === 'a-rest') return baseApp({ special: null, face: 'long' });
    if (kind === 'boss') return baseApp({ role: 'boss', special: null });
    return null;
  };
  const store = CUST.emptyStore();
  CUST.setOverride(store, office.id, 'agent', 'a-build', { special: 'mago' });
  CUST.applyToOffice(office, store, baseFor);
  assert.equal(office.agents[0].appearance.special, 'mago');
  assert.equal(office.agents[1].appearance.special, null);
  const list = CUST.listCharacters(office);
  assert.equal(list[0].id, 'a-build'); assert.equal(list[0].builder, true);
  CUST.clearOverride(store, office.id, 'agent', 'a-build');
  CUST.applyToOffice(office, store, baseFor);
  assert.equal(office.agents[0].appearance.special, null, 'reset clears special');
  assert.equal(office.agents[0].appearance.face, 'oval');
});

test('v15 live apply: special override keeps renderer desk/order/z-order and updates actor appearance', () => {
  const office = {
    id: 'of-special',
    bosses: [{ id: 'b1', name: 'm', firstName: 'Elena', appearance: baseApp({ role: 'boss', special: null }) }],
    agents: [
      { id: 'a1', firstName: 'Rex', name: 'build', cargo: 'Builder', model: 'm', role: 'agent', bossID: 'b1', appearance: baseApp({ special: null }) },
      { id: 'a2', firstName: 'Nico', name: 'explore', cargo: 'Explorer', model: 'm', role: 'agent', bossID: 'b1', appearance: baseApp({ special: null }) }
    ]
  };
  const baseOffice = JSON.parse(JSON.stringify(office));
  const r1 = new OR({ getContext: () => makeCtx() }); r1.reducedMotion = false; r1.setTheme('day'); r1.setOffice(baseOffice); r1._syncActors(r1.office, r1.layout);
  const before = new Map([...r1.actors.values()].map((a) => [a.key, { x: a.desk.seat.x, y: a.desk.seat.y, order: a.order, z: a.z }]));
  const baseFor = (officeId, kind, id) => {
    if (kind === 'agent') { const ag = baseOffice.agents.find((x) => x.id === id); return ag ? ag.appearance : null; }
    if (kind === 'boss') return baseOffice.bosses[0].appearance;
    return null;
  };
  const store = CUST.emptyStore();
  CUST.setOverride(store, office.id, 'agent', 'a1', { special: 'luchador' });
  CUST.applyToOffice(office, store, baseFor);
  const r2 = new OR({ getContext: () => makeCtx() }); r2.reducedMotion = false; r2.setTheme('day'); r2.setOffice(office); r2._syncActors(r2.office, r2.layout);
  assert.equal(r2.actors.size, r1.actors.size);
  for (const [key, pos] of before) {
    const a = r2.actors.get(key);
    assert.ok(a, 'actor kept ' + key);
    assert.deepEqual({ x: a.desk.seat.x, y: a.desk.seat.y, order: a.order, z: a.z }, pos, 'slot stable ' + key);
  }
  assert.equal(r2.actors.get('agent:a1').appearance.special, 'luchador');
});

test('v15 UI statics: customSpecial control, cache key includes special, customize loads before app, no inline styles', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'styles.css'), 'utf8');
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
  assert.ok(html.includes('id="customSpecial"') && html.includes('for="customSpecial"'));
  assert.match(html, /<select id="customSpecial"><\/select>/);
  assert.ok(html.indexOf('/js/customize.js') > 0 && html.indexOf('/js/customize.js') < html.indexOf('/js/app.js'));
  assert.ok(appSrc.includes("customSpecial") && appSrc.includes('app.special') && appSrc.includes('CUSTOM_COSTUME_IDS'));
  const modalStart = html.indexOf('id="welcomeModal"');
  const modal = html.slice(modalStart, html.indexOf('</body>'));
  assert.equal(modal.includes(' style="'), false);
  assert.equal(/id="welcomeModal"[^>]*style=/.test(modal), false);
  assert.match(css, /\.custom-field select:disabled\s*\{/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

test('v15 model role special no facial hair regression and demo reset determinism', () => {
  const model = new OfficeModel({ preferredDirectory: 'demo/estudio-pixel', source: 'demo' });
  const demo = new DemoSource(model, { now: () => 1700000000000 });
  demo.tick();
  const off = model.snapshot().offices[0];
  for (const a of off.agents) {
    assert.ok(a.appearance.face && A.FACE_SHAPES.includes(a.appearance.face));
    if (a.appearance.female) assert.equal(a.appearance.facialHair, 'none');
    if (a.appearance.special) assert.ok(A.SPECIALS.includes(a.appearance.special));
  }
  const before = JSON.stringify(off.agents.map((a) => [a.id, a.firstName, a.appearance.special]));
  const model2 = new OfficeModel({ preferredDirectory: 'demo/estudio-pixel', source: 'demo' });
  const demo2 = new DemoSource(model2, { now: () => 1700000000000 });
  demo2.tick();
  const after = JSON.stringify(model2.snapshot().offices[0].agents.map((a) => [a.id, a.firstName, a.appearance.special]));
  assert.equal(after, before, 'demo snapshot keeps deterministic specials/names');
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const drawnText = [];
global.PixelFont = {
  measure: (s, scale = 1) => String(s).length * (5 * scale + scale),
  truncate: (s, n) => String(s).slice(0, n),
  wrap: (s, n) => {
    const str = String(s); const out = [];
    for (let i = 0; i < str.length && out.length < (n || 4); i += 18) out.push(str.slice(i, i + 18));
    return out.length ? out : [''];
  },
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
const OL = global.OfficeLayout;
const A = require(path.join(__dirname, '..', 'lib', 'appearance.js'));

function makeCtx() {
  const ops = []; const colors = new Map();
  const stack = [];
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
function hashPixels(ctx) {
  let h = 2166136261 >>> 0;
  for (const op of ctx._ops) {
    const v = op.join(',');
    for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  }
  return h;
}
function bbox(ctx) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const [x, y, w, h] of ctx._ops) {
    if (x < x0) x0 = x; if (x + w - 1 > x1) x1 = x + w - 1;
    if (y < y0) y0 = y; if (y + h - 1 > y1) y1 = y + h - 1;
  }
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
const THEME = SP.THEMES.day;

// ---------------------------------------------------------------- carts
test('v12 carts: single scale/sprite signature for every cart (no small variant)', () => {
  assert.equal(SP.CART_SCALE, 0.8);
  const hashes = [];
  const boxes = [];
  for (const opts of [{ t: 0 }, { t: 0, small: true }, { t: 400, small: false }]) {
    const ctx = makeCtx();
    SP.drawPaperCart(ctx, 160, 120, THEME, 3, opts);
    hashes.push(hashPixels(ctx));
    boxes.push(bbox(ctx));
  }
  assert.equal(hashes[0], hashes[1], 'small option must not change cart visual');
  assert.deepEqual(boxes[0], boxes[1], 'small option must not change cart dimensions');
  assert.ok(boxes[0].w <= 46 && boxes[0].h <= 70, 'cart stays inside 46x70 hitbox: ' + JSON.stringify(boxes[0]));
});
test('v12 carts: flip mirrors the sprite and keeps dimensions', () => {
  const a = makeCtx(); const b = makeCtx();
  SP.drawPaperCart(a, 160, 120, THEME, 2, { t: 0, flip: false });
  SP.drawPaperCart(b, 160, 120, THEME, 2, { t: 0, flip: true });
  assert.notEqual(hashPixels(a), hashPixels(b));
  const ba = bbox(a); const bb = bbox(b);
  assert.ok(Math.abs(ba.w - bb.w) <= 1, 'flip width ' + ba.w + ' vs ' + bb.w);
  assert.equal(ba.h, bb.h);
});
test('v12 carts: no CARRITO badge anywhere in renderer sources', () => {
  for (const file of ['office.js', 'sprites.js', 'closeup.js', 'models.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', file), 'utf8');
    assert.ok(!/['"`]CARRITO['"`]/.test(src), file + ' must not draw a CARRITO badge');
  }
});

// ---------------------------------------------------------------- appearance
test('v12 appearance catalog meets minimum variety', () => {
  const hats = new Set(A.EMPLOYEE_HATS.filter((h) => h !== 'none'));
  const facial = new Set(A.FACIAL_POOL.filter((f) => f !== 'none'));
  const accessories = new Set(A.ACCESSORY_POOL.filter((a) => a !== 'none'));
  assert.ok(new Set(A.HAIR_STYLES).size >= 16, 'hair styles');
  assert.ok(hats.size >= 10, 'hats');
  assert.ok(new Set(A.GLASSES_STYLES).size >= 6, 'glasses');
  assert.ok(facial.size >= 6, 'facial hair');
  assert.ok(new Set(A.SHIRTS).size >= 12, 'shirts');
  assert.ok(new Set(A.HAIR).size >= 8, 'hair colors');
  assert.ok(accessories.size >= 6, 'accessories');
  assert.ok(new Set(A.SHIRT_PATTERNS.filter((p) => p !== 'plain')).size >= 4, 'patterns');
});
test('v12 appearance distribution: >500 seeds cover every variant, <=35%, >=90% unique', () => {
  const apps = Array.from({ length: 500 }, (_, i) => A.appearanceFor('v12:session-' + i, 'employee'));
  const sig = apps.slice(0, 300).map((a) => JSON.stringify([a.skin, a.hairColor, a.hairStyle, a.hat, a.capColor, a.shirt, a.pants, a.shoes, a.glasses, a.glassesStyle, a.suit, a.tie, a.facialHair, a.accessory, a.accessoryColor, a.shirtPattern, a.eyeColor, a.seed]));
  assert.ok(new Set(sig).size / sig.length >= 0.9, 'unique signatures: ' + new Set(sig).size);
  const cats = {
    hairStyle: apps.map((a) => a.hairStyle),
    hat: apps.map((a) => a.hat || 'none'),
    glassesStyle: apps.map((a) => a.glassesStyle),
    facialHair: apps.map((a) => a.facialHair),
    accessory: apps.map((a) => a.accessory),
    shirt: apps.map((a) => a.shirt),
    hairColor: apps.map((a) => a.hairColor)
  };
  const expected = {
    hairStyle: new Set(A.HAIR_STYLES),
    hat: new Set([...A.EMPLOYEE_HATS, 'none']),
    glassesStyle: new Set(A.GLASSES_STYLES),
    facialHair: new Set(A.FACIAL_POOL),
    accessory: new Set(A.ACCESSORY_POOL),
    shirt: new Set(A.SHIRTS),
    hairColor: new Set(A.HAIR)
  };
  for (const key of Object.keys(cats)) {
    const counts = new Map();
    for (const v of cats[key]) counts.set(v, (counts.get(v) || 0) + 1);
    for (const v of expected[key]) assert.ok(counts.has(v), key + ' missing variant ' + v);
    const maxShare = Math.max(...counts.values()) / apps.length;
    assert.ok(maxShare <= 0.35, key + ' max share ' + maxShare.toFixed(3));
  }
  assert.deepEqual(A.appearanceFor('v12:session-42', 'employee'), A.appearanceFor('v12:session-42', 'employee'));
});
test('v12 appearance coherence: no tall hair under hats and no facial hair on females', () => {
  const tall = new Set(['bun', 'spiky', 'ponytail', 'braids', 'afro', 'mohawk', 'topknot']);
  for (let i = 0; i < 500; i++) {
    const app = A.appearanceFor('v12:coherence-' + i, 'employee');
    if (app.hat) assert.ok(!tall.has(app.hairStyle), 'hat ' + app.hat + ' with tall hair ' + app.hairStyle);
  }
  const base = { skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#3f7cac', glasses: false, suit: false, female: true, eyeColor: '#2b1d14', seed: 3, role: 'employee' };
  const a = makeCtx(); const b = makeCtx();
  SP.drawCharacter(a, 80, 70, Object.assign({}, base, { facialHair: 'full', hairColor: '#3b2416', accessory: 'none' }), { t: 0, reducedMotion: true });
  SP.drawCharacter(b, 80, 70, Object.assign({}, base, { facialHair: 'none', hairColor: '#3b2416', accessory: 'none' }), { t: 0, reducedMotion: true });
  assert.equal(hashPixels(a), hashPixels(b), 'female sprite must ignore facial hair');
});

// ---------------------------------------------------------------- sprites/portraits
test('v12 drawCharacter: every hat, glasses style, facial hair and accessory renders distinctly', () => {
  const base = A.appearanceFor('v12:draw', 'employee');
  const safe = Object.assign({}, base, { female: false, suit: false, accessory: 'none', accessoryColor: '#c0504d', facialHair: 'none', shirtPattern: 'plain', glasses: false });
  const draw = (ov) => {
    const ctx = makeCtx();
    SP.drawCharacter(ctx, 80, 70, Object.assign({}, safe, ov), { t: 0, reducedMotion: true, seed: 1 });
    return { hash: hashPixels(ctx), colors: ctx._colors.size };
  };
  const hatHashes = new Set([draw({ hat: null }).hash]);
  for (const hat of new Set([...A.EMPLOYEE_HATS.filter((h) => h !== 'none'), 'crown', 'tophat', 'headset'])) {
    const r = draw({ hat, hatColor: '#3d7d4f', capColor: '#3d7d4f' });
    assert.ok(r.colors >= 14, hat + ' colors ' + r.colors);
    hatHashes.add(r.hash);
  }
  assert.ok(hatHashes.size >= 12, 'distinct hat renders: ' + hatHashes.size);
  const glassesHashes = new Set([draw({ glasses: false }).hash]);
  for (const glassesStyle of A.GLASSES_STYLES) glassesHashes.add(draw({ glasses: true, glassesStyle }).hash);
  assert.equal(glassesHashes.size, A.GLASSES_STYLES.length + 1, 'each glasses style renders differently');
  const facialHashes = new Set([draw({ facialHair: 'none' }).hash]);
  for (const facialHair of A.FACIAL_POOL) if (facialHair !== 'none') facialHashes.add(draw({ facialHair }).hash);
  assert.equal(facialHashes.size, new Set(A.FACIAL_POOL).size, 'each facial hair style renders differently');
  const accHashes = new Set([draw({ accessory: 'none' }).hash]);
  for (const accessory of A.ACCESSORY_POOL) if (accessory !== 'none') accHashes.add(draw({ accessory }).hash);
  assert.equal(accHashes.size, new Set(A.ACCESSORY_POOL).size, 'each accessory renders differently');
  const patHashes = new Set();
  for (const shirtPattern of A.SHIRT_PATTERNS) patHashes.add(draw({ shirtPattern }).hash);
  assert.equal(patHashes.size, new Set(A.SHIRT_PATTERNS).size, 'each shirt pattern renders differently');
});
test('v12 drawBigFace reflects full appearance (hats, glasses, facial hair, accessory)', () => {
  const base = A.appearanceFor('v12:face', 'employee');
  const draw = (ov) => {
    const ctx = makeCtx();
    CU.drawBigFace(ctx, 120, 150, Object.assign({}, base, { female: false }, ov), { t: 0, mood: 'calm', talking: false });
    return { hash: hashPixels(ctx), colors: new Set(ctx._colors.keys()) };
  };
  const plain = draw({ hat: null, glasses: false, facialHair: 'none', accessory: 'none' });
  for (const ov of [
    { hat: 'beanie' }, { hat: 'cowboy' }, { hat: 'strawhat' }, { hat: 'headphones' }, { hat: 'flower' }, { hat: 'beret' },
    { glasses: true, glassesStyle: 'shades' }, { glasses: true, glassesStyle: 'cateye' }, { glasses: true, glassesStyle: 'halfmoon' },
    { facialHair: 'full' }, { facialHair: 'walrus' }, { facialHair: 'goatee' }, { facialHair: 'stubble' },
    { accessory: 'scarf' }, { accessory: 'hoodie' }, { accessory: 'apron' }, { accessory: 'bowtie' }, { accessory: 'suspenders' }, { shirtPattern: 'stripe' }
  ]) {
    const r = draw(ov);
    assert.ok(r.colors.size >= 26, JSON.stringify(ov) + ' colors ' + r.colors.size);
    assert.notEqual(r.hash, plain.hash, 'big face should reflect ' + JSON.stringify(ov));
  }
});

// ---------------------------------------------------------------- layout capacity
function syntheticOffice(n, perBoss) {
  const bosses = Array.from({ length: n }, (_, i) => ({
    id: 'boss-' + i, name: 'Jefe ' + i, model: 'model-' + i, provider: 'prov', firstName: 'Jefe' + i, cargo: 'Jefe',
    appearance: A.appearanceFor('boss:v12-' + i, 'boss'), tokens: 0, cost: 0, activeAgents: 0, totalAgents: perBoss
  }));
  const agents = [];
  for (const b of bosses) {
    for (let j = 0; j < perBoss; j++) {
      agents.push({
        id: b.id + '-a' + j, bossID: b.id, name: 'Agente ' + j, firstName: 'Agente', cargo: 'Dev',
        model: 'model', provider: 'prov', tokens: 0, sessionID: 'ses' + j, status: 'idle', action: null,
        appearance: A.appearanceFor('agent:v12-' + b.id + '-' + j, 'employee')
      });
    }
  }
  return { bosses, agents };
}
test('v12 layout: visible desk capacity grows >=25% and positions stay unique/in bounds', () => {
  const expected = { 1: 16, 2: 12, 3: 8, 4: 8 }; // v11: 12, 9, 6, 4 per boss
  const v11 = { 1: 12, 2: 9, 3: 6, 4: 4 };
  for (const modelKey of ['clasica', 'moderna', 'loft']) {
    for (const n of [1, 2, 3, 4]) {
      const model = OM.getModel(modelKey);
      const layout = OL.computeLayout(syntheticOffice(n, 24), model);
      assert.equal(layout.pods.length, n);
      let grew = 0;
      for (const pod of layout.pods) {
        assert.equal(pod.maxSlots, expected[n], modelKey + ' n=' + n + ' slots');
        if (pod.maxSlots >= v11[n] * 1.25) grew += 1;
        assert.equal(pod.hidden, 24 - pod.maxSlots);
        const seen = new Set();
        for (const p of pod.agents) {
          const key = p.x + ',' + p.y;
          assert.ok(!seen.has(key), 'unique position ' + key);
          seen.add(key);
          assert.ok(p.x >= model.work.x0 && p.x <= model.work.x1, 'x in work area');
          assert.ok(p.y >= model.work.y0 && p.y <= model.work.y1, 'y in work area');
          assert.ok(p.laneY <= 620, 'lane <= 620: ' + p.laneY);
        }
        for (let i = 0; i < pod.agents.length; i++) {
          for (let j = i + 1; j < pod.agents.length; j++) {
            const a = pod.agents[i]; const b = pod.agents[j];
            if (a.row === b.row) assert.ok(Math.abs(a.x - b.x) >= 72, 'hitbox x gap ' + Math.abs(a.x - b.x));
            else assert.ok(Math.abs(a.y - b.y) >= 95, 'row gap ' + Math.abs(a.y - b.y));
          }
        }
      }
      assert.equal(grew, n, modelKey + ' n=' + n + ' every pod grew >=25%');
      assert.equal(layout.hiddenAgents, n * (24 - expected[n]));
    }
  }
});

// ---------------------------------------------------------------- novelties / pet
test('v12 office novelties: pet per model + new props draw non-empty and deterministic', () => {
  const pets = [];
  for (const mk of ['clasica', 'moderna', 'loft']) {
    const model = OM.getModel(mk);
    const zd = OM.buildZoneData(model);
    assert.ok(zd.pet && zd.pet.kind && zd.pet.zone, mk + ' pet');
    assert.ok(model.zones[zd.pet.zone], mk + ' pet zone exists');
    assert.ok(zd.pet.x >= model.zones[zd.pet.zone].x && zd.pet.x <= model.zones[zd.pet.zone].x + model.zones[zd.pet.zone].w);
    assert.ok(zd.pet.y >= model.zones[zd.pet.zone].y && zd.pet.y <= model.zones[zd.pet.zone].y + model.zones[zd.pet.zone].h);
    pets.push(zd.pet.kind + ':' + zd.pet.zone + ':' + zd.pet.fur);
    const ctx = makeCtx();
    OM.drawZones(ctx, model, zd, THEME, 'day', 0);
    const h1 = hashPixels(ctx);
    const ctx2 = makeCtx();
    OM.drawZones(ctx2, model, zd, THEME, 'day', 0);
    assert.equal(h1, hashPixels(ctx2), mk + ' static zones deterministic');
    assert.ok(new Set(ctx._colors.keys()).size >= 180, mk + ' zone palette ' + new Set(ctx._colors.keys()).size);
  }
  assert.ok(new Set(pets).size >= 3, 'distinct pets: ' + pets.join('|'));
  // individual props render pixels and respect reduced motion
  for (const fn of ['drawCoatRack', 'drawMopBucket', 'drawExtinguisher', 'drawPendantLamp', 'drawPennantBanner', 'drawPetCorner']) {
    assert.equal(typeof SP[fn], 'function', fn);
    const ctx = makeCtx();
    if (fn === 'drawExtinguisher') SP[fn](ctx, 40, 20, THEME);
    else SP[fn](ctx, 60, 80, THEME, {});
    assert.ok(ctx._ops.length > 8, fn + ' drew rects: ' + ctx._ops.length);
  }
  const a = makeCtx(); const b = makeCtx(); const c = makeCtx();
  const pet = { kind: 'cat', fur: '#d9924e', furHi: '#f0b36a', furSh: '#a45f2e', patch: '#f7ead2', phase: 1 };
  SP.drawPet(a, 60, 70, Object.assign({}, pet, { t: 100, reducedMotion: true }));
  SP.drawPet(b, 60, 70, Object.assign({}, pet, { t: 900, reducedMotion: true }));
  SP.drawPet(c, 60, 70, Object.assign({}, pet, { t: 6600, reducedMotion: false }));
  assert.equal(hashPixels(a), hashPixels(b), 'pet frozen under reduced motion');
  assert.notEqual(hashPixels(a), hashPixels(c), 'pet idles with motion enabled');
});

// ---------------------------------------------------------------- closeups
function makeInfo(over) {
  const app = A.appearanceFor('v12:closeup', 'employee');
  return Object.assign({
    kind: 'agent', name: 'Agente Prueba', roleLabel: 'Dev', sub: 'model · tokens',
    appearance: app, action: null, prompt: 'Orden de prueba', partner: null,
    runtime: { mode: 'atSpot', activity: 'coffee', spot: { zone: 'kitchen', pose: 'stand' } }
  }, over);
}
function renderScene(info, t, theme, model) {
  drawnText.length = 0;
  const ctx = makeCtx();
  CU.render({ getContext: () => ctx }, info, theme || 'day', model || 'clasica', t || 0);
  return { ctx, texts: drawnText.slice(), hash: hashPixels(ctx), colors: new Set(ctx._colors.keys()).size };
}

test('v12 closeups: every activity and action scene renders rich pixels with its title', () => {
  const acts = [
    ['coffee', 'kitchen', 'CAFE'], ['eat', 'kitchen', 'COMIDA'], ['read', 'lounge', 'LEYENDO'], ['nap', 'lounge', 'SIESTA'],
    ['phone', 'lounge', 'LLAMADA'], ['water', 'lounge', 'REGANDO'], ['wash', 'bathroom', 'LAVADO'], ['game', 'games', 'JUEGO'],
    ['meet', 'meeting', 'REUNION'], ['gaze', 'lounge', 'MIRANDO'], ['stretch', 'lounge', 'ESTIRANDO'], ['chat', 'lounge', 'CHARLA']
  ];
  for (const [activity, zone, title] of acts) {
    const partner = (activity === 'chat' || activity === 'meet')
      ? { firstName: 'Colega', cargo: 'QA', seed: 2, appearance: A.appearanceFor('v12:partner', 'employee') } : null;
    const info = makeInfo({ runtime: { mode: 'atSpot', activity, spot: { zone, pose: 'stand' } }, partner });
    const r = renderScene(info, 500);
    assert.ok(r.texts.includes(title), activity + ' title, got: ' + r.texts.slice(0, 8).join('|'));
    assert.ok(r.colors >= 24, activity + ' colors ' + r.colors);
  }
  const actions = [
    ['write', 'ESCRIBIENDO DOC'], ['read', 'LECTURA'], ['shell', 'TERMINAL'], ['plan', 'PLANIFICANDO'],
    ['research', 'INVESTIGANDO'], ['browse', 'NAVEGANDO'], ['skill', 'SKILL'], ['delegate', 'DELEGANDO'],
    ['think', 'PENSANDO'], ['speak', 'RESPUESTA'], ['work', 'TRABAJANDO'], ['error', 'ERROR'], ['compact', 'COMPACTANDO'], ['review', 'REVISION']
  ];
  const hashes = new Set();
  for (const [kind, title] of actions) {
    const info = makeInfo({ action: { kind, status: 'running', line: 'x', skill: 'pixel-art', target: 'DOC' }, runtime: { mode: 'desk' } });
    const r = renderScene(info, 700);
    assert.ok(r.texts.includes(title), kind + ' title, got: ' + r.texts.slice(0, 6).join('|'));
    assert.ok(r.colors >= 24, kind + ' colors ' + r.colors);
    hashes.add(r.hash);
  }
  assert.ok(hashes.size >= actions.length - 1, 'distinct action scenes: ' + hashes.size);
});
test('v12 closeups: corridor, archive, library, supreme and operator keep their contracts', () => {
  const walk = makeInfo({ kind: 'agent', runtime: { walking: true, mode: 'toSpot', activity: 'coffee', task: null } });
  const rw = renderScene(walk, 400);
  assert.ok(rw.texts.includes('CAMINANDO'));
  assert.ok(rw.colors >= 28, 'corridor colors ' + rw.colors);
  for (const phase of ['go', 'file', 'back']) {
    const ra = renderScene(makeInfo({ runtime: { mode: 'atSpot', task: { type: 'archive', phase, target: 'EXPEDIENTE', label: 'GUARDAR' } } }), 300);
    assert.ok(ra.texts.includes(phase === 'file' ? 'ARCHIVANDO' : 'GUARDAR DOC'), 'archive ' + phase);
  }
  for (const phase of ['handoff', 'read']) {
    const rl = renderScene(makeInfo({ runtime: { mode: 'library', task: { type: 'library', phase, skill: 'pixel-art', target: 'SKILL' } } }), 300);
    assert.ok(rl.texts.includes('EN LA BIBLIOTECA'), 'library ' + phase);
    assert.ok(rl.texts.some((tx) => tx.includes('PIXEL-ART') || tx.includes('SKILL')), 'library badge');
  }
  const rs = renderScene({ kind: 'supreme', name: 'Jefe', appearance: null, action: null, prompt: 'Revisa el tablero', runtime: {}, partner: null }, 200);
  assert.ok(rs.texts.includes('LLAMADA DEL JEFE'));
  assert.ok(rs.texts.includes('SIN AVATAR'));
  const ro = renderScene(makeInfo({ appearance: { role: 'operator', accent: '#3fa7d6' }, action: { kind: 'work', status: 'running', line: 'tick' }, runtime: { mode: 'desk' } }), 200);
  assert.ok(ro.colors >= 24);
});
test('v12 closeups: reduced motion freezes scene frames and no CARRITO text appears', () => {
  const info = makeInfo({ runtime: { mode: 'atSpot', activity: 'game', spot: { zone: 'games', pose: 'stand' } } });
  SP.setReducedMotion(false);
  const n1 = renderScene(info, 0); const n2 = renderScene(info, 1234);
  assert.notEqual(n1.hash, n2.hash, 'scene animates without reduced motion');
  SP.setReducedMotion(true);
  const r1 = renderScene(info, 0); const r2 = renderScene(info, 1234);
  assert.equal(r1.hash, r2.hash, 'scene frozen with reduced motion');
  assert.ok(!r1.texts.some((tx) => /CARRITO/.test(tx)));
  SP.setReducedMotion(false);
});

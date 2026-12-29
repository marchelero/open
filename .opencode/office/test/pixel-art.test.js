'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

// Minimal deterministic PixelFont stub: art helpers tested here don't paint text,
// but sprites.js/models.js/closeup.js read the global at load.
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
const SP = global.PixelSprites;
const CU = global.OfficeCloseup;

function hexRgb(hex) {
  const h = String(hex).replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbStr(s) {
  const m = String(s).match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return m ? { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) } : hexRgb(s);
}
function lumaOf(c) { const x = rgbStr(c); return 0.2126 * x.r + 0.7152 * x.g + 0.0722 * x.b; }

function makeCtx() {
  const pixels = new Map();
  const colors = new Map();
  return {
    fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1,
    imageSmoothingEnabled: true, _pixels: pixels, _colors: colors,
    fillRect(x, y, w, h) {
      const ix = Math.round(x); const iy = Math.round(y);
      const iw = Math.round(w); const ih = Math.round(h);
      const col = String(this.fillStyle);
      colors.set(col, (colors.get(col) || 0) + 1);
      for (let yy = iy; yy < iy + ih; yy++) for (let xx = ix; xx < ix + iw; xx++) pixels.set(xx + ',' + yy, col);
    },
    clearRect() { pixels.clear(); colors.clear(); },
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, rect() {}, clip() {},
    closePath() {}, arc() {}, moveTo() {}, lineTo() {}, fill() {}, stroke() {}, setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; }
  };
}
function hashPixels(ctx) {
  const keys = [...ctx._pixels.keys()].sort();
  let h = 2166136261 >>> 0;
  for (const k of keys) {
    const v = k + '=' + ctx._pixels.get(k);
    for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  }
  return h;
}

const APP = {
  skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, capColor: '#b33a3a',
  shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#e67e4a', glasses: false,
  suit: false, female: false, eyeColor: '#2b1d14', seed: 3, role: 'employee'
};

test('v11 shade: hue-shift hacia frío en sombras y cálido en luces', () => {
  const base = '#808080';
  const b = hexRgb(base);
  const dark = rgbStr(SP.shade(base, -0.3));
  const light = rgbStr(SP.shade(base, 0.3));
  assert.ok(lumaOf(SP.shade(base, -0.3)) < lumaOf(base), 'shadow darker');
  assert.ok(lumaOf(SP.shade(base, 0.3)) > lumaOf(base), 'highlight lighter');
  assert.ok((dark.b - dark.r) > (b.b - b.r), 'shadow shifts cool toward blue');
  assert.ok((light.r - light.b) > (b.r - b.b), 'highlight shifts warm toward cream');
});

test('v11 ramp/outline/light helpers: 3 tonos ordenados y deterministas', () => {
  const [dark, mid, light] = SP.ramp('#4f9d69');
  assert.equal(mid, '#4f9d69');
  assert.ok(lumaOf(dark) < lumaOf(mid) && lumaOf(mid) < lumaOf(light));
  assert.notEqual(dark, mid); assert.notEqual(mid, light);
  assert.deepEqual(SP.ramp('#4f9d69'), [dark, mid, light]);
  assert.ok(lumaOf(SP.outlineFor('#4f9d69')) < lumaOf(dark));
  assert.ok(lumaOf(SP.lightFor('#4f9d69')) > lumaOf(light));
});

test('v11 characterFrame: 4 fases de caminata y neutral en reduced-motion', () => {
  const phases = [0, 105, 210, 315].map((t) => SP.characterFrame(t, 1, true, false));
  assert.equal(new Set(phases.map((p) => p.phase)).size, 4);
  assert.ok(phases.some((p) => p.swing > 0) && phases.some((p) => p.swing < 0));
  assert.ok(phases.some((p) => p.liftL < 0) && phases.some((p) => p.liftR < 0));
  assert.ok(phases.every((p) => p.phase >= 0 && p.phase <= 3));
  const walk = SP.characterFrame(105, 1, true, false);
  assert.equal(walk.phase, SP.characterFrame(105, 1, true, false).phase);
  const neutral = SP.characterFrame(105, 1, true, true);
  assert.deepEqual(neutral, { phase: 0, swing: 0, armSwing: 0, liftL: 0, liftR: 0, bob: 0, hairSway: 0, idleBob: 0 });
});

test('v11 drawCharacter: la caminata produce >=3 frames distintos y reduced-motion los congela', () => {
  const frames = [0, 105, 210, 315].map((t) => {
    const ctx = makeCtx();
    SP.drawCharacter(ctx, 80, 70, APP, { t, seed: 0.5, walking: true, facing: 1 });
    return hashPixels(ctx);
  });
  assert.ok(new Set(frames).size >= 3, 'distinct walk frames: ' + new Set(frames).size);
  const a = makeCtx(); const b = makeCtx();
  SP.drawCharacter(a, 80, 70, APP, { t: 0, seed: 0.5, walking: true, facing: 1, reducedMotion: true });
  SP.drawCharacter(b, 80, 70, APP, { t: 210, seed: 0.5, walking: true, facing: 1, reducedMotion: true });
  assert.equal(hashPixels(a), hashPixels(b));
});

test('v11 drawCharacter: 3 tonos de ropa, outline selectivo y contraste de piel', () => {
  const ctx = makeCtx();
  SP.drawCharacter(ctx, 80, 70, APP, { t: 0, seed: 0.5, walking: false, facing: 0 });
  const colors = new Set(ctx._colors.keys());
  assert.ok(colors.size >= 14, 'color count ' + colors.size);
  assert.ok(colors.has('#3f7cac'), 'base shirt');
  assert.ok(colors.has(SP.shade('#3f7cac', 0.2)), 'shirt highlight');
  assert.ok(colors.has(SP.shade('#3f7cac', -0.25)), 'shirt shadow');
  assert.ok(colors.has(SP.OUTLINE), 'outline');
  assert.ok(colors.has(APP.skin) && colors.has(SP.shade(APP.skin, -0.18)), 'skin shadow');
});

test('v11 robot: conserva metal contractual y suma detalle/animación', () => {
  const ctx = makeCtx();
  SP.drawCharacter(ctx, 80, 70, { role: 'operator', accent: '#3fa7d6' }, { t: 0, seed: 1 });
  const colors = new Set(ctx._colors.keys());
  assert.ok(colors.has('#c8d1de'), 'contractual metal');
  assert.ok(colors.size >= 10, 'robot colors ' + colors.size);
  assert.ok(colors.has('#5fe3ff') && colors.has('#e0645a') && colors.has('#67d17a'), 'LED details');
  const a = makeCtx(); const b = makeCtx();
  SP.drawCharacter(a, 80, 70, { role: 'operator', accent: '#3fa7d6' }, { t: 0, reducedMotion: true });
  SP.drawCharacter(b, 80, 70, { role: 'operator', accent: '#3fa7d6' }, { t: 520, reducedMotion: true });
  assert.equal(hashPixels(a), hashPixels(b));
});

test('v11 close-up: rostro con sombreado facial de 3 tonos y outline', () => {
  const ctx = makeCtx();
  CU.drawBigFace(ctx, 120, 150, APP, { t: 0, mood: 'calm', talking: false });
  const colors = new Set(ctx._colors.keys());
  assert.ok(colors.size >= 22, 'face colors ' + colors.size);
  assert.ok(colors.has(APP.skin), 'skin base');
  assert.ok(colors.has(SP.shade(APP.skin, -0.2)), 'skin shadow');
  assert.ok(colors.has(SP.shade(APP.skin, 0.18)), 'skin highlight');
  assert.ok(colors.has(SP.OUTLINE), 'outline');
});

test('v11 ditherRect: patrón ordenado determinista sobre color base', () => {
  const ctx = makeCtx();
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 40, 40);
  SP.ditherRect(ctx, 0, 0, 40, 40, '#ff0000', 0.5);
  const vals = [...ctx._pixels.values()];
  const red = vals.filter((c) => c === '#ff0000').length;
  const black = vals.filter((c) => c === '#000000').length;
  assert.ok(red > 500 && black > 500, 'red=' + red + ' black=' + black);
  const a = makeCtx(); const b = makeCtx();
  a.fillStyle = '#111111'; a.fillRect(0, 0, 8, 8); SP.ditherRect(a, 0, 0, 8, 8, '#eeeeee', 0.35);
  b.fillStyle = '#111111'; b.fillRect(0, 0, 8, 8); SP.ditherRect(b, 0, 0, 8, 8, '#eeeeee', 0.35);
  assert.equal(hashPixels(a), hashPixels(b));
});

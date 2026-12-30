'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hashString, mulberry32, appearanceFor, SKIN, SKIN_LIGHT, SKIN_TAN, HAIR, SHIRTS } = require('../lib/appearance');

test('hashString and PRNG are deterministic', () => {
  assert.equal(hashString('agent-1'), hashString('agent-1'));
  assert.notEqual(hashString('agent-1'), hashString('agent-2'));
  const a = mulberry32(hashString('seed'));
  const b = mulberry32(hashString('seed'));
  for (let i = 0; i < 10; i++) assert.equal(a(), b());
  const r = mulberry32(1);
  const values = Array.from({ length: 20 }, () => r());
  assert.ok(values.every((v) => v >= 0 && v < 1));
});

test('same seed produces the same character', () => {
  const a = appearanceFor('agent:session-1', 'employee');
  const b = appearanceFor('agent:session-1', 'employee');
  assert.deepEqual(a, b);
});

test('appearance varies randomly across employees (glasses and outfits)', () => {
  const apps = Array.from({ length: 120 }, (_, i) => appearanceFor('agent:session-' + i, 'employee'));
  const glassesOn = apps.filter((a) => a.glasses).length;
  const glassesOff = apps.length - glassesOn;
  assert.ok(glassesOn > 20, 'expected some characters with glasses');
  assert.ok(glassesOff > 20, 'expected some characters without glasses');
  assert.ok(new Set(apps.map((a) => a.hairStyle)).size >= 5);
  assert.ok(new Set(apps.map((a) => a.shirt)).size >= 8);
  assert.ok(new Set(apps.map((a) => a.skin)).size >= 4);
  assert.ok(new Set(apps.map((a) => a.hairColor)).size >= 4);
  assert.ok(apps.some((a) => a.hairStyle === 'cap'));
  assert.ok(apps.some((a) => a.suit) && apps.some((a) => !a.suit));
});

test('role contracts: bosses, supreme, librarian, operator', () => {
  for (let i = 0; i < 30; i++) {
    const boss = appearanceFor('boss:model-' + i, 'boss');
    assert.equal(boss.role, 'boss');
    // v15: bosses use the modern office pool (no old-century crown/tophat).
    assert.ok(boss.hat === null || ['glasseshead', 'headset', 'headband'].includes(boss.hat));
    assert.equal(boss.suit, true);
    const sup = appearanceFor('supreme:' + i, 'supreme');
    assert.equal(sup.hat, 'crown');
    assert.equal(sup.suit, true);
    assert.equal(sup.badge, false);
    const lib = appearanceFor('librarian:' + i, 'librarian');
    assert.equal(lib.glasses, true);
    assert.equal(lib.role, 'librarian');
    const op = appearanceFor('operator:' + i, 'operator');
    assert.equal(op.role, 'operator');
    const intern = appearanceFor('intern:' + i, 'intern');
    assert.equal(intern.role, 'intern');
    assert.equal(intern.hat, 'cap');
    assert.equal(intern.suit, false);
  }
});

test('palettes are valid hex colors and roles stay inside palettes', () => {
  const hex = /^#[0-9a-f]{6}$/i;
  for (const c of [...SKIN, ...HAIR, ...SHIRTS]) assert.match(c, hex);
  const app = appearanceFor('agent:colors', 'employee');
  for (const key of ['skin', 'hairColor', 'shirt', 'pants', 'shoes', 'accent', 'eyeColor']) {
    assert.match(app[key], hex, key);
  }
  assert.ok(Number.isInteger(app.height) && app.height >= 0 && app.height <= 2);
  assert.ok(Number.isInteger(app.seed));
});

test('skin tones are mostly light with some diversity', () => {
  const apps = Array.from({ length: 400 }, (_, i) => appearanceFor('skin:' + i, 'employee'));
  const light = apps.filter((a) => SKIN_LIGHT.includes(a.skin)).length;
  const tan = apps.filter((a) => SKIN_TAN.includes(a.skin)).length;
  assert.ok(light / apps.length >= 0.72, 'light skin majority: ' + light + '/' + apps.length);
  assert.ok(tan >= 10, 'some diverse skin tones: ' + tan);
  assert.equal(light + tan, apps.length);
});

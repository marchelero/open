'use strict';

/**
 * Deterministic appearance generator for pixel-art characters.
 * Same seed -> same character across reloads; different agents/models get
 * different skin, hair, shirt, glasses and accessories.
 */

function hashString(value) {
  const str = String(value === null || value === undefined ? '' : value);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  // Extra avalanche so similar ids ("agent-1", "agent-2") diverge.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SKIN_LIGHT = ['#f6d2ae', '#f3cfae', '#f1c7a2', '#eab88f', '#e6b48a', '#f0c9a5', '#f7d7b8'];
const SKIN_TAN = ['#d79a6c', '#b97a4f', '#96603d', '#70472c', '#4f3222'];
const SKIN = [...SKIN_LIGHT, ...SKIN_TAN];
const HAIR = ['#221711', '#3b2416', '#5a351c', '#8a5524', '#c18a45', '#e0c27a', '#8f8f99', '#b23a2e', '#2e3a59'];
const SHIRTS = [
  '#3f7cac', '#c0504d', '#4f9d69', '#d08a2e', '#7a5ca8', '#2f8f8a',
  '#c96b8e', '#5c6f9e', '#b5651d', '#3d8c40', '#8e5bb5', '#d4b13e',
  '#478fbd', '#a34d6d', '#3b6e5a', '#cf6a3a'
];
const PANTS = ['#2f3542', '#3b4252', '#4a3b2f', '#2e4a62', '#3f3a52', '#353535'];
const SHOES = ['#1d1d22', '#3a2a1e', '#2a2f3a', '#5a3d2b'];
const HAIR_STYLES = ['short', 'side', 'long', 'bun', 'spiky', 'cap', 'short', 'side', 'long', 'bun', 'short', 'bald'];
const BOSS_HATS = ['crown', 'tophat', 'crown'];
const CAP_COLORS = ['#b33a3a', '#2f6f9f', '#3d7d4f', '#6a4c93', '#b3732f'];

const ROLE_DEFAULTS = {
  employee: { glassesChance: 0.42, suitChance: 0.18, badge: true },
  boss: { glassesChance: 0.3, suitChance: 1, badge: true },
  supreme: { glassesChance: 0.2, suitChance: 1, badge: false },
  librarian: { glassesChance: 1, suitChance: 0.1, badge: true },
  operator: { glassesChance: 0.5, suitChance: 0.25, badge: true },
  scout: { glassesChance: 0.25, suitChance: 0.2, badge: true },
  intern: { glassesChance: 0.3, suitChance: 0, badge: true }
};

function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

/**
 * @param {string} seed
 * @param {'employee'|'boss'|'supreme'|'librarian'|'operator'|'scout'} [role]
 */
function appearanceFor(seed, role = 'employee') {
  const rng = mulberry32(hashString(seed));
  const roleKey = ROLE_DEFAULTS[role] ? role : 'employee';
  const defs = ROLE_DEFAULTS[roleKey];

  const skinRoll = rng();
  const skin = skinRoll < 0.84
    ? SKIN_LIGHT[Math.floor(rng() * SKIN_LIGHT.length) % SKIN_LIGHT.length]
    : SKIN_TAN[Math.floor(rng() * SKIN_TAN.length) % SKIN_TAN.length];
  const hairColor = pick(rng, HAIR);
  let hairStyle = pick(rng, HAIR_STYLES);
  let hat = null;
  if (roleKey === 'boss') {
    hat = pick(rng, BOSS_HATS);
    hairStyle = pick(rng, ['short', 'side', 'long', 'bun', 'spiky', 'bald']);
  } else if (roleKey === 'supreme') {
    hat = 'crown';
    hairStyle = pick(rng, ['short', 'side', 'long', 'bun', 'bald']);
  } else if (roleKey === 'librarian') {
    hairStyle = pick(rng, ['bun', 'long', 'short']);
  } else if (roleKey === 'operator') {
    hat = 'headset';
  } else if (roleKey === 'scout') {
    hat = 'cap';
  } else if (roleKey === 'intern') {
    hat = 'cap';
    hairStyle = pick(rng, ['short', 'side', 'long', 'bun', 'spiky']);
  }
  const shirt = pick(rng, SHIRTS);
  const pants = pick(rng, PANTS);
  const shoes = pick(rng, SHOES);
  const glasses = rng() < defs.glassesChance;
  const glassesStyle = rng() < 0.5 ? 'round' : 'square';
  const suit = rng() < defs.suitChance;
  const tie = suit ? pick(rng, ['#b23a3a', '#2f4f8f', '#3d6b4a', '#6a3f8f', '#c28a2f', '#2d2d38']) : null;
  const capColor = hat === 'cap' ? pick(rng, CAP_COLORS) : null;
  const height = Math.floor(rng() * 3);            // 0..2 pixel variation
  const hairShade = rng() < 0.5 ? '#00000022' : '#ffffff18';
  const eyeColor = pick(rng, ['#2b1d14', '#2f5a3a', '#2b4a7a', '#4a3324']);
  const accessory = rng() < 0.3 ? pick(rng, ['scarf', 'vest', 'badge', 'none']) : 'none';
  const accent = suit && tie ? tie : shirt;

  return {
    role: roleKey,
    skin,
    hairColor,
    hairStyle,
    hat,
    capColor,
    shirt,
    pants,
    shoes,
    accent,
    glasses,
    glassesStyle,
    suit,
    tie,
    badge: defs.badge,
    height,
    hairShade,
    eyeColor,
    accessory,
    seed: hashString(seed)
  };
}

module.exports = { hashString, mulberry32, appearanceFor, SKIN, SKIN_LIGHT, SKIN_TAN, HAIR, SHIRTS };

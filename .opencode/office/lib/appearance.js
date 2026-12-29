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
const HAIR = [
  '#221711', '#3b2416', '#5a351c', '#8a5524', '#c18a45', '#e0c27a',
  '#8f8f99', '#b23a2e', '#2e3a59', '#4a2c1a', '#6b4423', '#a66b3a',
  '#d9a05b', '#6e6a75', '#c94f4f', '#3f4f7a', '#9b6bd1', '#e8dcc0'
];
const SHIRTS = [
  '#3f7cac', '#c0504d', '#4f9d69', '#d08a2e', '#7a5ca8', '#2f8f8a',
  '#c96b8e', '#5c6f9e', '#b5651d', '#3d8c40', '#8e5bb5', '#d4b13e',
  '#478fbd', '#a34d6d', '#3b6e5a', '#cf6a3a',
  '#e07a5f', '#6f7f5a', '#4b6a88', '#8d5a9e', '#c9a24b', '#3f8f7a',
  '#a85a4a', '#5d6b8f', '#7fa8c9', '#b76e79'
];
const PANTS = ['#2f3542', '#3b4252', '#4a3b2f', '#2e4a62', '#3f3a52', '#353535', '#2b3a34', '#3a3550', '#4b3a2e', '#2e3f52'];
const SHOES = ['#1d1d22', '#3a2a1e', '#2a2f3a', '#5a3d2b', '#4a4a52', '#6b4a35', '#263244'];
const HAIR_STYLES = [
  'short', 'side', 'long', 'bun', 'spiky', 'curly', 'ponytail', 'braids',
  'buzz', 'afro', 'wavy', 'mohawk', 'pixie', 'bob', 'topknot', 'cap', 'bald',
  'short', 'side', 'curly', 'wavy', 'ponytail', 'bob'
];
const BOSS_HATS = ['crown', 'tophat', 'crown'];
const EMPLOYEE_HATS = [
  'cap', 'beanie', 'visor', 'beret', 'bandana', 'strawhat', 'bucket', 'cowboy', 'flower', 'headphones',
  'none', 'none', 'none', 'none'
];
const GLASSES_STYLES = ['round', 'square', 'shades', 'halfmoon', 'cateye', 'rimless'];
const FACIAL_POOL = [
  'none', 'none', 'none', 'none', 'none', 'none',
  'stubble', 'stubble', 'stubble', 'stubble',
  'mustache', 'mustache', 'mustache',
  'goatee', 'goatee', 'goatee',
  'full', 'full', 'sideburns', 'sideburns',
  'walrus', 'chin'
];
const SAFE_HAIR_HATS = ['short', 'side', 'long', 'buzz', 'wavy', 'curly', 'bald'];
const SAFE_HAIR_LOW_HATS = ['short', 'side', 'long', 'buzz', 'bald', 'pixie'];
const ALL_HAIR = ['short', 'side', 'long', 'bun', 'spiky', 'curly', 'ponytail', 'braids', 'buzz', 'afro', 'wavy', 'mohawk', 'pixie', 'bob', 'topknot', 'bald'];
const ACCESSORY_POOL = [
  'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none',
  'scarf', 'scarf', 'scarf', 'vest', 'vest', 'vest',
  'badge', 'badge', 'collar', 'collar', 'hoodie', 'hoodie',
  'apron', 'apron', 'suspenders', 'suspenders', 'bowtie', 'bowtie'
];
const SHIRT_PATTERNS = ['plain', 'plain', 'stripe', 'pocket', 'dots', 'placket'];
const CAP_COLORS = ['#b33a3a', '#2f6f9f', '#3d7d4f', '#6a4c93', '#b3732f', '#4f6f8f', '#8a4f6a', '#2f7f6a', '#c28a2f', '#3a3a4a', '#d9c27a', '#6b7f4f', '#9c4f4f']; // eslint-disable-line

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
  let hat = pick(rng, EMPLOYEE_HATS);
  if (hat === 'none') hat = null;
  if (roleKey === 'boss') {
    hat = pick(rng, BOSS_HATS);
    hairStyle = pick(rng, SAFE_HAIR_HATS);
  } else if (roleKey === 'supreme') {
    hat = 'crown';
    hairStyle = pick(rng, ['short', 'side', 'long', 'buzz', 'wavy', 'bald']);
  } else if (roleKey === 'librarian') {
    hat = pick(rng, ['none', 'none', 'beret', 'flower']);
    if (hat === 'none') hat = null;
    hairStyle = pick(rng, hat ? SAFE_HAIR_HATS : ['bun', 'long', 'short', 'side', 'ponytail', 'braids', 'bob', 'pixie', 'wavy', 'topknot']);
  } else if (roleKey === 'operator') {
    hat = 'headset';
    hairStyle = pick(rng, SAFE_HAIR_HATS);
  } else if (roleKey === 'scout') {
    hat = 'cap';
    hairStyle = pick(rng, SAFE_HAIR_HATS);
  } else if (roleKey === 'intern') {
    hat = 'cap';
    hairStyle = pick(rng, SAFE_HAIR_HATS);
  } else if (hat) {
    // Covering hats keep hair inside a safe silhouette (no tall spikes poking through).
    hairStyle = pick(rng, hat === 'headphones' || hat === 'flower' ? SAFE_HAIR_LOW_HATS : SAFE_HAIR_HATS);
  } else {
    hairStyle = pick(rng, ALL_HAIR);
  }
  // Keep a legacy hair style bucket reachable for tests/coverage without hat conflicts.
  if (hairStyle === 'cap') hairStyle = 'short';
  if (roleKey === 'employee' && !hat && rng() < 0.1) hairStyle = 'cap';
  const shirt = pick(rng, SHIRTS);
  const pants = pick(rng, PANTS);
  const shoes = pick(rng, SHOES);
  const glasses = rng() < defs.glassesChance;
  const glassesStyle = pick(rng, GLASSES_STYLES);
  const suit = rng() < defs.suitChance;
  const tie = suit ? pick(rng, ['#b23a3a', '#2f4f8f', '#3d6b4a', '#6a3f8f', '#c28a2f', '#2d2d38', '#a34d6d', '#3f8f7a']) : null;
  const hatColor = hat ? pick(rng, CAP_COLORS) : null;
  const capColor = hat === 'cap' ? hatColor : hatColor;
  const height = Math.floor(rng() * 3);            // 0..2 pixel variation
  const hairShade = rng() < 0.5 ? '#00000022' : '#ffffff18';
  const eyeColor = pick(rng, ['#2b1d14', '#2f5a3a', '#2b4a7a', '#4a3324', '#3a6b6b', '#5a3550']);
  const accessory = pick(rng, ACCESSORY_POOL);
  let facialHair = pick(rng, FACIAL_POOL);
  if (roleKey === 'librarian' || roleKey === 'operator' || roleKey === 'supreme') facialHair = 'none';
  const shirtPattern = pick(rng, SHIRT_PATTERNS);
  const accessoryColor = pick(rng, ['#c0504d', '#3f7cac', '#4f9d69', '#d08a2e', '#7a5ca8', '#2f8f8a', '#e8e1d1', '#333a4a', '#c96b8e']);
  const accent = suit && tie ? tie : shirt;

  return {
    role: roleKey,
    skin,
    hairColor,
    hairStyle,
    hat,
    capColor,
    hatColor,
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
    accessoryColor,
    facialHair,
    shirtPattern,
    seed: hashString(seed)
  };
}

module.exports = {
  hashString, mulberry32, appearanceFor, SKIN, SKIN_LIGHT, SKIN_TAN, HAIR, SHIRTS, PANTS, SHOES,
  HAIR_STYLES, EMPLOYEE_HATS, BOSS_HATS, GLASSES_STYLES, FACIAL_POOL, ACCESSORY_POOL, SHIRT_PATTERNS
};

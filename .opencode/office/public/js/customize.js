/* Frontend-only appearance customization helpers (v14). No dependencies, CSP-safe. */
(function (global) {
  'use strict';

  const CUSTOM_KEY = 'opencode-office-custom-v1';
  const WELCOME_KEY = 'opencode-office-welcome-v1';
  const FACE_SHAPES = ['oval', 'round', 'square', 'soft', 'heart', 'long'];
  const SKIN_LIGHT = ['#f6d2ae', '#f3cfae', '#f1c7a2', '#eab88f', '#e6b48a', '#f0c9a5', '#f7d7b8'];
  const SKIN_TAN = ['#d79a6c', '#c98f63'];
  const SKIN = [...SKIN_LIGHT, ...SKIN_TAN];
  const HAIR = ['#221711', '#3b2416', '#5a351c', '#8a5524', '#c18a45', '#e0c27a', '#8f8f99', '#b23a2e', '#2e3a59', '#4a2c1a', '#6b4423', '#a66b3a', '#d9a05b', '#6e6a75', '#c94f4f', '#3f4f7a', '#9b6bd1', '#e8dcc0'];
  const SHIRTS = ['#3f7cac', '#c0504d', '#4f9d69', '#d08a2e', '#7a5ca8', '#2f8f8a', '#c96b8e', '#5c6f9e', '#b5651d', '#3d8c40', '#8e5bb5', '#d4b13e', '#478fbd', '#a34d6d', '#3b6e5a', '#cf6a3a', '#e07a5f', '#6f7f5a', '#4b6a88', '#8d5a9e', '#c9a24b', '#3f8f7a', '#a85a4a', '#5d6b8f', '#7fa8c9', '#b76e79'];
  const PANTS = ['#2f3542', '#3b4252', '#4a3b2f', '#2e4a62', '#3f3a52', '#353535', '#2b3a34', '#3a3550', '#4b3a2e', '#2e3f52'];
  const SHOES = ['#1d1d22', '#3a2a1e', '#2a2f3a', '#5a3d2b', '#4a4a52', '#6b4a35', '#263244'];
  const HAIR_STYLES = ['short', 'side', 'long', 'bun', 'spiky', 'curly', 'ponytail', 'braids', 'buzz', 'afro', 'wavy', 'mohawk', 'pixie', 'bob', 'topknot', 'cap', 'bald'];
  const OFFICE_HATS = ['cap', 'capback', 'beanie', 'visor', 'bandana', 'beret', 'headphones', 'headset', 'glasseshead', 'headband'];
  const HATS = [...OFFICE_HATS, 'cowboy', 'strawhat', 'bucket', 'flower', 'crown', 'tophat'];
  const SPECIALS = ['luchador', 'mago', 'astronauta', 'detective'];
  const GLASSES_STYLES = ['round', 'square', 'shades', 'halfmoon', 'cateye', 'rimless'];
  const FACIAL_POOL = ['none', 'stubble', 'mustache', 'goatee', 'full', 'sideburns', 'walrus', 'chin'];
  const ACCESSORY_POOL = ['none', 'scarf', 'vest', 'badge', 'collar', 'hoodie', 'apron', 'suspenders', 'bowtie', 'lanyard', 'cardigan', 'bomber'];
  const SHIRT_PATTERNS = ['plain', 'stripe', 'pocket', 'dots', 'placket', 'plaid', 'vstripe'];
  const CAP_COLORS = ['#b33a3a', '#2f6f9f', '#3d7d4f', '#6a4c93', '#b3732f', '#4f6f8f', '#8a4f6a', '#2f7f6a', '#c28a2f', '#3a3a4a', '#d9c27a', '#6b7f4f', '#9c4f4f'];
  const TALL_HAIR = ['bun', 'spiky', 'ponytail', 'braids', 'afro', 'mohawk', 'topknot'];

  const LABELS = {
    face: { oval: 'Ovalada', round: 'Redonda', square: 'Cuadrada', soft: 'Suave', heart: 'Corazón', long: 'Alargada' },
    hairStyle: { short: 'Corto', side: 'Lateral', long: 'Largo', bun: 'Moño', spiky: 'Picos', curly: 'Rizado', ponytail: 'Coleta', braids: 'Trenzas', buzz: 'Rapado', afro: 'Afro', wavy: 'Ondulado', mohawk: 'Mohicano', pixie: 'Pixie', bob: 'Bob', topknot: 'Moño alto', cap: 'Gorra (clásico)', bald: 'Calvo' },
    hat: { cap: 'Gorra', capback: 'Gorra al revés', beanie: 'Gorro de punto', visor: 'Visera', beret: 'Boina', bandana: 'Pañuelo', strawhat: 'Sombrero de paja (especial)', bucket: 'Cubeta (especial)', cowboy: 'Vaquero (especial)', flower: 'Flor (especial)', headphones: 'Auriculares', crown: 'Corona (especial)', tophat: 'Copa (especial)', headset: 'Diadema con micrófono', glasseshead: 'Gafas en la cabeza', headband: 'Cinta en la cabeza' },
    special: { none: 'Ninguno', luchador: 'Luchador', mago: 'Mago', astronauta: 'Astronauta', detective: 'Detective' },
    glassesStyle: { round: 'Redondas', square: 'Cuadradas', shades: 'De sol', halfmoon: 'Media luna', cateye: 'Gato', rimless: 'Sin montura' },
    facialHair: { none: 'Ninguno', stubble: 'Barba incipiente', mustache: 'Bigote', goatee: 'Barba de chivo', full: 'Barba completa', sideburns: 'Patillas', walrus: 'Bigote poblado', chin: 'Barba de mentón' },
    accessory: { none: 'Ninguno', scarf: 'Bufanda', vest: 'Chaleco', badge: 'Insignia', collar: 'Cuello', hoodie: 'Capucha', apron: 'Delantal', suspenders: 'Tirantes', bowtie: 'Pajarita', lanyard: 'Gafete de oficina', cardigan: 'Cárdigan', bomber: 'Chaqueta bomber' },
    shirtPattern: { plain: 'Lisa', stripe: 'Rayas', pocket: 'Bolsillo', dots: 'Lunares', placket: 'Tapeta', plaid: 'Cuadros', vstripe: 'Rayas verticales' },
    skin: { '#f6d2ae': 'Claro 1', '#f3cfae': 'Claro 2', '#f1c7a2': 'Claro 3', '#eab88f': 'Claro 4', '#e6b48a': 'Claro 5', '#f0c9a5': 'Claro 6', '#f7d7b8': 'Claro 7', '#d79a6c': 'Canela 1', '#c98f63': 'Canela 2' },
    hairColor: { '#221711': 'Negro', '#3b2416': 'Castaño oscuro', '#5a351c': 'Castaño', '#8a5524': 'Castaño claro', '#c18a45': 'Miel', '#e0c27a': 'Rubio', '#8f8f99': 'Gris', '#b23a2e': 'Pelirrojo', '#2e3a59': 'Azul noche', '#4a2c1a': 'Café', '#6b4423': 'Avellana', '#a66b3a': 'Caramelo', '#d9a05b': 'Dorado', '#6e6a75': 'Gris humo', '#c94f4f': 'Rojo', '#3f4f7a': 'Índigo', '#9b6bd1': 'Violeta', '#e8dcc0': 'Platino' },
    shirt: { '#3f7cac': 'Azul', '#c0504d': 'Rojo', '#4f9d69': 'Verde', '#d08a2e': 'Naranja', '#7a5ca8': 'Violeta', '#2f8f8a': 'Turquesa', '#c96b8e': 'Rosa', '#5c6f9e': 'Azul gris', '#b5651d': 'Cobre', '#3d8c40': 'Verde bosque', '#8e5bb5': 'Lila', '#d4b13e': 'Amarillo', '#478fbd': 'Cielo', '#a34d6d': 'Granate', '#3b6e5a': 'Jade', '#cf6a3a': 'Teja', '#e07a5f': 'Coral', '#6f7f5a': 'Oliva', '#4b6a88': 'Pizarra', '#8d5a9e': 'Malva', '#c9a24b': 'Mostaza', '#3f8f7a': 'Esmeralda', '#a85a4a': 'Ladrillo', '#5d6b8f': 'Acero', '#7fa8c9': 'Celeste', '#b76e79': 'Rosa viejo' }
  };

  const HEX = /^#[0-9a-f]{6}$/i;
  function cleanHex(v, allowed) {
    const s = String(v || '').trim();
    if (!HEX.test(s)) return null;
    if (allowed && !allowed.includes(s.toLowerCase())) return null;
    return s;
  }
  function sanitizeOverride(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    if (typeof raw.female === 'boolean') out.female = raw.female;
    if (typeof raw.glasses === 'boolean') out.glasses = raw.glasses;
    if (typeof raw.face === 'string' && FACE_SHAPES.includes(raw.face)) out.face = raw.face;
    if (typeof raw.hairStyle === 'string' && HAIR_STYLES.includes(raw.hairStyle)) out.hairStyle = raw.hairStyle;
    if (typeof raw.hat === 'string') { if (raw.hat === 'none' || raw.hat === '') out.hat = null; else if (HATS.includes(raw.hat)) out.hat = raw.hat; }
    else if (raw.hat === null) out.hat = null;
    if (typeof raw.glassesStyle === 'string' && GLASSES_STYLES.includes(raw.glassesStyle)) out.glassesStyle = raw.glassesStyle;
    if (typeof raw.facialHair === 'string' && FACIAL_POOL.includes(raw.facialHair)) out.facialHair = raw.facialHair;
    if (typeof raw.accessory === 'string' && ACCESSORY_POOL.includes(raw.accessory)) out.accessory = raw.accessory;
    if (typeof raw.shirtPattern === 'string' && SHIRT_PATTERNS.includes(raw.shirtPattern)) out.shirtPattern = raw.shirtPattern;
    if (typeof raw.special === 'string') { if (raw.special === 'none' || raw.special === '') out.special = null; else if (SPECIALS.includes(raw.special)) out.special = raw.special; }
    else if (raw.special === null) out.special = null;
    const skin = cleanHex(raw.skin, SKIN); if (skin) out.skin = skin;
    const hairColor = cleanHex(raw.hairColor, HAIR); if (hairColor) out.hairColor = hairColor;
    const shirt = cleanHex(raw.shirt, SHIRTS); if (shirt) out.shirt = shirt;
    const pants = cleanHex(raw.pants, PANTS); if (pants) out.pants = pants;
    const shoes = cleanHex(raw.shoes, SHOES); if (shoes) out.shoes = shoes;
    const accent = cleanHex(raw.accent); if (accent) out.accent = accent;
    const accessoryColor = cleanHex(raw.accessoryColor, CAP_COLORS); if (accessoryColor) out.accessoryColor = accessoryColor;
    const hatColor = cleanHex(raw.hatColor, CAP_COLORS); if (hatColor) { out.hatColor = hatColor; out.capColor = hatColor; }
    const eyeColor = cleanHex(raw.eyeColor); if (eyeColor) out.eyeColor = eyeColor;
    if (out.female === true) out.facialHair = 'none';
    if (out.hat && typeof out.hairStyle === 'string' && TALL_HAIR.includes(out.hairStyle)) out.hairStyle = 'short';
    return out;
  }
  function mergeAppearance(base, override) {
    const out = Object.assign({}, base || {});
    if (!override) return out;
    const clean = sanitizeOverride(override);
    if (!clean) return out;
    for (const k of Object.keys(clean)) out[k] = clean[k];
    if (out.female) out.facialHair = 'none';
    if (out.hat && TALL_HAIR.includes(out.hairStyle)) out.hairStyle = 'short';
    if (out.hat) {
      out.hatColor = out.hatColor || out.capColor || '#b33a3a';
      if (out.hat === 'cap') out.capColor = out.hatColor;
    }
    if (!clean.accent) out.accent = out.suit && out.tie ? out.tie : out.shirt;
    return out;
  }
  function emptyStore() { return { version: 1, overrides: {} }; }
  function overrideKey(officeId, kind, id) { return String(officeId || '') + '|' + String(kind || '') + ':' + String(id || ''); }
  function loadStore(storage) {
    try {
      const raw = storage && storage.getItem ? storage.getItem(CUSTOM_KEY) : null;
      if (!raw) return emptyStore();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.version !== 1 || !parsed.overrides || typeof parsed.overrides !== 'object') return emptyStore();
      const overrides = {};
      for (const key of Object.keys(parsed.overrides)) {
        if (typeof key !== 'string' || key.length > 220) continue;
        const clean = sanitizeOverride(parsed.overrides[key]);
        if (clean && Object.keys(clean).length) overrides[key] = clean;
      }
      return { version: 1, overrides };
    } catch { return emptyStore(); }
  }
  function saveStore(storage, store) {
    try {
      if (!storage || !storage.setItem) return false;
      storage.setItem(CUSTOM_KEY, JSON.stringify({ version: 1, overrides: (store && store.overrides) || {} }));
      return true;
    } catch { return false; }
  }
  function getOverride(store, officeId, kind, id) {
    return (store && store.overrides && store.overrides[overrideKey(officeId, kind, id)]) || null;
  }
  function setOverride(store, officeId, kind, id, patch) {
    if (!store) return null;
    if (!store.overrides) store.overrides = {};
    const key = overrideKey(officeId, kind, id);
    const merged = Object.assign({}, store.overrides[key] || {}, patch || {});
    const clean = sanitizeOverride(merged);
    if (clean && Object.keys(clean).length) store.overrides[key] = clean; else delete store.overrides[key];
    return clean || null;
  }
  function clearOverride(store, officeId, kind, id) {
    if (store && store.overrides) delete store.overrides[overrideKey(officeId, kind, id)];
  }
  function clearAll(store) { if (store) store.overrides = {}; }
  function overrideCount(store) { return store && store.overrides ? Object.keys(store.overrides).length : 0; }
  function isBuilder(agent) {
    const cargo = String((agent && agent.cargo) || '').toLowerCase();
    const name = String((agent && (agent.name || agent.id)) || '').toLowerCase();
    return cargo === 'builder' || cargo.includes('builder') || name === 'build' || name === 'builder' || name.startsWith('build-');
  }
  function listCharacters(office) {
    if (!office) return [];
    const items = [];
    const specialTag = (app) => (app && app.special ? ' · especial: ' + optionLabel('special', app.special) : '');
    const agents = (office.agents || []).slice();
    const builders = agents.filter((a) => isBuilder(a));
    const rest = agents.filter((a) => !isBuilder(a));
    for (const a of builders) items.push({ kind: 'agent', id: a.id, key: overrideKey(office.id, 'agent', a.id), group: 'builder', builder: true, label: (a.firstName || a.name) + ' - ' + (a.cargo || a.name), sublabel: 'BUILDER · ' + (a.model || '') + specialTag(a.appearance), appearance: a.appearance, role: a.role });
    for (const b of office.bosses || []) items.push({ kind: 'boss', id: b.id, key: overrideKey(office.id, 'boss', b.id), group: 'jefes', builder: false, label: (b.firstName || b.name) + ' - Jefe', sublabel: (b.name || '') + (b.model ? ' · ' + b.model : '') + specialTag(b.appearance), appearance: b.appearance, role: 'boss' });
    for (const a of rest) items.push({ kind: 'agent', id: a.id, key: overrideKey(office.id, 'agent', a.id), group: 'agentes', builder: false, label: (a.firstName || a.name) + ' - ' + (a.cargo || a.name), sublabel: (a.role === 'subagent' ? 'subagente' : 'agente') + (a.parentFirstName ? ' de ' + a.parentFirstName : '') + ' · ' + (a.model || '') + specialTag(a.appearance), appearance: a.appearance, role: a.role });
    if (office.staff && office.staff.librarian) {
      const name = (office.staffNames && office.staffNames.librarian) || 'Bibliotecaria';
      items.push({ kind: 'staff', id: 'librarian', key: overrideKey(office.id, 'staff', 'librarian'), group: 'apoyo', builder: false, label: name + ' - Bibliotecaria', sublabel: 'Equipo de apoyo' + specialTag(office.staff.librarian), appearance: office.staff.librarian, role: 'librarian' });
    }
    return items;
  }
  function applyToOffice(office, store, baseFor) {
    if (!office) return office;
    const baseOf = (kind, id, cur) => {
      const base = baseFor ? baseFor(office.id, kind, id) : null;
      return base || cur;
    };
    const applyApp = (holder, kind, id) => {
      if (!holder || !holder.appearance) return;
      const ov = getOverride(store, office.id, kind, id);
      const base = baseOf(kind, id, holder.appearance);
      holder.appearance = ov ? mergeAppearance(base, ov) : base;
    };
    for (const b of office.bosses || []) applyApp(b, 'boss', b.id);
    for (const a of office.agents || []) applyApp(a, 'agent', a.id);
    if (office.staff) {
      for (const id of ['librarian', 'scout', 'assistant']) {
        if (office.staff[id]) {
          const ov = getOverride(store, office.id, 'staff', id);
          const base = baseOf('staff', id, office.staff[id]);
          office.staff[id] = ov ? mergeAppearance(base, ov) : base;
        }
      }
    }
    return office;
  }
  function optionLabel(kind, value) {
    const map = LABELS[kind] || {};
    return map[value] || String(value);
  }

  global.OfficeCustomize = {
    CUSTOM_KEY, WELCOME_KEY, FACE_SHAPES, SKIN_LIGHT, SKIN_TAN, SKIN, HAIR, SHIRTS, PANTS, SHOES,
    HAIR_STYLES, OFFICE_HATS, HATS, SPECIALS, GLASSES_STYLES, FACIAL_POOL, ACCESSORY_POOL, SHIRT_PATTERNS, CAP_COLORS, LABELS,
    sanitizeOverride, mergeAppearance, emptyStore, overrideKey, loadStore, saveStore, getOverride, setOverride,
    clearOverride, clearAll, overrideCount, isBuilder, listCharacters, applyToOffice, optionLabel
  };
})(typeof window !== 'undefined' ? window : globalThis);

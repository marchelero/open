/* Pixel-art sprites v2: bigger characters, readable labels, furniture and props. */
(function (global) {
  'use strict';

  const PF = global.PixelFont;

  const THEMES = {
    day: {
      name: 'Día',
      frame: '#1c1511', frameInner: '#3a2a1e',
      wall: '#ecd8ad', wallShade: '#dfc391', wallTop: '#f4e4c2', wainscot: '#c99a66', baseboard: '#6f4a31',
      floor: '#c98f58', floorDark: '#b47a49', floorLight: '#d8a26b', floorLine: '#a86d40',
      skyTop: '#6dbfee', skyMid: '#a4ddf7', skyLow: '#e3f6ff', cloud: '#ffffff', sun: '#ffd96a', moon: '#f4efcf',
      city: '#6f9bbd', cityDark: '#4e789b', cityLight: '#ffe28a', star: '#ffffff',
      frameWood: '#6b4328', frameWoodLight: '#a67345', board: '#f6f1df', boardInk: '#3a2f28', boardFrame: '#8a5a38',
      deskTop: '#d9a96d', deskFront: '#9a673f', deskDark: '#6b4428', deskEdge: '#7a4e2e', metal: '#9aa5b4', metalDark: '#5f6c7d',
      plant: '#3f9657', plantDark: '#2a6f41', plantLight: '#6bbf73', pot: '#b5633b', potDark: '#8b4729',
      sofa: '#2f7f7a', sofaDark: '#215c5b', sofaLight: '#49a39b', rug: '#a9503d', rugDark: '#7f3a2d', rugLight: '#c97458',
      gold: '#f2c14e', goldDark: '#b9842c', ink: '#2b211c', muted: '#6f5c4b', shadow: 'rgba(38,24,16,0.28)',
      windowGlow: 'rgba(255,235,160,0.35)', lamp: '#ffe6a8',
      overlay: null, bubbleBg: '#fffaf0', bubbleBorder: '#2a201a', bubbleInk: '#2b211c'
    },
    dusk: {
      name: 'Atardecer',
      frame: '#1a1210', frameInner: '#3a261d',
      wall: '#d9b58b', wallShade: '#c79f76', wallTop: '#e8c9a3', wainscot: '#a97452', baseboard: '#5c3a2b',
      floor: '#a66f4a', floorDark: '#8d5b3b', floorLight: '#b98257', floorLine: '#7b4d32',
      skyTop: '#5a3d78', skyMid: '#d06a5e', skyLow: '#f8b36a', cloud: '#f6c9a0', sun: '#ffd27a', moon: '#f4efcf',
      city: '#5a4368', cityDark: '#3c2c4a', cityLight: '#ffe08a', star: '#ffe9b8',
      frameWood: '#5a3624', frameWoodLight: '#8f5f3d', board: '#f1e6cf', boardInk: '#3a2f28', boardFrame: '#744a31',
      deskTop: '#b98457', deskFront: '#7e5236', deskDark: '#563522', deskEdge: '#633d28', metal: '#8a93a4', metalDark: '#4f5a6b',
      plant: '#3c8550', plantDark: '#28623b', plantLight: '#64ac67', pot: '#a15838', potDark: '#7a3f27',
      sofa: '#2c6c70', sofaDark: '#1e4d52', sofaLight: '#418e91', rug: '#964838', rugDark: '#6e332b', rugLight: '#b5664e',
      gold: '#e9b34a', goldDark: '#a87424', ink: '#2b211c', muted: '#6b5647', shadow: 'rgba(30,18,14,0.32)',
      windowGlow: 'rgba(255,190,110,0.45)', lamp: '#ffd894',
      overlay: 'rgba(70,35,45,0.12)', bubbleBg: '#fff6e6', bubbleBorder: '#34231c', bubbleInk: '#2b211c'
    },
    night: {
      name: 'Noche',
      frame: '#0f0d12', frameInner: '#2a2230',
      wall: '#3b4767', wallShade: '#313b59', wallTop: '#45537a', wainscot: '#2b3350', baseboard: '#1c2036',
      floor: '#6e4f3d', floorDark: '#5c4133', floorLight: '#80604a', floorLine: '#4e362a',
      skyTop: '#121a3a', skyMid: '#1d2b57', skyLow: '#31477c', cloud: '#3a4c7a', sun: '#f4efcf', moon: '#f6f0d2',
      city: '#1a2342', cityDark: '#111830', cityLight: '#ffd979', star: '#fff4c9',
      frameWood: '#4c3328', frameWoodLight: '#7a543d', board: '#d9d3c4', boardInk: '#2b2a35', boardFrame: '#62483a',
      deskTop: '#8f6a50', deskFront: '#644634', deskDark: '#442e23', deskEdge: '#4f382a', metal: '#77839a', metalDark: '#3f4a5e',
      plant: '#2f7850', plantDark: '#1f5638', plantLight: '#4f9c66', pot: '#8a4a36', potDark: '#643326',
      sofa: '#275f6b', sofaDark: '#18434e', sofaLight: '#3a8089', rug: '#7f3d36', rugDark: '#5f2c2b', rugLight: '#a25a4b',
      gold: '#e6b24a', goldDark: '#9f6f26', ink: '#1c1714', muted: '#4b4a5e', shadow: 'rgba(5,8,20,0.45)',
      windowGlow: 'rgba(255,220,140,0.35)', lamp: '#ffe2a0',
      overlay: 'rgba(12,18,48,0.2)', bubbleBg: '#f4efe2', bubbleBorder: '#1d1b28', bubbleInk: '#23212c'
    }
  };

  const STAFF_LABELS = { librarian: 'Bibliotecaria', operator: 'Operador', scout: 'Explorador', assistant: 'Asistente', intern: 'Pasante' };
  const BOOK_COLORS = ['#c0504d', '#3f7cac', '#4f9d69', '#d08a2e', '#7a5ca8', '#2f8f8a', '#c96b8e', '#b5651d', '#5c6f9e', '#d4b13e', '#b23a3e', '#3d8c6e'];
  const MUG_COLORS = ['#e8e1d1', '#c0504d', '#3f7cac', '#4f9d69', '#d08a2e', '#7a5ca8'];
  const FLOWER_COLORS = ['#e26a6a', '#f2c14e', '#e48fc0', '#f0e6d2', '#e8833a'];

  const ACTION_META = {
    write: { label: 'WRITE', color: '#7d5fd6' },
    read: { label: 'READ', color: '#2f7fc4' },
    shell: { label: 'SHELL', color: '#c9762c' },
    research: { label: 'RESEARCH', color: '#258f7a' },
    browse: { label: 'WEB', color: '#258f7a' },
    skill: { label: 'SKILL', color: '#c2911f' },
    delegate: { label: 'DELEGATE', color: '#c23f73' },
    plan: { label: 'PLAN', color: '#4a6fc2' },
    think: { label: 'THINK', color: '#5f6bb8' },
    speak: { label: 'SPEAK', color: '#348a53' },
    compact: { label: 'COMPACT', color: '#6f7585' },
    review: { label: 'REVIEW', color: '#4a6fc2' },
    work: { label: 'WORK', color: '#6f7585' },
    idle: { label: 'IDLE', color: '#4d576b' },
    error: { label: 'ERROR', color: '#b83f3f' }
  };

  const SHORT_NAMES = {
    'build': 'BUILD', 'explore': 'EXPLORE', 'general': 'GENERAL', 'planner': 'PLANNER',
    'architect': 'ARCH', 'researcher': 'RESEARCH', 'code-reviewer': 'CODE-REV',
    'frontend-reviewer': 'FRONTEND', 'security-reviewer': 'SEC-REV', 'backend-reviewer': 'BACK-REV',
    'docs-writer': 'DOCS-WR', 'code-explorer': 'EXPLORE', 'tdd-guide': 'TDD',
    'manual-writer': 'MANUAL', 'docs-lookup': 'DOCS-LKP', 'refactor-cleaner': 'REFACTOR',
    'a11y-architect': 'A11Y', 'api-designer': 'API', 'api-mocker': 'MOCK', 'api-integrator': 'API-INT',
    'test-writer': 'TEST-WR', 'quality-judge': 'JUDGE', 'code-architect': 'ARCH'
  };

  const HEAD_TOP = 43;
  const HALF_W = 12;
  const OUTLINE = '#241a17';
  const FACE_SHAPES = ['oval', 'round', 'square', 'soft', 'heart', 'long'];
  const SPECIALS = ['luchador', 'mago', 'astronauta', 'detective'];

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function hexToRgb(hex) {
    let h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16);
    if (!Number.isFinite(n)) return { r: 0, g: 0, b: 0 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  let reducedMotionFlag = false;
  function setReducedMotion(on) { reducedMotionFlag = Boolean(on); }
  function isReducedMotion() { return reducedMotionFlag; }

  function rgba(hex, alpha) { const c = hexToRgb(hex); return `rgba(${c.r},${c.g},${c.b},${alpha})`; }
  function luma(hex) { const c = hexToRgb(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }
  /**
   * Hue-shifted ramp helper (pixel-art skills): shadows drift toward cool indigo,
   * highlights toward warm cream, instead of pure black/white mixing.
   */
  function shade(hex, amount) {
    const c = hexToRgb(hex);
    const p = clamp(Math.abs(Number(amount) || 0), 0, 1);
    if (p < 1e-4) return hex;
    const warm = amount > 0;
    const tr = warm ? 255 : 16;
    const tg = warm ? 242 : 22;
    const tb = warm ? 206 : 46;
    const k = p * (warm ? 0.72 : 0.88);
    const f = (v, tv) => Math.max(0, Math.min(255, Math.round(v + (tv - v) * k)));
    return `rgb(${f(c.r, tr)},${f(c.g, tg)},${f(c.b, tb)})`;
  }
  function mix(hexA, hexB, t) {
    const a = hexToRgb(hexA); const b = hexToRgb(hexB);
    const f = (x, y) => Math.round(x + (y - x) * t);
    return `rgb(${f(a.r, b.r)},${f(a.g, b.g)},${f(a.b, b.b)})`;
  }
  /** 3-tone material ramp: [shadow, base, highlight]. */
  function ramp(hex) { return [shade(hex, -0.3), hex, shade(hex, 0.24)]; }
  function outlineFor(hex) { return shade(hex, -0.72); }
  function lightFor(hex) { return shade(hex, 0.32); }

  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /** Ordered-dither a small/static region; callers fill the base color first. */
  function ditherRect(ctx, x, y, w, h, color, ratio) {
    const r = ratio === undefined ? 0.5 : clamp(Number(ratio) || 0, 0, 1);
    const x0 = Math.round(x); const y0 = Math.round(y);
    const ww = Math.round(w); const hh = Math.round(h);
    ctx.fillStyle = color;
    for (let py = 0; py < hh; py++) {
      for (let px = 0; px < ww; px++) {
        if ((BAYER4[((py & 3) << 2) | (px & 3)] + 0.5) / 16 < r) ctx.fillRect(x0 + px, y0 + py, 1, 1);
      }
    }
  }

  /**
   * Deterministic animation phases reused by characters/robot.
   * Returns neutral values under prefers-reduced-motion.
   */
  function characterFrame(t, seed, walking, reducedMotion) {
    const s = Number(seed) || 0;
    const tt = Number(t) || 0;
    if (reducedMotion) {
      return { phase: 0, swing: 0, armSwing: 0, liftL: 0, liftR: 0, bob: 0, hairSway: 0, idleBob: 0 };
    }
    if (!walking) {
      const idleBob = Math.sin(tt / 680 + s * 2) > 0.86 ? -1 : 0;
      return { phase: 0, swing: 0, armSwing: 0, liftL: 0, liftR: 0, bob: idleBob, hairSway: 0, idleBob };
    }
    const phase = Math.abs(Math.floor(tt / 105 + s * 4)) % 4;
    return {
      phase,
      swing: [3, 0, -3, 0][phase],
      armSwing: [2, 0, -2, 0][phase],
      liftL: phase === 1 ? -1 : 0,
      liftR: phase === 3 ? -1 : 0,
      bob: phase % 2 === 1 ? -1 : 0,
      hairSway: phase === 1 ? 1 : phase === 3 ? -1 : 0,
      idleBob: 0
    };
  }

  function shortAgentName(name, maxChars) {
    const raw = String(name || '').toLowerCase();
    let short = SHORT_NAMES[raw];
    if (!short) {
      short = raw.replace(/-reviewer$/, '-REV').replace(/-writer$/, '-WR').replace(/-researcher$/, '-RES');
      short = short.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    }
    return PF.truncate(short, maxChars || 9);
  }

  function actionMeta(kind) { return ACTION_META[kind] || ACTION_META.work; }

  // ------------------------------------------------------------------ badges

  function drawBadge(ctx, text, x, y, opts) {
    const o = opts || {};
    const scale = o.scale || 1;
    const padX = o.padX === undefined ? 3 * scale : o.padX;
    const padY = o.padY === undefined ? 2 * scale : o.padY;
    const str = PF.truncate(text, o.maxChars || 24);
    const tw = PF.measure(str, scale);
    const w = o.width || (tw + padX * 2 + (o.accent ? 2 * scale : 0));
    const h = o.height || (7 * scale + padY * 2);
    let bx = Math.round(x);
    if (o.align === 'center') bx = Math.round(x - w / 2);
    else if (o.align === 'right') bx = Math.round(x - w);
    const by = Math.round(y);
    const border = o.border || '#2a201a';
    const bg = o.bg || '#fff7e6';
    if (o.shadow !== false) rect(ctx, bx + 1, by + 2, w, h, 'rgba(20,14,10,0.38)');
    rect(ctx, bx, by, w, h, border);
    rect(ctx, bx + 1, by + 1, w - 2, h - 2, bg);
    let tx = bx + padX;
    if (o.accent) { rect(ctx, bx + 1, by + 1, 2 * scale, h - 2, o.accent); tx += 2 * scale; }
    PF.draw(ctx, str, tx, by + padY + 1, { color: o.color || '#2b1c14', scale });
    return { x: bx, y: by, w, h };
  }

  function drawNameTag(ctx, x, y, text, opts) {
    const o = opts || {};
    const scale = o.scale || 2;
    return drawBadge(ctx, text, x, y, {
      align: 'center', bg: o.bg || '#f8ead0', border: '#2b201a', color: o.color || '#2b1c14',
      accent: o.accent || null, scale, maxChars: o.maxChars || (scale === 2 ? 9 : 14), padX: 3 * scale, padY: 2 * scale, shadow: true
    });
  }

  function drawNameTagClamped(ctx, x, y, text, opts) {
    const o = opts || {};
    const scale = o.scale || 2;
    const maxChars = o.maxChars || 9;
    const str = PF.truncate(text, maxChars);
    const padX = 3 * scale; const padY = 2 * scale;
    const w = PF.measure(str, scale) + padX * 2 + (o.accent ? 2 * scale : 0);
    const minX = o.minX === undefined ? 14 : o.minX;
    const maxX = o.maxX === undefined ? 1106 : o.maxX;
    const bx = Math.max(minX, Math.min(maxX - w, Math.round(x - w / 2)));
    return drawBadge(ctx, str, bx, y, {
      align: 'left', bg: o.bg || '#f8ead0', border: '#2b201a', color: o.color || '#2b1c14',
      accent: o.accent || null, scale, maxChars, padX, padY, shadow: true
    });
  }

  function drawBubble(ctx, lines, cx, bottomY, opts) {
    const o = opts || {};
    const scale = o.scale || 2;
    const padX = o.padX === undefined ? 4 * scale : o.padX;
    const padY = o.padY === undefined ? 3 * scale : o.padY;
    const arr = Array.isArray(lines) ? lines : [String(lines || '')];
    let maxW = 0;
    for (const l of arr) maxW = Math.max(maxW, PF.measure(l, scale));
    const w = Math.max(maxW + padX * 2 + (o.accent ? 2 * scale : 0), o.minWidth || 18 * scale);
    const lineH = 9 * scale;
    const h = arr.length * lineH + padY * 2 - scale;
    const bx = Math.round(cx - w / 2);
    const by = Math.round(bottomY - h);
    const border = o.border || '#2a201a';
    const bg = o.bg || '#fffaf0';
    // tail
    const tw = 3 * scale;
    rect(ctx, Math.round(cx - tw), Math.round(bottomY - 1), tw * 2, 2, border);
    rect(ctx, Math.round(cx - tw + 2), Math.round(bottomY + 1), tw * 2 - 4, 2, border);
    rect(ctx, Math.round(cx - 2), Math.round(bottomY + 3), 4, 3, border);
    rect(ctx, Math.round(cx - tw + 2), Math.round(bottomY - 1), tw * 2 - 4, 2, bg);
    rect(ctx, Math.round(cx - tw + 4), Math.round(bottomY + 1), tw * 2 - 8, 1, bg);
    // box
    rect(ctx, bx + 2, by + 3, w, h, 'rgba(20,14,10,0.32)');
    rect(ctx, bx, by, w, h, border);
    rect(ctx, bx + 1, by + 1, w - 2, h - 2, bg);
    let tx = bx + padX;
    if (o.accent) { rect(ctx, bx + 1, by + 1, 2 * scale, h - 2, o.accent); tx += 2 * scale; }
    for (let i = 0; i < arr.length; i++) {
      PF.draw(ctx, arr[i], tx, by + padY + i * lineH, { color: o.ink || '#2b1c14', scale, align: 'left' });
    }
    return { x: bx, y: by, w, h };
  }

  // -------------------------------------------------------------- characters

  function drawRobot(ctx, cx, baseline, app, opts) {
    const o = opts || {};
    const t = o.t || 0;
    const reduced = o.reducedMotion !== undefined ? Boolean(o.reducedMotion) : reducedMotionFlag;
    const walking = Boolean(o.walking);
    const step = walking && !reduced && Math.floor(t / 90) % 2 === 0 ? 2 : 0;
    const bob = reduced ? 0 : (walking ? (Math.floor(t / 105) % 2 === 1 ? -1 : 0) : (Math.sin(t / 700 + (o.seed || 0)) > 0.82 ? -1 : 0));
    const x = Math.round(cx); const y = Math.round(baseline) + bob;
    const accent = (app && app.accent) || '#3fa7d6';
    const metal = '#c8d1de'; const metalHi = '#e8eef4'; const metalMid = '#a9b5c8'; const metalSh = '#8f9bb0'; const metalDk = '#5f6c7d';
    const out = OUTLINE;
    // contact shadow
    rect(ctx, x - 11, y - 2, 22, 3, 'rgba(18,12,10,0.26)');
    rect(ctx, x - 7, y - 2, 14, 2, 'rgba(18,12,10,0.22)');
    // legs / treads with bevel highlights
    rect(ctx, x - 8, y - 11, 6, 10, out); rect(ctx, x + 2, y - 11, 6, 10, out);
    rect(ctx, x - 7, y - 10, 4, 7, metalDk); rect(ctx, x + 3, y - 10, 4, 7, metalDk);
    rect(ctx, x - 7, y - 10, 1, 6, metalSh); rect(ctx, x + 3, y - 10, 1, 6, metalSh);
    rect(ctx, x - 9 - (step ? 1 : 0), y - 4, 8, 4, out); rect(ctx, x + 1 + (step ? 1 : 0), y - 4, 8, 4, out);
    rect(ctx, x - 8 - (step ? 1 : 0), y - 4, 6, 3, '#39414f'); rect(ctx, x + 2 + (step ? 1 : 0), y - 4, 6, 3, '#39414f');
    rect(ctx, x - 8 - (step ? 1 : 0), y - 4, 6, 1, '#4b5668'); rect(ctx, x + 2 + (step ? 1 : 0), y - 4, 6, 1, '#4b5668');
    // torso casing
    rect(ctx, x - 11, y - 27, 22, 17, out);
    rect(ctx, x - 10, y - 26, 20, 15, metal);
    rect(ctx, x - 10, y - 26, 20, 3, metalHi);
    rect(ctx, x - 10, y - 14, 20, 3, metalSh);
    rect(ctx, x - 10, y - 26, 2, 14, metalHi);
    rect(ctx, x + 8, y - 26, 2, 14, metalSh);
    rect(ctx, x - 7, y - 21, 14, 7, '#5c687b');
    rect(ctx, x - 7, y - 21, 14, 1, '#7a8698');
    const ledPulse = reduced || Math.floor(t / 520) % 2 === 0;
    rect(ctx, x - 5, y - 20, 3, 3, '#5fe3ff'); rect(ctx, x - 1, y - 20, 3, 3, ledPulse ? '#f2c14e' : '#c79a2e'); rect(ctx, x + 3, y - 20, 3, 3, '#67d17a');
    rect(ctx, x - 10, y - 13, 20, 2, metalDk);
    for (let i = 0; i < 3; i++) rect(ctx, x - 4 + i * 4, y - 12, 2, 1, metalDk);
    rect(ctx, x - 10, y - 25, 3, 1, accent);
    // shoulder pads + arms with bevels and hands
    rect(ctx, x - 15, y - 25, 5, 10, out); rect(ctx, x + 10, y - 25, 5, 10, out);
    rect(ctx, x - 14, y - 24, 3, 8, metalMid); rect(ctx, x + 11, y - 24, 3, 8, metalSh);
    rect(ctx, x - 14, y - 24, 3, 1, metalHi); rect(ctx, x + 11, y - 24, 3, 1, metalMid);
    rect(ctx, x - 15, y - 16, 4, 4, out); rect(ctx, x + 11, y - 16, 4, 4, out);
    rect(ctx, x - 14, y - 15, 3, 3, metalHi); rect(ctx, x + 11, y - 15, 3, 3, metalMid);
    // neck + collar
    rect(ctx, x - 4, y - 30, 8, 4, out); rect(ctx, x - 3, y - 30, 6, 3, metalDk);
    rect(ctx, x - 3, y - 30, 2, 1, metalSh);
    // head casing
    rect(ctx, x - 11, y - 45, 22, 16, out);
    rect(ctx, x - 10, y - 44, 20, 14, metal);
    rect(ctx, x - 10, y - 44, 20, 3, metalHi);
    rect(ctx, x - 10, y - 33, 20, 3, metalSh);
    rect(ctx, x - 10, y - 44, 2, 12, metalHi);
    rect(ctx, x + 8, y - 44, 2, 12, metalSh);
    rect(ctx, x - 9, y - 38, 2, 2, out); rect(ctx, x + 7, y - 38, 2, 2, out);
    // visor with glass reflection + scanline
    rect(ctx, x - 7, y - 41, 14, 8, out);
    rect(ctx, x - 6, y - 40, 12, 6, '#192235');
    rect(ctx, x - 6, y - 40, 12, 1, '#2a3a55');
    rect(ctx, x - 5, y - 39, 2, 1, 'rgba(180,230,255,0.35)');
    const scan = reduced ? 0 : Math.floor(t / 170) % 5;
    rect(ctx, x - 5, y - 39 + scan, 10, 1, 'rgba(95,227,255,0.18)');
    // eyes
    const blink = !reduced && Math.floor(t / 220 + 3) % 37 === 0;
    if (blink) {
      rect(ctx, x - 5, y - 37, 3, 1, '#5fe3ff'); rect(ctx, x + 2, y - 37, 3, 1, '#5fe3ff');
    } else {
      rect(ctx, x - 6, y - 39, 4, 4, '#5fe3ff'); rect(ctx, x + 2, y - 39, 4, 4, '#5fe3ff');
      rect(ctx, x - 5, y - 38, 2, 2, '#d8fbff'); rect(ctx, x + 3, y - 38, 2, 2, '#d8fbff');
      rect(ctx, x - 6, y - 36, 4, 1, '#2f8fbf'); rect(ctx, x + 2, y - 36, 4, 1, '#2f8fbf');
    }
    const mouth = Boolean(o.talking) && !reduced && Math.floor(t / 110) % 2 === 0;
    rect(ctx, x - 3, y - 34, 6, mouth ? 2 : 1, '#5fe3ff');
    if (mouth) rect(ctx, x - 2, y - 33, 4, 1, '#2f8fbf');
    // ears + antenna (pulse)
    rect(ctx, x - 14, y - 40, 4, 7, out); rect(ctx, x + 10, y - 40, 4, 7, out);
    rect(ctx, x - 13, y - 39, 3, 5, metalSh); rect(ctx, x + 10, y - 39, 3, 5, metalDk);
    rect(ctx, x - 13, y - 39, 1, 3, metal);
    rect(ctx, x - 2, y - 51, 4, 6, out); rect(ctx, x - 1, y - 50, 2, 5, metalDk);
    rect(ctx, x - 1, y - 50, 1, 4, metalSh);
    rect(ctx, x - 4, y - 55, 8, 5, out);
    const antennaPulse = reduced || Math.floor(t / 480) % 2 === 0;
    rect(ctx, x - 3, y - 54, 6, 3, antennaPulse ? '#e0645a' : '#9c3b3b');
    rect(ctx, x - 2, y - 54, 2, 1, antennaPulse ? '#ffb1a9' : '#c96b63');
    if (o.selected) {
      const col = '#ffe06a'; const bx = x - 17; const by = y - 59;
      rect(ctx, bx, by, 6, 3, col); rect(ctx, bx, by, 3, 6, col);
      rect(ctx, bx + 28, by, 6, 3, col); rect(ctx, bx + 31, by, 3, 6, col);
      rect(ctx, bx, y + 2, 6, 3, col); rect(ctx, bx, y - 1, 3, 6, col);
      rect(ctx, bx + 28, y + 2, 6, 3, col); rect(ctx, bx + 31, y - 1, 3, 6, col);
    }
  }

  /**
   * Larger pixel character (~24x44, 1.35x v1) with outline, shading and poses.
   * opts: {t, seed, walking, facing, selected, talking, pose, sitting, handUp, noBlink, blink}
   */
  function drawCharacter(ctx, cx, baseline, app, opts) {
    const o = opts || {};
    const a = app || {};
    const role = a.role || 'employee';
    if (role === 'operator') { drawRobot(ctx, cx, baseline, a, o); return; }
    const t = o.t || 0;
    const seed = o.seed || 0;
    const walking = Boolean(o.walking);
    const pose = o.pose || '';
    const sitting = Boolean(o.sitting);
    const reduced = o.reducedMotion !== undefined ? Boolean(o.reducedMotion) : reducedMotionFlag;
    const frame = characterFrame(t, seed, walking, reduced);
    const bob = frame.bob;
    const x = Math.round(cx);
    const y = Math.round(baseline) + bob;
    const facing = o.facing || 0;
    const look = facing < 0 ? -1 : facing > 0 ? 1 : 0;

    const skin = a.skin || '#eab88f';
    const skinHi = shade(skin, 0.16);
    const skinSh = shade(skin, -0.18);
    const hair = a.hairColor || '#3b2416';
    const hairHi = shade(hair, 0.25);
    const hairSh = shade(hair, -0.2);
    const shirt = a.shirt || '#3f7cac';
    const accent = a.accent || shirt;
    const suit = Boolean(a.suit);
    const roleJacket = role === 'librarian' ? '#7c4b5f' : role === 'intern' ? shade(shirt, 0.05) : role === 'assistant' ? '#394a66' : null;
    const jacket = suit ? shade(shirt, -0.38) : (roleJacket || shirt);
    const jacketHi = shade(jacket, 0.2);
    const jacketSh = shade(jacket, -0.25);
    const pants = a.pants || '#2f3542';
    const pantsHi = shade(pants, 0.18);
    const pantsSh = shade(pants, -0.22);
    const shoes = a.shoes || '#1d1d22';
    const shoesHi = shade(shoes, 0.3);
    const shoeSole = shade(shoes, -0.35);
    const blink = o.blink !== undefined ? o.blink : (!reduced && !o.noBlink && Math.floor(t / 140 + seed * 5) % 43 === 0);
    const talking = Boolean(o.talking);
    const capColor = a.capColor || a.hatColor || '#b33a3a';
    const hatColor = a.hatColor || capColor;
    const accessory = a.accessory || 'none';
    const accessoryColor = a.accessoryColor || '#c0504d';
    const canFacial = !a.female && !a.beard && role !== 'librarian' && role !== 'operator' && role !== 'supreme';
    const fh = canFacial
      ? (a.facialHair || ((a.seed || 0) % 7 === 0 ? 'full' : ((a.seed || 0) % 11 === 0 ? 'mustache' : 'none')))
      : 'none';
    const isBearded = fh === 'full';
    const hasMustache = fh === 'mustache' || fh === 'walrus' || fh === 'goatee' || fh === 'full';
    const longHair = a.hairStyle === 'long' && !a.hat;
    const hairVisible = a.hairStyle !== 'bald' && !['crown', 'tophat', 'cap', 'capback', 'headset', 'beanie', 'cowboy', 'strawhat', 'bucket', 'visor', 'beret', 'bandana'].includes(a.hat);

    // ground shadow (flattened ellipse with a darker core for contact)
    rect(ctx, x - 10, y - 2, 20, 3, 'rgba(18,12,10,0.22)');
    rect(ctx, x - 7, y - 2, 14, 2, 'rgba(18,12,10,0.28)');
    // v15: rare/special costume completely replaces the regular outfit silhouette.
    const special = SPECIALS.includes(a.special) ? a.special : null;
    if (special) {
      drawSpecialSmall(ctx, x, y, a, o, frame, special, { reduced, talking, blink, t });
      if (o.selected) {
        const col = '#ffe06a'; const bx = x - 16; const by = y - 62;
        rect(ctx, bx, by, 6, 3, col); rect(ctx, bx, by, 3, 6, col);
        rect(ctx, bx + 26, by, 6, 3, col); rect(ctx, bx + 29, by, 3, 6, col);
        rect(ctx, bx, y + 2, 6, 3, col); rect(ctx, bx, y - 1, 3, 6, col);
        rect(ctx, bx + 26, y + 2, 6, 3, col); rect(ctx, bx + 29, y - 1, 3, 6, col);
      }
      return;
    }
    // warm rim light from the top-left (pixel-art QA: one light source)
    const rimLight = (col) => shade(col, 0.42);
    const rim = rimLight(jacket);

    // cape behind (supreme)
    if (role === 'supreme') {
      rect(ctx, x - 14, y - 27, 28, 22, OUTLINE);
      rect(ctx, x - 13, y - 26, 26, 20, '#8a2f3a');
      rect(ctx, x - 13, y - 26, 4, 20, '#b4414e');
      rect(ctx, x + 9, y - 26, 4, 20, '#65202c');
      rect(ctx, x - 13, y - 8, 26, 3, '#f2c14e');
      rect(ctx, x - 12, y - 5, 24, 1, '#b9842c');
    }

    // long hair behind torso
    if (longHair) {
      const sway = frame.hairSway;
      rect(ctx, x - 12 + sway, y - 42, 6, 23, OUTLINE);
      rect(ctx, x + 6 + sway, y - 42, 6, 23, OUTLINE);
      rect(ctx, x - 11 + sway, y - 41, 4, 21, hair);
      rect(ctx, x + 7 + sway, y - 41, 4, 21, hair);
      rect(ctx, x - 11 + sway, y - 41, 2, 10, hairHi);
      rect(ctx, x + 9 + sway, y - 41, 2, 14, hairSh);
    }

    // legs / sitting
    if (sitting) {
      rect(ctx, x - 10, y - 14, 20, 9, OUTLINE);
      rect(ctx, x - 9, y - 13, 18, 7, pants);
      rect(ctx, x - 9, y - 13, 18, 2, pantsHi);
      rect(ctx, x - 9, y - 6, 18, 1, pantsSh);
    } else {
      const lStep = frame.swing; const rStep = -frame.swing;
      const lLift = frame.liftL; const rLift = frame.liftR;
      // left leg
      rect(ctx, x - 9 + lStep, y - 12 + lLift, 8, 13, OUTLINE);
      rect(ctx, x - 8 + lStep, y - 11 + lLift, 6, 8, pants);
      rect(ctx, x - 8 + lStep, y - 11 + lLift, 2, 7, pantsHi);
      rect(ctx, x - 4 + lStep, y - 9 + lLift, 2, 5, pantsSh);
      rect(ctx, x - 10 + lStep, y - 4 + lLift, 9, 5, OUTLINE);
      rect(ctx, x - 9 + lStep, y - 4 + lLift, 7, 3, shoes);
      rect(ctx, x - 9 + lStep, y - 4 + lLift, 7, 1, shoesHi);
      rect(ctx, x - 9 + lStep, y - 1 + lLift, 7, 1, shoeSole);
      // right leg
      rect(ctx, x + 1 + rStep, y - 12 + rLift, 8, 13, OUTLINE);
      rect(ctx, x + 2 + rStep, y - 11 + rLift, 6, 8, pants);
      rect(ctx, x + 2 + rStep, y - 11 + rLift, 2, 7, pantsHi);
      rect(ctx, x + 6 + rStep, y - 9 + rLift, 2, 5, pantsSh);
      rect(ctx, x + 1 + rStep, y - 4 + rLift, 9, 5, OUTLINE);
      rect(ctx, x + 2 + rStep, y - 4 + rLift, 7, 3, shoes);
      rect(ctx, x + 2 + rStep, y - 4 + rLift, 7, 1, shoesHi);
      rect(ctx, x + 2 + rStep, y - 1 + rLift, 7, 1, shoeSole);
    }

    // torso
    rect(ctx, x - 10, y - 27, 20, 16, OUTLINE);
    rect(ctx, x - 9, y - 26, 18, 14, jacket);
    rect(ctx, x - 9, y - 26, 3, 14, jacketHi);
    rect(ctx, x + 6, y - 26, 3, 14, jacketSh);
    rect(ctx, x - 9, y - 26, 18, 2, shade(jacket, 0.12));
    rect(ctx, x - 9, y - 13, 18, 2, shade(pants, -0.35));
    // rim light + fabric folds (top-left key light)
    rect(ctx, x - 9, y - 25, 2, 2, rim);
    rect(ctx, x - 6, y - 22, 1, 7, jacketSh);
    rect(ctx, x + 4, y - 18, 3, 1, jacketSh);
    rect(ctx, x - 7, y - 14, 14, 1, jacketSh);
    // shirt / tie / details
    if (suit) {
      rect(ctx, x - 3, y - 26, 6, 11, accent);
      rect(ctx, x - 2, y - 26, 4, 2, '#fff7e6');
      rect(ctx, x - 1, y - 24, 2, 8, a.tie || shade(accent, -0.35));
      rect(ctx, x - 2, y - 24, 4, 2, a.tie || shade(accent, -0.35));
    } else if (role === 'librarian') {
      rect(ctx, x - 4, y - 26, 8, 4, '#f2e6d0');
      rect(ctx, x - 1, y - 22, 2, 8, '#c9b79c');
      rect(ctx, x - 3, y - 20, 2, 2, '#f2c14e'); rect(ctx, x - 3, y - 16, 2, 2, '#f2c14e');
      rect(ctx, x - 9, y - 16, 18, 2, shade('#7c4b5f', 0.22));
    } else if (role === 'intern') {
      rect(ctx, x - 2, y - 26, 4, 2, skin);
      rect(ctx, x - 1, y - 24, 2, 6, accent);
      rect(ctx, x + 2, y - 20, 4, 5, '#fff7e6'); // lanyard badge
      rect(ctx, x + 3, y - 18, 2, 2, '#e0645a');
    } else {
      rect(ctx, x - 2, y - 26, 4, 2, skin);
      rect(ctx, x - 1, y - 24, 2, 4, shade(shirt, 0.3));
    }
    if (a.badge) rect(ctx, x + 4, y - 22, 3, 3, '#f2c14e');
    // librarian little cardigan buttons
    if (role === 'librarian') { rect(ctx, x + 1, y - 18, 2, 2, '#e6d3b3'); rect(ctx, x + 1, y - 15, 2, 2, '#e6d3b3'); }
    // v12: shirt patterns and outfit details
    const jd = shade(jacket, -0.16); const jl = shade(jacket, 0.2);
    if (!suit) {
      if (a.shirtPattern === 'stripe') {
        rect(ctx, x - 8, y - 22, 16, 2, jl); rect(ctx, x - 8, y - 17, 16, 2, jl);
      } else if (a.shirtPattern === 'pocket') {
        rect(ctx, x + 2, y - 21, 5, 5, jl); rect(ctx, x + 2, y - 21, 5, 1, jd); rect(ctx, x + 3, y - 16, 4, 1, jd);
      } else if (a.shirtPattern === 'dots') {
        rect(ctx, x - 5, y - 21, 2, 2, jl); rect(ctx, x + 1, y - 17, 2, 2, jl); rect(ctx, x + 5, y - 22, 2, 2, jl); rect(ctx, x - 3, y - 15, 2, 1, jl);
      } else if (a.shirtPattern === 'placket') {
        rect(ctx, x - 1, y - 24, 2, 10, jd); rect(ctx, x, y - 21, 1, 1, '#fff7e6'); rect(ctx, x, y - 17, 1, 1, '#fff7e6');
      } else if (a.shirtPattern === 'plaid') {
        rect(ctx, x - 8, y - 23, 16, 1, jl); rect(ctx, x - 8, y - 18, 16, 1, jl);
        rect(ctx, x - 5, y - 25, 1, 12, jd); rect(ctx, x + 2, y - 25, 1, 12, jd);
      } else if (a.shirtPattern === 'vstripe') {
        for (let xx = x - 7; xx <= x + 5; xx += 4) rect(ctx, xx, y - 25, 2, 12, jl);
      }
    }
    if (accessory === 'vest') {
      rect(ctx, x - 9, y - 26, 5, 13, shade(jacket, -0.3)); rect(ctx, x + 4, y - 26, 5, 13, shade(jacket, -0.3));
      rect(ctx, x - 5, y - 24, 1, 9, jd); rect(ctx, x + 4, y - 24, 1, 9, jd);
      rect(ctx, x - 9, y - 26, 5, 1, jl); rect(ctx, x + 4, y - 26, 5, 1, jl);
      rect(ctx, x - 5, y - 19, 1, 1, '#f2c14e'); rect(ctx, x + 4, y - 19, 1, 1, '#f2c14e');
    } else if (accessory === 'scarf') {
      rect(ctx, x - 9, y - 27, 18, 4, OUTLINE); rect(ctx, x - 8, y - 26, 16, 2, accessoryColor);
      rect(ctx, x + 3, y - 25, 4, 11, OUTLINE); rect(ctx, x + 4, y - 24, 2, 9, accessoryColor); rect(ctx, x + 4, y - 21, 2, 1, shade(accessoryColor, -0.25));
    } else if (accessory === 'collar') {
      rect(ctx, x - 4, y - 26, 4, 3, '#f7f1e4'); rect(ctx, x + 1, y - 26, 4, 3, '#f7f1e4');
      rect(ctx, x - 3, y - 25, 2, 2, '#d9cfbc'); rect(ctx, x + 2, y - 25, 2, 2, '#d9cfbc');
    } else if (accessory === 'hoodie') {
      rect(ctx, x - 9, y - 27, 18, 4, OUTLINE); rect(ctx, x - 8, y - 26, 16, 2, shade(jacket, 0.16));
      rect(ctx, x - 2, y - 23, 1, 6, '#e8e1d1'); rect(ctx, x + 2, y - 23, 1, 6, '#e8e1d1');
      rect(ctx, x - 5, y - 16, 10, 3, jd); rect(ctx, x - 4, y - 15, 8, 1, jl);
    } else if (accessory === 'apron') {
      rect(ctx, x - 7, y - 22, 14, 10, OUTLINE); rect(ctx, x - 6, y - 21, 12, 8, accessoryColor);
      rect(ctx, x - 6, y - 21, 12, 1, shade(accessoryColor, 0.25));
      rect(ctx, x - 4, y - 27, 1, 6, accessoryColor); rect(ctx, x + 4, y - 27, 1, 6, accessoryColor);
      rect(ctx, x - 3, y - 18, 6, 3, shade(accessoryColor, -0.25));
    } else if (accessory === 'suspenders') {
      rect(ctx, x - 5, y - 26, 2, 13, accessoryColor); rect(ctx, x + 4, y - 26, 2, 13, accessoryColor);
      rect(ctx, x - 5, y - 14, 2, 1, '#f2c14e'); rect(ctx, x + 4, y - 14, 2, 1, '#f2c14e');
    } else if (accessory === 'bowtie') {
      rect(ctx, x - 5, y - 27, 4, 3, OUTLINE); rect(ctx, x + 2, y - 27, 4, 3, OUTLINE);
      rect(ctx, x - 4, y - 26, 3, 1, accessoryColor); rect(ctx, x + 2, y - 26, 3, 1, accessoryColor);
      rect(ctx, x - 1, y - 27, 2, 2, shade(accessoryColor, -0.2));
    } else if (accessory === 'badge') {
      rect(ctx, x + 3, y - 21, 4, 4, OUTLINE); rect(ctx, x + 4, y - 20, 2, 2, '#f2c14e'); rect(ctx, x + 4, y - 20, 1, 1, '#fff3c4');
    } else if (accessory === 'lanyard') {
      rect(ctx, x - 3, y - 27, 1, 5, accessoryColor); rect(ctx, x + 2, y - 27, 1, 5, accessoryColor);
      rect(ctx, x - 2, y - 23, 1, 2, accessoryColor); rect(ctx, x + 1, y - 23, 1, 2, accessoryColor);
      rect(ctx, x - 2, y - 22, 5, 6, OUTLINE); rect(ctx, x - 1, y - 21, 3, 4, '#fff7e6');
      rect(ctx, x - 1, y - 21, 3, 1, accessoryColor); rect(ctx, x, y - 19, 1, 2, '#6f7f8f');
    } else if (accessory === 'cardigan') {
      const cc = accessoryColor; const cch = shade(cc, 0.25); const ccs = shade(cc, -0.25);
      rect(ctx, x - 10, y - 26, 4, 14, OUTLINE); rect(ctx, x + 6, y - 26, 4, 14, OUTLINE);
      rect(ctx, x - 9, y - 25, 3, 12, cc); rect(ctx, x + 6, y - 25, 3, 12, cc);
      rect(ctx, x - 9, y - 25, 1, 11, cch); rect(ctx, x + 8, y - 25, 1, 11, ccs);
      rect(ctx, x - 6, y - 24, 2, 8, cc); rect(ctx, x + 4, y - 24, 2, 8, cc);
      rect(ctx, x - 5, y - 21, 1, 1, '#f2c14e'); rect(ctx, x - 5, y - 18, 1, 1, '#f2c14e');
    } else if (accessory === 'bomber') {
      const bc = accessoryColor; const bch = shade(bc, 0.24); const bcs = shade(bc, -0.28);
      rect(ctx, x - 11, y - 27, 22, 16, OUTLINE); rect(ctx, x - 10, y - 26, 20, 14, bc);
      rect(ctx, x - 10, y - 26, 3, 13, bch); rect(ctx, x + 7, y - 26, 3, 13, bcs);
      rect(ctx, x - 10, y - 26, 20, 2, bch); rect(ctx, x - 10, y - 14, 20, 2, bcs);
      rect(ctx, x - 1, y - 25, 1, 11, '#d9c27a'); rect(ctx, x + 2, y - 21, 4, 1, bcs); rect(ctx, x + 2, y - 17, 4, 1, bcs);
    }

    // satchel for interns (strap + bag at right hip)
    if (role === 'intern') {
      rect(ctx, x + 2, y - 25, 3, 2, '#5a3823');
      rect(ctx, x + 1, y - 23, 3, 2, '#5a3823');
      rect(ctx, x - 1, y - 21, 3, 2, '#5a3823');
      rect(ctx, x - 3, y - 19, 3, 2, '#5a3823');
      rect(ctx, x - 5, y - 17, 3, 2, '#5a3823');
      rect(ctx, x - 13, y - 16, 8, 10, OUTLINE);
      rect(ctx, x - 12, y - 15, 6, 8, '#a86a38');
      rect(ctx, x - 12, y - 15, 6, 3, '#c98d54');
      rect(ctx, x - 9, y - 13, 2, 2, '#f2c14e');
    }

    // arms and poses
    const armSwing = frame.armSwing;
    const drawArm = (side, mode) => {
      // side: -1 left, +1 right; mode: 'down' | 'up' | 'point' | 'phone' | 'hold' | 'wave'
      if (mode === 'up' || mode === 'wave') {
        const waveX = mode === 'wave' ? (Math.floor(t / 180) % 2 === 0 ? 1 : -1) : 0;
        const ax = side < 0 ? x - 14 : x + 11;
        rect(ctx, ax, y - 42, 4, 17, OUTLINE);
        rect(ctx, ax + 1, y - 41, 2, 15, jacket);
        rect(ctx, ax + (side < 0 ? 1 : 2), y - 38, 1, 9, jacketSh);
        rect(ctx, ax - 1 + (side > 0 ? waveX : -waveX), y - 47, 6, 6, OUTLINE);
        rect(ctx, ax + (side > 0 ? waveX : -waveX), y - 46, 4, 4, skin);
        rect(ctx, ax + (side > 0 ? waveX : -waveX), y - 46, 2, 2, skinHi);
        return;
      }
      if (mode === 'point') {
        const dir = side > 0 ? 1 : -1;
        const ax = side > 0 ? x + 8 : x - 22;
        rect(ctx, ax, y - 25, 14, 6, OUTLINE);
        rect(ctx, ax + 1, y - 24, 12, 4, jacket);
        rect(ctx, ax + 1, y - 24, 12, 1, jacketHi);
        rect(ctx, side > 0 ? ax + 13 : ax - 2, y - 25, 4, 6, OUTLINE);
        rect(ctx, side > 0 ? ax + 13 : ax - 1, y - 24, 3, 4, skin);
        void dir;
        return;
      }
      if (mode === 'phone') {
        // bent arm holding phone at ear (right side)
        rect(ctx, x + 7, y - 37, 6, 14, OUTLINE);
        rect(ctx, x + 8, y - 36, 4, 12, jacket);
        rect(ctx, x + 8, y - 36, 1, 8, jacketHi);
        rect(ctx, x + 8, y - 43, 6, 7, OUTLINE);
        rect(ctx, x + 9, y - 42, 4, 5, skin);
        if (side > 0) {
          rect(ctx, x + 10, y - 47, 5, 9, OUTLINE);
          rect(ctx, x + 11, y - 46, 3, 7, '#2b2f3d');
          rect(ctx, x + 11, y - 44, 3, 2, '#5fe3ff');
        }
        return;
      }
      if (mode === 'hold') {
        rect(ctx, x + 7, y - 27, 6, 11, OUTLINE);
        rect(ctx, x + 8, y - 26, 4, 9, jacket);
        rect(ctx, x + 8, y - 26, 1, 6, jacketHi);
        rect(ctx, x + 7, y - 20, 7, 5, OUTLINE);
        rect(ctx, x + 8, y - 19, 5, 3, skin);
        rect(ctx, x + 8, y - 19, 2, 1, skinHi);
        return;
      }
      // down
      const ay = y - 25 + (side > 0 ? -armSwing : armSwing);
      const ax = side < 0 ? x - 14 : x + 10;
      rect(ctx, ax, ay, 4, 12, OUTLINE);
      rect(ctx, ax + 1, ay + 1, 2, 10, jacket);
      rect(ctx, ax + 1, ay + 1, 1, 7, side < 0 ? jacketHi : jacketSh);
      rect(ctx, ax, ay + 11, 4, 5, OUTLINE);
      rect(ctx, ax + 1, ay + 11, 2, 3, skin);
      rect(ctx, ax + 1, ay + 11, 2, 1, skinHi);
      // cuff shadow
      rect(ctx, ax + 1, ay + 9, 2, 1, jacketSh);
    };

    if (pose === 'stretch') { drawArm(-1, 'up'); drawArm(1, 'up'); }
    else if (pose === 'phone') { drawArm(-1, 'down'); drawArm(1, 'phone'); }
    else if (pose === 'hold') { drawArm(-1, 'down'); drawArm(1, 'hold'); }
    else if (pose === 'wave') { drawArm(-1, 'down'); drawArm(1, 'wave'); }
    else if (pose === 'point') {
      if (facing >= 0) { drawArm(-1, 'down'); drawArm(1, 'point'); }
      else { drawArm(-1, 'point'); drawArm(1, 'down'); }
    } else if (pose === 'gaze') {
      drawArm(-1, 'down');
      // right hand shading eyes
      rect(ctx, x + 6, y - 38, 5, 13, OUTLINE);
      rect(ctx, x + 7, y - 37, 3, 11, jacket);
      rect(ctx, x + 5, y - 43, 8, 6, OUTLINE);
      rect(ctx, x + 6, y - 42, 6, 4, skin);
    } else if (pose === 'carry') {
      // both arms forward/bent for holding memo
      drawArm(-1, 'down'); drawArm(1, 'hold');
    } else {
      drawArm(-1, 'down'); drawArm(1, 'down');
    }

    // neck
    rect(ctx, x - 4, y - 30, 8, 5, OUTLINE);
    rect(ctx, x - 3, y - 30, 6, 4, skinSh);
    rect(ctx, x - 3, y - 30, 6, 1, shade(skin, -0.34));

    // head outline + ears + face (v14: gender + face shape bands)
    const female = Boolean(a.female);
    const faceShape = FACE_SHAPES.includes(a.face) ? a.face : 'oval';
    rect(ctx, x - 11, y - 37, 3, 6, OUTLINE); rect(ctx, x + 8, y - 37, 3, 6, OUTLINE);
    rect(ctx, x - 10, y - 36, 2, 4, skinSh); rect(ctx, x + 8, y - 36, 2, 4, skinSh);
    const faceBands = female
      ? ({
        oval: [[-44, 9, 10], [-35, 5, 9], [-30, 3, 8]],
        square: [[-44, 9, 10], [-35, 5, 10], [-30, 3, 9]],
        round: [[-44, 8, 10], [-36, 5, 10], [-31, 4, 8]],
        soft: [[-44, 8, 10], [-36, 4, 9], [-32, 3, 8], [-29, 2, 7]],
        heart: [[-44, 8, 10], [-36, 4, 10], [-32, 3, 8], [-29, 2, 6]],
        long: [[-44, 9, 10], [-35, 4, 9], [-31, 3, 8], [-28, 1, 7]]
      }[faceShape] || [[-44, 9, 10], [-35, 5, 9], [-30, 3, 8]])
      : ({
        oval: [[-44, 10, 10], [-34, 4, 10], [-30, 3, 9]],
        square: [[-44, 12, 10], [-32, 5, 10]],
        round: [[-44, 9, 10], [-35, 6, 10], [-29, 2, 8]],
        soft: [[-44, 9, 10], [-35, 4, 9], [-31, 4, 9]],
        heart: [[-44, 9, 10], [-35, 4, 9], [-31, 3, 8], [-28, 1, 6]],
        long: [[-45, 11, 9], [-34, 4, 9], [-30, 3, 8]]
      }[faceShape] || [[-44, 10, 10], [-34, 4, 10], [-30, 3, 9]]);
    for (const [by, rows, half] of faceBands) rect(ctx, x - half, y + by, half * 2, rows, OUTLINE);
    for (let bi = 0; bi < faceBands.length; bi++) {
      const [by, rows, half] = faceBands[bi];
      const top = bi === 0 ? 1 : 0; const bottom = bi === faceBands.length - 1 ? 1 : 0;
      const hRows = rows - top - bottom;
      if (hRows > 0) rect(ctx, x - half + 1, y + by + top, half * 2 - 2, hRows, skin);
    }
    rect(ctx, x - 8, y - 43, 16, 2, skinHi);
    rect(ctx, x - 8, y - 43, 2, 2, shade(skin, 0.3));
    rect(ctx, x - 6, y - 29, 12, 1, skinSh);
    rect(ctx, x - 7, y - 32, 2, 4, skinHi);
    rect(ctx, x + 6, y - 36, 2, 5, shade(skin, -0.12));
    rect(ctx, x - 5, y - 31, 10, 1, shade(skin, -0.1));
    if (female) { rect(ctx, x - 8, y - 33, 3, 1, 'rgba(224,122,122,0.26)'); rect(ctx, x + 5, y - 33, 3, 1, 'rgba(224,122,122,0.26)'); }

    // hair
    const style = a.hairStyle || 'short';
    if (hairVisible) {
      rect(ctx, x - 10, y - 46, 20, 6, OUTLINE);
      rect(ctx, x - 9, y - 45, 18, 5, hair);
      rect(ctx, x - 6, y - 45, 9, 2, hairHi);
      rect(ctx, x - 8, y - 44, 3, 1, shade(hair, 0.42));
      rect(ctx, x + 5, y - 45, 4, 4, hairSh);
      rect(ctx, x + 1, y - 43, 4, 2, hairSh);
      // sides + fringe
      rect(ctx, x - 10, y - 41, 4, 7, OUTLINE); rect(ctx, x + 6, y - 41, 4, 7, OUTLINE);
      rect(ctx, x - 9, y - 41, 2, 6, hair); rect(ctx, x + 7, y - 41, 2, 6, hair);
      if (style === 'side') {
        rect(ctx, x - 9, y - 41, 9, 3, hair);
        rect(ctx, x - 9, y - 39, 4, 2, hair);
        rect(ctx, x - 5, y - 40, 2, 2, hairHi);
      } else if (style === 'long') {
        rect(ctx, x - 9, y - 41, 4, 4, hair);
        rect(ctx, x + 5, y - 41, 4, 4, hair);
      } else if (style === 'bun') {
        rect(ctx, x - 6, y - 52, 12, 7, OUTLINE);
        rect(ctx, x - 5, y - 51, 10, 5, hair);
        rect(ctx, x - 3, y - 51, 5, 2, hairHi);
        rect(ctx, x - 9, y - 41, 3, 3, hair); rect(ctx, x + 6, y - 41, 3, 3, hair);
      } else if (style === 'spiky') {
        rect(ctx, x - 8, y - 50, 4, 5, OUTLINE); rect(ctx, x - 7, y - 49, 2, 4, hair);
        rect(ctx, x - 2, y - 52, 4, 7, OUTLINE); rect(ctx, x - 1, y - 51, 2, 6, hair);
        rect(ctx, x + 4, y - 50, 4, 5, OUTLINE); rect(ctx, x + 5, y - 49, 2, 4, hair);
        rect(ctx, x - 9, y - 41, 4, 4, hair);
      } else if (style === 'curly') {
        for (const [ox, oy, ow, oh] of [[-10, -47, 5, 5], [-6, -49, 5, 5], [-1, -50, 5, 5], [4, -49, 5, 5], [8, -47, 4, 5], [-11, -42, 4, 4], [8, -42, 4, 4]]) {
          rect(ctx, x + ox - 1, y + oy - 1, ow + 2, oh + 2, OUTLINE); rect(ctx, x + ox, y + oy, ow, oh, hair);
        }
        rect(ctx, x - 6, y - 47, 5, 2, hairHi); rect(ctx, x + 2, y - 46, 4, 2, hairHi);
        rect(ctx, x - 9, y - 39, 3, 4, hair); rect(ctx, x + 6, y - 39, 3, 4, hair);
      } else if (style === 'ponytail') {
        const sw = frame.hairSway;
        rect(ctx, x - 10, y - 48, 20, 7, OUTLINE); rect(ctx, x - 9, y - 47, 18, 5, hair);
        rect(ctx, x - 7, y - 47, 9, 2, hairHi); rect(ctx, x + 5, y - 47, 4, 4, hairSh);
        const side = look < 0 ? 1 : -1;
        const tx = side > 0 ? x + 8 : x - 16;
        rect(ctx, tx + sw, y - 43, 8, 15, OUTLINE); rect(ctx, tx + 1 + sw, y - 42, 6, 13, hair);
        rect(ctx, tx + 2 + sw, y - 40, 2, 7, hairHi);
        rect(ctx, x - 9, y - 41, 3, 4, hair); rect(ctx, x + 6, y - 41, 3, 3, hair);
      } else if (style === 'braids') {
        for (const side of [-1, 1]) {
          const bx = side < 0 ? x - 12 : x + 8;
          rect(ctx, bx - 1, y - 42, 6, 4, OUTLINE); rect(ctx, bx, y - 41, 4, 2, hair);
          for (let k = 0; k < 3; k++) {
            rect(ctx, bx, y - 39 + k * 4, 4, 4, OUTLINE);
            rect(ctx, bx + 1, y - 38 + k * 4, 2, 2, k % 2 ? hairHi : hair);
          }
        }
        rect(ctx, x - 9, y - 45, 18, 5, hair); rect(ctx, x - 6, y - 45, 8, 2, hairHi);
      } else if (style === 'buzz') {
        rect(ctx, x - 9, y - 46, 18, 4, OUTLINE); rect(ctx, x - 8, y - 45, 16, 2, hair);
        for (let i = 0; i < 5; i++) rect(ctx, x - 7 + i * 3, y - 42 + (i % 2), 2, 1, hairSh);
      } else if (style === 'afro') {
        rect(ctx, x - 13, y - 50, 26, 14, OUTLINE);
        rect(ctx, x - 12, y - 49, 12, 10, hair); rect(ctx, x + 1, y - 51, 12, 12, hair);
        rect(ctx, x - 9, y - 51, 7, 6, hair); rect(ctx, x + 4, y - 53, 7, 6, hair);
        rect(ctx, x - 11, y - 46, 5, 4, hairHi); rect(ctx, x + 3, y - 49, 4, 3, hairHi);
        rect(ctx, x + 8, y - 44, 4, 6, hairSh);
        rect(ctx, x - 8, y - 40, 16, 4, hair); rect(ctx, x - 7, y - 40, 6, 2, hairHi);
      } else if (style === 'wavy') {
        rect(ctx, x - 10, y - 47, 20, 7, OUTLINE); rect(ctx, x - 9, y - 46, 18, 5, hair);
        rect(ctx, x - 8, y - 46, 6, 2, hairHi); rect(ctx, x + 2, y - 45, 6, 2, hairHi);
        for (let k = 0; k < 3; k++) { rect(ctx, x - 9 + k * 6, y - 41, 5, 3, hair); rect(ctx, x - 7 + k * 6, y - 40, 3, 1, hairSh); }
        rect(ctx, x - 10, y - 38, 3, 5, hair); rect(ctx, x + 7, y - 38, 3, 5, hair);
      } else if (style === 'mohawk') {
        rect(ctx, x - 3, y - 54, 6, 16, OUTLINE);
        rect(ctx, x - 2, y - 53, 4, 13, hair);
        rect(ctx, x - 1, y - 54, 2, 5, hairHi);
        for (const sx of [-1, 1]) { rect(ctx, x + (sx < 0 ? -10 : 6), y - 40, 4, 1, hairSh); rect(ctx, x + (sx < 0 ? -9 : 7), y - 38, 2, 2, hairSh); }
        rect(ctx, x - 9, y - 45, 18, 5, hair); rect(ctx, x - 8, y - 45, 4, 2, hairSh);
      } else if (style === 'pixie') {
        rect(ctx, x - 10, y - 47, 20, 6, OUTLINE); rect(ctx, x - 9, y - 46, 18, 4, hair);
        rect(ctx, x - 7, y - 46, 8, 2, hairHi);
        rect(ctx, x - 9, y - 41, 4, 3, hair); rect(ctx, x + 5, y - 41, 4, 4, hair); rect(ctx, x + 7, y - 39, 2, 3, hairSh);
        rect(ctx, x - 6, y - 40, 5, 2, hair); rect(ctx, x - 7, y - 39, 3, 1, hairHi);
      } else if (style === 'bob') {
        rect(ctx, x - 11, y - 47, 22, 7, OUTLINE); rect(ctx, x - 10, y - 46, 20, 5, hair);
        rect(ctx, x - 7, y - 46, 8, 2, hairHi);
        rect(ctx, x - 11, y - 40, 5, 12, OUTLINE); rect(ctx, x + 6, y - 40, 5, 12, OUTLINE);
        rect(ctx, x - 10, y - 40, 4, 11, hair); rect(ctx, x + 7, y - 40, 4, 11, hair);
        rect(ctx, x - 10, y - 40, 2, 5, hairHi); rect(ctx, x + 9, y - 39, 2, 6, hairSh);
        rect(ctx, x - 6, y - 40, 12, 3, hair);
      } else if (style === 'topknot') {
        rect(ctx, x - 5, y - 52, 10, 6, OUTLINE); rect(ctx, x - 4, y - 51, 8, 4, hair);
        rect(ctx, x - 2, y - 51, 4, 2, hairHi);
        rect(ctx, x - 10, y - 47, 20, 6, OUTLINE); rect(ctx, x - 9, y - 46, 18, 4, hair);
        rect(ctx, x - 7, y - 46, 8, 2, hairHi);
        rect(ctx, x - 9, y - 41, 3, 3, hair); rect(ctx, x + 6, y - 41, 3, 3, hair);
      } else if (style === 'short') {
        rect(ctx, x - 9, y - 41, 3, 3, hair);
        rect(ctx, x + 6, y - 41, 3, 2, hair);
        rect(ctx, x - 5, y - 40, 2, 2, hair);
      }
    } else if (style === 'bald' && !a.hat) {
      rect(ctx, x - 9, y - 42, 2, 4, hair);
      rect(ctx, x + 7, y - 42, 2, 4, hair);
      rect(ctx, x - 4, y - 44, 4, 1, hairHi);
    }

    // caps / headset (non crown/tophat)
    if (a.hat === 'cap') {
      rect(ctx, x - 11, y - 47, 22, 8, OUTLINE);
      rect(ctx, x - 10, y - 46, 20, 6, capColor);
      rect(ctx, x - 10, y - 46, 20, 2, shade(capColor, 0.25));
      rect(ctx, x - 10, y - 42, 20, 1, shade(capColor, -0.2));
      rect(ctx, x - 6, y - 48, 10, 2, shade(capColor, 0.18));
      rect(ctx, x - 12, y - 41, 24, 4, OUTLINE);
      rect(ctx, x - 11, y - 40, 22, 2, shade(capColor, -0.28));
      if (facing > 0) { rect(ctx, x + 8, y - 40, 9, 3, OUTLINE); rect(ctx, x + 8, y - 39, 8, 1, shade(capColor, -0.28)); }
      else if (facing < 0) { rect(ctx, x - 17, y - 40, 9, 3, OUTLINE); rect(ctx, x - 16, y - 39, 8, 1, shade(capColor, -0.28)); }
      rect(ctx, x - 2, y - 45, 4, 3, '#f2c14e');
    } else if (a.hat === 'capback') {
      const c = capColor;
      rect(ctx, x - 11, y - 47, 22, 9, OUTLINE);
      rect(ctx, x - 10, y - 46, 20, 7, c);
      rect(ctx, x - 10, y - 46, 20, 2, shade(c, 0.25));
      rect(ctx, x - 2, y - 42, 4, 3, OUTLINE);
      rect(ctx, x - 1, y - 41, 2, 1, '#f2c14e');
      if (facing < 0) { rect(ctx, x + 8, y - 41, 9, 4, OUTLINE); rect(ctx, x + 8, y - 40, 8, 2, shade(c, -0.28)); }
      else { rect(ctx, x - 17, y - 41, 9, 4, OUTLINE); rect(ctx, x - 16, y - 40, 8, 2, shade(c, -0.28)); }
      rect(ctx, x - 10, y - 40, 20, 1, shade(c, -0.2));
    } else if (a.hat === 'glasseshead') {
      const gx = x - 8 + look; const lens = '#26324a'; const frame = '#f2c14e';
      rect(ctx, gx, y - 45, 7, 5, OUTLINE); rect(ctx, gx + 1, y - 44, 5, 3, lens);
      rect(ctx, gx + 10, y - 45, 7, 5, OUTLINE); rect(ctx, gx + 11, y - 44, 5, 3, lens);
      rect(ctx, gx + 7, y - 44, 3, 1, frame); rect(ctx, gx - 2, y - 44, 2, 1, frame); rect(ctx, gx + 17, y - 44, 2, 1, frame);
      rect(ctx, gx + 2, y - 44, 2, 1, 'rgba(255,255,255,0.45)'); rect(ctx, gx + 12, y - 44, 2, 1, 'rgba(255,255,255,0.45)');
    } else if (a.hat === 'headband') {
      const c = capColor;
      rect(ctx, x - 11, y - 43, 22, 4, OUTLINE);
      rect(ctx, x - 10, y - 42, 20, 2, c);
      rect(ctx, x - 10, y - 42, 9, 1, shade(c, 0.32));
      rect(ctx, x + 9, y - 44, 5, 3, OUTLINE); rect(ctx, x + 10, y - 43, 3, 1, c);
      rect(ctx, x + 12, y - 41, 2, 5, c); rect(ctx, x + 13, y - 37, 2, 2, shade(c, -0.2));
    } else if (a.hat === 'headset') {
      rect(ctx, x - 10, y - 48, 20, 3, OUTLINE); rect(ctx, x - 9, y - 47, 18, 1, '#2f3442');
      rect(ctx, x - 13, y - 43, 4, 8, OUTLINE); rect(ctx, x + 9, y - 43, 4, 8, OUTLINE);
      rect(ctx, x - 12, y - 42, 2, 6, '#2f3442'); rect(ctx, x + 10, y - 42, 2, 6, '#2f3442');
      rect(ctx, x - 9, y - 42, 2, 5, '#3f4a5c');
      rect(ctx, x + 7, y - 38, 6, 3, '#3f4a5c');
      rect(ctx, x + 3, y - 32, 6, 2, '#2f3442');
    } else if (a.hat === 'beanie') {
      const c = hatColor;
      rect(ctx, x - 11, y - 50, 22, 10, OUTLINE);
      rect(ctx, x - 10, y - 49, 20, 8, c);
      rect(ctx, x - 10, y - 49, 20, 2, shade(c, 0.28));
      rect(ctx, x - 10, y - 43, 20, 2, shade(c, -0.25));
      rect(ctx, x - 11, y - 42, 22, 4, OUTLINE);
      rect(ctx, x - 10, y - 41, 20, 2, shade(c, -0.08));
      rect(ctx, x - 6, y - 41, 2, 2, shade(c, 0.18)); rect(ctx, x + 3, y - 41, 2, 2, shade(c, 0.18));
      rect(ctx, x - 2, y - 53, 4, 4, OUTLINE); rect(ctx, x - 1, y - 52, 2, 2, shade(c, 0.25));
    } else if (a.hat === 'visor') {
      const c = hatColor;
      rect(ctx, x - 10, y - 47, 20, 4, OUTLINE);
      rect(ctx, x - 9, y - 46, 18, 2, shade(c, -0.05));
      rect(ctx, x - 12, y - 43, 24, 3, OUTLINE);
      rect(ctx, x - 11, y - 42, 22, 1, c);
      if (facing > 0) { rect(ctx, x + 8, y - 42, 9, 3, OUTLINE); rect(ctx, x + 8, y - 41, 8, 1, shade(c, 0.15)); }
      else if (facing < 0) { rect(ctx, x - 17, y - 42, 9, 3, OUTLINE); rect(ctx, x - 16, y - 41, 8, 1, shade(c, 0.15)); }
      rect(ctx, x - 3, y - 47, 6, 2, '#f2c14e');
    } else if (a.hat === 'beret') {
      const c = hatColor;
      rect(ctx, x - 11, y - 49, 21, 7, OUTLINE);
      rect(ctx, x - 10, y - 48, 19, 5, c);
      rect(ctx, x - 10, y - 48, 19, 2, shade(c, 0.25));
      rect(ctx, x + 4, y - 51, 6, 4, OUTLINE); rect(ctx, x + 5, y - 50, 4, 2, c);
      rect(ctx, x - 8, y - 43, 16, 2, shade(c, -0.25));
      rect(ctx, x - 1, y - 52, 2, 3, shade(c, 0.2));
    } else if (a.hat === 'bandana') {
      const c = hatColor;
      rect(ctx, x - 11, y - 47, 22, 6, OUTLINE);
      rect(ctx, x - 10, y - 46, 20, 4, c);
      rect(ctx, x - 10, y - 46, 20, 1, shade(c, 0.25));
      rect(ctx, x - 7, y - 44, 2, 2, '#fff7e6'); rect(ctx, x + 1, y - 45, 2, 2, '#fff7e6'); rect(ctx, x + 6, y - 44, 2, 2, '#fff7e6');
      rect(ctx, x + 8, y - 46, 5, 3, OUTLINE); rect(ctx, x + 9, y - 45, 3, 2, c);
      rect(ctx, x + 10, y - 43, 3, 5, OUTLINE); rect(ctx, x + 11, y - 42, 1, 3, c);
    } else if (a.hat === 'cowboy') {
      const c = hatColor;
      rect(ctx, x - 8, y - 55, 16, 10, OUTLINE);
      rect(ctx, x - 7, y - 54, 14, 8, c);
      rect(ctx, x - 7, y - 54, 14, 2, shade(c, 0.25));
      rect(ctx, x - 8, y - 48, 16, 3, shade(c, -0.3));
      rect(ctx, x - 15, y - 47, 30, 4, OUTLINE);
      rect(ctx, x - 14, y - 46, 28, 2, c);
      rect(ctx, x - 15, y - 48, 5, 4, OUTLINE); rect(ctx, x + 10, y - 48, 5, 4, OUTLINE);
      rect(ctx, x - 14, y - 47, 3, 2, c); rect(ctx, x + 11, y - 47, 3, 2, c);
      rect(ctx, x - 2, y - 51, 4, 3, '#f2c14e');
    } else if (a.hat === 'strawhat') {
      const c = '#e8c872';
      rect(ctx, x - 8, y - 53, 16, 9, OUTLINE);
      rect(ctx, x - 7, y - 52, 14, 7, c);
      rect(ctx, x - 7, y - 52, 14, 2, '#f7e2a0');
      rect(ctx, x - 8, y - 46, 16, 3, '#8a5a3c');
      rect(ctx, x - 16, y - 45, 32, 4, OUTLINE);
      rect(ctx, x - 15, y - 44, 30, 2, c);
      rect(ctx, x - 15, y - 44, 30, 1, '#f7e2a0');
      rect(ctx, x - 9, y - 47, 18, 1, 'rgba(138,90,60,0.5)');
    } else if (a.hat === 'bucket') {
      const c = hatColor;
      rect(ctx, x - 9, y - 51, 18, 8, OUTLINE);
      rect(ctx, x - 8, y - 50, 16, 6, c);
      rect(ctx, x - 8, y - 50, 16, 2, shade(c, 0.22));
      rect(ctx, x - 12, y - 44, 24, 4, OUTLINE);
      rect(ctx, x - 11, y - 43, 22, 2, c);
      rect(ctx, x - 11, y - 43, 22, 1, shade(c, -0.2));
    } else if (a.hat === 'flower') {
      const px = x + 5; const py = y - 46;
      rect(ctx, px - 1, py - 1, 8, 8, OUTLINE);
      rect(ctx, px, py, 6, 6, '#e86f8a');
      rect(ctx, px + 1, py + 1, 2, 2, '#ffd35c');
      rect(ctx, px + 3, py + 3, 2, 2, '#ff9db4');
    } else if (a.hat === 'headphones') {
      const c = '#2f3442';
      rect(ctx, x - 11, y - 48, 22, 3, OUTLINE); rect(ctx, x - 10, y - 47, 20, 1, c);
      rect(ctx, x - 13, y - 42, 4, 8, OUTLINE); rect(ctx, x + 9, y - 42, 4, 8, OUTLINE);
      rect(ctx, x - 12, y - 41, 2, 6, c); rect(ctx, x + 10, y - 41, 2, 6, c);
      rect(ctx, x - 12, y - 39, 2, 2, '#e0645a'); rect(ctx, x + 10, y - 39, 2, 2, '#e0645a');
    }

    // eyes / eyebrows / glasses / nose / mouth
    const eyeX = look; // -1, 0, 1
    if (blink) {
      rect(ctx, x - 6 + eyeX, y - 36, 4, 1, '#3a241d');
      rect(ctx, x + 2 + eyeX, y - 36, 4, 1, '#3a241d');
    } else {
      // white 4x5, pupil 2x3
      rect(ctx, x - 6 + eyeX, y - 38, 4, 5, '#fffdf5');
      rect(ctx, x + 2 + eyeX, y - 38, 4, 5, '#fffdf5');
      rect(ctx, x - 5 + eyeX + (look < 0 ? -1 : look > 0 ? 1 : 0), y - 37, 2, 3, a.eyeColor || '#2b1d14');
      rect(ctx, x + 3 + eyeX + (look < 0 ? -1 : look > 0 ? 1 : 0), y - 37, 2, 3, a.eyeColor || '#2b1d14');
      rect(ctx, x - 5 + eyeX, y - 37, 1, 1, '#ffffff');
      rect(ctx, x + 3 + eyeX, y - 37, 1, 1, '#ffffff');
    }
    // v15: lower-lid shading and second eye catchlight add depth without extra sprites
    if (!blink) {
      rect(ctx, x - 6 + eyeX, y - 33, 4, 1, shade(skin, -0.08));
      rect(ctx, x + 2 + eyeX, y - 33, 4, 1, shade(skin, -0.08));
      rect(ctx, x - 4 + eyeX + (look < 0 ? -1 : look > 0 ? 1 : 0), y - 36, 1, 1, 'rgba(255,255,255,0.65)');
      rect(ctx, x + 4 + eyeX + (look < 0 ? -1 : look > 0 ? 1 : 0), y - 36, 1, 1, 'rgba(255,255,255,0.65)');
    }
    // eyelashes for female faces
    if (female) {
      rect(ctx, x - 7 + eyeX, y - 39, 2, 1, '#2b1d14'); rect(ctx, x + 5 + eyeX, y - 39, 2, 1, '#2b1d14');
      if (!blink) { rect(ctx, x - 7 + eyeX, y - 38, 1, 1, '#2b1d14'); rect(ctx, x + 6 + eyeX, y - 38, 1, 1, '#2b1d14'); }
    }
    // eyebrows (expression by seed; v14 gender thickness)
    const browY = y - 40;
    if (female) {
      rect(ctx, x - 6 + eyeX, browY + 1, 4, 1, hair);
      rect(ctx, x + 2 + eyeX, browY + 1, 4, 1, hair);
      if (seed % 3 < 1) { rect(ctx, x - 6 + eyeX, browY, 2, 1, hair); rect(ctx, x + 4 + eyeX, browY, 2, 1, hair); }
    } else {
      rect(ctx, x - 6 + eyeX, browY, 5, 1, hair);
      rect(ctx, x + 1 + eyeX, browY, 5, 1, hair);
      if (seed % 3 < 1) { rect(ctx, x - 7 + eyeX, browY - 1, 2, 1, hair); rect(ctx, x + 5 + eyeX, browY - 1, 2, 1, hair); }
    }

    if (a.glasses) {
      const frame = '#221b18';
      const lens = 'rgba(190,235,255,0.30)';
      const gs = a.glassesStyle || 'round';
      const lx = x - 7 + eyeX; const rx = x + 1 + eyeX;
      if (gs === 'shades') {
        const dark = '#1f2430'; const hi = 'rgba(150,210,255,0.35)';
        rect(ctx, lx, y - 40, 6, 6, dark); rect(ctx, rx, y - 40, 6, 6, dark);
        rect(ctx, lx, y - 40, 6, 1, frame); rect(ctx, rx, y - 40, 6, 1, frame);
        rect(ctx, lx, y - 35, 6, 1, '#3a4050'); rect(ctx, rx, y - 35, 6, 1, '#3a4050');
        rect(ctx, lx, y - 39, 2, 2, hi); rect(ctx, rx, y - 39, 2, 2, hi);
        rect(ctx, lx - 1, y - 39, 1, 5, frame); rect(ctx, rx + 6, y - 39, 1, 5, frame);
        rect(ctx, x - 1 + eyeX, y - 38, 2, 1, frame);
        rect(ctx, x + 7 + eyeX, y - 38, 2, 1, frame);
      } else if (gs === 'halfmoon') {
        rect(ctx, lx, y - 39, 6, 6, lens); rect(ctx, rx, y - 39, 6, 6, lens);
        rect(ctx, lx, y - 40, 6, 1, frame); rect(ctx, rx, y - 40, 6, 1, frame);
        rect(ctx, lx, y - 35, 6, 2, frame); rect(ctx, rx, y - 35, 6, 2, frame);
        rect(ctx, lx - 1, y - 39, 1, 5, frame); rect(ctx, rx + 6, y - 39, 1, 5, frame);
        rect(ctx, x - 1 + eyeX, y - 38, 2, 1, frame);
        rect(ctx, x + 7 + eyeX, y - 38, 2, 1, frame);
      } else if (gs === 'cateye') {
        rect(ctx, lx, y - 40, 6, 6, lens); rect(ctx, rx, y - 40, 6, 6, lens);
        rect(ctx, lx, y - 40, 6, 1, frame); rect(ctx, rx, y - 40, 6, 1, frame);
        rect(ctx, lx - 2, y - 41, 3, 1, frame); rect(ctx, rx + 5, y - 41, 3, 1, frame);
        rect(ctx, lx, y - 35, 6, 1, frame); rect(ctx, rx, y - 35, 6, 1, frame);
        rect(ctx, lx - 1, y - 40, 1, 5, frame); rect(ctx, rx + 6, y - 40, 1, 5, frame);
        rect(ctx, x - 1 + eyeX, y - 38, 2, 1, frame);
        rect(ctx, x + 7 + eyeX, y - 38, 2, 1, frame);
      } else if (gs === 'rimless') {
        rect(ctx, lx, y - 39, 6, 6, 'rgba(210,240,255,0.16)'); rect(ctx, rx, y - 39, 6, 6, 'rgba(210,240,255,0.16)');
        rect(ctx, lx, y - 37, 6, 1, 'rgba(255,255,255,0.35)'); rect(ctx, rx, y - 37, 6, 1, 'rgba(255,255,255,0.35)');
        rect(ctx, lx + 2, y - 36, 2, 1, '#6a727f'); rect(ctx, rx + 2, y - 36, 2, 1, '#6a727f');
        rect(ctx, x - 1 + eyeX, y - 37, 2, 1, '#8a93a3');
        rect(ctx, x + 7 + eyeX, y - 38, 2, 1, '#8a93a3');
      } else if (gs === 'round') {
        rect(ctx, lx, y - 39, 6, 7, lens); rect(ctx, rx, y - 39, 6, 7, lens);
        rect(ctx, lx, y - 40, 6, 1, frame); rect(ctx, lx, y - 33, 6, 1, frame);
        rect(ctx, lx - 1, y - 39, 1, 7, frame); rect(ctx, lx + 5, y - 39, 1, 7, frame);
        rect(ctx, rx, y - 40, 6, 1, frame); rect(ctx, rx, y - 33, 6, 1, frame);
        rect(ctx, rx, y - 39, 1, 7, frame); rect(ctx, rx + 6, y - 39, 1, 7, frame);
        rect(ctx, x - 1 + eyeX, y - 37, 2, 1, frame);
        rect(ctx, x + 7 + eyeX, y - 38, 2, 1, frame);
      } else {
        rect(ctx, lx, y - 40, 6, 7, lens); rect(ctx, rx, y - 40, 6, 7, lens);
        rect(ctx, lx, y - 40, 6, 1, frame); rect(ctx, lx, y - 34, 6, 1, frame);
        rect(ctx, lx - 1, y - 40, 1, 7, frame); rect(ctx, lx + 5, y - 40, 1, 7, frame);
        rect(ctx, rx, y - 40, 6, 1, frame); rect(ctx, rx, y - 34, 6, 1, frame);
        rect(ctx, rx, y - 40, 1, 7, frame); rect(ctx, rx + 6, y - 40, 1, 7, frame);
        rect(ctx, x - 1 + eyeX, y - 37, 2, 1, frame);
        rect(ctx, x + 7 + eyeX, y - 38, 2, 1, frame);
      }
    }
    // nose (v14: softer on female faces; v15: tiny bridge highlight)
    if (female) {
      rect(ctx, x + eyeX, y - 34, 1, 2, skinSh);
      rect(ctx, x + 1 + eyeX, y - 33, 2, 1, shade(skin, -0.1));
      rect(ctx, x + eyeX, y - 35, 1, 1, shade(skin, 0.2));
    } else {
      rect(ctx, x + eyeX, y - 34, 2, 2, skinSh);
      rect(ctx, x + 1 + eyeX, y - 32, 2, 1, skinSh);
      rect(ctx, x + eyeX, y - 35, 1, 1, shade(skin, 0.2));
    }
    // v15: deterministic freckles on cheeks/nose
    if ((a.seed || 0) % 4 === 0) {
      const fr = shade(skin, -0.25);
      rect(ctx, x - 8 + eyeX, y - 34, 1, 1, fr); rect(ctx, x + 7 + eyeX, y - 34, 1, 1, fr);
      rect(ctx, x - 4 + eyeX, y - 33, 1, 1, fr); rect(ctx, x + 3 + eyeX, y - 33, 1, 1, fr);
      rect(ctx, x + eyeX, y - 35, 1, 1, fr);
    }
    // mouth / lips (v14: fuller tinted lips for female)
    if (talking) {
      const open = !reduced && Math.floor(t / 110) % 2 === 0;
      rect(ctx, x - 2, y - 30, 5, open ? 3 : 1, '#5a2a26');
      if (open) { rect(ctx, x - 1, y - 29, 3, 1, female ? '#d27a84' : '#b85a54'); rect(ctx, x - 1, y - 29, 3, 1, female ? '#e5959d' : '#c96b63'); }
      else rect(ctx, x - 1, y - 31, 3, 1, female ? '#c45a68' : '#7a4036');
    } else if (female) {
      rect(ctx, x - 2, y - 31, 5, 2, '#c45a68');
      rect(ctx, x - 1, y - 31, 3, 1, '#e58a96');
      rect(ctx, x - 3, y - 31, 1, 1, '#c45a68'); rect(ctx, x + 3, y - 31, 1, 1, '#c45a68');
    } else {
      rect(ctx, x - 2, y - 30, 5, 1, '#6b3a30');
      rect(ctx, x - 3, y - 31, 1, 1, '#6b3a30');
      rect(ctx, x + 3, y - 31, 1, 1, '#6b3a30');
      rect(ctx, x - 1, y - 29, 3, 1, shade(skin, -0.28));
    }
    if (hasMustache && role !== 'supreme') {
      const mw = fh === 'walrus' ? 6 : 4;
      rect(ctx, x - 3, y - 32, 7, 2, hair);
      rect(ctx, x - mw, y - 31, 2, fh === 'walrus' ? 2 : 1, hair); rect(ctx, x + mw - 1, y - 31, 2, fh === 'walrus' ? 2 : 1, hair);
      if (fh === 'walrus') { rect(ctx, x - 4, y - 31, 9, 1, hair); rect(ctx, x - 3, y - 32, 5, 1, hairHi); }
    }
    if (isBearded) {
      rect(ctx, x - 8, y - 31, 2, 4, hair);
      rect(ctx, x + 7, y - 31, 2, 4, hair);
      rect(ctx, x - 7, y - 28, 14, 2, hair);
      rect(ctx, x - 5, y - 26, 10, 1, hair);
      rect(ctx, x - 5, y - 29, 3, 1, hairHi);
      rect(ctx, x - 2, y - 29, 5, 1, '#6b3a30');
    } else if (fh === 'stubble') {
      rect(ctx, x - 7, y - 29, 14, 1, shade(hair, 0.15));
      rect(ctx, x - 6, y - 28, 12, 1, hairSh);
      rect(ctx, x - 8, y - 31, 1, 3, hairSh); rect(ctx, x + 7, y - 31, 1, 3, hairSh);
      rect(ctx, x - 3, y - 27, 2, 1, hairSh); rect(ctx, x + 1, y - 27, 2, 1, hairSh);
    } else if (fh === 'goatee') {
      rect(ctx, x - 3, y - 28, 7, 3, hair);
      rect(ctx, x - 1, y - 26, 3, 1, hairSh);
      rect(ctx, x - 3, y - 28, 5, 1, hairHi);
    } else if (fh === 'sideburns') {
      rect(ctx, x - 9, y - 34, 2, 5, hair);
      rect(ctx, x + 7, y - 34, 2, 5, hair);
      rect(ctx, x - 9, y - 30, 2, 1, hairSh); rect(ctx, x + 7, y - 30, 2, 1, hairSh);
    } else if (fh === 'chin') {
      rect(ctx, x - 8, y - 31, 2, 4, hair); rect(ctx, x + 7, y - 31, 2, 4, hair);
      rect(ctx, x - 6, y - 28, 13, 2, hair);
      rect(ctx, x - 4, y - 26, 9, 1, hairSh);
      rect(ctx, x - 3, y - 28, 4, 1, hairHi);
    }

    // crowns / top hats
    if (a.hat === 'crown') {
      const big = role === 'supreme';
      const gold = big ? '#ffd35c' : '#f2c14e';
      const goldDark = big ? '#c28a24' : '#b9842c';
      const hw = big ? 10 : 8;
      const top = big ? y - 54 : y - 52;
      const base = y - 45;
      rect(ctx, x - hw - 1, top, hw * 2 + 2, (base - top) + 2, OUTLINE);
      rect(ctx, x - hw, top + 1, hw * 2, (base - top), gold);
      rect(ctx, x - hw, base - 2, hw * 2, 3, goldDark);
      const peaks = big ? [-hw, -hw + 4, -1, hw - 5, hw - 2] : [-hw, -2, hw - 3];
      for (const p of peaks) {
        rect(ctx, x + p - 1, top - 4, 4, 6, OUTLINE);
        rect(ctx, x + p, top - 4, 2, 5, gold);
        rect(ctx, x + p, top - 4, 2, 2, '#fff0a8');
      }
      rect(ctx, x - 2, base - 1, 4, 3, big ? '#d2404a' : '#3fa7d6');
      if (big) {
        rect(ctx, x - hw + 3, base - 1, 2, 2, '#3fa7d6');
        rect(ctx, x + hw - 5, base - 1, 2, 2, '#3fa7d6');
      }
    } else if (a.hat === 'tophat') {
      rect(ctx, x - 9, y - 57, 18, 15, OUTLINE);
      rect(ctx, x - 8, y - 56, 16, 13, '#252331');
      rect(ctx, x - 8, y - 56, 16, 3, '#3a374a');
      rect(ctx, x - 8, y - 47, 16, 3, accent);
      rect(ctx, x - 12, y - 44, 24, 4, OUTLINE);
      rect(ctx, x - 11, y - 43, 22, 2, '#252331');
      rect(ctx, x - 2, y - 52, 3, 3, '#f2c14e');
    }

    if (o.selected) {
      const col = '#ffe06a'; const bx = x - 16; const by = y - 56;
      rect(ctx, bx, by, 6, 3, col); rect(ctx, bx, by, 3, 6, col);
      rect(ctx, bx + 26, by, 6, 3, col); rect(ctx, bx + 29, by, 3, 6, col);
      rect(ctx, bx, y + 2, 6, 3, col); rect(ctx, bx, y - 1, 3, 6, col);
      rect(ctx, bx + 26, y + 2, 6, 3, col); rect(ctx, bx + 29, y - 1, 3, 6, col);
    }
  }

  /** v15: rare/extravagant special costumes on the 28px office sprite. */
  function drawSpecialSmall(ctx, x, y, a, o, frame, special, st) {
    const skin = a.skin || '#eab88f'; const skinSh = shade(skin, -0.18); const skinHi = shade(skin, 0.18);
    const female = Boolean(a.female);
    const eyeCol = a.eyeColor || '#2b1d14';
    const stepL = frame.swing; const stepR = -frame.swing; const liftL = frame.liftL; const liftR = frame.liftR;
    if (special === 'luchador') {
      const mask = '#1b8a94'; const maskHi = '#45c4c6'; const maskSh = '#0f5c6a'; const gold = '#f2c14e'; const goldSh = '#b9842c';
      // cape behind
      rect(ctx, x - 15, y - 27, 30, 19, OUTLINE); rect(ctx, x - 13, y - 26, 26, 16, '#b83a4a');
      rect(ctx, x - 13, y - 26, 4, 16, '#e0606a'); rect(ctx, x + 9, y - 26, 4, 16, '#7e2534');
      rect(ctx, x - 13, y - 12, 5, 4, '#b83a4a'); rect(ctx, x + 8, y - 12, 5, 4, '#b83a4a');
      // legs + boots
      for (const [side, stp, lift] of [[-1, stepL, liftL], [1, stepR, liftR]]) {
        const lx = side < 0 ? x - 9 + stp : x + 1 + stp;
        rect(ctx, lx, y - 12 + lift, 8, 13, OUTLINE);
        rect(ctx, lx + 1, y - 11 + lift, 6, 8, '#263a52');
        rect(ctx, lx + 1, y - 4 + lift, 6, 3, '#f4e6c8'); rect(ctx, lx + 1, y - 2 + lift, 6, 1, gold);
        rect(ctx, lx + 1, y - 4 + lift, 2, 2, '#fff7e6');
      }
      // arms + wristbands
      for (const side of [-1, 1]) {
        const ax = side < 0 ? x - 15 : x + 11;
        rect(ctx, ax, y - 25, 4, 12, OUTLINE);
        rect(ctx, ax + 1, y - 24, 2, 8, skin); rect(ctx, ax + 1, y - 18, 2, 2, gold);
        rect(ctx, ax, y - 15, 4, 3, OUTLINE); rect(ctx, ax + 1, y - 15, 2, 2, skin);
      }
      // singlet torso
      rect(ctx, x - 11, y - 27, 22, 17, OUTLINE); rect(ctx, x - 10, y - 26, 20, 15, '#243a52');
      rect(ctx, x - 10, y - 26, 4, 14, '#385a7a'); rect(ctx, x + 7, y - 26, 3, 14, '#172a3e');
      rect(ctx, x - 4, y - 26, 8, 5, skin); rect(ctx, x - 2, y - 26, 4, 2, skinSh);
      rect(ctx, x - 11, y - 15, 22, 4, OUTLINE); rect(ctx, x - 10, y - 14, 20, 2, gold); rect(ctx, x - 2, y - 15, 4, 4, '#fff0a8');
      rect(ctx, x - 8, y - 11, 16, 2, goldSh);
      // mask head
      rect(ctx, x - 11, y - 45, 22, 19, OUTLINE); rect(ctx, x - 10, y - 44, 20, 17, mask);
      rect(ctx, x - 8, y - 44, 16, 3, maskHi); rect(ctx, x + 7, y - 42, 3, 13, maskSh); rect(ctx, x - 10, y - 40, 2, 11, maskSh);
      rect(ctx, x - 2, y - 44, 4, 3, gold); rect(ctx, x - 1, y - 41, 2, 2, '#fff0a8');
      rect(ctx, x - 8, y - 38, 5, 5, OUTLINE); rect(ctx, x + 3, y - 38, 5, 5, OUTLINE);
      rect(ctx, x - 7, y - 37, 3, 3, '#fffdf5'); rect(ctx, x + 4, y - 37, 3, 3, '#fffdf5');
      const look = o.facing || 0; const pdx = look < 0 ? -1 : look > 0 ? 1 : 0;
      rect(ctx, x - 6 + pdx, y - 36, 1, 2, eyeCol); rect(ctx, x + 5 + pdx, y - 36, 1, 2, eyeCol);
      rect(ctx, x - 3, y - 33, 6, 4, OUTLINE); rect(ctx, x - 2, y - 32, 4, 2, skin);
      rect(ctx, x - 1, y - 32, 2, 1, female ? '#b84556' : '#7a4036');
      rect(ctx, x + 9, y - 39, 4, 6, gold); rect(ctx, x + 9, y - 39, 4, 2, '#fff0a8');
      rect(ctx, x + 10, y - 31, 2, 4, maskSh);
    } else if (special === 'mago') {
      const robe = '#4b3a8f'; const robeHi = '#7a63c7'; const robeSh = '#2f2560'; const gold = '#f2c14e'; const goldSh = '#b9842c';
      const hat = '#3a2d78'; const hatHi = '#6552b8'; const beard = '#f4f0e6'; const beardSh = '#cfc8bd';
      // robe skirt + torso
      rect(ctx, x - 10, y - 27, 20, 9, OUTLINE); rect(ctx, x - 9, y - 26, 18, 8, robe); rect(ctx, x - 9, y - 26, 3, 7, robeHi); rect(ctx, x + 6, y - 26, 3, 7, robeSh);
      rect(ctx, x - 14, y - 19, 28, 17, OUTLINE); rect(ctx, x - 13, y - 18, 26, 15, robe);
      rect(ctx, x - 13, y - 18, 4, 14, robeHi); rect(ctx, x + 9, y - 18, 4, 14, robeSh);
      rect(ctx, x - 13, y - 4, 26, 2, gold); rect(ctx, x - 11, y - 3, 22, 1, goldSh);
      for (const [sx, sy] of [[-7, -15], [3, -13], [-2, -8], [7, -8], [-9, -9], [1, -17]]) rect(ctx, x + sx, y + sy, 1, 1, '#ffe06a');
      // sleeves + hands
      for (const side of [-1, 1]) {
        const ax = side < 0 ? x - 16 : x + 11;
        rect(ctx, ax, y - 25, 5, 13, OUTLINE); rect(ctx, ax + 1, y - 24, 3, 11, robe);
        rect(ctx, ax + 1, y - 24, 1, 6, robeHi); rect(ctx, ax + 1, y - 12, 3, 2, gold);
      }
      // head face
      rect(ctx, x - 10, y - 44, 20, 17, OUTLINE); rect(ctx, x - 9, y - 43, 18, 15, skin);
      rect(ctx, x - 9, y - 43, 4, 10, skinHi); rect(ctx, x + 6, y - 40, 3, 11, skinSh);
      // white side hair + brows
      rect(ctx, x - 11, y - 40, 3, 10, beard); rect(ctx, x + 8, y - 40, 3, 10, beard); rect(ctx, x - 11, y - 40, 1, 6, beardSh);
      rect(ctx, x - 6, y - 38, 4, 1, beard); rect(ctx, x + 2, y - 38, 4, 1, beard);
      // eyes
      if (st.blink) { rect(ctx, x - 6, y - 36, 4, 1, '#3a241d'); rect(ctx, x + 2, y - 36, 4, 1, '#3a241d'); }
      else {
        rect(ctx, x - 6, y - 35, 4, 3, '#fffdf5'); rect(ctx, x + 2, y - 35, 4, 3, '#fffdf5');
        rect(ctx, x - 5, y - 34, 2, 2, eyeCol); rect(ctx, x + 3, y - 34, 2, 2, eyeCol); rect(ctx, x - 5, y - 35, 1, 1, '#ffffff'); rect(ctx, x + 3, y - 35, 1, 1, '#ffffff');
      }
      rect(ctx, x, y - 33, 1, 2, skinSh);
      // white beard + moustache
      rect(ctx, x - 9, y - 33, 4, 8, beard); rect(ctx, x + 5, y - 33, 4, 8, beard);
      rect(ctx, x - 8, y - 31, 16, 7, OUTLINE); rect(ctx, x - 7, y - 30, 14, 5, beard);
      rect(ctx, x - 5, y - 25, 10, 4, OUTLINE); rect(ctx, x - 4, y - 24, 8, 3, beard);
      rect(ctx, x - 2, y - 21, 4, 2, beardSh); rect(ctx, x - 5, y - 33, 10, 2, beard);
      rect(ctx, x - 6, y - 29, 4, 2, '#fffdf5'); rect(ctx, x + 2, y - 28, 4, 1, beardSh);
      rect(ctx, x - 1, y - 29, 3, 1, '#7a4036');
      // pointed hat
      rect(ctx, x - 15, y - 47, 30, 5, OUTLINE); rect(ctx, x - 14, y - 46, 28, 3, hat); rect(ctx, x - 13, y - 46, 24, 1, hatHi);
      rect(ctx, x - 10, y - 53, 20, 8, OUTLINE); rect(ctx, x - 9, y - 52, 18, 7, hat); rect(ctx, x - 9, y - 52, 5, 6, hatHi);
      rect(ctx, x - 6, y - 59, 12, 7, OUTLINE); rect(ctx, x - 5, y - 58, 10, 6, hat); rect(ctx, x - 5, y - 58, 4, 5, hatHi);
      rect(ctx, x - 2, y - 65, 5, 7, OUTLINE); rect(ctx, x - 1, y - 64, 3, 6, hat); rect(ctx, x - 1, y - 64, 1, 4, hatHi);
      rect(ctx, x - 9, y - 48, 18, 2, gold); rect(ctx, x - 9, y - 48, 18, 1, '#fff0a8');
      rect(ctx, x - 2, y - 55, 3, 3, '#ffe06a'); rect(ctx, x - 4, y - 57, 1, 1, '#ffe06a'); rect(ctx, x + 4, y - 52, 1, 1, '#ffe06a');
      // static sparkles
      rect(ctx, x - 17, y - 53, 2, 2, '#ffe06a'); rect(ctx, x + 16, y - 58, 2, 3, '#fff0a8'); rect(ctx, x + 17, y - 37, 2, 2, '#ffe06a');
    } else if (special === 'astronauta') {
      const suit = '#e7edf4'; const suitHi = '#ffffff'; const suitSh = '#b3c1d4'; const visor = '#163a5c'; const visorHi = '#4f9ac4'; const orange = '#e06a4a'; const grey = '#7f8ea3';
      // backpack
      rect(ctx, x - 16, y - 27, 6, 15, OUTLINE); rect(ctx, x - 15, y - 26, 4, 13, grey); rect(ctx, x - 15, y - 26, 1, 10, '#a8b6c8');
      // legs + boots
      for (const [side, stp, lift] of [[-1, stepL, liftL], [1, stepR, liftR]]) {
        const lx = side < 0 ? x - 9 + stp : x + 1 + stp;
        rect(ctx, lx, y - 12 + lift, 8, 13, OUTLINE); rect(ctx, lx + 1, y - 11 + lift, 6, 8, suit);
        rect(ctx, lx + 1, y - 11 + lift, 2, 7, suitHi); rect(ctx, lx + 5, y - 9 + lift, 2, 5, suitSh);
        rect(ctx, lx + 1, y - 4 + lift, 6, 3, grey); rect(ctx, lx + 1, y - 2 + lift, 6, 1, '#4f5c70');
      }
      // arms + gloves
      for (const side of [-1, 1]) {
        const ax = side < 0 ? x - 16 : x + 11;
        rect(ctx, ax, y - 25, 5, 13, OUTLINE); rect(ctx, ax + 1, y - 24, 3, 11, suit);
        rect(ctx, ax + 1, y - 24, 1, 8, suitHi); rect(ctx, ax + 1, y - 13, 3, 3, grey); rect(ctx, ax + 1, y - 13, 3, 1, '#a8b6c8');
      }
      // suit torso + chest panel
      rect(ctx, x - 12, y - 27, 24, 17, OUTLINE); rect(ctx, x - 11, y - 26, 22, 15, suit);
      rect(ctx, x - 11, y - 26, 4, 14, suitHi); rect(ctx, x + 7, y - 26, 4, 14, suitSh);
      rect(ctx, x - 11, y - 15, 22, 2, orange); rect(ctx, x - 11, y - 15, 10, 1, '#ff9a7a');
      rect(ctx, x - 4, y - 22, 9, 8, OUTLINE); rect(ctx, x - 3, y - 21, 7, 6, '#4b5a70');
      rect(ctx, x - 2, y - 20, 2, 2, '#67d17a'); rect(ctx, x + 1, y - 20, 2, 2, '#e0645a'); rect(ctx, x - 2, y - 17, 2, 2, '#f2c14e'); rect(ctx, x + 1, y - 17, 2, 2, '#5fe3ff');
      // bubble helmet
      rect(ctx, x - 13, y - 49, 26, 23, OUTLINE); rect(ctx, x - 12, y - 48, 24, 21, suit);
      rect(ctx, x - 11, y - 47, 4, 18, suitHi); rect(ctx, x + 8, y - 46, 4, 18, suitSh);
      rect(ctx, x - 10, y - 45, 20, 14, OUTLINE); rect(ctx, x - 9, y - 44, 18, 12, visor);
      rect(ctx, x - 7, y - 42, 5, 2, visorHi); rect(ctx, x - 8, y - 39, 2, 4, visorHi); rect(ctx, x + 5, y - 36, 3, 3, '#9fe0ff');
      rect(ctx, x - 9, y - 44, 18, 1, '#2c5a86');
      rect(ctx, x - 7, y - 34, 14, 3, grey); rect(ctx, x - 7, y - 34, 14, 1, '#c5d0de'); rect(ctx, x - 2, y - 34, 4, 3, orange);
      rect(ctx, x + 8, y - 55, 1, 6, grey); rect(ctx, x + 7, y - 57, 3, 2, '#e0645a');
    } else if (special === 'detective') {
      const coat = '#a07b54'; const coatHi = '#c49d70'; const coatSh = '#6f5338'; const hat = '#6b4d35'; const hatHi = '#8a6a4a'; const shirt = '#f2e6d0'; const tie = '#8c3c45';
      // legs + shoes
      for (const [side, stp, lift] of [[-1, stepL, liftL], [1, stepR, liftR]]) {
        const lx = side < 0 ? x - 9 + stp : x + 1 + stp;
        rect(ctx, lx, y - 11 + lift, 8, 12, OUTLINE); rect(ctx, lx + 1, y - 10 + lift, 6, 7, '#3b4252');
        rect(ctx, lx + 1, y - 4 + lift, 6, 3, '#5a3d2b'); rect(ctx, lx + 1, y - 4 + lift, 6, 1, '#8a6549');
      }
      // arms
      for (const side of [-1, 1]) {
        const ax = side < 0 ? x - 15 : x + 11;
        rect(ctx, ax, y - 25, 4, 13, OUTLINE); rect(ctx, ax + 1, y - 24, 2, 11, coat);
        rect(ctx, ax + 1, y - 24, 1, 7, side < 0 ? coatHi : coatSh); rect(ctx, ax + 1, y - 13, 2, 2, skin);
      }
      // trench coat + skirt
      rect(ctx, x - 11, y - 27, 22, 20, OUTLINE); rect(ctx, x - 10, y - 26, 20, 18, coat);
      rect(ctx, x - 10, y - 26, 3, 17, coatHi); rect(ctx, x + 7, y - 26, 3, 17, coatSh);
      rect(ctx, x - 11, y - 10, 22, 3, OUTLINE); rect(ctx, x - 10, y - 9, 20, 1, coatSh);
      rect(ctx, x - 3, y - 26, 6, 8, shirt); rect(ctx, x - 1, y - 25, 2, 7, tie); rect(ctx, x - 2, y - 26, 4, 2, '#fff7e6');
      rect(ctx, x - 6, y - 25, 3, 7, coatHi); rect(ctx, x + 4, y - 25, 3, 7, coatSh);
      rect(ctx, x - 10, y - 15, 20, 2, '#4a3a2c'); rect(ctx, x - 1, y - 16, 3, 4, '#f2c14e');
      rect(ctx, x + 2, y - 23, 2, 2, '#4a3a2c'); rect(ctx, x + 2, y - 19, 2, 2, '#4a3a2c');
      // head + face
      rect(ctx, x - 10, y - 44, 20, 18, OUTLINE); rect(ctx, x - 9, y - 43, 18, 16, skin);
      rect(ctx, x - 9, y - 43, 4, 9, skinHi); rect(ctx, x + 6, y - 40, 3, 11, skinSh);
      rect(ctx, x - 11, y - 40, 2, 7, '#5a3d2b'); rect(ctx, x + 9, y - 40, 2, 7, '#5a3d2b');
      if (st.blink) { rect(ctx, x - 6, y - 36, 4, 1, '#3a241d'); rect(ctx, x + 2, y - 36, 4, 1, '#3a241d'); }
      else {
        rect(ctx, x - 6, y - 37, 4, 4, '#fffdf5'); rect(ctx, x + 2, y - 37, 4, 4, '#fffdf5');
        rect(ctx, x - 5, y - 36, 2, 2, eyeCol); rect(ctx, x + 3, y - 36, 2, 2, eyeCol);
        rect(ctx, x - 5, y - 37, 1, 1, '#ffffff'); rect(ctx, x + 3, y - 37, 1, 1, '#ffffff');
      }
      rect(ctx, x - 6, y - 39, 4, 1, '#5a3d2b'); rect(ctx, x + 2, y - 39, 4, 1, '#5a3d2b');
      rect(ctx, x, y - 34, 1, 2, skinSh);
      if (female) { rect(ctx, x - 2, y - 31, 5, 2, '#c45a68'); rect(ctx, x - 1, y - 31, 3, 1, '#e58a96'); }
      else { rect(ctx, x - 2, y - 31, 4, 1, '#6b3a30'); rect(ctx, x - 1, y - 30, 3, 1, skinSh); }
      // fedora
      rect(ctx, x - 16, y - 47, 32, 5, OUTLINE); rect(ctx, x - 15, y - 46, 30, 3, hat); rect(ctx, x - 14, y - 46, 24, 1, hatHi);
      rect(ctx, x - 9, y - 55, 18, 10, OUTLINE); rect(ctx, x - 8, y - 54, 16, 9, hat);
      rect(ctx, x - 8, y - 54, 5, 8, hatHi); rect(ctx, x + 5, y - 53, 3, 8, shade(hat, -0.25));
      rect(ctx, x - 8, y - 48, 16, 2, '#7a3038'); rect(ctx, x + 3, y - 48, 2, 2, '#f2c14e');
      rect(ctx, x - 4, y - 55, 8, 2, shade(hat, -0.18));
      // magnifying glass
      const mx = x + 11; const my = y - 21;
      rect(ctx, mx - 1, my - 1, 8, 8, OUTLINE); rect(ctx, mx, my, 6, 6, '#cfe8f5'); rect(ctx, mx + 1, my + 1, 2, 2, '#ffffff'); rect(ctx, mx + 3, my + 3, 2, 2, '#9fc2d8');
      rect(ctx, mx + 5, my + 5, 2, 2, '#b9842c'); rect(ctx, mx + 6, my + 7, 2, 5, '#6b4d35');
    }
  }

  function drawPortrait(canvas, app, themeKey) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width; const h = canvas.height;
    const th = THEMES[themeKey] || THEMES.day;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    // dithered room backdrop with hue-shifted light from the top-left
    rect(ctx, 0, 0, w, h, th.wall);
    rect(ctx, 0, 0, w, 4, th.wallTop);
    rect(ctx, 0, 4, w, 2, th.wallShade);
    ditherRect(ctx, 0, 6, w, Math.floor(h * 0.5), th.wallTop, 0.2);
    ditherRect(ctx, Math.floor(w * 0.55), 0, Math.ceil(w * 0.45), h - 12, th.wallShade, 0.22);
    // tiny wall plate + shelf book
    rect(ctx, w - 13, 8, 9, 7, shade(th.frameWood, 0.12));
    rect(ctx, w - 12, 9, 7, 5, th.board);
    rect(ctx, 5, 9, 8, 2, th.frameWood);
    rect(ctx, 6, 11, 4, 2, th.rug);
    rect(ctx, 0, h - 12, w, 2, th.baseboard);
    rect(ctx, 0, h - 10, w, 10, th.floor);
    rect(ctx, 0, h - 10, w, 2, shade(th.floor, -0.22));
    ditherRect(ctx, 0, h - 8, w, 6, shade(th.floor, -0.18), 0.22);
    ctx.save();
    ctx.translate(w / 2, h - 4);
    const scale = Math.min(w / 36, h / 60);
    ctx.scale(scale, scale);
    rect(ctx, -12, -2, 24, 4, 'rgba(18,12,10,0.24)');
    drawCharacter(ctx, 0, 0, app, { t: 0, seed: 1, noBlink: true, reducedMotion: true });
    ctx.restore();
    // inner bevel / vignette corners
    rect(ctx, 0, 0, 2, h, shade(th.frameWood, -0.12));
    rect(ctx, w - 2, 0, 2, h, shade(th.frameWood, -0.12));
    rect(ctx, 0, 0, w, 1, shade(th.frameWoodLight, 0.12));
    rect(ctx, 0, h - 1, w, 1, shade(th.frameWood, -0.28));
    rect(ctx, 1, 1, 2, 2, shade(th.wallTop, 0.2)); rect(ctx, w - 3, 1, 2, 2, shade(th.wallTop, 0.2));
  }

  // ---------------------------------------------------------------- furniture

  function drawChairBack(ctx, cx, y, accent, wide) {
    const w = wide ? 26 : 22;
    const x = Math.round(cx - w / 2);
    const yy = Math.round(y) - 28;
    rect(ctx, x - 1, yy + 2, w + 2, 20, OUTLINE);
    rect(ctx, x, yy, w, 19, '#4a3d36');
    rect(ctx, x + 2, yy + 2, w - 4, 7, shade(accent || '#4a3d36', -0.25));
    rect(ctx, x + 2, yy + 11, w - 4, 5, '#3b302b');
    rect(ctx, x - 2, yy + 3, 2, 12, '#2b2522');
    rect(ctx, x + w, yy + 3, 2, 12, '#2b2522');
    rect(ctx, Math.round(cx) - 2, yy + 21, 4, 9, '#2f2824');
    rect(ctx, Math.round(cx) - 9, yy + 29, 18, 2, '#2f2824');
  }

  /** Front-facing chair for idle spots (drawn behind standing/sitting characters). */
  function drawChair(ctx, cx, baseline, theme, opts) {
    const o = opts || {};
    const x = Math.round(cx); const y = Math.round(baseline);
    const seat = o.color || theme.sofa || '#7d4a3a';
    const dark = shade(seat, -0.28); const light = shade(seat, 0.22);
    // shadow
    rect(ctx, x - 14, y - 2, 28, 4, 'rgba(18,12,10,0.22)');
    // backrest
    rect(ctx, x - 14, y - 44, 28, 26, OUTLINE);
    rect(ctx, x - 12, y - 42, 24, 22, dark);
    rect(ctx, x - 10, y - 40, 20, 8, seat);
    rect(ctx, x - 10, y - 30, 20, 2, light);
    rect(ctx, x - 12, y - 42, 3, 22, shine(seat, 0.3));
    // seat
    rect(ctx, x - 15, y - 13, 30, 8, OUTLINE);
    rect(ctx, x - 13, y - 12, 26, 6, seat);
    rect(ctx, x - 13, y - 12, 26, 2, light);
    // legs
    rect(ctx, x - 13, y - 5, 4, 6, OUTLINE); rect(ctx, x + 9, y - 5, 4, 6, OUTLINE);
    rect(ctx, x - 12, y - 5, 2, 5, '#3a302c'); rect(ctx, x + 10, y - 5, 2, 5, '#3a302c');
  }
  function shine(hex, a) { return shade(hex, a); }

  /** Bar stool / kitchen stool. */
  function drawStool(ctx, cx, baseline, theme, opts) {
    const o = opts || {};
    const x = Math.round(cx); const y = Math.round(baseline);
    const seat = o.color || theme.sofaDark || '#4a3d36';
    rect(ctx, x - 11, y - 2, 22, 3, 'rgba(18,12,10,0.22)');
    rect(ctx, x - 12, y - 14, 24, 7, OUTLINE);
    rect(ctx, x - 11, y - 13, 22, 5, seat);
    rect(ctx, x - 11, y - 13, 22, 2, shade(seat, 0.25));
    rect(ctx, x - 2, y - 7, 4, 8, OUTLINE);
    rect(ctx, x - 1, y - 7, 2, 7, '#5b4a3f');
    rect(ctx, x - 10, y - 2, 4, 2, '#3a302c'); rect(ctx, x + 6, y - 2, 4, 2, '#3a302c');
    rect(ctx, x - 8, y - 5, 16, 2, '#4a3d36');
  }

  /** Soft beanbag / pouf for games/lounge. */
  function drawBeanbag(ctx, cx, baseline, color) {
    const x = Math.round(cx); const y = Math.round(baseline);
    const c = color || '#6a5aa8';
    rect(ctx, x - 16, y - 2, 32, 4, 'rgba(18,12,10,0.22)');
    rect(ctx, x - 17, y - 12, 34, 12, OUTLINE);
    rect(ctx, x - 16, y - 17, 32, 7, OUTLINE);
    rect(ctx, x - 14, y - 16, 28, 15, c);
    rect(ctx, x - 12, y - 16, 22, 4, shade(c, 0.28));
    rect(ctx, x - 14, y - 6, 28, 4, shade(c, -0.25));
    rect(ctx, x - 11, y - 12, 6, 3, shade(c, 0.4));
  }

  /** Wide lounge armchair. */
  function drawArmchair(ctx, cx, baseline, theme, opts) {
    const o = opts || {};
    const x = Math.round(cx); const y = Math.round(baseline);
    const c = o.color || theme.sofa || '#2f7f7a';
    const dark = shade(c, -0.28); const light = shade(c, 0.24);
    rect(ctx, x - 20, y - 2, 40, 4, 'rgba(18,12,10,0.22)');
    rect(ctx, x - 19, y - 42, 38, 26, OUTLINE);
    rect(ctx, x - 17, y - 40, 34, 22, dark);
    rect(ctx, x - 15, y - 38, 30, 9, c);
    rect(ctx, x - 13, y - 36, 12, 3, light);
    // arms
    rect(ctx, x - 22, y - 26, 8, 15, OUTLINE); rect(ctx, x + 14, y - 26, 8, 15, OUTLINE);
    rect(ctx, x - 21, y - 25, 6, 13, c); rect(ctx, x + 15, y - 25, 6, 13, dark);
    // seat
    rect(ctx, x - 18, y - 13, 36, 9, OUTLINE);
    rect(ctx, x - 16, y - 12, 32, 7, c);
    rect(ctx, x - 16, y - 12, 32, 2, light);
    rect(ctx, x - 16, y - 5, 32, 3, dark);
    // legs
    rect(ctx, x - 15, y - 4, 4, 5, OUTLINE); rect(ctx, x + 11, y - 4, 4, 5, OUTLINE);
  }

  /** Small mat under a standing spot. */
  function drawFloorMat(ctx, cx, baseline, color, w) {
    const x = Math.round(cx); const y = Math.round(baseline);
    const ww = w || 34;
    rect(ctx, x - ww / 2, y - 7, ww, 10, shade(color || '#4a3d36', -0.25));
    rect(ctx, x - ww / 2 + 2, y - 6, ww - 4, 8, color || '#4a3d36');
    rect(ctx, x - ww / 2 + 4, y - 5, ww - 8, 2, shade(color || '#4a3d36', 0.22));
  }

  /** Larger red hotline phone used at the Jefe desk (no avatar). */
  function drawHotlinePhone(ctx, cx, cy, t, opts) {
    const o = opts || {};
    const x = Math.round(cx); const y = Math.round(cy);
    const ring = Boolean(o.ringing);
    const pulse = ring ? Math.floor((t || 0) / 140) % 2 : 0;
    // shadow
    rect(ctx, x - 25, y + 9, 50, 5, 'rgba(20,12,8,0.28)');
    // body
    rect(ctx, x - 24, y - 7, 48, 18, OUTLINE);
    rect(ctx, x - 22, y - 5, 44, 14, '#b53a42');
    rect(ctx, x - 22, y - 5, 44, 4, '#d85a5f');
    rect(ctx, x - 22, y + 5, 44, 4, '#7e262e');
    // keypad / lights
    rect(ctx, x - 14, y, 12, 6, '#2a2024');
    for (let i = 0; i < 3; i++) rect(ctx, x - 12 + i * 4, y + 2, 2, 2, i === (pulse + (ring ? 1 : 0)) % 3 ? '#67d17a' : '#4a3a40');
    rect(ctx, x + 2, y, 14, 7, '#f2c14e');
    rect(ctx, x + 4, y + 2, 10, 3, '#7e262e');
    // handset
    rect(ctx, x - 29, y - 19, 12, 9, OUTLINE);
    rect(ctx, x - 27, y - 17, 8, 5, '#e0645a');
    rect(ctx, x + 17, y - 19, 12, 9, OUTLINE);
    rect(ctx, x + 19, y - 17, 8, 5, '#e0645a');
    rect(ctx, x - 19, y - 19, 38, 7, OUTLINE);
    rect(ctx, x - 17, y - 17, 34, 4, '#d85a5f');
    rect(ctx, x - 17, y - 17, 34, 1, '#ffb1a9');
    // coiled cord
    for (let i = 0; i < 4; i++) rect(ctx, x - 25 - i * 2, y - 4 + (i % 2) * 2, 3, 2, '#5a2a30');
    if (ring) {
      rect(ctx, x - 34, y - 25, 4, 4, '#ffe06a'); rect(ctx, x + 30, y - 25, 4, 4, '#ffe06a');
      if (pulse) {
        rect(ctx, x - 41, y - 32, 4, 4, '#fff3a8'); rect(ctx, x + 37, y - 32, 4, 4, '#fff3a8');
        rect(ctx, x - 46, y - 24, 3, 3, '#f2c14e'); rect(ctx, x + 43, y - 24, 3, 3, '#f2c14e');
      }
      drawRingWaves(ctx, x, y - 26, t || 0);
    }
  }

  /** Stack of papers/folders growing beside a desk (levels 1/3/5/10/20). */
  function drawPaperStack(ctx, cx, baseY, theme, count, opts) {
    const x = Math.round(cx); const y = Math.round(baseY);
    if (!count || count <= 0) return;
    const visual = count <= 1 ? 1 : count <= 2 ? 2 : count <= 4 ? 3 : count <= 7 ? 5 : count <= 14 ? 7 : 9;
    const colors = ['#fffaf0', '#f4eddc', '#e8dfce', '#f2e6cf', '#e0b25c'];
    rect(ctx, x - 10, y - 3, 20, 4, 'rgba(18,12,10,0.24)');
    if (count >= 10) {
      const h2 = count >= 20 ? 6 : 3;
      for (let i = 0; i < h2; i++) {
        const yy = y - 5 - i * 3;
        rect(ctx, x - 17, yy - 2, 9, 4, OUTLINE);
        rect(ctx, x - 16, yy - 1, 7, 2, colors[(i + 1) % colors.length]);
        if (i % 2 === 0) rect(ctx, x - 15, yy - 3, 4, 2, '#c99541');
      }
    }
    for (let i = 0; i < visual; i++) {
      const yy = y - 5 - i * 3;
      const off = i % 3 === 0 ? 1 : 0;
      rect(ctx, x - 8 + off, yy - 2, 17, 4, OUTLINE);
      rect(ctx, x - 7 + off, yy - 1, 15, 2, colors[i % colors.length]);
      rect(ctx, x - 7 + off, yy - 1, 15, 1, i % 4 === 0 ? '#e0b25c' : '#ffffff');
      if (i % 2 === 0) rect(ctx, x - 6 + off, yy - 3, 5, 2, '#c99541');
    }
    if (count >= 20) {
      for (let i = 0; i < 4; i++) {
        const yy = y - 12 - i * 3;
        rect(ctx, x + 9, yy - 2, 10, 4, OUTLINE);
        rect(ctx, x + 10, yy - 1, 8, 2, colors[(i + 2) % colors.length]);
      }
    }
    const flutter = Math.round(Math.sin(((opts && opts.t) || 0) / 460 + x) * 1);
    rect(ctx, x - 5, y - 9 - (visual - 1) * 3 + flutter, 12, 2, '#fffdf7');
  }

  /** Wheeled archive cart with a growing tower of papers/folders (single visual scale for every cart). */
  const CART_SCALE = 0.8;
  function drawPaperCart(ctx, cx, baseY, theme, count, opts) {
    const scale = CART_SCALE;
    ctx.save(); ctx.translate(Math.round(cx), Math.round(baseY)); ctx.scale(scale, scale);
    if (opts && opts.flip) ctx.scale(-1, 1);
    rect(ctx, -20, -2, 40, 4, 'rgba(18,12,10,0.25)');
    // wheels
    rect(ctx, -16, -6, 8, 7, OUTLINE); rect(ctx, -15, -5, 6, 5, '#2b2f3d'); rect(ctx, -13, -3, 2, 2, '#7a8598');
    rect(ctx, 8, -6, 8, 7, OUTLINE); rect(ctx, 9, -5, 6, 5, '#2b2f3d'); rect(ctx, 11, -3, 2, 2, '#7a8598');
    // basket
    rect(ctx, -21, -30, 42, 25, OUTLINE);
    rect(ctx, -19, -28, 38, 21, theme.metal || '#9aa5b4');
    rect(ctx, -19, -28, 38, 4, shade(theme.metal || '#9aa5b4', 0.25));
    rect(ctx, -19, -13, 38, 6, shade(theme.metal || '#9aa5b4', -0.18));
    for (let i = 0; i < 4; i++) rect(ctx, -15 + i * 9, -22, 6, 2, '#5f6c7d');
    // handle
    rect(ctx, 18, -38, 4, 3, OUTLINE); rect(ctx, 20, -38, 3, 18, OUTLINE); rect(ctx, 21, -36, 2, 15, '#6f7b8e');
    if (count > 0) {
      const visual = Math.min(11, count <= 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 4 : count <= 10 ? 7 : 10);
      for (let i = 0; i < visual; i++) {
        const yy = -30 - i * 4;
        const col = i % 2 ? '#fffaf0' : '#f2e6cf';
        rect(ctx, -17, yy - 4, 23, 5, OUTLINE);
        rect(ctx, -16, yy - 3, 21, 3, col);
        rect(ctx, -16, yy - 3, 21, 1, i % 3 === 0 ? '#e0b25c' : '#ffffff');
        if (i % 2 === 0) rect(ctx, -14, yy - 5, 7, 2, '#c99541');
      }
      if (count >= 10) {
        const cols = Math.min(6, visual - 2);
        for (let i = 0; i < cols; i++) {
          const yy = -30 - i * 4;
          rect(ctx, 5, yy - 4, 15, 5, OUTLINE);
          rect(ctx, 6, yy - 3, 13, 3, i % 2 ? '#f4eddc' : '#fffaf0');
          if (i % 2 === 0) rect(ctx, 8, yy - 5, 5, 2, '#c99541');
        }
      }
      const flutter = Math.round(Math.sin(((opts && opts.t) || 0) / 380) * 1);
      rect(ctx, -14, -34 - visual * 4 + flutter, 14, 2, '#fffdf7');
    }
    rect(ctx, -10, -11, 20, 6, '#2b3444'); rect(ctx, -7, -9, 14, 2, '#e0b25c');
    ctx.restore();
  }

  function drawDeskBack(ctx, x, y, theme, opts) {
    const o = opts || {};
    const accent = o.accent || theme.deskTop;
    if (o.chair !== false) drawChairBack(ctx, x, y, (o.type === 'boss' || o.type === 'supreme') ? accent : theme.sofaDark, o.type === 'boss' || o.type === 'supreme');
  }

  /** Open laptop (base + lit screen) for every desk. */
  function drawLaptop(ctx, x, yBottom, theme, opts) {
    const o = opts || {};
    const w = o.w || 24; const sh = o.h || 13;
    const x0 = Math.round(x); const yb = Math.round(yBottom);
    const accent = o.accent || theme.gold || '#f2c14e';
    // base / keyboard
    rect(ctx, x0 - 2, yb - 5, w + 4, 7, OUTLINE);
    rect(ctx, x0, yb - 4, w, 4, shade(theme.metal || '#9aa5b4', -0.25));
    rect(ctx, x0 + 2, yb - 3, w - 4, 1, '#e6ecf2');
    // lid / screen
    const sx = x0 + 2; const sy = yb - 5 - sh - 2; const sw = w - 4;
    rect(ctx, sx - 2, sy - 2, sw + 4, sh + 4, OUTLINE);
    rect(ctx, sx, sy, sw, sh, accent);
    rect(ctx, sx + 1, sy + 1, sw - 2, sh - 2, '#101a2c');
    const lines = Math.max(2, Math.floor((sh - 4) / 3));
    for (let i = 0; i < lines; i++) {
      const lw = Math.max(3, Math.round((sw - 6) * (0.35 + ((i * 37 + 11) % 55) / 100)));
      const col = i === 0 ? '#63b3ed' : (i % 4 === 3 ? '#f2c14e' : '#67d17a');
      rect(ctx, sx + 3, sy + 3 + i * 3, lw, 1, col);
    }
    // hinge
    rect(ctx, sx + Math.floor(sw / 2) - 3, sy + sh, 6, 2, theme.metalDark || '#5f6c7d');
    // tiny power light
    rect(ctx, x0 + w - 3, yb - 3, 2, 2, '#67d17a');
  }

  /** Bigger executive desk for each model boss: wide desk, big laptop, phone, lamp, mug and model plaque. */
  function drawBossDesk(ctx, cx, cy, theme, accent, opts) {
    const o = opts || {};
    const half = o.half || 68;
    const x = Math.round(cx); const y = Math.round(cy);
    const a = accent || theme.gold;
    // shadow
    rect(ctx, x - half - 4, y + 16, half * 2 + 8, 5, 'rgba(20,12,8,0.25)');
    // pedestals / drawers
    for (const dx of [x - half + 3, x + half - 39]) {
      rect(ctx, dx, y + 2, 36, 20, OUTLINE);
      rect(ctx, dx + 1, y + 3, 34, 18, theme.deskDark);
      rect(ctx, dx + 3, y + 5, 30, 6, shade(theme.deskDark, -0.18));
      rect(ctx, dx + 3, y + 13, 30, 6, shade(theme.deskDark, -0.18));
      rect(ctx, dx + 12, y + 7, 8, 2, a);
      rect(ctx, dx + 12, y + 15, 8, 2, a);
    }
    // desktop
    rect(ctx, x - half - 2, y - 16, half * 2 + 4, 22, OUTLINE);
    rect(ctx, x - half, y - 14, half * 2, 18, theme.deskTop);
    rect(ctx, x - half, y - 14, half * 2, 5, shade(theme.deskTop, 0.24));
    rect(ctx, x - half, y - 9, half * 2, 3, theme.deskEdge);
    rect(ctx, x - half, y + 3, half * 2, 2, a);
    // front panel
    rect(ctx, x - half, y - 2, half * 2, 18, theme.deskFront);
    rect(ctx, x - half, y - 2, half * 2, 2, shade(theme.deskFront, 0.25));
    rect(ctx, x - half, y + 13, half * 2, 3, shade(theme.deskFront, -0.28));
    // model plaque on the front
    const label = String(o.model || 'JEFE').toUpperCase();
    drawBadge(ctx, label, x, y, {
      align: 'center', bg: '#1b2330', border: theme.goldDark || '#b9842c', color: '#ffe9b0',
      accent: a, scale: 2, maxChars: 10, padX: 3, padY: 1, shadow: false
    });
    // big laptop
    drawLaptop(ctx, x - 52, y - 9, theme, { w: 44, h: 14, accent: a });
    // phone (shared spot for ring overlay: x+34, y-8)
    drawPhone(ctx, x + 34, y - 8, o.t || 0, { ringing: false });
    // mug
    rect(ctx, x + 50, y - 14, 9, 8, OUTLINE);
    rect(ctx, x + 51, y - 13, 7, 6, '#e8e1d1');
    rect(ctx, x + 58, y - 11, 2, 3, '#e8e1d1');
    rect(ctx, x + 53, y - 14, 3, 1, '#3b2a22');
    // lamp behind the phone
    rect(ctx, x + half - 14, y - 32, 3, 18, OUTLINE);
    rect(ctx, x + half - 13, y - 31, 1, 16, theme.metalDark || '#5f6c7d');
    rect(ctx, x + half - 22, y - 38, 16, 7, OUTLINE);
    rect(ctx, x + half - 20, y - 37, 12, 5, a);
    rect(ctx, x + half - 18, y - 36, 8, 3, '#fff3c4');
    // small sparkle on plaque corner
    rect(ctx, x - half + 4, y - 12, 2, 2, '#fff3c4');
  }

  function drawDesk(ctx, x, y, theme, opts) {
    const o = opts || {};
    const type = o.type || 'agent';
    const accent = o.accent || theme.deskTop;
    const cx = Math.round(x); const cy = Math.round(y);
    if (type === 'supreme') {
      const half = 72;
      rect(ctx, cx - half - 6, cy + 11, half * 2 + 12, 4, 'rgba(20,12,8,0.25)');
      rect(ctx, cx - half + 2, cy + 2, 8, 16, theme.deskDark);
      rect(ctx, cx + half - 10, cy + 2, 8, 16, theme.deskDark);
      rect(ctx, cx - half + 2, cy + 2, 3, 16, theme.deskEdge);
      rect(ctx, cx + half - 5, cy + 2, 3, 16, theme.deskEdge);
      rect(ctx, cx - half, cy - 15, half * 2, 9, '#6c3f27');
      rect(ctx, cx - half, cy - 15, half * 2, 2, '#a3683f');
      rect(ctx, cx - half, cy - 8, half * 2, 2, '#c99a58');
      rect(ctx, cx - half - 2, cy - 6, half * 2 + 4, 18, '#573220');
      rect(ctx, cx - half + 4, cy - 3, half - 18, 12, '#4a2a1b');
      rect(ctx, cx + 14, cy - 3, half - 18, 12, '#4a2a1b');
      rect(ctx, cx - half - 2, cy - 6, half * 2 + 4, 2, theme.gold);
      rect(ctx, cx - half - 2, cy + 10, half * 2 + 4, 2, theme.goldDark);
      rect(ctx, cx - half + 8, cy, 36, 7, '#3e2317'); rect(ctx, cx - half + 18, cy + 2, 12, 2, theme.gold);
      rect(ctx, cx + half - 44, cy, 36, 7, '#3e2317'); rect(ctx, cx + half - 34, cy + 2, 12, 2, theme.gold);
      rect(ctx, cx - 5, cy - 3, 10, 10, theme.gold);
      rect(ctx, cx - 2, cy - 1, 4, 6, '#7e2f3a');
      rect(ctx, cx - 1, cy + 1, 2, 1, '#ffe9a8');
      rect(ctx, cx - half - 4, cy - 32, 2, 26, theme.goldDark);
      rect(ctx, cx - half - 2, cy - 32, 11, 7, '#a8414c');
      rect(ctx, cx + half + 2, cy - 32, 2, 26, theme.goldDark);
      rect(ctx, cx + half - 9, cy - 32, 11, 7, '#a8414c');
      return;
    }
    if (type === 'operator') {
      const half = 56;
      // legs
      rect(ctx, cx - half + 5, cy + 9, 6, 10, theme.deskDark);
      rect(ctx, cx + half - 11, cy + 9, 6, 10, theme.deskDark);
      // desktop
      rect(ctx, cx - half, cy - 14, half * 2, 8, theme.deskTop);
      rect(ctx, cx - half, cy - 14, half * 2, 2, shade(theme.deskTop, 0.25));
      rect(ctx, cx - half, cy - 7, half * 2, 2, theme.deskEdge);
      // front panel
      rect(ctx, cx - half - 2, cy - 5, half * 2 + 4, 16, theme.deskFront);
      rect(ctx, cx - half - 2, cy - 5, half * 2 + 4, 2, accent);
      rect(ctx, cx - half - 2, cy + 9, half * 2 + 4, 2, shade(theme.deskFront, -0.28));
      // equipment: laptop, phone and mug
      drawLaptop(ctx, cx - half + 14, cy - 8, theme, { w: 24, h: 13, accent });
      drawPhone(ctx, cx + half - 14, cy - 9, o.t || 0, { ringing: false });
      rect(ctx, cx + 4, cy - 12, 7, 6, OUTLINE); rect(ctx, cx + 5, cy - 11, 5, 4, '#e8e1d1');
      rect(ctx, cx + 10, cy - 10, 2, 2, '#e8e1d1');
      // anchored desk plaque, same treatment as the boss desk, exact text TERMINAL
      drawBadge(ctx, 'TERMINAL', cx, cy - 5, {
        align: 'center', bg: '#142334', border: '#5fe3ff', color: '#d8f2ff', accent,
        scale: 2, maxChars: 8, padX: 3, padY: 1, shadow: false
      });
      return;
    }
    if (type === 'boss') {
      const half = 40;
      rect(ctx, cx - half + 2, cy + 9, 5, 10, theme.deskDark);
      rect(ctx, cx + half - 7, cy + 9, 5, 10, theme.deskDark);
      rect(ctx, cx - half, cy - 14, half * 2, 9, theme.deskTop);
      rect(ctx, cx - half, cy - 14, half * 2, 2, shade(theme.deskTop, 0.25));
      rect(ctx, cx - half, cy - 7, half * 2, 2, theme.deskEdge);
      rect(ctx, cx - half - 2, cy - 5, half * 2 + 4, 16, theme.deskFront);
      rect(ctx, cx - half - 2, cy - 5, half * 2 + 4, 2, accent);
      rect(ctx, cx - half + 5, cy - 2, 23, 10, theme.deskDark);
      rect(ctx, cx + half - 28, cy - 2, 23, 10, theme.deskDark);
      rect(ctx, cx - half + 13, cy + 1, 7, 2, theme.gold);
      rect(ctx, cx + half - 20, cy + 1, 7, 2, theme.gold);
      rect(ctx, cx - half - 2, cy + 9, half * 2 + 4, 2, shade(theme.deskFront, -0.25));
      rect(ctx, cx + half - 8, cy - 35, 2, 21, theme.goldDark);
      rect(ctx, cx + half - 6, cy - 35, 11, 7, accent);
      rect(ctx, cx + half - 4, cy - 33, 4, 2, shade(accent, 0.35));
      return;
    }
    const half = 34;
    rect(ctx, cx - half + 3, cy + 9, 5, 10, theme.deskDark);
    rect(ctx, cx + half - 8, cy + 9, 5, 10, theme.deskDark);
    rect(ctx, cx - half, cy - 14, half * 2, 8, theme.deskTop);
    rect(ctx, cx - half, cy - 14, half * 2, 2, shade(theme.deskTop, 0.25));
    rect(ctx, cx - half, cy - 7, half * 2, 2, theme.deskEdge);
    rect(ctx, cx - half - 2, cy - 5, half * 2 + 4, 16, theme.deskFront);
    rect(ctx, cx - half - 2, cy - 5, half * 2 + 4, 2, accent);
    rect(ctx, cx - half + 4, cy - 1, 23, 9, shade(theme.deskFront, -0.16));
    rect(ctx, cx + 9, cy - 1, 22, 9, shade(theme.deskFront, -0.16));
    rect(ctx, cx - 2, cy + 2, 4, 2, theme.goldDark);
    rect(ctx, cx + 17, cy + 2, 4, 2, theme.goldDark);
    rect(ctx, cx - half - 2, cy + 10, half * 2 + 4, 1, shade(theme.deskFront, -0.3));
    // every desk has a laptop and a phone
    drawLaptop(ctx, cx - 30, cy - 8, theme, { w: 24, h: 13, accent });
    drawPhone(ctx, cx + 24, cy - 9, o.t || 0, { ringing: false });
    const seed = o.seed || 0;
    const mug = MUG_COLORS[Math.abs(seed) % MUG_COLORS.length];
    rect(ctx, cx + 3, cy - 12, 7, 6, OUTLINE); rect(ctx, cx + 4, cy - 11, 5, 4, mug);
    rect(ctx, cx + 9, cy - 10, 2, 2, mug);
    // tiny lamp light
    rect(ctx, cx - half + 2, cy - 11, 2, 2, '#fff3a8');
    // optional plaque on the desk front (terminal / role sign)
    if (o.plaque) {
      drawBadge(ctx, String(o.plaque).toUpperCase(), cx, cy + 1, {
        align: 'center', bg: '#173047', border: '#5fe3ff', color: '#d8f2ff', accent: '#5fa8d6',
        scale: 1, maxChars: 10, padX: 3, padY: 1, shadow: false
      });
    }
  }

  function drawSeatedProp(ctx, action, deskX, deskY, theme, opts) {
    const o = opts || {};
    const t = o.t || 0;
    const kind = action && action.kind;
    const cx = Math.round(deskX); const cy = Math.round(deskY);
    const active = o.active !== false;
    const pulse = 0.5 + 0.5 * Math.sin(t / 220);
    const progress = clamp(o.progress === undefined ? 0.5 : o.progress, 0, 1);
    if (kind === 'write') {
      const px = cx - 17; const py = cy - 19;
      rect(ctx, px + 1, py + 1, 25, 12, 'rgba(20,14,10,0.25)');
      rect(ctx, px, py, 25, 12, '#2b211c');
      rect(ctx, px + 1, py + 1, 23, 10, '#fffaf0');
      rect(ctx, px + 19, py + 1, 4, 4, '#e8dfce');
      const lines = Math.max(1, Math.round(progress * 3));
      for (let i = 0; i < lines; i++) {
        const lw = i === lines - 1 ? Math.max(4, Math.round(15 * progress)) : 15 - i * 2;
        rect(ctx, px + 3, py + 3 + i * 2 + (i === 2 ? 1 : 0), lw, 1, '#3b3029');
      }
      const wiggle = active ? Math.round(Math.sin(t / 95) * 1.5) : 0;
      rect(ctx, px + 20, py - 2, 5, 5, '#eab88f');
      rect(ctx, px + 19, py - 5 + wiggle, 3, 3, '#f2d9a0');
      rect(ctx, px + 18, py - 3 + wiggle, 3, 3, o.pencilColor || '#e3b23c');
      rect(ctx, px + 17, py - 1 + wiggle, 2, 3, o.pencilColor || '#e3b23c');
      rect(ctx, px + 16, py + 1 + wiggle, 2, 2, '#3b3029');
      if (active && Math.floor(t / 300) % 2 === 0) { rect(ctx, px + 26, py - 4, 2, 2, '#f2c14e'); rect(ctx, px + 28, py - 7, 2, 2, '#ffe9a8'); }
    } else if (kind === 'read' || kind === 'skill') {
      const bx = cx - 14; const by = cy - 34;
      rect(ctx, bx + 1, by + 1, 28, 15, 'rgba(20,14,10,0.25)');
      rect(ctx, bx, by, 28, 14, '#2b211c');
      rect(ctx, bx + 1, by + 1, 26, 12, '#f4eddc');
      rect(ctx, bx + 13, by + 1, 2, 12, '#b9a98c');
      rect(ctx, bx + 1, by + 1, 12, 1, '#fffaf0'); rect(ctx, bx + 15, by + 1, 12, 1, '#fffaf0');
      for (let i = 0; i < 4; i++) {
        rect(ctx, bx + 3, by + 3 + i * 2 + (i === 3 ? 1 : 0), 8, 1, '#6b5b4a');
        rect(ctx, bx + 17, by + 3 + i * 2 + (i === 3 ? 1 : 0), 8, 1, '#6b5b4a');
      }
      const flip = Math.floor(t / 900) % 4;
      if (active && flip === 2) { rect(ctx, bx + 14, by - 2, 7, 5, '#fffaf0'); rect(ctx, bx + 19, by - 1, 3, 1, '#d9cdb8'); }
      rect(ctx, bx, by + 12, 28, 3, kind === 'skill' ? '#c2911f' : '#8f3c3c');
      rect(ctx, bx - 3, by + 5, 4, 5, '#eab88f');
      rect(ctx, bx + 27, by + 5, 4, 5, '#eab88f');
      if (kind === 'skill') {
        const glow = 0.35 + 0.35 * pulse;
        ctx.save(); ctx.globalAlpha = glow; rect(ctx, bx - 4, by - 4, 36, 22, '#ffe06a'); ctx.restore();
        if (active) { rect(ctx, bx + 26, by - 6, 2, 2, '#fff3a8'); rect(ctx, bx - 4, by - 5, 2, 2, '#ffe06a'); }
      }
    } else if (kind === 'plan' || kind === 'review' || kind === 'research' || kind === 'browse' || kind === 'delegate' || kind === 'compact') {
      const px = cx - 12; const py = cy - 20;
      rect(ctx, px, py, 24, 14, '#2b211c');
      if (kind === 'plan' || kind === 'review') {
        rect(ctx, px + 1, py + 1, 22, 12, '#9a6a3f');
        rect(ctx, px + 3, py + 2, 18, 10, '#fffaf0');
        rect(ctx, px + 8, py - 2, 8, 4, '#c9c2b2');
        for (let i = 0; i < 3; i++) {
          const col = (kind === 'review' || i === 0) ? '#4f9d69' : '#6b5b4a';
          rect(ctx, px + 5, py + 3 + i * 3, 3, 3, col);
          rect(ctx, px + 10, py + 4 + i * 3, 9 - i, 2, '#6b5b4a');
        }
      } else if (kind === 'delegate') {
        rect(ctx, px + 1, py + 1, 22, 12, '#e0b25c'); rect(ctx, px + 1, py + 1, 10, 4, '#c99541'); rect(ctx, px + 2, py + 4, 20, 8, '#f0cf85');
        rect(ctx, px + 13, py + 6, 3, 3, '#a86a38');
      } else if (kind === 'compact') {
        rect(ctx, px + 1, py + 1, 22, 12, '#b98457'); rect(ctx, px + 11, py + 1, 3, 12, '#e8d5b5');
        rect(ctx, px + 4, py + 5, 5, 2, '#7a4e2e');
      } else {
        rect(ctx, px + 1, py + 1, 22, 12, '#1d2638');
        const sc = kind === 'browse' ? '#5fe3ff' : '#67d17a';
        rect(ctx, px + 4, py + 3, 8, 2, sc); rect(ctx, px + 4, py + 6, 13, 2, sc);
        if (active && Math.floor(t / 180) % 2 === 0) rect(ctx, px + 17, py + 10, 3, 2, '#f2c14e');
      }
    }
    if (!active) return;
    if ((kind === 'shell' || kind === 'plan' || kind === 'write') && Math.floor(t / 240) % 3 === 0) {
      rect(ctx, cx + 22, cy - 26 - Math.round(pulse * 3), 2, 2, '#ffe06a');
    }
  }

  function drawPhone(ctx, cx, cy, t, opts) {
    const o = opts || {};
    const x = Math.round(cx); const y = Math.round(cy);
    const ring = Boolean(o.ringing);
    const pulse = ring ? (Math.floor(t / 140) % 2) : 0;
    // base
    rect(ctx, x - 9, y - 6, 18, 9, OUTLINE);
    rect(ctx, x - 8, y - 5, 16, 7, '#2b2f3d');
    rect(ctx, x - 7, y - 5, 14, 2, '#4a5065');
    // handset
    rect(ctx, x - 11, y - 11, 22, 4, OUTLINE);
    rect(ctx, x - 10, y - 10, 20, 2, '#3b4152');
    if (ring) {
      rect(ctx, x - 12, y - 13, 4, 3, '#f2c14e'); rect(ctx, x + 8, y - 13, 4, 3, '#f2c14e');
      if (pulse) {
        rect(ctx, x - 17, y - 17, 3, 3, '#ffe06a'); rect(ctx, x - 20, y - 21, 3, 3, '#ffe06a');
        rect(ctx, x + 14, y - 17, 3, 3, '#ffe06a'); rect(ctx, x + 17, y - 21, 3, 3, '#ffe06a');
      }
    }
  }

  function drawRingWaves(ctx, cx, cy, t) {
    const x = Math.round(cx); const y = Math.round(cy);
    const ph = Math.floor(t / 160) % 3;
    const colors = ['#ffe06a', '#f2c14e', '#fff3a8'];
    for (let i = 0; i < 3; i++) {
      const off = 8 + i * 5 + (ph === i ? 2 : 0);
      const col = colors[i];
      rect(ctx, x + off, y - i * 2, 2, 2, col); rect(ctx, x + off + 3, y - i * 2 - 3, 2, 2, col);
      rect(ctx, x - off - 2, y - i * 2, 2, 2, col); rect(ctx, x - off - 5, y - i * 2 - 3, 2, 2, col);
    }
  }

  function drawMug(ctx, cx, cy, color, t) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 4, y - 5, 8, 7, OUTLINE);
    rect(ctx, x - 3, y - 4, 6, 5, color || '#e8e1d1');
    rect(ctx, x + 3, y - 3, 2, 3, OUTLINE); rect(ctx, x + 4, y - 2, 1, 1, color || '#e8e1d1');
    rect(ctx, x - 3, y - 4, 6, 1, '#3b2a22');
    const s = Math.floor((t || 0) / 380) % 3;
    rect(ctx, x - 2, y - 9 - (s === 0 ? 1 : 0), 2, 3, 'rgba(255,255,255,0.55)');
    rect(ctx, x + 1, y - 11 - (s === 1 ? 1 : 0), 2, 3, 'rgba(255,255,255,0.4)');
  }

  function drawOpenBook(ctx, cx, cy, t, color) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 10, y - 7, 20, 14, OUTLINE);
    rect(ctx, x - 9, y - 6, 18, 12, '#f4eddc');
    rect(ctx, x - 1, y - 6, 2, 12, '#b9a98c');
    rect(ctx, x - 7, y - 3, 5, 5, color || '#c0504d');
    for (let i = 0; i < 3; i++) {
      rect(ctx, x - 7, y - 2 + i * 2, 4, 1, '#6b5b4a');
      rect(ctx, x + 3, y - 2 + i * 2, 4, 1, '#6b5b4a');
    }
    const flip = Math.floor((t || 0) / 900) % 4;
    if (flip === 2) { rect(ctx, x + 1, y - 9, 6, 4, '#fffaf0'); }
  }

  function drawWateringCan(ctx, cx, cy, t) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 8, y - 9, 14, 11, OUTLINE);
    rect(ctx, x - 7, y - 8, 12, 9, '#5aa0a8');
    rect(ctx, x - 7, y - 8, 12, 2, '#86c5cb');
    rect(ctx, x + 5, y - 6, 8, 3, OUTLINE); rect(ctx, x + 6, y - 5, 6, 1, '#5aa0a8');
    rect(ctx, x - 11, y - 11, 7, 2, OUTLINE); rect(ctx, x - 10, y - 10, 5, 1, '#5aa0a8');
    rect(ctx, x + 11, y - 8, 2, 2, '#5aa0a8');
    const d = Math.floor((t || 0) / 160) % 3;
    rect(ctx, x + 13 + d, y - 5 + d, 2, 2, '#8fe3f2');
    rect(ctx, x + 15 + d, y - 1 + d * 2, 2, 2, '#8fe3f2');
    rect(ctx, x + 12, y + 3 + d, 2, 2, '#bfe7fb');
  }

  function drawSleepZ(ctx, x, y, t, seed) {
    const phase = Math.floor((t || 0) / 650 + (seed || 0)) % 4;
    for (let i = 0; i < 3; i++) {
      if (i > phase && phase !== 0) continue;
      const zx = x + i * 6 + Math.round(Math.sin((t || 0) / 900 + i) * 2);
      const zy = y - i * 7 - 2;
      PF.draw(ctx, 'Z', zx, zy, { color: i === 0 ? '#fff7e6' : 'rgba(255,247,230,0.65)', scale: 1 });
    }
  }

  function drawMemo(ctx, cx, cy, kind, t, opts) {
    const o = opts || {};
    const meta = actionMeta(kind);
    const x = Math.round(cx); const y = Math.round(cy);
    const bob = o.wave ? Math.round(Math.sin((t || 0) / 160) * 1) : 0;
    rect(ctx, x - 9, y - 11 + bob, 18, 15, OUTLINE);
    rect(ctx, x - 8, y - 10 + bob, 16, 13, '#fffaf0');
    rect(ctx, x - 8, y - 10 + bob, 16, 5, meta.color);
    PF.draw(ctx, meta.label.slice(0, 3), x, y - 9 + bob, { color: '#ffffff', align: 'center', scale: 1 });
    for (let i = 0; i < 3; i++) rect(ctx, x - 6, y - 3 + bob + i * 2, 11 - i * 2, 1, '#6b5b4a');
    rect(ctx, x - 6, y - 10 + bob, 3, 2, shade(meta.color, 0.35));
  }

  function drawSkillBook(ctx, cx, cy, t, color) {
    const x = Math.round(cx); const y = Math.round(cy);
    const pulse = 0.5 + 0.5 * Math.sin(t / 260);
    ctx.save(); ctx.globalAlpha = 0.22 + 0.25 * pulse; rect(ctx, x - 15, y - 12, 30, 24, '#ffe06a'); ctx.restore();
    rect(ctx, x - 12, y - 10, 24, 20, OUTLINE);
    rect(ctx, x - 11, y - 9, 22, 18, color || '#3f7cac');
    rect(ctx, x - 11, y - 9, 22, 3, shade(color || '#3f7cac', 0.3));
    rect(ctx, x - 7, y - 6, 14, 12, '#fff7df');
    rect(ctx, x - 1, y - 6, 2, 12, '#c2b08c');
    rect(ctx, x - 5, y - 3, 3, 2, '#5b4a3a'); rect(ctx, x + 2, y - 3, 3, 2, '#5b4a3a');
    rect(ctx, x - 5, y + 1, 3, 2, '#5b4a3a'); rect(ctx, x + 2, y + 1, 3, 2, '#5b4a3a');
    if (pulse > 0.55) {
      rect(ctx, x - 16, y - 14, 2, 2, '#fff3a8'); rect(ctx, x + 14, y - 13, 2, 2, '#fff3a8');
      rect(ctx, x + 13, y + 11, 2, 2, '#fff3a8'); rect(ctx, x - 17, y + 9, 2, 2, '#ffe06a');
    }
  }

  function drawFolder(ctx, cx, cy) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 10, y - 7, 20, 14, OUTLINE);
    rect(ctx, x - 9, y - 6, 18, 12, '#e0b25c');
    rect(ctx, x - 9, y - 6, 9, 4, '#c99541');
    rect(ctx, x - 8, y - 3, 16, 8, '#f0cf85');
    rect(ctx, x - 5, y - 1, 10, 2, '#b98b45');
  }

  function drawClipboard(ctx, cx, cy) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 9, y - 11, 18, 22, OUTLINE);
    rect(ctx, x - 8, y - 10, 16, 20, '#9a6a3f');
    rect(ctx, x - 5, y - 8, 10, 16, '#fffaf0');
    rect(ctx, x - 3, y - 12, 6, 4, '#c9c2b2');
    for (let i = 0; i < 3; i++) {
      rect(ctx, x - 3, y - 5 + i * 4, 2, 2, i === 0 ? '#4f9d69' : '#b0a695');
      rect(ctx, x + 1, y - 4 + i * 4, 4, 1, '#6b5b4a');
    }
  }

  function drawMagnifier(ctx, cx, cy) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 9, y - 9, 14, 14, OUTLINE);
    rect(ctx, x - 8, y - 8, 12, 12, '#bfe7fb');
    rect(ctx, x - 6, y - 6, 4, 4, '#ffffff');
    rect(ctx, x + 4, y + 4, 4, 4, '#9a6a3f'); rect(ctx, x + 7, y + 7, 4, 4, '#7a4e2e');
  }

  function drawTerminalCart(ctx, cx, baseline, theme, t) {
    const x = Math.round(cx); const y = Math.round(baseline);
    rect(ctx, x - 14, y - 2, 28, 3, 'rgba(20,14,10,0.25)');
    rect(ctx, x - 12, y - 9, 5, 7, theme.metalDark); rect(ctx, x + 7, y - 9, 5, 7, theme.metalDark);
    rect(ctx, x - 16, y - 36, 32, 27, OUTLINE);
    rect(ctx, x - 15, y - 35, 30, 25, theme.metal);
    rect(ctx, x - 12, y - 32, 24, 16, '#1d2638');
    const l1 = Math.floor(t / 250) % 2 === 0;
    rect(ctx, x - 10, y - 30, 12, 2, '#67d17a');
    rect(ctx, x - 10, y - 27, l1 ? 18 : 10, 2, '#67d17a');
    rect(ctx, x - 10, y - 24, 8, 2, '#f2c14e');
    rect(ctx, x - 10, y - 21, l1 ? 11 : 15, 2, '#5fe3ff');
    rect(ctx, x - 8, y - 13, 16, 2, '#3a4250');
    rect(ctx, x - 16, y - 16, 2, 5, '#f2c14e'); rect(ctx, x + 14, y - 16, 2, 5, '#f2c14e');
  }

  function drawGlobe(ctx, cx, cy, theme, t) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 9, y - 9, 18, 18, OUTLINE);
    rect(ctx, x - 8, y - 8, 16, 16, '#4f9d9e');
    rect(ctx, x - 5, y - 7, 5, 4, theme.plantLight);
    rect(ctx, x + 1, y - 1, 5, 4, theme.plantLight);
    rect(ctx, x - 4, y + 3, 4, 3, '#3f8a75');
    const px = Math.round(Math.sin((t || 0) / 600) * 2);
    rect(ctx, x - 3 + px, y - 11, 6, 3, '#d9a441');
    rect(ctx, x - 3, y + 9, 6, 3, '#9a6a3f');
  }

  function drawSparkle(ctx, x, y, t, seed, colors) {
    const phase = (Math.floor(t / 160) + (seed || 0)) % 4;
    if (phase === 0) return;
    const col = (colors && colors[(seed || 0) % colors.length]) || '#ffe06a';
    const s = phase === 3 ? 3 : 2;
    rect(ctx, x, y, s, s, col);
  }

  // --------------------------------------------------- environment primitives

  function drawPlant(ctx, x, y, theme, opts) {
    const o = opts || {};
    const s = o.size || 1;
    const cx = Math.round(x); const cy = Math.round(y);
    const leaf = theme.plant; const leafD = theme.plantDark; const leafL = theme.plantLight;
    const sway = reducedMotionFlag ? 0 : Math.round(Math.sin(((o.t || 0) / 900) + (o.seed || 0)) * 1);
    const w = Math.round(16 * s);
    rect(ctx, cx - Math.round(11 * s), cy - 2, Math.round(22 * s), Math.round(3 * s), 'rgba(18,12,10,0.2)');
    rect(ctx, cx - Math.round(9 * s), cy - Math.round(14 * s), w, Math.round(14 * s), OUTLINE);
    rect(ctx, cx - Math.round(8 * s), cy - Math.round(13 * s), w - 2, Math.round(12 * s), theme.pot);
    rect(ctx, cx - Math.round(9 * s), cy - Math.round(14 * s), Math.round(20 * s), 4, theme.potDark);
    rect(ctx, cx - Math.round(9 * s), cy - Math.round(14 * s), Math.round(20 * s), 1, shade(theme.pot, 0.3));
    rect(ctx, cx - Math.round(8 * s), cy - Math.round(13 * s), 3, Math.round(12 * s), shade(theme.pot, 0.18));
    rect(ctx, cx + Math.round(2 * s), cy - Math.round(12 * s), Math.round(5 * s), Math.round(11 * s), shade(theme.pot, -0.22));
    rect(ctx, cx - Math.round(5 * s), cy - Math.round(5 * s), Math.round(10 * s), 2, shade(theme.pot, -0.2));
    rect(ctx, cx - Math.round(9 * s), cy - Math.round(12 * s), Math.round(20 * s), 1, shade(theme.potDark, -0.25));
    const sx = sway;
    rect(ctx, cx - 3, cy - Math.round(32 * s), 6, Math.round(19 * s), leafD);
    rect(ctx, cx - Math.round(13 * s) + sx, cy - Math.round(27 * s), Math.round(11 * s), Math.round(6 * s), leaf);
    rect(ctx, cx + Math.round(2 * s) + sx, cy - Math.round(29 * s), Math.round(11 * s), Math.round(6 * s), leafD);
    rect(ctx, cx - Math.round(10 * s) + sx, cy - Math.round(36 * s), Math.round(9 * s), Math.round(7 * s), leafL);
    rect(ctx, cx + Math.round(2 * s) + sx, cy - Math.round(39 * s), Math.round(10 * s), Math.round(8 * s), leaf);
    rect(ctx, cx - Math.round(5 * s) + sx, cy - Math.round(43 * s), Math.round(8 * s), Math.round(8 * s), leafL);
    rect(ctx, cx - Math.round(5 * s) + sx, cy - Math.round(43 * s), Math.round(8 * s), 2, shade(theme.plantLight, 0.28));
    rect(ctx, cx - Math.round(9 * s) + sx, cy - Math.round(35 * s), Math.round(4 * s), 2, shade(theme.plantLight, 0.24));
    rect(ctx, cx + Math.round(5 * s) + sx, cy - Math.round(38 * s), Math.round(4 * s), 2, shade(theme.plant, 0.24));
    rect(ctx, cx - Math.round(2 * s), cy - Math.round(28 * s), 3, Math.round(12 * s), leaf);
    rect(ctx, cx - Math.round(1 * s), cy - Math.round(26 * s), 1, Math.round(8 * s), leafL);
    if (o.flowers) {
      const fc = FLOWER_COLORS[Math.abs(o.seed || 0) % FLOWER_COLORS.length];
      rect(ctx, cx - Math.round(11 * s) + sx, cy - Math.round(36 * s), 5, 5, fc);
      rect(ctx, cx + Math.round(4 * s) + sx, cy - Math.round(41 * s), 5, 5, fc);
      rect(ctx, cx - Math.round(11 * s) + sx, cy - Math.round(35 * s), 2, 2, '#fff3c4');
      rect(ctx, cx + Math.round(4 * s) + sx, cy - Math.round(40 * s), 2, 2, '#fff3c4');
    }
  }

  function drawWaterCooler(ctx, x, y, theme) {
    const cx = Math.round(x); const cy = Math.round(y);
    rect(ctx, cx - 10, cy - 36, 20, 25, OUTLINE);
    rect(ctx, cx - 9, cy - 35, 18, 23, '#e6edf3');
    rect(ctx, cx - 9, cy - 35, 18, 3, '#c5d0da');
    rect(ctx, cx - 8, cy - 47, 16, 13, OUTLINE);
    rect(ctx, cx - 7, cy - 46, 14, 11, '#7fc8e8');
    rect(ctx, cx - 5, cy - 45, 4, 8, '#c5ecfa');
    rect(ctx, cx - 3, cy - 21, 6, 6, '#5f6c7d');
    rect(ctx, cx - 4, cy - 20, 2, 2, '#e0645a'); rect(ctx, cx + 2, cy - 20, 2, 2, '#3f7cac');
    rect(ctx, cx - 7, cy - 11, 14, 2, '#c5d0da');
    rect(ctx, cx - 9, cy - 9, 18, 2, theme.metalDark);
  }

  function drawBookshelf(ctx, x, y, w, h, theme, opts) {
    const o = opts || {};
    const left = Math.round(x); const top = Math.round(y);
    const width = Math.round(w); const height = Math.round(h);
    rect(ctx, left + 2, top + 4, width, height, 'rgba(20,14,10,0.25)');
    rect(ctx, left, top, width, height, theme.frameWood);
    rect(ctx, left + 2, top + 2, width - 4, height - 4, shade(theme.frameWood, -0.2));
    rect(ctx, left, top, width, 3, theme.frameWoodLight);
    rect(ctx, left + 2, top + 3, width - 4, 1, shade(theme.frameWoodLight, 0.28));
    rect(ctx, left, top, 3, height, theme.frameWoodLight);
    rect(ctx, left + 2, top + 4, 1, height - 8, shade(theme.frameWood, 0.18));
    rect(ctx, left + width - 3, top, 3, height, theme.frameWood);
    rect(ctx, left + width - 5, top + 4, 1, height - 8, shade(theme.frameWood, -0.35));
    for (let r = 0; r < (o.rows || 4); r++) {
      const sy = top + 4 + r * Math.floor((height - 6) / (o.rows || 4));
      const sb = sy + Math.floor((height - 6) / (o.rows || 4)) - 2;
      rect(ctx, left + 4, sb, width - 8, 1, shade(theme.frameWoodLight, 0.32));
    }
    const rows = o.rows || 4;
    const shelfH = Math.floor((height - 6) / rows);
    let idx = o.seed || 0;
    for (let r = 0; r < rows; r++) {
      const sy = top + 4 + r * shelfH;
      const sb = sy + shelfH - 2;
      rect(ctx, left + 4, sb, width - 8, 2, theme.frameWoodLight);
      rect(ctx, left + 4, sb, width - 8, 1, shade(theme.frameWoodLight, 0.28));
      rect(ctx, left + 4, sb + 2, width - 8, 1, shade(theme.frameWood, -0.35));
      let bx = left + 5 + (r % 2 ? 2 : 0);
      const limit = left + width - 6;
      while (bx < limit - 3) {
        idx += 1;
        const bw = 2 + (idx % 3);
        if (bx + bw > limit) break;
        const bh = Math.max(7, shelfH - 5 - ((idx * 7 + r * 3) % 4));
        const col = BOOK_COLORS[idx % BOOK_COLORS.length];
        if (idx % 7 === 0 && o.gaps !== false) { bx += 4; continue; }
        rect(ctx, bx, sb - bh, bw, bh, col);
        rect(ctx, bx, sb - bh, bw, 1, shade(col, 0.25));
        if (bw >= 3) rect(ctx, bx + 1, sb - bh + 2, 1, Math.max(1, bh - 4), shade(col, -0.25));
        if (idx % 4 === 0) rect(ctx, bx, sb - Math.round(bh * 0.58), bw, 1, '#f2d98b');
        if (idx % 9 === 0 && bw >= 3) rect(ctx, bx + 1, sb - bh + 1, 1, 2, shade(col, 0.45));
        bx += bw + 1;
      }
    }
    if (o.lamp !== false) {
      rect(ctx, left + width - 16, top - 8, 2, 8, theme.metalDark);
      rect(ctx, left + width - 22, top - 11, 13, 4, '#d9a441');
      rect(ctx, left + width - 20, top - 7, 9, 2, theme.lamp);
    }
  }

  function drawSofa(ctx, x, y, w, h, theme) {
    const left = Math.round(x); const top = Math.round(y);
    rect(ctx, left + 2, top + 3, w, h, 'rgba(20,14,10,0.22)');
    rect(ctx, left - 2, top - 2, w + 4, Math.round(h * 0.6) + 2, OUTLINE);
    rect(ctx, left, top, w, Math.round(h * 0.58), theme.sofa);
    rect(ctx, left + 4, top + 2, w - 8, Math.round(h * 0.3), theme.sofaLight);
    rect(ctx, left + Math.round(w / 2) - 1, top + 4, 2, Math.round(h * 0.45), theme.sofaDark);
    rect(ctx, left - 3, top + Math.round(h * 0.5), w + 6, Math.round(h * 0.35), theme.sofaLight);
    rect(ctx, left - 3, top + Math.round(h * 0.5), w + 6, 3, theme.sofa);
    rect(ctx, left + 2, top + Math.round(h * 0.56), Math.round(w / 2) - 5, Math.round(h * 0.25), theme.sofa);
    rect(ctx, left + Math.round(w / 2) + 2, top + Math.round(h * 0.56), Math.round(w / 2) - 5, Math.round(h * 0.25), theme.sofa);
    rect(ctx, left - 5, top + Math.round(h * 0.35), 7, Math.round(h * 0.5), theme.sofaDark);
    rect(ctx, left + w - 2, top + Math.round(h * 0.35), 7, Math.round(h * 0.5), theme.sofaDark);
    rect(ctx, left - 2, top + Math.round(h * 0.82), w + 4, Math.round(h * 0.14), theme.sofaDark);
    rect(ctx, left + 4, top + Math.round(h * 0.54), w - 8, 1, shade(theme.sofaLight, 0.28));
    for (let i = 0; i < 3; i++) {
      const bx = left + Math.round((w / 4) * (i + 0.5));
      rect(ctx, bx, top + Math.round(h * 0.68), 2, 2, theme.sofaDark);
      rect(ctx, bx + 1, top + Math.round(h * 0.68), 1, 1, shade(theme.sofaLight, 0.32));
    }
    const throwX = left + Math.round(w * 0.66);
    rect(ctx, throwX, top + Math.round(h * 0.5), Math.round(w * 0.16), Math.round(h * 0.32), shade(theme.gold, -0.22));
    rect(ctx, throwX, top + Math.round(h * 0.5), Math.round(w * 0.16), 3, shade(theme.gold, 0.16));
    rect(ctx, throwX, top + Math.round(h * 0.63), Math.round(w * 0.16), 2, shade(theme.rugDark, 0.08));
    rect(ctx, left + 2, top + Math.round(h * 0.94), 5, Math.max(2, Math.round(h * 0.06)), '#2b2522');
    rect(ctx, left + w - 7, top + Math.round(h * 0.94), 5, Math.max(2, Math.round(h * 0.06)), '#2b2522');
  }

  function drawCoffeeCorner(ctx, x, y, theme, t) {
    const left = Math.round(x); const top = Math.round(y);
    rect(ctx, left + 2, top + 28, 96, 40, 'rgba(20,14,10,0.22)');
    rect(ctx, left - 2, top + 20, 100, 44, OUTLINE);
    rect(ctx, left, top + 22, 96, 40, theme.frameWood);
    rect(ctx, left + 2, top + 24, 92, 36, shade(theme.frameWood, -0.14));
    rect(ctx, left, top + 22, 96, 4, theme.frameWoodLight);
    rect(ctx, left + 4, top + 28, 42, 28, shade(theme.frameWood, 0.12));
    rect(ctx, left + 50, top + 28, 40, 28, shade(theme.frameWood, 0.12));
    rect(ctx, left + 20, top + 40, 9, 2, theme.gold);
    rect(ctx, left + 66, top + 40, 9, 2, theme.gold);
    rect(ctx, left + 23, top, 38, 27, OUTLINE);
    rect(ctx, left + 24, top + 1, 36, 25, '#3b3f4c');
    rect(ctx, left + 26, top, 32, 5, '#5a6172');
    rect(ctx, left + 29, top + 6, 19, 9, '#232733');
    rect(ctx, left + 31, top + 8, 4, 2, '#67d17a'); rect(ctx, left + 37, top + 8, 4, 2, '#f2c14e'); rect(ctx, left + 43, top + 8, 3, 2, '#5fe3ff');
    rect(ctx, left + 50, top + 7, 6, 6, '#e0645a');
    rect(ctx, left + 35, top + 18, 12, 5, '#1d2029');
    rect(ctx, left + 24, top + 25, 36, 3, '#2a2e39');
    rect(ctx, left + 39, top + 28, 4, 5, '#f2e6d0');
    drawMug(ctx, left + 73, top + 22, '#e8e1d1', t);
    const steam = Math.floor(t / 420) % 3;
    rect(ctx, left + 38, top - 4 - (steam === 0 ? 1 : 0), 2, 3, 'rgba(255,255,255,0.45)');
    rect(ctx, left + 45, top - 6 - (steam === 1 ? 1 : 0), 2, 3, 'rgba(255,255,255,0.35)');
  }

  const spriteGlowCache = new WeakMap();
  function drawFloorLamp(ctx, x, y, theme, t, powered) {
    const cx = Math.round(x); const cy = Math.round(y);
    rect(ctx, cx - 13, cy - 2, 26, 3, '#2f2824');
    rect(ctx, cx - 1, cy - 70, 3, 68, '#3b332e');
    rect(ctx, cx - 2, cy - 72, 2, 68, '#5b4d43');
    rect(ctx, cx - 14, cy - 90, 28, 16, OUTLINE);
    rect(ctx, cx - 13, cy - 89, 26, 14, '#d9a441');
    rect(ctx, cx - 11, cy - 93, 22, 5, '#e9bd5c');
    rect(ctx, cx - 13, cy - 76, 26, 2, '#a87a2b');
    rect(ctx, cx - 10, cy - 75, 20, 2, powered ? theme.lamp : '#6b583d');
    if (powered) {
      const pulse = 0.75 + 0.25 * Math.sin((t || 0) / 900);
      ctx.save();
      let cache = spriteGlowCache.get(ctx);
      if (!cache) { cache = new Map(); spriteGlowCache.set(ctx, cache); }
      const glowKey = cx + '|' + cy + '|' + theme.lamp;
      let g = cache.get(glowKey);
      if (!g) {
        g = ctx.createRadialGradient(cx, cy - 68, 2, cx, cy - 68, 64);
        g.addColorStop(0, rgba(theme.lamp, 0.42));
        g.addColorStop(1, rgba(theme.lamp, 0));
        cache.set(glowKey, g);
        if (cache.size > 64) cache.delete(cache.keys().next().value);
      }
      ctx.globalAlpha = pulse;
      ctx.fillStyle = g;
      ctx.fillRect(cx - 66, cy - 132, 132, 132);
      ctx.restore();
    }
  }

  function drawWindow(ctx, x, y, w, h, theme, t, variant) {
    const left = Math.round(x); const top = Math.round(y); const width = Math.round(w); const height = Math.round(h);
    rect(ctx, left + 2, top + 4, width, height, theme.shadow);
    rect(ctx, left - 3, top - 3, width + 6, height + 6, theme.frameWood);
    rect(ctx, left - 3, top - 3, width + 6, 3, theme.frameWoodLight);
    const bands = 4; const bh = Math.floor(height / bands);
    const skyColors = [theme.skyTop, theme.skyMid, theme.skyLow, theme.skyLow];
    for (let i = 0; i < bands; i++) rect(ctx, left, top + i * bh, width, i === bands - 1 ? height - bh * i : bh, skyColors[i] || theme.skyLow);
    // ordered sky-band transition (1px checker; static cached layer)
    for (let i = 1; i < bands; i++) {
      const dy = top + i * bh - 1;
      for (let dx = (i % 2 ? 1 : 0); dx < width; dx += 2) rect(ctx, left + dx, dy, 1, 1, skyColors[i] || theme.skyLow);
    }
    if (theme.name === 'Noche') {
      const mx = left + width - 26; const my = top + 15;
      rect(ctx, mx - 6, my - 7, 12, 14, theme.moon); rect(ctx, mx - 7, my - 5, 14, 10, theme.moon);
      rect(ctx, mx + 1, my - 5, 6, 7, theme.skyTop);
      for (let i = 0; i < 12; i++) {
        const sx = left + 6 + ((i * 37 + 13) % Math.max(8, width - 14));
        const sy = top + 5 + ((i * 23 + 7) % Math.max(8, height - 26));
        const tw = (Math.floor(t / 700 + i) % 5 === 0) ? 2 : 3;
        rect(ctx, sx, sy, tw, tw, i % 3 === 0 ? '#ffe9a8' : theme.star);
      }
    } else if (theme.name === 'Atardecer') {
      const sx = left + Math.round(width * 0.22); const sy = top + Math.round(height * 0.56);
      rect(ctx, sx - 9, sy - 9, 18, 18, theme.sun); rect(ctx, sx - 11, sy - 6, 22, 12, theme.sun); rect(ctx, sx - 6, sy - 11, 12, 22, theme.sun);
      rect(ctx, left, sy + 7, width, height - (sy - top) - 7, 'rgba(120,60,90,0.22)');
    } else {
      const sx = left + width - 30; const sy = top + 15;
      rect(ctx, sx - 7, sy - 7, 14, 14, theme.sun); rect(ctx, sx - 9, sy - 4, 18, 8, theme.sun); rect(ctx, sx - 4, sy - 9, 8, 18, theme.sun);
      rect(ctx, sx - 13, sy - 1, 4, 2, theme.sun); rect(ctx, sx + 9, sy - 1, 4, 2, theme.sun);
      rect(ctx, sx - 1, sy - 15, 2, 5, theme.sun); rect(ctx, sx - 1, sy + 10, 2, 5, theme.sun);
    }
    const cloudY = top + 12 + (variant % 2 ? 6 : 0);
    const c1 = left + 12; const c2 = left + Math.round(width * 0.52);
    rect(ctx, c1, cloudY + 5, 26, 6, theme.cloud); rect(ctx, c1 + 6, cloudY, 14, 6, theme.cloud); rect(ctx, c1 + 11, cloudY - 2, 7, 4, theme.cloud);
    rect(ctx, c2, cloudY + 19, 22, 5, theme.cloud); rect(ctx, c2 + 5, cloudY + 15, 11, 5, theme.cloud);
    const baseY = top + height - 16;
    for (let i = 0; i < 8; i++) {
      const dx2 = left + 5 + ((i * 17) % Math.max(10, width - 12));
      const dh2 = 5 + ((i * 5) % 10);
      rect(ctx, dx2, baseY + 4 - dh2, 11, dh2, rgba(theme.city, 0.34));
    }
    const sil = [[0, 16, 11], [14, 9, 20], [25, 14, 13], [41, 8, 24], [52, 11, 10], [66, 9, 18], [78, 14, 13], [94, 10, 22], [107, 16, 11], [127, 9, 17], [140, 14, 12]];
    for (let i = 0; i < sil.length; i++) {
      const [ox, bw, bhh] = sil[i];
      if (ox + bw > width) continue;
      rect(ctx, left + ox, baseY - bhh + 11, bw, bhh, i % 2 ? theme.city : theme.cityDark);
    }
    rect(ctx, left, top + height - 9, width, 9, theme.cityDark);
    for (let i = 0; i < 12; i++) {
      const wx = left + 5 + ((i * 19 + 3) % Math.max(8, width - 10));
      const wy = top + height - 23 + ((i * 7) % 14);
      if (theme.name === 'Noche' || theme.name === 'Atardecer') {
        if ((Math.floor(t / 900) + i) % 4 !== 0) rect(ctx, wx, wy, 2, 2, theme.cityLight);
      } else rect(ctx, wx, wy, 2, 2, 'rgba(255,255,255,0.35)');
    }
    const vx = left + Math.floor(width / 2) - 1; const hy = top + Math.floor(height / 2) - 1;
    rect(ctx, vx, top, 3, height, theme.frameWood);
    rect(ctx, left, hy, width, 3, theme.frameWood);
    rect(ctx, vx, top, 1, height, theme.frameWoodLight);
    rect(ctx, left, hy, width, 1, theme.frameWoodLight);
    rect(ctx, left + 5, top + 5, 9, 1, 'rgba(255,255,255,0.28)');
    rect(ctx, left + 5, top + 7, 5, 1, 'rgba(255,255,255,0.22)');
    if (variant % 2 === 0) {
      const curtain = theme.name === 'Noche' ? '#2f5b66' : '#2f7f7a';
      rect(ctx, left - 7, top - 5, 5, height + 12, curtain);
      rect(ctx, left - 8, top - 5, 2, height + 12, shade(curtain, -0.25));
      rect(ctx, left - 6, top - 3, 1, height + 8, shade(curtain, 0.34));
      rect(ctx, left + width + 2, top - 5, 5, height + 12, curtain);
      rect(ctx, left + width + 6, top - 5, 2, height + 12, shade(curtain, -0.25));
      rect(ctx, left + width + 4, top - 3, 1, height + 8, shade(curtain, 0.3));
      rect(ctx, left - 8, top - 6, width + 16, 3, theme.goldDark);
    }
    rect(ctx, left, top + height - 2, width, 2, 'rgba(0,0,0,0.18)');
    rect(ctx, left - 6, top + height + 3, width + 12, 4, theme.frameWoodLight);
    rect(ctx, left - 6, top + height + 7, width + 12, 2, theme.frameWood);
    rect(ctx, left + width - 19, top + height - 2, 10, 7, theme.pot);
    rect(ctx, left + width - 18, top + height - 5, 8, 3, theme.plant);
    rect(ctx, left + width - 16, top + height - 8, 5, 3, theme.plantLight);
  }

  function drawWallClock(ctx, cx, cy, theme, now) {
    const x = Math.round(cx); const y = Math.round(cy);
    rect(ctx, x - 17, y - 15, 34, 32, theme.shadow);
    rect(ctx, x - 16, y - 18, 32, 32, theme.frameWood);
    rect(ctx, x - 15, y - 17, 30, 30, theme.frameWoodLight);
    rect(ctx, x - 14, y - 16, 28, 28, '#f7f0df');
    rect(ctx, x - 12, y - 14, 24, 24, '#fffaf0');
    for (const [dx, dy] of [[0, -11], [11, 0], [0, 11], [-11, 0]]) rect(ctx, x + dx - 1, y + dy - 1, 2, 2, '#4a3a31');
    for (const [dx, dy] of [[-8, -8], [8, -8], [8, 8], [-8, 8]]) rect(ctx, x + dx, y + dy, 1, 1, '#9a8a7a');
    const d = now instanceof Date ? now : new Date();
    const sec = d.getSeconds(); const min = d.getMinutes(); const hr = d.getHours() % 12;
    const hand = (angle, len, color, thick) => {
      const dx = Math.sin(angle); const dy = -Math.cos(angle);
      for (let i = 0; i <= len; i++) rect(ctx, x + Math.round(dx * i) - (thick ? 1 : 0), y + Math.round(dy * i) - (thick ? 1 : 0), thick || 1, thick || 1, color);
    };
    hand((hr + min / 60) * Math.PI / 6, 6, '#2b211c', 2);
    hand((min + sec / 60) * Math.PI / 30, 9, '#2b211c', 1);
    hand(sec * Math.PI / 30, 10, '#c0504d', 1);
    rect(ctx, x - 1, y - 2, 3, 3, theme.gold);
  }

  function drawBoard(ctx, x, y, w, h, theme, opts) {
    const o = opts || {};
    const left = Math.round(x); const top = Math.round(y); const width = Math.round(w); const height = Math.round(h);
    rect(ctx, left + 3, top + 4, width, height, theme.shadow);
    rect(ctx, left - 2, top - 2, width + 4, height + 4, theme.boardFrame);
    rect(ctx, left - 2, top - 2, width + 4, 3, theme.frameWoodLight);
    rect(ctx, left, top, width, height, o.bg || theme.board);
    rect(ctx, left, top, width, 2, 'rgba(255,255,255,0.35)');
    rect(ctx, left + 4, top + height + 2, width - 8, 2, theme.boardFrame);
    rect(ctx, left + 8, top + height, 9, 2, '#c0504d');
    rect(ctx, left + 20, top + height, 7, 2, '#3f7cac');
    rect(ctx, left + 4, top + 2, 4, 4, '#e0645a');
    rect(ctx, left + width - 8, top + 2, 4, 4, '#3fa7d6');
  }

  function drawPodRug(ctx, x0, y0, x1, y1, accent, theme) {
    const left = Math.round(x0); const top = Math.round(y0); const w = Math.round(x1 - x0); const h = Math.round(y1 - y0);
    rect(ctx, left + 2, top + 3, w, h, 'rgba(20,12,8,0.22)');
    rect(ctx, left + 2, top + 2, w - 4, h - 4, shade(theme.floor, -0.16));
    rect(ctx, left + 5, top + 5, w - 10, h - 10, theme.rug);
    rect(ctx, left + 8, top + 8, w - 16, h - 16, theme.rugDark);
    rect(ctx, left + 11, top + 11, w - 22, h - 22, theme.rug);
    for (let px = left + 16; px < left + w - 16; px += 12) {
      rect(ctx, px, top + 12, 5, 2, accent);
      rect(ctx, px, top + h - 14, 5, 2, accent);
      rect(ctx, px + 4, top + 8, 2, 3, accent);
    }
    for (let py = top + 30; py < top + h - 22; py += 30) {
      rect(ctx, left + 12, py, 2, 6, accent);
      rect(ctx, left + w - 14, py, 2, 6, accent);
      rect(ctx, left + 8, py + 7, 3, 2, accent);
      rect(ctx, left + w - 11, py + 7, 3, 2, accent);
    }
  }

  // --------------------------------------------------- v12 novelties & pet

  /** Standing coat rack with coat, scarf and hat. */
  function drawCoatRack(ctx, x, baseline, theme, opts) {
    const o = opts || {};
    const cx = Math.round(x); const by = Math.round(baseline);
    const wood = theme.frameWood || '#6b4328';
    const coat = o.coat || '#3f6f8f'; const scarf = o.scarf || '#c0504d';
    rect(ctx, cx - 10, by - 3, 20, 4, 'rgba(18,12,10,0.22)');
    rect(ctx, cx - 8, by - 5, 16, 5, OUTLINE); rect(ctx, cx - 7, by - 4, 14, 3, shade(wood, 0.2));
    rect(ctx, cx - 2, by - 44, 4, 41, OUTLINE);
    rect(ctx, cx - 1, by - 43, 2, 39, wood);
    rect(ctx, cx - 1, by - 43, 1, 26, shade(wood, 0.34));
    rect(ctx, cx - 9, by - 44, 6, 2, OUTLINE); rect(ctx, cx + 3, by - 44, 6, 2, OUTLINE);
    rect(ctx, cx - 2, by - 48, 4, 5, OUTLINE); rect(ctx, cx - 1, by - 47, 2, 3, shade(wood, 0.25));
    // coat hanging on the left hook
    rect(ctx, cx - 14, by - 38, 11, 25, OUTLINE);
    rect(ctx, cx - 13, by - 37, 9, 23, coat);
    rect(ctx, cx - 13, by - 37, 3, 17, shade(coat, 0.24));
    rect(ctx, cx - 12, by - 24, 8, 2, shade(coat, -0.25));
    rect(ctx, cx - 10, by - 33, 2, 2, '#f2c14e');
    rect(ctx, cx - 10, by - 28, 2, 2, '#f2c14e');
    rect(ctx, cx - 6, by - 37, 2, 2, shade(coat, 0.3));
    // scarf on the right hook
    rect(ctx, cx + 3, by - 34, 6, 20, OUTLINE);
    rect(ctx, cx + 4, by - 33, 4, 18, scarf);
    rect(ctx, cx + 4, by - 33, 4, 2, shade(scarf, 0.3));
    rect(ctx, cx + 4, by - 17, 4, 2, shade(scarf, -0.25));
    rect(ctx, cx + 5, by - 27, 2, 2, shade(scarf, 0.4));
    // hat on top
    rect(ctx, cx - 5, by - 54, 10, 5, OUTLINE); rect(ctx, cx - 4, by - 53, 8, 3, '#2f3442');
    rect(ctx, cx - 4, by - 53, 8, 1, '#4a5568');
    rect(ctx, cx - 7, by - 50, 14, 2, OUTLINE); rect(ctx, cx - 6, by - 49, 12, 1, '#2f3442');
  }

  /** Mop leaning inside a wheeled bucket. */
  function drawMopBucket(ctx, x, baseline, theme) {
    const cx = Math.round(x); const by = Math.round(baseline);
    rect(ctx, cx - 12, by - 3, 24, 4, 'rgba(18,12,10,0.22)');
    // bucket
    rect(ctx, cx - 9, by - 13, 18, 13, OUTLINE);
    rect(ctx, cx - 8, by - 12, 16, 11, '#d9a441');
    rect(ctx, cx - 8, by - 12, 16, 3, '#f0c56f');
    rect(ctx, cx - 8, by - 4, 16, 3, shade('#d9a441', -0.28));
    rect(ctx, cx - 6, by - 8, 4, 4, '#8fe3f2'); rect(ctx, cx - 1, by - 7, 3, 3, '#bfe7fb');
    // wringer
    rect(ctx, cx - 4, by - 16, 12, 5, OUTLINE); rect(ctx, cx - 3, by - 15, 10, 3, '#9aa5b4');
    // mop handle
    rect(ctx, cx + 5, by - 40, 3, 27, OUTLINE); rect(ctx, cx + 6, by - 39, 1, 25, theme.frameWoodLight || '#a67345');
    // mop head
    rect(ctx, cx - 3, by - 16, 10, 4, '#e8e1d1');
    rect(ctx, cx - 5, by - 14, 4, 6, OUTLINE); rect(ctx, cx - 4, by - 13, 2, 5, '#f4eddc');
    rect(ctx, cx - 1, by - 13, 3, 5, '#d8cfbc');
    rect(ctx, cx + 3, by - 14, 3, 6, '#e8e1d1');
    // suds
    rect(ctx, cx - 11, by - 17, 4, 4, 'rgba(255,255,255,0.65)');
    rect(ctx, cx - 9, by - 20, 3, 3, 'rgba(190,235,255,0.8)');
  }

  /** Wall-mounted fire extinguisher with bracket and gauge. */
  function drawExtinguisher(ctx, x, y, theme) {
    const cx = Math.round(x); const cy = Math.round(y);
    rect(ctx, cx - 8, cy, 16, 3, OUTLINE);
    rect(ctx, cx - 6, cy + 1, 12, 2, theme.metalDark || '#5f6c7d');
    rect(ctx, cx - 6, cy + 4, 12, 20, OUTLINE);
    rect(ctx, cx - 5, cy + 5, 10, 18, '#d2404a');
    rect(ctx, cx - 5, cy + 5, 3, 14, '#f06a60');
    rect(ctx, cx + 2, cy + 8, 3, 14, '#9c2a36');
    rect(ctx, cx - 3, cy + 9, 6, 4, '#fff7e6');
    rect(ctx, cx - 2, cy + 10, 4, 2, '#d2404a');
    // valve + handle + hose
    rect(ctx, cx - 3, cy - 2, 6, 6, OUTLINE); rect(ctx, cx - 2, cy - 1, 4, 4, theme.metalDark || '#5f6c7d');
    rect(ctx, cx - 6, cy - 3, 8, 2, '#2f3442');
    rect(ctx, cx + 3, cy + 2, 5, 2, '#2f3442');
    rect(ctx, cx + 6, cy + 4, 2, 9, '#2f3442');
    rect(ctx, cx + 4, cy + 12, 4, 2, '#1f2430');
    rect(ctx, cx - 2, cy - 1, 2, 2, '#67d17a');
  }

  /** Hanging pendant lamp over a table. */
  function drawPendantLamp(ctx, x, y, theme) {
    const cx = Math.round(x); const cy = Math.round(y);
    const metal = theme.metalDark || '#5f6c7d';
    rect(ctx, cx - 1, cy, 2, 10, OUTLINE);
    rect(ctx, cx - 1, cy + 2, 2, 8, metal);
    rect(ctx, cx - 9, cy + 10, 18, 3, OUTLINE); rect(ctx, cx - 8, cy + 11, 16, 1, theme.gold || '#f2c14e');
    rect(ctx, cx - 8, cy + 13, 16, 7, OUTLINE);
    rect(ctx, cx - 6, cy + 14, 12, 5, theme.goldDark || '#b9842c');
    rect(ctx, cx - 6, cy + 14, 12, 1, shade(theme.gold || '#f2c14e', 0.3));
    rect(ctx, cx - 4, cy + 20, 8, 3, '#fff3c4');
    rect(ctx, cx - 2, cy + 23, 4, 2, '#ffe06a');
    rect(ctx, cx - 2, cy + 25, 4, 8, 'rgba(255,233,150,0.18)');
    rect(ctx, cx - 9, cy + 27, 18, 5, 'rgba(255,233,150,0.10)');
  }

  /** String of pennant flags on the wall. */
  function drawPennantBanner(ctx, x, y, theme) {
    const left = Math.round(x); const top = Math.round(y);
    rect(ctx, left, top, 42, 1, OUTLINE);
    for (let i = 0; i < 5; i++) {
      const fx = left + 2 + i * 8; const fy = top + 1 + (i % 2);
      const col = ['#e0645a', '#f2c14e', '#4f9d69', '#63b3ed', '#b98cf0'][i];
      rect(ctx, fx, fy, 7, 2, col);
      rect(ctx, fx + 1, fy + 2, 5, 2, shade(col, -0.15));
      rect(ctx, fx + 2, fy + 4, 3, 2, shade(col, -0.28));
      rect(ctx, fx + 3, fy + 6, 2, 2, shade(col, -0.35));
      rect(ctx, fx, fy, 7, 1, shade(col, 0.22));
    }
    rect(ctx, left + 42, top - 2, 2, 2, theme.gold || '#f2c14e');
  }

  /** Pet bed, bowl and ball; base cached in the static layer. */
  function drawPetCorner(ctx, x, baseline, theme, opts) {
    const o = opts || {};
    const cx = Math.round(x); const by = Math.round(baseline);
    const bed = o.bed || '#b85c6a';
    rect(ctx, cx - 23, by - 2, 46, 5, 'rgba(18,12,10,0.20)');
    rect(ctx, cx - 20, by - 9, 40, 10, OUTLINE);
    rect(ctx, cx - 18, by - 8, 36, 8, bed);
    rect(ctx, cx - 16, by - 8, 32, 3, shade(bed, 0.25));
    rect(ctx, cx - 16, by - 2, 32, 1, shade(bed, -0.3));
    rect(ctx, cx - 18, by - 8, 2, 8, shade(bed, 0.15));
    rect(ctx, cx + 17, by - 8, 2, 8, shade(bed, -0.2));
    // bowl on the right + ball on the left
    rect(ctx, cx + 14, by - 4, 11, 5, OUTLINE); rect(ctx, cx + 15, by - 3, 9, 3, '#d9a441');
    rect(ctx, cx + 17, by - 3, 5, 1, '#7a4e2e'); rect(ctx, cx + 16, by - 3, 7, 1, '#f0c56f');
    rect(ctx, cx - 22, by - 6, 6, 6, OUTLINE); rect(ctx, cx - 21, by - 5, 4, 4, o.ball || '#4f9d69');
    rect(ctx, cx - 20, by - 5, 2, 1, '#9be0a8');
  }

  /** Idle office pet (cat or dog) with deterministic look. */
  function drawPet(ctx, x, baseline, opts) {
    const o = opts || {};
    const kind = o.kind === 'dog' ? 'dog' : 'cat';
    const fur = o.fur || '#d9924e';
    const furHi = o.furHi || shade(fur, 0.3);
    const furSh = o.furSh || shade(fur, -0.26);
    const patch = o.patch || '#f4ecd8';
    const cx = Math.round(x); const by = Math.round(baseline);
    const reduced = o.reducedMotion !== undefined ? Boolean(o.reducedMotion) : reducedMotionFlag;
    const t = o.t || 0;
    rect(ctx, cx - 11, by - 3, 22, 4, 'rgba(18,12,10,0.22)');
    if (kind === 'cat') {
      // tail curled behind
      rect(ctx, cx + 8, by - 11, 4, 8, OUTLINE); rect(ctx, cx + 9, by - 10, 2, 6, fur);
      rect(ctx, cx + 10, by - 15, 4, 5, OUTLINE); rect(ctx, cx + 11, by - 14, 2, 3, fur); rect(ctx, cx + 11, by - 16, 2, 2, furHi);
      // body
      rect(ctx, cx - 8, by - 15, 16, 14, OUTLINE);
      rect(ctx, cx - 6, by - 14, 12, 12, fur);
      rect(ctx, cx - 6, by - 14, 4, 10, furHi);
      rect(ctx, cx + 3, by - 13, 3, 10, furSh);
      rect(ctx, cx - 2, by - 12, 4, 8, patch);
      // front paws
      rect(ctx, cx - 6, by - 4, 5, 3, OUTLINE); rect(ctx, cx - 5, by - 3, 3, 2, furHi);
      rect(ctx, cx + 2, by - 4, 5, 3, OUTLINE); rect(ctx, cx + 3, by - 3, 3, 2, fur);
      // head
      rect(ctx, cx - 8, by - 25, 16, 13, OUTLINE);
      rect(ctx, cx - 6, by - 24, 12, 11, fur);
      rect(ctx, cx - 5, by - 24, 7, 3, furHi);
      // ears
      rect(ctx, cx - 8, by - 28, 5, 5, OUTLINE); rect(ctx, cx - 7, by - 27, 3, 3, fur); rect(ctx, cx - 7, by - 26, 2, 2, '#e8a0a8');
      rect(ctx, cx + 3, by - 28, 5, 5, OUTLINE); rect(ctx, cx + 4, by - 27, 3, 3, furSh); rect(ctx, cx + 4, by - 26, 2, 2, '#e8a0a8');
      // face patch, eyes, nose, whiskers
      rect(ctx, cx - 3, by - 20, 7, 5, patch);
      const blink = !reduced && Math.floor(t / 1500 + (o.phase || 0)) % 5 === 0;
      if (blink) { rect(ctx, cx - 4, by - 19, 2, 1, '#2b1d14'); rect(ctx, cx + 3, by - 19, 2, 1, '#2b1d14'); }
      else { rect(ctx, cx - 4, by - 20, 2, 2, '#2b1d14'); rect(ctx, cx + 3, by - 20, 2, 2, '#2b1d14'); rect(ctx, cx - 4, by - 20, 1, 1, '#fff7e6'); rect(ctx, cx + 3, by - 20, 1, 1, '#fff7e6'); }
      rect(ctx, cx - 1, by - 17, 2, 2, '#e08a96');
      rect(ctx, cx - 6, by - 17, 2, 1, '#f4ecd8'); rect(ctx, cx + 5, by - 17, 2, 1, '#f4ecd8');
      // stripes
      rect(ctx, cx - 6, by - 10, 4, 1, furSh); rect(ctx, cx + 2, by - 8, 4, 1, furSh);
    } else {
      // dog: tail wag + floppy ears + collar + tongue
      const wag = reduced ? 0 : (Math.floor(t / 150 + (o.phase || 0)) % 2 ? 1 : -1);
      rect(ctx, cx + 8, by - 12 + wag, 5, 4, OUTLINE); rect(ctx, cx + 9, by - 11 + wag, 3, 2, fur);
      rect(ctx, cx - 9, by - 15, 18, 14, OUTLINE);
      rect(ctx, cx - 7, by - 14, 14, 12, fur);
      rect(ctx, cx - 7, by - 14, 4, 10, furHi);
      rect(ctx, cx + 4, by - 13, 3, 10, furSh);
      rect(ctx, cx - 4, by - 11, 8, 8, patch);
      rect(ctx, cx - 7, by - 4, 6, 3, OUTLINE); rect(ctx, cx - 6, by - 3, 4, 2, patch);
      rect(ctx, cx + 2, by - 4, 6, 3, OUTLINE); rect(ctx, cx + 3, by - 3, 4, 2, patch);
      rect(ctx, cx - 9, by - 26, 18, 14, OUTLINE);
      rect(ctx, cx - 7, by - 25, 14, 12, fur);
      rect(ctx, cx - 6, by - 25, 8, 3, furHi);
      rect(ctx, cx - 12, by - 25, 5, 10, OUTLINE); rect(ctx, cx - 11, by - 24, 3, 8, furSh);
      rect(ctx, cx + 7, by - 25, 5, 10, OUTLINE); rect(ctx, cx + 8, by - 24, 3, 8, furSh);
      rect(ctx, cx - 4, by - 18, 9, 6, patch);
      rect(ctx, cx - 2, by - 18, 4, 2, '#2b1d14');
      const tongue = !reduced && Math.floor(t / 700) % 3 === 0;
      if (tongue) rect(ctx, cx, by - 14, 2, 3, '#e0645a');
      const blink = !reduced && Math.floor(t / 1700 + (o.phase || 0)) % 6 === 0;
      if (blink) { rect(ctx, cx - 6, by - 21, 3, 1, '#2b1d14'); rect(ctx, cx + 3, by - 21, 3, 1, '#2b1d14'); }
      else { rect(ctx, cx - 6, by - 22, 3, 3, '#2b1d14'); rect(ctx, cx + 3, by - 22, 3, 3, '#2b1d14'); rect(ctx, cx - 6, by - 22, 1, 1, '#fff7e6'); rect(ctx, cx + 3, by - 22, 1, 1, '#fff7e6'); }
      rect(ctx, cx - 5, by - 13, 10, 2, '#d2404a'); rect(ctx, cx - 1, by - 12, 2, 2, '#f2c14e');
    }
  }

  global.PixelSprites = {
    THEMES, STAFF_LABELS, BOOK_COLORS, FLOWER_COLORS, ACTION_META, HEAD_TOP, HALF_W, OUTLINE, CART_SCALE, FACE_SHAPES, SPECIALS,
    rect, clamp, rgba, shade, mix, luma, ramp, outlineFor, lightFor, ditherRect, characterFrame,
    setReducedMotion, isReducedMotion,
    drawCoatRack, drawMopBucket, drawExtinguisher, drawPendantLamp, drawPennantBanner,
    drawPetCorner, drawPet,
    shortAgentName, actionMeta,
    drawBadge, drawBubble, drawNameTag, drawNameTagClamped,
    drawCharacter, drawPortrait, drawRobot, drawChairBack, drawDeskBack, drawDesk, drawSeatedProp,
    drawLaptop, drawBossDesk, drawPaperStack, drawPaperCart,
    drawChair, drawStool, drawBeanbag, drawArmchair, drawFloorMat, drawHotlinePhone,
    drawPhone, drawRingWaves, drawMug, drawOpenBook, drawWateringCan, drawSleepZ, drawMemo,
    drawSkillBook, drawFolder, drawClipboard, drawMagnifier, drawTerminalCart, drawGlobe, drawSparkle,
    drawPlant, drawWaterCooler, drawBookshelf, drawSofa, drawCoffeeCorner, drawFloorLamp,
    drawWindow, drawWallClock, drawBoard, drawPodRug
  };
})(typeof window !== 'undefined' ? window : globalThis);

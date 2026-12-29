/* First-person pixel-art close-up view for a selected agent, boss or the Jefe. */
(function (global) {
  'use strict';
  const SP = global.PixelSprites;
  const PF = global.PixelFont;
  const OM = global.OfficeModels;
  const CW = 640; const CH = 360;

  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  function drawBigFace(ctx, cx, cy, app, opts) {
    const a = app || {}; const t = opts.t || 0; const role = opts.role || a.role || 'employee';
    const blink = Math.floor(t / 150 + 3) % 46 === 0;
    const talking = Boolean(opts.talking) && !blink;
    const skin = a.skin || '#eab88f'; const skinHi = SP.shade(skin, 0.18); const skinSh = SP.shade(skin, -0.2);
    const hair = a.hairColor || '#3b2416'; const hairHi = SP.shade(hair, 0.28); const hairSh = SP.shade(hair, -0.22);
    const shirt = a.shirt || '#3f7cac'; const suit = Boolean(a.suit);
    const jacket = role === 'librarian' ? '#7c4b5f' : role === 'intern' ? SP.shade(shirt, 0.08) : suit ? SP.shade(shirt, -0.38) : shirt;
    const accent = a.accent || shirt;
    const olive = SP.OUTLINE;
    // shoulders / torso
    rect(ctx, cx - 72, cy + 66, 144, 70, olive);
    rect(ctx, cx - 69, cy + 68, 138, 66, jacket);
    rect(ctx, cx - 69, cy + 68, 16, 66, SP.shade(jacket, 0.2));
    rect(ctx, cx + 53, cy + 68, 16, 66, SP.shade(jacket, -0.25));
    if (role === 'supreme') {
      rect(ctx, cx - 90, cy + 62, 22, 74, olive); rect(ctx, cx - 88, cy + 64, 18, 70, '#b4414e');
      rect(ctx, cx + 68, cy + 62, 22, 74, olive); rect(ctx, cx + 70, cy + 64, 18, 70, '#65202c');
    }
    // suit collar / tie / shirt
    if (suit) {
      rect(ctx, cx - 28, cy + 66, 56, 68, olive);
      rect(ctx, cx - 25, cy + 68, 50, 66, accent);
      rect(ctx, cx - 8, cy + 68, 16, 14, '#fff7e6');
      rect(ctx, cx - 7, cy + 80, 14, 52, a.tie || SP.shade(accent, -0.35));
      rect(ctx, cx - 10, cy + 80, 20, 10, a.tie || SP.shade(accent, -0.35));
    } else if (role === 'librarian') {
      rect(ctx, cx - 28, cy + 66, 56, 66, '#f2e6d0');
      rect(ctx, cx - 3, cy + 82, 6, 50, '#c9b79c');
      rect(ctx, cx - 14, cy + 100, 8, 8, '#f2c14e'); rect(ctx, cx - 14, cy + 122, 8, 8, '#f2c14e');
    } else {
      rect(ctx, cx - 20, cy + 66, 40, 18, skinSh);
      rect(ctx, cx - 14, cy + 82, 28, 50, SP.shade(shirt, 0.18));
    }
    // neck
    rect(ctx, cx - 22, cy + 42, 44, 30, olive); rect(ctx, cx - 19, cy + 44, 38, 26, skinSh);
    // ears
    rect(ctx, cx - 66, cy - 10, 12, 26, olive); rect(ctx, cx + 54, cy - 10, 12, 26, olive);
    rect(ctx, cx - 63, cy - 7, 8, 20, skin); rect(ctx, cx + 55, cy - 7, 8, 20, skin);
    // head
    rect(ctx, cx - 56, cy - 58, 112, 108, olive);
    rect(ctx, cx - 53, cy - 55, 106, 102, skin);
    rect(ctx, cx - 53, cy - 55, 106, 10, skinHi);
    rect(ctx, cx - 53, cy + 36, 106, 11, skinSh);
    rect(ctx, cx - 46, cy + 12, 6, 24, skinSh);
    // hair / hats
    const style = a.hairStyle || 'short';
    if (a.hat === 'cap') {
      rect(ctx, cx - 62, cy - 76, 124, 34, olive);
      rect(ctx, cx - 58, cy - 72, 116, 26, a.capColor || '#b33a3a');
      rect(ctx, cx - 58, cy - 72, 116, 8, SP.shade(a.capColor || '#b33a3a', 0.28));
      rect(ctx, cx - 34, cy - 82, 54, 8, SP.shade(a.capColor || '#b33a3a', 0.2));
      rect(ctx, cx - 68, cy - 46, 136, 12, olive);
      rect(ctx, cx - 64, cy - 44, 128, 7, SP.shade(a.capColor || '#b33a3a', -0.3));
      rect(ctx, cx - 8, cy - 68, 16, 12, '#f2c14e');
    } else if (a.hat === 'crown' || a.hat === 'tophat') {
      // hair under hat
      rect(ctx, cx - 58, cy - 66, 116, 26, olive);
      rect(ctx, cx - 56, cy - 62, 112, 22, hair);
      rect(ctx, cx - 30, cy - 62, 44, 6, hairHi);
      if (a.hat === 'crown') {
        const big = role === 'supreme';
        const gold = big ? '#ffd35c' : '#f2c14e'; const goldD = big ? '#c28a24' : '#b9842c';
        const top = cy - (big ? 108 : 104);
        rect(ctx, cx - 52, top, 104, (cy - 66) - top + 4, olive);
        rect(ctx, cx - 48, top + 4, 96, (cy - 66) - top, gold);
        rect(ctx, cx - 48, cy - 74, 96, 12, goldD);
        for (const px of [-48, -24, 0, 24, 40]) {
          rect(ctx, cx + px - 3, top - 16, 14, 22, olive);
          rect(ctx, cx + px, top - 12, 8, 18, gold);
          rect(ctx, cx + px, top - 12, 8, 6, '#fff0a8');
        }
        rect(ctx, cx - 10, cy - 92, 20, 18, big ? '#d2404a' : '#3fa7d6');
        if (big) { rect(ctx, cx - 36, cy - 88, 9, 9, '#3fa7d6'); rect(ctx, cx + 27, cy - 88, 9, 9, '#3fa7d6'); }
      } else {
        rect(ctx, cx - 46, cy - 112, 92, 52, olive);
        rect(ctx, cx - 42, cy - 108, 84, 44, '#252331');
        rect(ctx, cx - 42, cy - 108, 84, 10, '#3a374a');
        rect(ctx, cx - 42, cy - 80, 84, 10, accent);
        rect(ctx, cx - 8, cy - 98, 16, 16, '#f2c14e');
        rect(ctx, cx - 64, cy - 68, 128, 14, olive); rect(ctx, cx - 60, cy - 65, 120, 8, '#252331');
      }
    } else {
      rect(ctx, cx - 60, cy - 72, 120, 34, olive);
      rect(ctx, cx - 56, cy - 68, 112, 28, hair);
      rect(ctx, cx - 34, cy - 68, 52, 10, hairHi);
      rect(ctx, cx + 28, cy - 68, 24, 20, hairSh);
      rect(ctx, cx - 62, cy - 46, 14, 36, olive); rect(ctx, cx + 48, cy - 46, 14, 36, olive);
      rect(ctx, cx - 59, cy - 44, 10, 32, hair); rect(ctx, cx + 49, cy - 44, 10, 32, hair);
      if (style === 'long') { rect(ctx, cx - 66, cy - 12, 16, 62, olive); rect(ctx, cx + 50, cy - 12, 16, 62, olive); rect(ctx, cx - 63, cy - 10, 12, 58, hair); rect(ctx, cx + 51, cy - 10, 12, 58, hair); }
      if (style === 'side') { rect(ctx, cx - 56, cy - 42, 56, 14, hair); rect(ctx, cx - 56, cy - 30, 22, 8, hair); }
      else if (style === 'bun') {
        rect(ctx, cx - 26, cy - 106, 52, 38, olive); rect(ctx, cx - 22, cy - 102, 44, 30, hair); rect(ctx, cx - 12, cy - 98, 22, 8, hairHi);
      } else if (style === 'spiky') {
        for (const [ox, w, h] of [[-46, 20, 24], [-22, 20, 32], [4, 20, 26], [26, 18, 20]]) { rect(ctx, cx + ox - 2, cy - 72 - h + 2, w + 4, h + 4, olive); rect(ctx, cx + ox, cy - 70 - h + 2, w, h, hair); }
      } else if (style === 'short') {
        rect(ctx, cx - 56, cy - 42, 16, 12, hair); rect(ctx, cx + 40, cy - 42, 16, 8, hair);
      } else if (style === 'bald') {
        // keep skin top; small side hair
      }
      if (a.hat === 'headset') { rect(ctx, cx - 58, cy - 82, 116, 12, olive); rect(ctx, cx - 58, cy - 80, 116, 7, '#2f3442'); rect(ctx, cx - 72, cy - 50, 16, 34, olive); rect(ctx, cx + 56, cy - 50, 16, 34, olive); rect(ctx, cx - 68, cy - 46, 8, 26, '#2f3442'); rect(ctx, cx + 60, cy - 46, 8, 26, '#2f3442'); }
    }
    // eyebrows / expression
    const mood = opts.mood || 'calm';
    if (mood === 'think') {
      rect(ctx, cx - 38, cy - 28, 18, 6, hair); rect(ctx, cx - 24, cy - 23, 12, 5, hair);
      rect(ctx, cx + 12, cy - 23, 12, 5, hair); rect(ctx, cx + 22, cy - 28, 18, 6, hair);
    } else if (mood === 'worry') {
      rect(ctx, cx - 38, cy - 32, 22, 5, hair); rect(ctx, cx + 16, cy - 32, 22, 5, hair);
      rect(ctx, cx - 38, cy - 27, 10, 4, hair); rect(ctx, cx + 28, cy - 27, 10, 4, hair);
    } else if (mood === 'focus') {
      rect(ctx, cx - 38, cy - 27, 24, 5, hair); rect(ctx, cx + 14, cy - 27, 24, 5, hair);
    } else if (mood === 'talk') {
      rect(ctx, cx - 38, cy - 29, 24, 5, hair); rect(ctx, cx + 14, cy - 29, 24, 5, hair);
    } else {
      rect(ctx, cx - 38, cy - 26, 26, 6, hair); rect(ctx, cx + 12, cy - 26, 26, 6, hair);
    }
    // eyes
    if (blink) {
      rect(ctx, cx - 36, cy - 8, 22, 5, '#3a241d'); rect(ctx, cx + 14, cy - 8, 22, 5, '#3a241d');
    } else {
      rect(ctx, cx - 38, cy - 20, 26, 28, '#fffdf5'); rect(ctx, cx + 12, cy - 20, 26, 28, '#fffdf5');
      const look = opts.look || 0;
      rect(ctx, cx - 30 + look, cy - 12, 12, 16, a.eyeColor || '#2b1d14'); rect(ctx, cx + 20 + look, cy - 12, 12, 16, a.eyeColor || '#2b1d14');
      rect(ctx, cx - 28 + look, cy - 10, 5, 5, '#ffffff'); rect(ctx, cx + 22 + look, cy - 10, 5, 5, '#ffffff');
      if (Math.floor(t / 900) % 4 === 0) { rect(ctx, cx - 38, cy - 20, 26, 6, skin); rect(ctx, cx + 12, cy - 20, 26, 6, skin); }
    }
    // glasses
    if (a.glasses) {
      const frame = '#221b18'; const lens = 'rgba(190,235,255,0.26)';
      rect(ctx, cx - 42, cy - 24, 34, 36, lens); rect(ctx, cx + 8, cy - 24, 34, 36, lens);
      for (const [x, w] of [[-42, 34], [8, 34]]) {
        rect(ctx, cx + x, cy - 24, w, 5, frame); rect(ctx, cx + x, cy + 8, w, 4, frame);
        rect(ctx, cx + x, cy - 24, 5, 36, frame); rect(ctx, cx + x + w - 5, cy - 24, 5, 36, frame);
      }
      rect(ctx, cx - 8, cy - 10, 16, 5, frame);
      rect(ctx, cx - 58, cy - 12, 16, 5, frame); rect(ctx, cx + 42, cy - 12, 16, 5, frame);
      rect(ctx, cx - 38, cy - 20, 6, 4, 'rgba(255,255,255,0.7)');
    }
    // nose + cheeks
    rect(ctx, cx - 3, cy + 6, 12, 16, skinSh); rect(ctx, cx - 8, cy + 20, 18, 6, skinSh);
    rect(ctx, cx - 48, cy + 6, 10, 8, SP.rgba('#e26a6a', 0.22)); rect(ctx, cx + 38, cy + 6, 10, 8, SP.rgba('#e26a6a', 0.22));
    // mouth / beard
    if (talking) {
      const open = Math.floor(t / 140) % 2 === 0;
      rect(ctx, cx - 18, cy + 30, 36, open ? 16 : 6, '#5a2a26');
      if (open) { rect(ctx, cx - 12, cy + 34, 24, 7, '#b85a54'); rect(ctx, cx - 10, cy + 30, 20, 4, '#fff7e6'); }
    } else if (mood === 'worry') {
      rect(ctx, cx - 14, cy + 32, 28, 8, '#5a2a26');
      rect(ctx, cx - 4, cy + 34, 8, 4, '#b85a54');
    } else if (mood === 'think') {
      rect(ctx, cx - 14, cy + 34, 28, 4, '#6b3a30');
      rect(ctx, cx + 10, cy + 31, 7, 4, '#6b3a30');
    } else {
      rect(ctx, cx - 16, cy + 33, 32, 5, '#6b3a30');
      rect(ctx, cx - 22, cy + 28, 6, 5, '#6b3a30'); rect(ctx, cx + 16, cy + 28, 6, 5, '#6b3a30');
    }
    if (!a.female && (a.seed || 0) % 7 === 0 && role !== 'librarian' && role !== 'operator') {
      rect(ctx, cx - 54, cy + 14, 10, 32, hair); rect(ctx, cx + 44, cy + 14, 10, 32, hair);
      rect(ctx, cx - 46, cy + 36, 92, 14, hair); rect(ctx, cx - 34, cy + 50, 68, 10, hair);
      rect(ctx, cx - 18, cy + 30, 36, 8, '#6b3a30');
    } else if (!a.female && (a.seed || 0) % 11 === 0 && role !== 'supreme' && role !== 'operator') {
      rect(ctx, cx - 22, cy + 24, 44, 8, hair); rect(ctx, cx - 28, cy + 26, 8, 5, hair); rect(ctx, cx + 20, cy + 26, 8, 5, hair);
    }
  }

  function drawRobotFace(ctx, cx, cy, app, opts) {
    const a = app || {}; const t = (opts && opts.t) || 0; const out = SP.OUTLINE;
    const metal = '#c8d1de'; const metalHi = '#e8eef4'; const metalSh = '#8f9bb0'; const metalDk = '#5f6c7d';
    const accent = a.accent || '#e0b25c';
    // shoulders / torso
    rect(ctx, cx - 72, cy + 66, 144, 74, out);
    rect(ctx, cx - 69, cy + 68, 138, 72, metalSh);
    rect(ctx, cx - 69, cy + 68, 138, 8, metal);
    rect(ctx, cx - 69, cy + 68, 16, 72, metalDk);
    rect(ctx, cx + 53, cy + 68, 16, 72, metalDk);
    rect(ctx, cx - 26, cy + 82, 52, 40, out);
    rect(ctx, cx - 23, cy + 84, 46, 36, '#2b3444');
    rect(ctx, cx - 18, cy + 89, 36, 10, '#101a2c');
    for (let i = 0; i < 3; i++) rect(ctx, cx - 14 + i * 11, cy + 92, 6, 4, ['#5fe3ff', '#f2c14e', '#67d17a'][i]);
    rect(ctx, cx - 16, cy + 104, 32, 4, accent);
    // neck
    rect(ctx, cx - 16, cy + 42, 32, 28, out);
    rect(ctx, cx - 12, cy + 44, 24, 24, metalDk);
    rect(ctx, cx - 8, cy + 48, 16, 4, metalSh);
    // side ears
    rect(ctx, cx - 74, cy - 40, 14, 38, out); rect(ctx, cx - 71, cy - 36, 8, 30, metalDk);
    rect(ctx, cx + 60, cy - 40, 14, 38, out); rect(ctx, cx + 63, cy - 36, 8, 30, metalDk);
    rect(ctx, cx - 64, cy - 48, 10, 10, out); rect(ctx, cx - 62, cy - 46, 6, 6, metalHi);
    rect(ctx, cx + 54, cy - 48, 10, 10, out); rect(ctx, cx + 56, cy - 46, 6, 6, metalHi);
    // antenna
    rect(ctx, cx - 3, cy - 86, 6, 18, out); rect(ctx, cx - 1, cy - 84, 2, 16, metalDk);
    const blink = Math.floor(t / 260 + 2) % 12 === 0;
    rect(ctx, cx - 9, cy - 96, 18, 12, out);
    rect(ctx, cx - 7, cy - 94, 14, 8, blink ? '#7e2a30' : '#e0645a');
    rect(ctx, cx - 5, cy - 92, 4, 3, blink ? '#e0645a' : '#ffb1a9');
    // head casing
    rect(ctx, cx - 62, cy - 72, 124, 116, out);
    rect(ctx, cx - 58, cy - 68, 116, 108, metal);
    rect(ctx, cx - 58, cy - 68, 116, 8, metalHi);
    rect(ctx, cx - 58, cy + 30, 116, 10, metalSh);
    rect(ctx, cx - 58, cy - 60, 8, 88, metalHi);
    rect(ctx, cx + 50, cy - 60, 8, 88, metalSh);
    // rivets
    for (const [rx, ry] of [[-50, -60], [46, -60], [-50, 24], [46, 24]]) { rect(ctx, cx + rx, cy + ry, 5, 5, out); rect(ctx, cx + rx + 1, cy + ry + 1, 3, 3, metalDk); }
    // visor screen
    rect(ctx, cx - 48, cy - 54, 96, 68, out);
    rect(ctx, cx - 44, cy - 50, 88, 60, '#101a2c');
    rect(ctx, cx - 44, cy - 50, 88, 4, '#1d2b45');
    // glowing eyes
    const eyeBlink = Math.floor(t / 150 + 2) % 44 === 0;
    if (eyeBlink) {
      rect(ctx, cx - 32, cy - 22, 20, 5, '#5fe3ff'); rect(ctx, cx + 12, cy - 22, 20, 5, '#5fe3ff');
    } else {
      const look = Math.floor(t / 1400) % 3 - 1;
      rect(ctx, cx - 34 + look, cy - 28, 24, 14, '#5fe3ff');
      rect(ctx, cx + 10 + look, cy - 28, 24, 14, '#5fe3ff');
      rect(ctx, cx - 30 + look, cy - 26, 8, 5, '#d8fbff');
      rect(ctx, cx + 14 + look, cy - 26, 8, 5, '#d8fbff');
      rect(ctx, cx - 34 + look, cy - 14, 24, 3, '#2f8fbf');
      rect(ctx, cx + 10 + look, cy - 14, 24, 3, '#2f8fbf');
    }
    // speaker mouth LEDs
    const talk = Boolean(opts && opts.talking);
    for (let i = 0; i < 6; i++) {
      const hgt = talk ? 5 + (Math.floor(t / 110 + i) % 2) * 5 : 5;
      rect(ctx, cx - 28 + i * 10, cy - 2, 6, hgt, i % 2 ? '#5fe3ff' : '#67d17a');
    }
    // chin grille
    rect(ctx, cx - 26, cy + 18, 52, 5, metalDk);
    for (let i = 0; i < 6; i++) rect(ctx, cx - 22 + i * 8, cy + 19, 3, 3, '#101a2c');
    // small status decal
    rect(ctx, cx + 34, cy - 66, 16, 6, accent);
    rect(ctx, cx + 36, cy - 64, 12, 2, '#fff3c4');
  }

  const glowCache = new WeakMap();
  function cachedGlowGradient(ctx, key, build) {
    let map = glowCache.get(ctx);
    if (!map) { map = new Map(); glowCache.set(ctx, map); }
    let grad = map.get(key);
    if (!grad) { grad = build(ctx); map.set(key, grad); if (map.size > 48) map.delete(map.keys().next().value); }
    return grad;
  }

  function panel(ctx, x, y, w, h, th, accent) {
    rect(ctx, x - 3, y - 3, w + 6, h + 6, SP.OUTLINE);
    rect(ctx, x, y, w, h, SP.mix(th.wallTop, '#101620', 0.18));
    rect(ctx, x, y, w, 4, accent || th.gold);
    rect(ctx, x, y + h - 4, w, 4, SP.rgba('#000000', 0.22));
    // pixel corners
    rect(ctx, x, y, 6, 6, th.gold); rect(ctx, x + w - 6, y, 6, 6, th.gold);
    rect(ctx, x, y + h - 6, 6, 6, th.goldDark); rect(ctx, x + w - 6, y + h - 6, 6, 6, th.goldDark);
  }

  function sceneTitle(ctx, text, x, y, th, color) {
    SP.drawBadge(ctx, text, x, y, { align: 'left', bg: '#1b2330', border: th.goldDark, color: '#fff3e0', accent: color || th.gold, scale: 2, maxChars: 16, padX: 4, padY: 2, shadow: false });
  }

  // ------------------------------------------------- first-person hands/props
  function pixelLimb(ctx, x1, y1, x2, y2, w, color) {
    const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(len / 3));
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      rect(ctx, x1 + dx * k - w / 2, y1 + dy * k - w / 2, w, w, color);
    }
  }

  function drawArm(ctx, sc, app, side, hx, hy, opts) {
    const o = opts || {};
    const a = app || {};
    const shirt = a.shirt || '#3f7cac';
    const sleeve = o.sleeve || (a.suit ? SP.shade(shirt, -0.38) : shirt);
    const sx = o.sx !== undefined ? o.sx : (side < 0 ? sc.x + 18 : sc.x + sc.w - 18);
    const sy = o.sy !== undefined ? o.sy : sc.y + sc.h + 16;
    const wx = Math.round(hx); const wy = Math.round(hy) + 12;
    pixelLimb(ctx, sx, sy, wx, wy, 22, SP.OUTLINE);
    pixelLimb(ctx, sx, sy, wx, wy, 16, sleeve);
    pixelLimb(ctx, sx - 1, sy, wx - 1, wy, 4, SP.shade(sleeve, 0.24));
    // cuff at the wrist, same visual scale as the hand
    rect(ctx, wx - 13, wy - 2, 26, 12, SP.OUTLINE);
    rect(ctx, wx - 10, wy, 20, 8, SP.shade(sleeve, 0.36));
    rect(ctx, wx - 10, wy, 20, 2, SP.shade(sleeve, 0.5));
  }

  function drawHand(ctx, hx, hy, app, side, opts) {
    const o = opts || {};
    const a = app || {};
    const t = o.t || 0;
    const skin = a.skin || '#eab88f';
    const skinSh = SP.shade(skin, -0.2); const skinHi = SP.shade(skin, 0.16); const out = SP.OUTLINE;
    const px = Math.round(hx); const py = Math.round(hy);
    const tapOff = o.tap ? Math.round(Math.sin(t / 110 + (side > 0 ? 1.7 : 0)) * 2) : 0;
    // four fingers (behind palm top)
    for (let i = 0; i < 4; i++) {
      const fx = px - 12 + i * 6;
      const off = o.grip ? 0 : (i % 2 === 0 ? tapOff : -tapOff);
      rect(ctx, fx, py - 18 + off, 6, 14, out);
    }
    for (let i = 0; i < 4; i++) {
      const fx = px - 12 + i * 6;
      const off = o.grip ? 0 : (i % 2 === 0 ? tapOff : -tapOff);
      rect(ctx, fx + 1, py - 17 + off, 4, 11, skin);
      rect(ctx, fx + 1, py - 17 + off, 4, 2, skinHi);
    }
    // palm
    rect(ctx, px - 15, py - 8, 30, 21, out);
    rect(ctx, px - 12, py - 6, 24, 17, skin);
    rect(ctx, px - 12, py - 6, 24, 4, skinHi);
    rect(ctx, px - 12, py + 8, 24, 3, skinSh);
    rect(ctx, px - 10, py + 2, 20, 2, SP.rgba(skinSh, 0.55));
    // thumb
    if (side < 0) { rect(ctx, px + 12, py - 4, 9, 10, out); rect(ctx, px + 14, py - 2, 5, 6, skin); }
    else { rect(ctx, px - 21, py - 4, 9, 10, out); rect(ctx, px - 19, py - 2, 5, 6, skin); }
    if (o.grip) { rect(ctx, px - 11, py - 2, 22, 4, out); rect(ctx, px - 10, py - 1, 20, 2, skinSh); }
  }

  function drawKeyboard(ctx, cx, top, t) {
    const w = 166; const x = Math.round(cx - w / 2); const y = Math.round(top);
    rect(ctx, x - 4, y - 4, w + 8, 40, SP.OUTLINE);
    rect(ctx, x, y, w, 32, '#cbd3de');
    rect(ctx, x, y, w, 5, '#edf1f6');
    rect(ctx, x, y + 28, w, 4, '#8f9db0');
    const press = Math.floor(t / 130) % 120;
    const press2 = (press + 47) % 120;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        const kx = x + 6 + c * 13; const ky = y + 8 + r * 7;
        const idx = r * 12 + c;
        const down = idx === press || idx === press2;
        rect(ctx, kx, ky + (down ? 1 : 0), 10, 5, down ? '#7f8ea3' : '#f4f7fb');
        rect(ctx, kx, ky + (down ? 1 : 0), 10, 1, down ? '#a9b5c5' : '#ffffff');
      }
    }
  }

  function typingHands(ctx, sc, app, t) {
    const hy = sc.baseY - 3;
    drawArm(ctx, sc, app, -1, sc.cx - 56, hy, { t });
    drawArm(ctx, sc, app, 1, sc.cx + 56, hy, { t });
    drawKeyboard(ctx, sc.cx, sc.baseY - 18, t);
    drawHand(ctx, sc.cx - 56, hy, app, -1, { t, tap: true });
    drawHand(ctx, sc.cx + 56, hy, app, 1, { t, tap: true });
  }

  function restingHands(ctx, sc, app, t) {
    const hy = sc.baseY - 3;
    drawArm(ctx, sc, app, -1, sc.cx - 68, hy, { t });
    drawArm(ctx, sc, app, 1, sc.cx + 68, hy, { t });
    rect(ctx, sc.cx - 96, sc.baseY - 8, 192, 20, 'rgba(20,14,10,0.18)');
    drawHand(ctx, sc.cx - 68, hy, app, -1, { t, tap: true });
    drawHand(ctx, sc.cx + 68, hy, app, 1, { t });
  }

  function drawBigMug(ctx, cx, baseY, color, t) {
    const x = Math.round(cx); const y = Math.round(baseY);
    rect(ctx, x - 26, y - 4, 52, 4, 'rgba(20,14,10,0.25)');
    rect(ctx, x - 24, y - 44, 48, 42, SP.OUTLINE);
    rect(ctx, x - 21, y - 41, 42, 37, color);
    rect(ctx, x - 21, y - 41, 42, 5, SP.shade(color, 0.25));
    rect(ctx, x - 21, y - 41, 7, 37, SP.shade(color, 0.35));
    rect(ctx, x - 21, y - 9, 42, 4, SP.shade(color, -0.25));
    rect(ctx, x - 17, y - 40, 34, 5, '#3b2a22');
    rect(ctx, x - 13, y - 39, 13, 2, '#5a3f31');
    // handle (open C shape) for the gripping hand
    rect(ctx, x + 20, y - 35, 18, 7, SP.OUTLINE);
    rect(ctx, x + 20, y - 15, 18, 7, SP.OUTLINE);
    rect(ctx, x + 31, y - 30, 7, 16, SP.OUTLINE);
    rect(ctx, x + 23, y - 33, 9, 2, color);
    rect(ctx, x + 23, y - 13, 9, 2, color);
    rect(ctx, x + 32, y - 29, 4, 14, SP.shade(color, -0.1));
    for (let i = 0; i < 3; i++) {
      const sy = y - 54 - ((Math.floor(t / 300) + i * 4) % 16);
      rect(ctx, x - 13 + i * 11 + Math.round(Math.sin(t / 400 + i) * 2), sy, 5, 11, 'rgba(255,255,255,0.5)');
    }
  }

  function bookPOV(ctx, sc, app, t, opts) {
    const o = opts || {};
    const bw = 224; const bh = 120; const bx = sc.cx - 112; const by = sc.y + 98;
    drawArm(ctx, sc, app, -1, bx - 2, by + 96, { t });
    drawArm(ctx, sc, app, 1, bx + bw + 2, by + 96, { t });
    rect(ctx, bx - 4, by - 4, bw + 8, bh + 8, SP.OUTLINE);
    rect(ctx, bx, by, bw, bh, o.cover || '#8f3c3c');
    rect(ctx, bx + 3, by + 3, bw - 6, bh - 6, '#f4eddc');
    rect(ctx, bx + 3, by + 3, bw - 6, 6, '#fffaf0');
    rect(ctx, sc.cx - 5, by + 3, 10, bh - 6, '#b9a98c');
    rect(ctx, sc.cx - 1, by + 3, 2, bh - 6, '#8f7b60');
    for (let i = 0; i < 7; i++) {
      const ly = by + 17 + i * 14;
      rect(ctx, bx + 18, ly, 68 - (i % 3) * 11, 4, '#6b5b4a');
      rect(ctx, bx + bw - 86, ly, 68 - ((i + 1) % 3) * 9, 4, '#6b5b4a');
      if (i === 2 || i === 5) rect(ctx, bx + 22, ly - 2, 26 + i * 7, 8, 'rgba(242,193,78,0.5)');
      if (i === 4) rect(ctx, bx + bw - 60, ly - 2, 28, 8, 'rgba(99,179,237,0.48)');
    }
    const flip = Math.floor(t / 900) % 4;
    if (flip === 2) {
      rect(ctx, sc.cx + 2, by - 12, 46, 23, '#fffaf0');
      rect(ctx, sc.cx + 4, by - 10, 42, 2, '#d9cdb8');
      rect(ctx, sc.cx + 40, by - 3, 6, 10, '#d9cdb8');
    }
    drawHand(ctx, bx - 2, by + 96, app, -1, { t, grip: true });
    drawHand(ctx, bx + bw + 2, by + 96, app, 1, { t, grip: true });
    if (o.glow) { ctx.save(); ctx.globalAlpha = 0.18 + 0.2 * Math.sin(t / 250); rect(ctx, bx, by, bw, bh, '#ffe06a'); ctx.restore(); }
    if (o.badge) {
      SP.drawBadge(ctx, o.badge, sc.cx, by - 36, {
        align: 'center', bg: o.badgeBg || '#173a4d', border: o.badgeBorder || '#63b3ed',
        color: '#d8f2ff', scale: 2, maxChars: 13, padX: 4, padY: 2
      });
    }
  }

  function eatPOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    drawArm(ctx, sc, app, -1, cx - 72, base - 10, { t });
    const lift = (Math.sin(t / 520) + 1) / 2;
    const hx = cx + 34; const hy = base - 32 - Math.round(lift * 34);
    drawArm(ctx, sc, app, 1, hx, hy, { t });
    rect(ctx, cx - 60, base - 15, 120, 21, SP.OUTLINE);
    rect(ctx, cx - 56, base - 13, 112, 17, '#eef2f5');
    rect(ctx, cx - 45, base - 11, 90, 11, '#ffffff');
    rect(ctx, cx - 30, base - 34, 50, 23, SP.OUTLINE);
    rect(ctx, cx - 28, base - 32, 46, 19, '#e8c17a');
    rect(ctx, cx - 28, base - 27, 46, 4, '#7fbf6a');
    rect(ctx, cx - 28, base - 23, 46, 3, '#c95a4e');
    rect(ctx, cx - 24, base - 32, 38, 4, '#f2d49a');
    rect(ctx, cx - 13, base - 38, 18, 5, '#f2d49a');
    drawHand(ctx, cx - 72, base - 10, app, -1, { t });
    // fork + bite lifted toward the camera/mouth
    rect(ctx, hx - 2, hy - 36, 5, 25, SP.OUTLINE);
    rect(ctx, hx, hy - 34, 1, 21, '#c9d2dc');
    rect(ctx, hx - 10, hy - 46, 20, 4, SP.OUTLINE);
    rect(ctx, hx - 8, hy - 45, 16, 1, '#e6ecf2');
    rect(ctx, hx - 8, hy - 51, 4, 6, '#c9d2dc');
    rect(ctx, hx - 1, hy - 51, 4, 6, '#c9d2dc');
    rect(ctx, hx + 7, hy - 51, 4, 6, '#c9d2dc');
    rect(ctx, hx - 9, hy - 52, 19, 11, SP.OUTLINE);
    rect(ctx, hx - 6, hy - 50, 13, 7, '#e8c17a');
    rect(ctx, hx - 6, hy - 50, 13, 2, '#f2d49a');
    drawHand(ctx, hx, hy, app, 1, { t, grip: true });
  }

  function coffeePOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    const sip = Math.max(0, Math.sin(t / 700)) * 6;
    drawArm(ctx, sc, app, 1, cx + 30, base - 24 - sip, { t });
    drawArm(ctx, sc, app, -1, cx - 70, base - 8, { t });
    drawBigMug(ctx, cx - 12, base - sip, '#e8e1d1', t);
    rect(ctx, cx - 86, base - 14, 50, 18, SP.OUTLINE); rect(ctx, cx - 83, base - 12, 44, 14, '#c9a16b'); rect(ctx, cx - 83, base - 12, 44, 3, '#e2c18a');
    drawHand(ctx, cx - 70, base - 8, app, -1, { t });
    drawHand(ctx, cx + 30, base - 24 - sip, app, 1, { t, grip: true });
  }

  function gamepadHands(ctx, sc, app, t) {
    const gx = sc.cx - 74; const gy = sc.baseY - 50;
    drawArm(ctx, sc, app, -1, gx + 6, gy + 28, { t });
    drawArm(ctx, sc, app, 1, gx + 142, gy + 28, { t });
    rect(ctx, gx - 4, gy - 4, 156, 44, SP.OUTLINE);
    rect(ctx, gx, gy, 148, 36, '#2b2f3d');
    rect(ctx, gx, gy, 148, 5, '#3f4557');
    rect(ctx, gx - 10, gy + 16, 26, 26, SP.OUTLINE); rect(ctx, gx - 7, gy + 18, 20, 22, '#2b2f3d');
    rect(ctx, gx + 132, gy + 16, 26, 26, SP.OUTLINE); rect(ctx, gx + 135, gy + 18, 20, 22, '#2b2f3d');
    rect(ctx, gx + 18, gy + 14, 22, 8, '#1d2230');
    rect(ctx, gx + 25, gy + 7, 8, 22, '#1d2230');
    rect(ctx, gx + 20, gy + 16, 18, 2, '#4a5268');
    rect(ctx, gx + 27, gy + 9, 2, 18, '#4a5268');
    const press = Math.floor(t / 140) % 4;
    const cols = ['#e0645a', '#f2c14e', '#67d17a', '#5fe3ff'];
    for (let i = 0; i < 4; i++) {
      const bx = gx + 96 + (i % 2) * 18; const by = gy + 8 + Math.floor(i / 2) * 14;
      const dy = press === i ? 2 : 0;
      rect(ctx, bx, by + dy, 12, 9, cols[i]);
      rect(ctx, bx, by + dy, 12, 2, SP.shade(cols[i], 0.3));
    }
    drawHand(ctx, gx + 6, gy + 28, app, -1, { t, tap: press === 0 || press === 1, grip: true });
    drawHand(ctx, gx + 142, gy + 28, app, 1, { t, tap: press === 2 || press === 3, grip: true });
  }

  function phonePOV(ctx, sc, app, t, opts) {
    const o = opts || {};
    const cx = sc.cx; const base = sc.baseY;
    if (o.big) {
      const px = cx - 31; const py = sc.y + 116;
      drawArm(ctx, sc, app, 1, px + 64, py + 82, { t });
      drawArm(ctx, sc, app, -1, px - 4, py + 104, { t });
      rect(ctx, px - 4, py - 4, 70, 126, SP.OUTLINE);
      rect(ctx, px, py, 62, 118, '#222a38');
      rect(ctx, px + 5, py + 8, 52, 88, o.screen || '#9fd8f0');
      rect(ctx, px + 8, py + 14, 46, 32, 'rgba(255,255,255,0.22)');
      rect(ctx, px + 12, py + 56, 38, 5, '#2b4a5e');
      rect(ctx, px + 12, py + 66, 30, 5, '#2b4a5e');
      rect(ctx, px + 12, py + 76, 34, 5, '#2b4a5e');
      rect(ctx, px + 22, py + 102, 18, 4, '#5c687b');
      drawHand(ctx, px + 64, py + 82, app, 1, { t, grip: true });
      drawHand(ctx, px - 4, py + 104, app, -1, { t, grip: true });
      SP.drawRingWaves(ctx, cx, py - 20, t);
    } else {
      const px = cx - 62; const py = base - 32;
      drawArm(ctx, sc, app, -1, px - 10, py + 8, { t });
      drawArm(ctx, sc, app, 1, cx + 54, base - 28, { t });
      SP.drawPhone(ctx, cx - 30, base - 24, t, { ringing: true });
      SP.drawFolder(ctx, cx + 50, base - 34);
      drawHand(ctx, px - 10, py + 8, app, -1, { t, grip: true });
      drawHand(ctx, cx + 54, base - 28, app, 1, { t, grip: true });
      SP.drawRingWaves(ctx, cx - 30, base - 32, t);
    }
  }

  function washPOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    // centered faucet + stream
    rect(ctx, cx - 5, sc.y + 72, 10, 34, SP.OUTLINE);
    rect(ctx, cx - 2, sc.y + 74, 4, 30, '#c8d3dc');
    rect(ctx, cx - 12, sc.y + 98, 24, 10, SP.OUTLINE);
    rect(ctx, cx - 9, sc.y + 100, 18, 6, '#c8d3dc');
    rect(ctx, cx - 4, sc.y + 70, 8, 5, '#e6edf1');
    for (let i = 0; i < 10; i++) {
      const wy = sc.y + 108 + ((Math.floor(t / 70) + i * 7) % 76);
      rect(ctx, cx - 4 + (i % 3) * 3, wy, 3, 8, '#8fe3f2');
    }
    // basin
    rect(ctx, cx - 122, base - 2, 244, 34, SP.OUTLINE);
    rect(ctx, cx - 118, base + 2, 236, 26, '#dfe9ee');
    rect(ctx, cx - 104, base + 2, 208, 8, '#b9ccd5');
    rect(ctx, cx - 88, base + 10, 176, 12, '#8fa8b5');
    rect(ctx, cx - 4, base + 18, 8, 4, '#5a7180');
    const hy = base - 26;
    const sleeve = SP.shade((app && app.shirt) || '#3f7cac', 0.1);
    drawArm(ctx, sc, app, -1, cx - 30, hy, { t, sleeve });
    drawArm(ctx, sc, app, 1, cx + 30, hy, { t, sleeve });
    drawHand(ctx, cx - 31, hy, app, -1, { t, tap: true });
    drawHand(ctx, cx + 31, hy, app, 1, { t, tap: true });
    for (let i = 0; i < 6; i++) {
      const bx = cx - 54 + i * 20 + Math.round(Math.sin(t / 300 + i) * 4);
      const by = hy - 34 - (i % 3) * 8 + Math.round(Math.cos(t / 260 + i) * 3);
      rect(ctx, bx, by, 9, 9, 'rgba(255,255,255,0.65)');
      rect(ctx, bx + 2, by + 2, 4, 4, 'rgba(190,235,255,0.9)');
    }
  }

  function stretchPOV(ctx, sc, app, t) {
    const hxL = sc.x + 34 + Math.round(Math.sin(t / 320) * 5);
    const hxR = sc.x + sc.w - 34 - Math.round(Math.sin(t / 320) * 5);
    const hy = sc.y + 68 + Math.round(Math.sin(t / 430) * 4);
    drawArm(ctx, sc, app, -1, hxL, hy, { t, sx: sc.x + 8, sy: sc.y + sc.h + 10 });
    drawArm(ctx, sc, app, 1, hxR, hy, { t, sx: sc.x + sc.w - 8, sy: sc.y + sc.h + 10 });
    drawHand(ctx, hxL, hy, app, -1, { t });
    drawHand(ctx, hxR, hy, app, 1, { t });
  }

  function gazePOV(ctx, sc, app, t, th) {
    const cx = sc.cx;
    const wx = cx - 100; const wy = sc.y + 56; const ww = 200; const wh = 108;
    rect(ctx, wx - 5, wy - 5, ww + 10, wh + 10, SP.OUTLINE);
    rect(ctx, wx - 2, wy - 2, ww + 4, wh + 4, th.frameWood);
    rect(ctx, wx, wy, ww, wh, th.skyTop || '#6dbfee');
    if (th.name === 'Noche') {
      rect(ctx, wx + 126, wy + 20, 30, 30, th.moon || '#f4efc9');
      rect(ctx, wx + 138, wy + 16, 20, 22, th.skyTop || '#121a3a');
      for (let i = 0; i < 10; i++) rect(ctx, wx + 10 + ((i * 47) % 176), wy + 12 + ((i * 31) % 76), 3, 3, '#fff4c9');
    } else {
      rect(ctx, wx + 112, wy + 22, 44, 44, th.sun || '#ffd96a');
      rect(ctx, wx + 102, wy + 32, 64, 24, th.sun || '#ffd96a');
      rect(ctx, wx + 20, wy + 60, 58, 12, th.cloud || '#ffffff');
      rect(ctx, wx + 52, wy + 76, 48, 10, th.cloud || '#ffffff');
    }
    for (let i = 0; i < 2; i++) rect(ctx, wx + i * 70 + 12, wy + 52 + i * 14, 32, 4, SP.rgba(th.skyTop || '#6dbfee', 0.5));
    rect(ctx, wx, wy + wh - 18, ww, 18, SP.rgba(th.floorLine || '#7a4e2e', 0.45));
    rect(ctx, wx + ww / 2 - 2, wy, 4, wh, th.frameWood);
    rect(ctx, wx, wy + wh / 2 - 2, ww, 4, th.frameWood);
    // hands on the windowsill
    const hy = sc.baseY - 6;
    drawArm(ctx, sc, app, -1, cx - 56, hy, { t });
    drawArm(ctx, sc, app, 1, cx + 56, hy, { t });
    rect(ctx, cx - 140, hy + 12, 280, 16, SP.OUTLINE);
    rect(ctx, cx - 136, hy + 14, 272, 11, th.frameWoodLight || '#a67345');
    rect(ctx, cx - 136, hy + 14, 272, 3, SP.shade(th.frameWoodLight || '#a67345', 0.25));
    drawHand(ctx, cx - 56, hy, app, -1, { t });
    drawHand(ctx, cx + 56, hy, app, 1, { t });
  }

  function chatPOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    // table edge with mugs so the hands rest on something
    rect(ctx, cx - 108, base - 16, 216, 22, SP.OUTLINE);
    rect(ctx, cx - 104, base - 13, 208, 16, '#b98a5f');
    rect(ctx, cx - 104, base - 13, 208, 4, '#d8a77a');
    rect(ctx, cx - 104, base + 1, 208, 3, '#8a5f3f');
    SP.drawMug(ctx, cx - 34, base - 18, '#e8e1d1', t);
    SP.drawMug(ctx, cx + 30, base - 18, '#3f7cac', t);
    const wob = Math.round(Math.sin(t / 420) * 2);
    drawArm(ctx, sc, app, -1, cx - 68, base - 14, { t });
    drawArm(ctx, sc, app, 1, cx + 32, base - 18, { t });
    drawHand(ctx, cx - 68, base - 14, app, -1, { t });
    drawHand(ctx, cx + 32 - wob, base - 18, app, 1, { t, grip: true });
  }

  // ------------------------------------------------- first-person PC / math
  function drawPCScreen(ctx, x, y, w, h, mode, t) {
    rect(ctx, x, y, w, h, '#101a2c');
    rect(ctx, x, y, w, 9, '#22304a');
    rect(ctx, x + 4, y + 3, 4, 3, '#e0645a'); rect(ctx, x + 10, y + 3, 4, 3, '#f2c14e'); rect(ctx, x + 16, y + 3, 4, 3, '#67d17a');
    PF.draw(ctx, mode === 'think' ? 'CALCULOS' : (mode === 'speak' ? 'RESPUESTA' : 'OPENCODE'), x + 24, y + 2, { color: '#b8d4ff', scale: 1 });
    const sy = y + 12; const sh = h - 14;
    if (mode === 'think') {
      for (let gx = x + 8; gx < x + w - 6; gx += 16) rect(ctx, gx, sy, 1, sh, 'rgba(99,179,237,0.13)');
      for (let gy = sy + 4; gy < y + h - 2; gy += 12) rect(ctx, x + 2, gy, w - 4, 1, 'rgba(99,179,237,0.13)');
      const forms = ['Y = 2X + 3', 'A = 3.14 * R', 'F(X) = X * X', '60 / 4 = 15', 'X + Y = 42'];
      for (let i = 0; i < 2; i++) {
        const line = forms[(i + Math.floor(t / 2600)) % forms.length];
        PF.draw(ctx, line, x + 7, sy + 4 + i * 10, { color: i === 0 ? '#5fe3ff' : '#ffe06a', scale: 1 });
      }
      const gx0 = x + Math.round(w * 0.55); const gy0 = sy + 2;
      ctx.save(); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx0 + 12, gy0 + 4); ctx.lineTo(gx0 + 1, gy0 + 22); ctx.lineTo(gx0 + 23, gy0 + 22); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = '#5fe3ff'; ctx.beginPath(); ctx.arc(gx0 + 34, gy0 + 14, 8 + Math.sin(t / 500), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      rect(ctx, gx0 + 54, gy0 + 6, 14, 14, '#e07a5f');
      // graph curve
      const gx = x + 8; const gy = sy + 34; const gw = Math.round(w * 0.54); const gh = sh - 38;
      rect(ctx, gx, gy, gw, gh, 'rgba(255,255,255,0.06)');
      rect(ctx, gx, gy + gh, gw, 1, '#5b7f8f'); rect(ctx, gx, gy, 1, gh, '#5b7f8f');
      for (let i = 0; i < gw - 2; i += 3) {
        const yy = gy + gh / 2 - Math.sin((i / gw) * Math.PI * 2 + t / 450) * (gh * 0.34);
        rect(ctx, gx + i, yy, 2, 2, '#67d17a');
      }
      // bar chart
      const bx = x + Math.round(w * 0.6); const by = sy + 34; const bw = w - (bx - x) - 8; const bh = sh - 38;
      const vals = [0.45, 0.72, 0.56, 0.9, 0.64];
      for (let i = 0; i < 5; i++) {
        const h2 = Math.max(2, Math.round(bh * (vals[i] + 0.06 * Math.sin(t / 900 + i))));
        rect(ctx, bx + i * 8, by + bh - h2, 5, h2, ['#5fe3ff', '#f2c14e', '#67d17a', '#e0645a', '#b98cf0'][i]);
      }
      if (!(t % 1200 < 100)) SP.drawSparkle(ctx, x + w - 12, sy + 5 + Math.round(Math.sin(t / 250) * 2), t, 1, ['#ffe06a', '#fff3c4']);
    } else if (mode === 'speak') {
      const n = Math.max(8, Math.floor((w - 12) / 8));
      for (let i = 0; i < n; i++) {
        const hgt = 4 + Math.abs(Math.sin(t / 150 + i * 0.6)) * Math.min(22, sh - 20);
        rect(ctx, x + 6 + i * 8, sy + 24 - hgt / 2, 5, hgt, i % 2 ? '#63b3ed' : '#67d17a');
      }
      rect(ctx, x + 6, sy + 36, Math.min(w - 12, 92), 7, '#254133');
      PF.draw(ctx, 'RESPUESTA EN CURSO', x + 9, sy + 37, { color: '#d8f5e0', scale: 1 });
    } else {
      const cols = ['#67d17a', '#5fe3ff', '#f2c14e', '#e0645a', '#b98cf0'];
      const rows = Math.max(2, Math.floor(sh / 8));
      for (let i = 0; i < rows; i++) {
        const len = Math.max(8, Math.round((((i * 37 + Math.floor(t / 520) * 7) % 70) + 22) / 100 * (w - 22)));
        rect(ctx, x + 7 + (i % 3) * 8, sy + 2 + i * 8, len, 3, cols[i % cols.length]);
      }
    }
    // screen reflection
    ctx.save(); ctx.globalAlpha = 0.10; rect(ctx, x, y, w, 4, '#ffffff'); ctx.restore();
  }

  function deskPOV(ctx, sc, app, th, t, mode) {
    const x = sc.x; const y = sc.y; const w = sc.w; const h = sc.h; const cx = sc.cx; const baseY = sc.baseY;
    // foreground desk surface
    rect(ctx, x, y + 186, w, h - 186, SP.OUTLINE);
    rect(ctx, x, y + 189, w, h - 189, th.deskTop);
    rect(ctx, x, y + 189, w, 6, SP.shade(th.deskTop, 0.22));
    rect(ctx, x, y + 195, w, 2, th.deskEdge);
    for (let i = 0; i < 4; i++) rect(ctx, x, y + 216 + i * 22, w, 1, SP.rgba(th.deskEdge, 0.25));
    // monitor on desk
    const mw = Math.min(198, w - 74); const mh = 104;
    const mx = cx - Math.round(mw / 2); const my = y + 76;
    rect(ctx, mx + 6, my + mh + 8, mw, 10, 'rgba(20,14,10,0.22)');
    rect(ctx, mx - 4, my - 4, mw + 8, mh + 8, SP.OUTLINE);
    rect(ctx, mx, my, mw, mh, '#2b3444');
    drawPCScreen(ctx, mx + 5, my + 5, mw - 10, mh - 10, mode, t);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const glowKey = 'pc|' + cx + '|' + my + '|' + mw + '|' + mh;
    const g = cachedGlowGradient(ctx, glowKey, (c) => {
      const grad = c.createRadialGradient(cx, my + mh / 2, 8, cx, my + mh / 2, mw * 0.75);
      grad.addColorStop(0, 'rgba(99,179,237,0.16)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      return grad;
    });
    ctx.fillStyle = g; ctx.fillRect(mx - 56, my - 36, mw + 112, mh + 100);
    ctx.restore();
    rect(ctx, cx - 16, my + mh + 2, 32, 8, SP.OUTLINE); rect(ctx, cx - 12, my + mh + 3, 24, 6, '#39475c');
    // mug + notes on the desk
    SP.drawMug(ctx, x + 46, baseY - 16, '#e8e1d1', t);
    rect(ctx, x + w - 76, baseY - 32, 38, 26, SP.OUTLINE); rect(ctx, x + w - 73, baseY - 29, 32, 20, '#fffaf0');
    for (let i = 0; i < 3; i++) rect(ctx, x + w - 69, baseY - 25 + i * 5, 14 + (i % 2) * 7, 2, '#6b5b4a');
    // hands on keyboard
    typingHands(ctx, sc, app, t);
    if (mode === 'think') {
      const fm = ['X+Y=42', 'F(X)=X2', '3.14*R', '2X+3=Y'][Math.floor(t / 2200) % 4];
      SP.drawBadge(ctx, fm, x + 16, y + 48, { align: 'left', bg: '#1b2330', border: '#63b3ed', color: '#d8f2ff', accent: '#63b3ed', scale: 2, maxChars: 10, padX: 4, padY: 2 });
    }
  }

  function drawMiniPC(ctx, sc, th, t) {
    const w = 112; const h = 54;
    const mx = sc.cx - Math.round(w / 2); const my = sc.y + 34;
    rect(ctx, mx - 3, my - 3, w + 6, h + 6, SP.OUTLINE);
    rect(ctx, mx, my, w, h, '#2b3444');
    drawPCScreen(ctx, mx + 4, my + 4, w - 8, h - 8, 'desk', t);
  }

  function meetPOV(ctx, sc, app, t, th, activity, partner) {
    const cx = sc.cx; const base = sc.baseY;
    if (activity === 'game') {
      rect(ctx, cx - 86, sc.y + 44, 172, 100, SP.OUTLINE);
      rect(ctx, cx - 82, sc.y + 48, 164, 92, '#10162a');
      for (let i = 0; i < 5; i++) {
        rect(ctx, cx - 68 + (i % 2) * 42, sc.y + 60 + i * 13, 22 + (i % 3) * 14, 4, ['#5fe3ff', '#f2c14e', '#e0645a', '#67d17a'][(i + Math.floor(t / 400)) % 4]);
      }
      rect(ctx, cx - 28, sc.y + 148, 56, 10, '#3a4250');
      rect(ctx, cx - 14, sc.y + 158, 28, 8, '#2b3140');
      gamepadHands(ctx, sc, app, t);
      SP.drawBadge(ctx, 'PUNTAJE 9-7', cx, sc.y + 22, { align: 'center', bg: '#3a3f5e', border: '#5fe3ff', color: '#d8f2ff', scale: 2, maxChars: 12, padX: 4, padY: 2 });
    } else {
      rect(ctx, cx - 82, sc.y + 36, 156, 96, SP.OUTLINE);
      rect(ctx, cx - 78, sc.y + 40, 148, 88, '#f7fafc');
      rect(ctx, cx - 78, sc.y + 40, 148, 9, th.sofaDark);
      for (let i = 0; i < 3; i++) {
        rect(ctx, cx - 64, sc.y + 57 + i * 18, 17, 17, ['#ffe08a', '#bfe3c0', '#c9dcf5'][i]);
        rect(ctx, cx - 40, sc.y + 61 + i * 18, 78 - i * 14, 4, '#3f6272');
      }
      if (partner) drawPartner(ctx, sc, partner, th, t, { sitting: true, x: sc.x + sc.w - 58, baseline: sc.baseY - 8, line: partnerReply(partner, t), bubble: true });
      // meeting table + notebook + coffee, hands resting on it
      rect(ctx, cx - 112, base - 22, 224, 26, SP.OUTLINE);
      rect(ctx, cx - 108, base - 19, 216, 20, '#b98a5f');
      rect(ctx, cx - 108, base - 19, 216, 4, '#d8a77a');
      rect(ctx, cx - 108, base + 1, 216, 3, '#8a5f3f');
      SP.drawMug(ctx, cx - 30, base - 24, '#e8e1d1', t);
      rect(ctx, cx + 8, base - 40, 46, 30, SP.OUTLINE);
      rect(ctx, cx + 11, base - 37, 40, 24, '#fffaf0');
      for (let i = 0; i < 3; i++) rect(ctx, cx + 15, base - 33 + i * 6, 22 + (i % 2) * 8, 2, '#6b5b4a');
      if (!partner) {
        // solo meeting: planner board / phone conf
        SP.drawBadge(ctx, 'NOTAS', cx + 31, base - 58, { align: 'center', bg: '#26354d', border: '#63b3ed', color: '#d8f2ff', scale: 1, maxChars: 8, padX: 3, padY: 1 });
      }
      drawArm(ctx, sc, app, -1, cx - 58, base - 14, { t });
      drawArm(ctx, sc, app, 1, cx + 46, base - 24, { t });
      drawHand(ctx, cx - 58, base - 14, app, -1, { t });
      // right hand holds a pen over the notebook
      const wig = Math.round(Math.sin(t / 220) * 3);
      rect(ctx, cx + 46 + wig, base - 46, 4, 26, SP.OUTLINE);
      rect(ctx, cx + 47 + wig, base - 44, 2, 20, '#e3b23c');
      rect(ctx, cx + 46 + wig, base - 50, 4, 5, '#e26a6a');
      drawHand(ctx, cx + 46, base - 24, app, 1, { t, grip: true });
    }
  }

  function napPOV(ctx, sc, app, t, th) {
    const cx = sc.cx; const base = sc.baseY;
    rect(ctx, cx - 118, base - 30, 236, 34, SP.OUTLINE);
    rect(ctx, cx - 114, base - 27, 228, 28, th.sofa || '#2f7f7a');
    rect(ctx, cx - 104, base - 40, 86, 18, SP.OUTLINE);
    rect(ctx, cx - 101, base - 38, 80, 14, th.sofaLight || '#49a39b');
    rect(ctx, cx - 100, base - 36, 78, 4, 'rgba(255,255,255,0.25)');
    drawArm(ctx, sc, app, -1, cx - 28, base - 14, { t });
    drawArm(ctx, sc, app, 1, cx + 28, base - 14, { t });
    drawHand(ctx, cx - 28, base - 14, app, -1, { t, grip: true });
    drawHand(ctx, cx + 28, base - 14, app, 1, { t, grip: true });
    SP.drawSleepZ(ctx, cx + 48, base - 60, t, 1);
    SP.drawSleepZ(ctx, cx + 78, base - 84, t, 2);
  }

  function partnerReply(partner, t) {
    if (partner && partner.line) return String(partner.line).slice(0, 14);
    const lines = ['JAJA', 'DALE', '¿EN SERIO?', 'OK', 'TE ESCUCHO', '¿CAFE?', 'SIN PRISA', 'VAMOS', 'BUENISIMO'];
    const seed = partner && partner.seed ? partner.seed : 1.7;
    const idx = Math.abs(Math.floor(seed * 17 + t / 2100)) % lines.length;
    return lines[idx];
  }

  function drawPartner(ctx, sc, partner, th, t, opts) {
    const o = opts || {};
    const px = o.x !== undefined ? o.x : sc.x + sc.w - 66;
    const baseline = o.baseline !== undefined ? o.baseline : sc.baseY - 8;
    const sitting = Boolean(o.sitting);
    const scale = 1.85;
    if (sitting) {
      ctx.save(); ctx.translate(px, baseline); ctx.scale(scale, scale);
      SP.drawChairBack(ctx, 0, 0, th.sofaDark || '#4a3d36', true);
      ctx.restore();
    }
    SP.rect(ctx, px - 28, baseline - 3, 56, 6, 'rgba(18,12,10,0.22)');
    ctx.save(); ctx.translate(px, baseline); ctx.scale(scale, scale);
    SP.drawCharacter(ctx, 0, 0, partner.appearance || {}, {
      t, seed: (partner.seed || 1) * 0.7, sitting, facing: -1, talking: true
    });
    ctx.restore();
    const full = ((partner.firstName || partner.name || 'COLEGA') + ' - ' + (partner.cargo || '')).toUpperCase().replace(/ - $/, '');
    const badgeText = PF.truncate(full, 14);
    const badgeW = PF.measure(badgeText, 2) + 8 + 4;
    const bx = Math.max(sc.x + 6 + badgeW / 2, Math.min(sc.x + sc.w - 6 - badgeW / 2, px));
    const badgeY = Math.round(baseline - 44 * scale - 18);
    SP.drawBadge(ctx, badgeText, bx, badgeY, {
      align: 'center', bg: '#1b2330', border: '#63b3ed', color: '#fff3e0', accent: '#63b3ed', scale: 2, maxChars: 14, padX: 4, padY: 2
    });
    if (o.bubble) {
      const line = PF.truncate(o.line || partnerReply(partner, t), 10);
      const bubbleW = PF.measure(line, 2) + 16 + 4;
      const bubbleX = Math.max(sc.x + 6 + bubbleW / 2, Math.min(sc.x + sc.w - 6 - bubbleW / 2, px - 4));
      SP.drawBubble(ctx, [line], bubbleX, badgeY - 4, {
        border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, accent: '#63b3ed'
      });
    }
  }

  function walkLabel(info) {
    const rt = info.runtime || {};
    const task = rt.task || {};
    if (task.type === 'library') return 'A LA BIBLIOTECA';
    if (task.type === 'archive') return 'AL ARCHIVO';
    if (task.type === 'summon' || rt.mode === 'toDesk') return 'A SU ESCRITORIO';
    if (task.type === 'visit') return task.targetShort ? 'A VER A ' + String(task.targetShort).toUpperCase() : 'A VISITAR';
    if (rt.mode === 'toSpot') {
      const map = { coffee: 'A POR CAFE', eat: 'AL COMEDOR', game: 'A JUGAR', wash: 'AL BAÑO', read: 'A LEER', meet: 'A REUNION', phone: 'A LLAMAR', nap: 'A DESCANSAR', chat: 'A CHARLAR', gaze: 'A LA VENTANA', stretch: 'A ESTIRARSE' };
      return map[rt.activity] || 'A DESCANSAR';
    }
    if (rt.mode === 'bossVisit') return 'A VISITAR AL EQUIPO';
    return 'POR LA OFICINA';
  }

  function corridorPOV(ctx, sc, info, th, t) {
    const x = sc.x; const y = sc.y; const w = sc.w; const h = sc.h; const cx = sc.cx;
    const horizon = y + 104;
    // room base
    rect(ctx, x, y, w, h, SP.mix(th.wall, '#1f2a38', 0.16));
    rect(ctx, x, y, w, 30, SP.mix(th.wallTop || th.wall, '#1f2a38', 0.12));
    rect(ctx, x, y + 26, w, 5, th.wainscot);
    // end wall of the corridor
    rect(ctx, cx - 86, y + 46, 172, 58, SP.mix(th.wallShade, '#1f2a38', 0.25));
    rect(ctx, cx - 58, y + 58, 54, 46, th.frameWood);
    rect(ctx, cx - 54, y + 62, 46, 42, SP.mix(th.skyTop || '#6dbfee', '#1f2a38', 0.28));
    rect(ctx, cx + 10, y + 62, 38, 42, SP.mix(th.frameWoodLight || '#a67345', '#1f2a38', 0.25));
    rect(ctx, cx + 28, y + 80, 4, 4, th.gold);
    // floor perspective trapezoid
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 86, horizon); ctx.lineTo(cx + 86, horizon);
    ctx.lineTo(x + w + 8, y + h); ctx.lineTo(x - 8, y + h); ctx.closePath();
    ctx.fillStyle = th.floor; ctx.fill();
    ctx.restore();
    // perspective floor lines
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 86, horizon); ctx.lineTo(cx + 86, horizon);
    ctx.lineTo(x + w + 8, y + h); ctx.lineTo(x - 8, y + h); ctx.closePath(); ctx.clip();
    const depth = y + h - horizon;
    const frac = (t / 520) % 1;
    ctx.strokeStyle = SP.rgba(th.floorLine || '#a86d40', 0.55); ctx.lineWidth = 1;
    for (let k = 0; k < 8; k++) {
      const p = Math.pow((k + frac) / 8, 1.85);
      const yy = Math.round(horizon + p * depth);
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
      if (k % 2 === 0) { ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(x, yy + 2); ctx.lineTo(x + w, yy + 2); ctx.stroke(); ctx.strokeStyle = SP.rgba(th.floorLine || '#a86d40', 0.55); }
    }
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 14, horizon); ctx.lineTo(cx + i * 94, y + h); ctx.stroke();
    }
    ctx.restore();
    // centre rug in perspective with moving stripes
    const rTopY = horizon + 15; const rBotY = y + h;
    const topHalf = 22; const botHalf = 104;
    const rugPath = () => {
      ctx.beginPath();
      ctx.moveTo(cx - topHalf, rTopY); ctx.lineTo(cx + topHalf, rTopY);
      ctx.lineTo(cx + botHalf, rBotY); ctx.lineTo(cx - botHalf, rBotY); ctx.closePath();
    };
    ctx.save(); rugPath(); ctx.fillStyle = th.rug; ctx.fill(); ctx.clip();
    // rug inner border
    rect(ctx, cx - botHalf, rBotY - 18, botHalf * 2, 18, 'rgba(0,0,0,0.0)');
    const stripes = 8; const rFrac = (t / 430) % 1;
    for (let k = 0; k < stripes + 1; k++) {
      const p = (k + rFrac) / stripes; if (p > 1) continue;
      const yy = Math.round(rTopY + Math.pow(p, 1.7) * (rBotY - rTopY));
      const halfW = topHalf + (botHalf - topHalf) * Math.pow(p, 1.15);
      const thick = Math.max(2, Math.round(3 + p * 9));
      rect(ctx, cx - halfW - 2, yy, halfW * 2 + 4, thick, k % 2 ? SP.rgba(th.rugLight || '#c97458', 0.55) : SP.rgba(th.rugDark || '#7f3a2d', 0.6));
      if (k % 2 === 0) rect(ctx, cx - 8 - p * 24, yy, 16 + p * 48, Math.max(2, thick - 1), SP.rgba(th.gold, 0.35));
    }
    ctx.restore();
    // rug border
    ctx.save(); ctx.strokeStyle = SP.rgba(th.gold, 0.65); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - topHalf, rTopY); ctx.lineTo(cx - botHalf, rBotY); ctx.moveTo(cx + topHalf, rTopY); ctx.lineTo(cx + botHalf, rBotY); ctx.stroke();
    ctx.restore();
    // side wall doors / windows / plant + wainscot lines
    for (const side of [-1, 1]) {
      const wx = side < 0 ? x + 10 : x + w - 62;
      rect(ctx, wx, y + 54, 52, 54, SP.OUTLINE);
      rect(ctx, wx + 2, y + 56, 48, 50, th.frameWood);
      rect(ctx, wx + 5, y + 60, 42, 30, SP.mix(th.skyTop || '#6dbfee', '#1f2a38', 0.35));
      rect(ctx, wx + 5, y + 60, 42, 4, 'rgba(255,255,255,0.35)');
      rect(ctx, wx + 5, y + 92, 42, 10, th.frameWoodLight || '#a67345');
      rect(ctx, wx + 24, y + 60, 3, 30, th.frameWood);
      rect(ctx, wx + 5, y + 74, 42, 3, th.frameWood);
    }
    // ceiling lamps
    for (let i = 0; i < 3; i++) {
      const ly = y + 10 + i * 4; const lw = 70 - i * 16;
      rect(ctx, cx - lw / 2, ly, lw, 4, 'rgba(255,243,196,0.65)');
      rect(ctx, cx - lw / 2 + 4, ly + 4, lw - 8, 2, 'rgba(255,243,196,0.28)');
    }
    // potted plant passing on the left
    SP.drawPlant(ctx, x + 26, y + 126, th, { size: 0.9, flowers: false, seed: 5, t });
    // passing light / sparkles and walking dust near the floor
    const step = Math.sin(t / 170);
    rect(ctx, cx - 30 + Math.round(step * 7), y + h - 18, 20, 5, 'rgba(20,14,12,0.22)');
    rect(ctx, cx + 10 - Math.round(step * 7), y + h - 12, 20, 5, 'rgba(20,14,12,0.16)');
    for (let i = 0; i < 4; i++) {
      const dx = cx - 120 + ((i * 79 + Math.floor(t / 22)) % 240);
      const dy = y + 140 + ((i * 43 + Math.floor(t / 40)) % 120);
      rect(ctx, dx, dy, 3, 3, 'rgba(255,248,220,0.35)');
    }
    // labels
    SP.drawBadge(ctx, 'CAMINANDO', x + 12, y + 12, { align: 'left', bg: '#1b2330', border: th.goldDark || '#b9842c', color: '#fff3e0', accent: th.gold || '#f2c14e', scale: 2, maxChars: 10, padX: 4, padY: 2, shadow: false });
    const dest = PF.truncate(walkLabel(info), 22);
    SP.drawBadge(ctx, '→ ' + dest, cx, y + h - 28, { align: 'center', bg: '#1b2330', border: th.goldDark || '#b9842c', color: '#ffe9b0', accent: th.gold || '#f2c14e', scale: 2, maxChars: 24, padX: 5, padY: 2 });
  }

  function visitPOV(ctx, sc, info, th, t) {
    const partner = info.partner;
    drawPartner(ctx, sc, partner, th, t, {
      x: sc.x + sc.w - 92, baseline: sc.baseY - 10, sitting: false,
      line: partnerReply(partner, t), bubble: true
    });
    chatPOV(ctx, sc, info.appearance || {}, t);
  }

  function zoneBackdrop(ctx, sc, th, t, zone) {
    const x = sc.x; const y = sc.y; const w = sc.w; const h = sc.h; const cx = sc.cx; const baseY = sc.baseY;
    if (!zone) return;
    if (zone === 'bathroom') {
      rect(ctx, x, y, w, h - 104, SP.mix(th.wall, '#bfe7fb', 0.28));
      for (let yy = y + 12; yy < y + h - 104; yy += 22) rect(ctx, x, yy, w, 1, 'rgba(127,169,184,0.35)');
      for (let xx = x + 18; xx < x + w; xx += 28) rect(ctx, xx, y, 1, h - 104, 'rgba(127,169,184,0.28)');
      rect(ctx, cx + 54, y + 42, 42, 46, th.frameWood); rect(ctx, cx + 57, y + 45, 36, 40, '#bfe7fb');
      rect(ctx, cx + 60, y + 48, 12, 3, '#ffffff');
    } else if (zone === 'kitchen') {
      rect(ctx, x, y, w, h - 104, SP.mix(th.wall, '#f2ead8', 0.25));
      for (let yy = y + 10; yy < y + h - 104; yy += 20) rect(ctx, x, yy, w, 1, SP.rgba(th.floorLine, 0.2));
      for (let xx = x + 16; xx < x + w; xx += 26) rect(ctx, xx, y, 1, h - 104, SP.rgba(th.floorLine, 0.16));
      rect(ctx, cx - 100, y + 34, 76, 10, th.frameWood);
      rect(ctx, cx - 92, y + 26, 10, 8, '#e8e1d1'); rect(ctx, cx - 74, y + 24, 10, 10, '#e0645a'); rect(ctx, cx - 56, y + 26, 10, 8, '#3f7cac');
    } else if (zone === 'library') {
      for (let i = 0; i < 2; i++) {
        const bx = i === 0 ? x + 6 : x + w - 64;
        rect(ctx, bx, y + 30, 58, 104, th.frameWood);
        for (let r = 0; r < 4; r++) {
          rect(ctx, bx + 4, y + 36 + r * 24, 50, 18, SP.shade(th.frameWood, -0.25));
          for (let b = 0; b < 7; b++) rect(ctx, bx + 6 + b * 7, y + 38 + r * 24, 5, 14, SP.BOOK_COLORS[(r * 5 + b * 3) % SP.BOOK_COLORS.length]);
        }
      }
    } else if (zone === 'meeting') {
      rect(ctx, cx - 92, y + 34, 184, 74, SP.OUTLINE); rect(ctx, cx - 88, y + 38, 176, 66, '#f7fafc');
      rect(ctx, cx - 80, y + 46, 76, 4, '#3f6272'); rect(ctx, cx - 80, y + 56, 110, 4, '#e07a5f'); rect(ctx, cx - 80, y + 66, 58, 4, '#2f9e8f');
      rect(ctx, cx + 52, y + 46, 20, 20, '#f2c14e');
    } else if (zone === 'games') {
      rect(ctx, x, y, w, h - 104, SP.mix(th.wall, '#1b2338', 0.45));
      rect(ctx, x + 22, y + 44, 62, 96, SP.OUTLINE); rect(ctx, x + 26, y + 48, 54, 88, '#3a3f5e');
      rect(ctx, x + 30, y + 54, 46, 30, '#10162a'); rect(ctx, x + 34, y + 60, 20, 4, '#5fe3ff'); rect(ctx, x + 34, y + 70, 30, 4, '#f2c14e');
      rect(ctx, x + w - 92, y + 52, 64, 32, '#10162a'); rect(ctx, x + w - 88, y + 56, 24, 20, '#e0645a'); rect(ctx, x + w - 58, y + 56, 24, 20, '#67d17a');
    } else if (zone === 'lounge') {
      rect(ctx, x, y, w, h - 104, SP.mix(th.wall, th.rugLight, 0.12));
      rect(ctx, cx - 90, y + 40, 180, 20, SP.rgba(th.rugDark, 0.5));
      rect(ctx, cx - 80, y + 56, 160, 56, SP.rgba(th.sofaDark, 0.55));
      rect(ctx, cx - 74, y + 60, 74, 42, SP.rgba(th.sofa, 0.7));
      rect(ctx, cx + 6, y + 60, 70, 42, SP.rgba(th.sofa, 0.62));
    } else if (zone === 'archive') {
      for (let i = 0; i < 3; i++) {
        const ax = x + 30 + i * 104;
        rect(ctx, ax, y + 34, 72, 112, SP.OUTLINE); rect(ctx, ax + 2, y + 36, 68, 108, th.metal || '#9aa5b4');
        for (let r = 0; r < 4; r++) { rect(ctx, ax + 8, y + 42 + r * 25, 56, 20, SP.shade(th.metal || '#9aa5b4', -0.22)); rect(ctx, ax + 30, y + 50 + r * 25, 12, 3, th.gold); }
      }
    } else if (zone === 'reception') {
      rect(ctx, cx - 80, y + 38, 160, 74, SP.OUTLINE); rect(ctx, cx - 76, y + 42, 152, 66, SP.mix(th.sofa, th.wall, 0.45));
      rect(ctx, cx - 68, y + 52, 44, 8, SP.rgba('#ffffff', 0.22));
      rect(ctx, cx + 38, y + 48, 34, 54, '#2f5f72'); rect(ctx, cx + 43, y + 54, 24, 26, '#8fd3e6');
    }
  }

  function drawScene(ctx, info, th, t, x, y, w, h) {
    const actionKind = info.action ? info.action.kind : 'idle';
    const rt = info.runtime || {};
    const activity = rt.activity || '';
    const task = rt.task || null;
    const cx = x + Math.round(w / 2); const baseY = y + h - 28;
    const sc = { x, y, w, h, cx, baseY };
    const app = info.appearance || { skin: '#eab88f', shirt: '#3f7cac', accent: '#3f7cac' };
    // room backdrop (first-person view)
    rect(ctx, x, y, w, h, SP.mix(th.wall, '#1f2a38', 0.2));
    rect(ctx, x, y, w, 6, th.wallTop);
    rect(ctx, x, y + h - 102, w, 24, th.wainscot);
    rect(ctx, x, y + h - 80, w, 3, th.baseboard);
    rect(ctx, x, y + h - 78, w, 78, th.floor);
    rect(ctx, x, y + h - 24, w, 24, SP.shade(th.deskFront, -0.1));
    rect(ctx, x, y + h - 28, w, 6, th.deskTop);
    // background details: small window, clock and pinned note
    rect(ctx, x + 18, y + 48, 64, 50, th.frameWood); rect(ctx, x + 21, y + 51, 58, 44, th.skyTop);
    rect(ctx, x + 48, y + 51, 3, 44, th.frameWood); rect(ctx, x + 21, y + 71, 58, 3, th.frameWood);
    rect(ctx, x + 27, y + 58, 14, 7, th.cloud || '#ffffff'); rect(ctx, x + 50, y + 78, 18, 5, th.cloud || '#ffffff');
    const ck = { x: x + w - 44, y: y + 58 };
    rect(ctx, ck.x - 14, ck.y - 14, 28, 28, th.frameWood); rect(ctx, ck.x - 11, ck.y - 11, 22, 22, '#fffaf0');
    rect(ctx, ck.x - 1, ck.y - 8, 2, 9, '#2b211c'); rect(ctx, ck.x - 1, ck.y - 1, 7, 2, '#2b211c');
    rect(ctx, x + w - 104, y + 56, 38, 30, '#fff3c4');
    rect(ctx, x + w - 100, y + 60, 30, 3, '#6b5b4a'); rect(ctx, x + w - 100, y + 66, 22, 3, '#6b5b4a'); rect(ctx, x + w - 100, y + 72, 26, 3, '#6b5b4a');
    rect(ctx, x + w - 88, y + 54, 6, 6, '#e0645a');

    if (info.kind === 'supreme') {
      sceneTitle(ctx, 'LLAMADA DEL JEFE', x + 12, y + 12, th, '#e0645a');
      // dispatch desk: big red hotline ringing, order sheet and one hand picking up the handset
      drawArm(ctx, sc, app, 1, cx + 86, baseY - 48, { t });
      ctx.save(); ctx.translate(cx - 72, baseY - 52); ctx.scale(1.55, 1.55);
      SP.drawHotlinePhone(ctx, 0, 0, t, { ringing: true });
      ctx.restore();
      // order note
      const nx = cx + 24; const ny = baseY - 138;
      rect(ctx, nx - 4, ny - 4, 136, 96, SP.OUTLINE);
      rect(ctx, nx, ny, 128, 88, '#fffaf0');
      rect(ctx, nx, ny, 128, 14, '#e0645a');
      rect(ctx, nx + 8, ny + 4, 44, 4, '#ffe9e4');
      const lines = PF.wrap(String(info.prompt || ''), 18, 4);
      for (let i = 0; i < lines.length; i++) rect(ctx, nx + 10, ny + 24 + i * 14, Math.max(20, PF.measure(lines[i], 1)), 4, '#6b5b4a');
      rect(ctx, nx + 4, ny + 18, 120, 1, 'rgba(224,100,90,0.5)');
      for (let i = 0; i < 4; i++) rect(ctx, nx + 10, ny + 52 + i * 9, 86 - (i % 2) * 22, 3, '#c8bfae');
      SP.drawBadge(ctx, 'SIN AVATAR', nx + 64, ny + 102, { align: 'center', bg: '#3a1c22', border: '#e0645a', color: '#ffe1dc', scale: 2, maxChars: 10, padX: 4, padY: 2 });
      drawHand(ctx, cx + 86, baseY - 48, app, 1, { t, grip: true });
      return;
    }

    if (rt.walking) { corridorPOV(ctx, sc, info, th, t); return; }

    if (info.partner && info.partner.reason === 'visit') {
      const pname = PF.truncate(String(info.partner.firstName || info.partner.name || 'COLEGA').toUpperCase(), 12);
      sceneTitle(ctx, 'CHARLA CON ' + pname, x + 12, y + 12, th, '#63b3ed');
      visitPOV(ctx, sc, info, th, t);
      return;
    }

    if (task && task.type === 'archive' && (task.phase === 'go' || task.phase === 'file' || task.phase === 'back')) {
      sceneTitle(ctx, task.phase === 'file' ? 'ARCHIVANDO' : 'GUARDAR DOC', x + 12, y + 12, th, '#7d5fd6');
      const dx = x + 64; const dy = y + 76;
      drawArm(ctx, sc, app, 1, dx + 112, dy + 74, { t });
      rect(ctx, dx - 4, dy - 4, 94, 150, SP.OUTLINE); rect(ctx, dx, dy, 86, 142, th.metal || '#9aa5b4');
      for (let r = 0; r < 3; r++) {
        rect(ctx, dx + 8, dy + 10 + r * 42, 70, 34, SP.shade(th.metal || '#9aa5b4', -0.22));
        rect(ctx, dx + 34, dy + 24 + r * 42, 18, 5, th.gold);
        rect(ctx, dx + 14, dy + 15 + r * 42, 26, 8, '#fffaf0');
      }
      const open = task.phase === 'file' ? 1 : 0;
      rect(ctx, dx + 10, dy + 52 + 16 * open, 66, 8, SP.OUTLINE); rect(ctx, dx + 12, dy + 54 + 16 * open, 62, 5, th.deskTop);
      const py = dy + 34 + (task.phase === 'file' ? Math.round(Math.sin(t / 170) * 4) + 14 : -18);
      SP.drawMemo(ctx, dx + 112, py, 'write', t, { wave: task.phase === 'file' });
      SP.drawBadge(ctx, String(task.target || 'DOC').toUpperCase().slice(0, 12), dx + 132, dy + 84, {
        align: 'left', bg: '#fffaf0', border: '#2a201a', color: '#2b1c14', accent: '#7d5fd6', scale: 2, maxChars: 12, padX: 4, padY: 3
      });
      SP.drawSparkle(ctx, dx + 146, dy + 124 + Math.round(Math.sin(t / 180) * 3), t, 1, ['#ffe06a', '#fff3c4']);
      drawHand(ctx, dx + 112, dy + 74, app, 1, { t, grip: true });
      return;
    }

    if (!info.action && task && task.type === 'library' && (task.phase === 'handoff' || task.phase === 'read')) {
      sceneTitle(ctx, 'EN LA BIBLIOTECA', x + 12, y + 12, th, '#c2911f');
      bookPOV(ctx, sc, app, t, {
        cover: '#c2911f', glow: true, badge: PF.truncate(String(task.skill || task.target || 'SKILL').toUpperCase(), 14),
        badgeBg: '#443618', badgeBorder: '#f2c14e'
      });
      return;
    }

    if (!info.action) {
      if (rt.spot && rt.spot.zone) zoneBackdrop(ctx, sc, th, t, rt.spot.zone);
      const titleMap = { coffee: 'CAFE', drink: 'AGUA', eat: 'COMIDA', read: 'LEYENDO', nap: 'SIESTA', chat: 'CHARLA', phone: 'LLAMADA', water: 'REGANDO', wash: 'LAVADO', game: 'JUEGO', meet: 'REUNION', gaze: 'MIRANDO', stretch: 'ESTIRANDO' };
      let sceneLabel = titleMap[activity] || 'EN SU PUESTO';
      if (activity === 'chat' && !info.partner) sceneLabel = 'LLAMADA';
      if (activity === 'meet' && !info.partner) sceneLabel = 'REUNION';
      sceneTitle(ctx, sceneLabel, x + 12, y + 12, th);
      if (activity === 'coffee' || activity === 'drink') {
        coffeePOV(ctx, sc, app, t);
      } else if (activity === 'eat') {
        eatPOV(ctx, sc, app, t);
        SP.drawBadge(ctx, 'ÑAM', cx, y + 26, { align: 'center', bg: '#3a2a1e', border: '#f2c14e', color: '#ffe9b0', scale: 2, maxChars: 8, padX: 4, padY: 2 });
      } else if (activity === 'read') {
        bookPOV(ctx, sc, app, t, { cover: '#3f7cac', badge: 'LIBRO', badgeBg: '#173a4d', badgeBorder: '#63b3ed' });
      } else if (activity === 'water') {
        SP.drawPlant(ctx, cx + 64, baseY - 14, th, { size: 2.2, flowers: true, seed: 3, t });
        drawArm(ctx, sc, app, -1, cx - 42, baseY - 30, { t });
        drawArm(ctx, sc, app, 1, cx + 6, baseY - 34, { t });
        SP.drawWateringCan(ctx, cx - 28, baseY - 22, t);
        for (let i = 0; i < 6; i++) { const dx = cx + 10 + i * 7; const dy = baseY - 84 + ((Math.floor(t / 150) + i * 5) % 30); rect(ctx, dx, dy, 4, 6, '#8fe3f2'); }
        drawHand(ctx, cx - 42, baseY - 30, app, -1, { t, grip: true });
        drawHand(ctx, cx + 6, baseY - 34, app, 1, { t, grip: true });
        SP.drawBadge(ctx, 'AGUA', cx + 64, y + 26, { align: 'center', bg: '#173d35', border: '#63b3ed', color: '#d8f2ff', scale: 2, maxChars: 5, padX: 4, padY: 2 });
      } else if (activity === 'wash') {
        washPOV(ctx, sc, app, t);
      } else if (activity === 'game') {
        rect(ctx, cx - 92, y + 42, 184, 104, SP.OUTLINE); rect(ctx, cx - 88, y + 46, 176, 96, '#10162a');
        for (let i = 0; i < 5; i++) rect(ctx, cx - 74 + (i % 2) * 44, y + 58 + i * 12, 22 + (i % 3) * 14, 4, ['#5fe3ff', '#f2c14e', '#e0645a', '#67d17a'][(i + Math.floor(t / 400)) % 4]);
        gamepadHands(ctx, sc, app, t);
        SP.drawBadge(ctx, 'PUNTAJE 9-7', cx, y + 24, { align: 'center', bg: '#3a3f5e', border: '#5fe3ff', color: '#d8f2ff', scale: 2, maxChars: 12, padX: 4, padY: 2 });
      } else if (activity === 'meet') {
        meetPOV(ctx, sc, app, t, th, 'meet', info.partner);
      } else if (activity === 'phone') {
        phonePOV(ctx, sc, app, t, { big: true });
      } else if (activity === 'gaze') {
        gazePOV(ctx, sc, app, t, th);
      } else if (activity === 'stretch') {
        stretchPOV(ctx, sc, app, t);
      } else if (activity === 'chat') {
        if (info.partner) {
          drawPartner(ctx, sc, info.partner, th, t, { sitting: true, x: sc.x + sc.w - 66, baseline: baseY - 6, line: partnerReply(info.partner, t), bubble: true });
          chatPOV(ctx, sc, app, t);
        } else {
          phonePOV(ctx, sc, app, t, { big: true });
        }
      } else if (activity === 'nap') {
        napPOV(ctx, sc, app, t, th);
        SP.drawBadge(ctx, 'ZONA DE DESCANSO', cx, y + 30, { align: 'center', bg: '#2b3550', border: '#f2c14e', color: '#ffe9b0', scale: 2, maxChars: 16, padX: 4, padY: 2 });
      } else {
        deskPOV(ctx, sc, app, th, t, 'desk');
      }
      return;
    }

    const kindLabels = { write: 'ESCRIBIENDO DOC', read: 'LECTURA', shell: 'TERMINAL', plan: 'PLANIFICANDO', research: 'INVESTIGANDO', browse: 'NAVEGANDO', skill: 'SKILL', delegate: 'DELEGANDO', think: 'PENSANDO', speak: 'RESPUESTA', compact: 'COMPACTANDO', review: 'REVISION', work: 'TRABAJANDO', error: 'ERROR' };
    const k = actionKind;
    sceneTitle(ctx, kindLabels[k] || 'TRABAJANDO', x + 12, y + 12, th, SP.actionMeta(k).color);

    if (k === 'write') {
      drawMiniPC(ctx, sc, th, t);
      // giant paper + pencil in hand + left hand resting on the sheet
      const px = cx - 64; const py = y + 64;
      drawArm(ctx, sc, app, -1, px + 14, py + 126, { t });
      const gesture = (Math.sin(t / 130) + 1) / 2;
      const hx = px + 94 + Math.round(Math.sin(t / 190) * 20);
      const hy = py + 42 + Math.round(gesture * 46);
      drawArm(ctx, sc, app, 1, hx + 12, hy + 8, { t });
      rect(ctx, px - 4, py - 4, 136, 148, SP.OUTLINE); rect(ctx, px, py, 128, 140, '#fffaf0');
      rect(ctx, px, py, 128, 10, '#e8dfce'); rect(ctx, px + 102, py, 26, 24, '#e8dfce');
      const count = 2 + Math.floor((t / 700) % 6);
      for (let i = 0; i < count; i++) rect(ctx, px + 14, py + 24 + i * 12, 46 + ((i * 29) % 50), 4, '#3b3029');
      const phase = (t / 450) % count; const li = Math.floor(phase);
      rect(ctx, px + 14, py + 24 + Math.min(li, count - 1) * 12, 34, 4, '#7d5fd6');
      // pencil in right hand
      rect(ctx, hx - 24, hy - 4, 40, 8, SP.OUTLINE);
      rect(ctx, hx - 22, hy - 2, 34, 4, '#f2c14e');
      rect(ctx, hx + 10, hy - 2, 6, 4, '#e26a6a');
      rect(ctx, hx - 30, hy - 2, 8, 4, '#f2d9a0');
      rect(ctx, hx - 36, hy - 1, 8, 2, '#3b3029');
      drawHand(ctx, px + 14, py + 126, app, -1, { t });
      drawHand(ctx, hx, hy, app, 1, { t, grip: true });
      SP.drawBadge(ctx, 'DOC', px + 6, py - 4, { align: 'left', bg: '#3a2b63', border: '#7d5fd6', color: '#efe4ff', scale: 2, maxChars: 4, padX: 3, padY: 1 });
      SP.drawSparkle(ctx, px + 122, py + 114, t, 1, ['#ffe06a', '#fff3c4']);
    } else if (k === 'read') {
      drawMiniPC(ctx, sc, th, t);
      bookPOV(ctx, sc, app, t, { badge: 'PAGINA ' + (1 + Math.floor(t / 1800) % 9), badgeBg: '#173a4d', badgeBorder: '#63b3ed' });
    } else if (k === 'shell' || k === 'work' || k === 'error' || k === 'compact') {
      // giant CRT terminal + keyboard + typing hands
      rect(ctx, cx - 104, y + 40, 208, 132, SP.OUTLINE); rect(ctx, cx - 100, y + 44, 200, 124, '#c8d1de'); rect(ctx, cx - 94, y + 50, 188, 106, '#101a2c');
      rect(ctx, cx - 76, y + 62, 60, 6, '#67d17a'); rect(ctx, cx - 76, y + 74, 96, 5, '#67d17a'); rect(ctx, cx - 76, y + 86, 48, 5, '#5fe3ff');
      const n = Math.floor(t / 260) % 4;
      for (let i = 0; i < 4; i++) rect(ctx, cx - 76, y + 100 + i * 11, 30 + ((i * 37 + n * 13) % 110), 5, i === n ? '#f2c14e' : '#67d17a');
      if (Math.floor(t / 300) % 2 === 0) rect(ctx, cx - 76, y + 144, 12, 6, '#67d17a');
      rect(ctx, cx - 46, y + 172, 92, 12, '#3a4250'); rect(ctx, cx - 16, y + 184, 32, 8, '#2b3140');
      typingHands(ctx, sc, app, t);
    } else if (k === 'plan' || k === 'review') {
      const bx = cx - 92; const by = y + 46;
      drawArm(ctx, sc, app, -1, bx + 10, by + 112, { t });
      drawArm(ctx, sc, app, 1, bx + 150, by + 96, { t });
      rect(ctx, bx - 4, by - 4, 192, 136, SP.OUTLINE); rect(ctx, bx, by, 184, 128, '#9a6a3f'); rect(ctx, bx + 8, by + 8, 168, 112, '#fffaf0'); rect(ctx, bx + 60, by - 10, 44, 18, '#c9c2b2');
      for (let i = 0; i < 4; i++) {
        const done = i <= Math.floor(t / 500) % 4;
        rect(ctx, bx + 26, by + 26 + i * 21, 16, 16, done ? '#4f9d69' : '#d9d2c2');
        rect(ctx, bx + 52, by + 31 + i * 21, 88 - (i % 2) * 16, 5, '#5b4a3a');
        if (done) { rect(ctx, bx + 30, by + 33 + i * 21, 9, 4, '#ffffff'); }
      }
      drawHand(ctx, bx + 10, by + 112, app, -1, { t });
      drawHand(ctx, bx + 150, by + 96, app, 1, { t, tap: true });
      SP.drawSparkle(ctx, cx + 70, y + 64 + Math.round(Math.sin(t / 200) * 4), t, 1, ['#ffe06a', '#fff3c4']);
    } else if (k === 'research' || k === 'browse') {
      rect(ctx, cx - 96, y + 40, 192, 126, SP.OUTLINE); rect(ctx, cx - 92, y + 44, 184, 118, '#f3f8fb'); rect(ctx, cx - 92, y + 44, 184, 20, '#3f6272');
      rect(ctx, cx - 84, y + 50, 8, 8, '#e0645a'); rect(ctx, cx - 72, y + 50, 8, 8, '#f2c14e'); rect(ctx, cx - 60, y + 50, 8, 8, '#67d17a');
      rect(ctx, cx - 82, y + 74, 164, 18, '#dce8ee'); rect(ctx, cx - 76, y + 80, 80 + Math.floor((t / 60) % 60), 5, '#5b7f8f');
      if (k === 'research') {
        rect(ctx, cx - 54, y + 102, 24, 24, '#4f9d69'); rect(ctx, cx - 24, y + 102, 10, 24, '#bfe3f0'); rect(ctx, cx - 8, y + 102, 14, 24, '#4f9d69');
        rect(ctx, cx + 14, y + 102, 24, 24, '#bfe3f0'); rect(ctx, cx + 44, y + 102, 40, 5, '#5b7f8f'); rect(ctx, cx + 44, y + 112, 30, 5, '#9ab5c2'); rect(ctx, cx + 44, y + 122, 36, 5, '#9ab5c2');
      } else {
        SP.drawGlobe(ctx, cx - 48, y + 118, th, t);
        rect(ctx, cx - 8, y + 104, 88, 6, '#5b7f8f'); rect(ctx, cx - 8, y + 116, 68, 6, '#9ab5c2'); rect(ctx, cx - 8, y + 128, 78, 6, '#9ab5c2');
      }
      typingHands(ctx, sc, app, t);
    } else if (k === 'skill') {
      rect(ctx, x, y, w, h, SP.mix(th.wall, '#3a2f4a', 0.35));
      rect(ctx, cx - 152, y + 46, 304, 62, '#4a3a58');
      rect(ctx, cx - 148, y + 50, 296, 54, '#5a4568');
      for (let j = 0; j < 20; j++) rect(ctx, cx - 142 + j * 14, y + 54, 9, 36 + (j % 3) * 5, SP.BOOK_COLORS[(j * 3) % SP.BOOK_COLORS.length]);
      rect(ctx, cx - 152, y + 46, 304, 4, SP.rgba('#ffe06a', 0.35));
      bookPOV(ctx, sc, app, t, {
        cover: '#c2911f', glow: true, badge: PF.truncate(String((info.action && (info.action.skill || info.action.target)) || 'SKILL').toUpperCase(), 14),
        badgeBg: '#443618', badgeBorder: '#f2c14e'
      });
    } else if (k === 'delegate') {
      drawMiniPC(ctx, sc, th, t);
      phonePOV(ctx, sc, app, t, { big: false });
      rect(ctx, cx - 88, y + 58, 60, 5, '#7a6553'); rect(ctx, cx + 24, y + 58, 60, 5, '#7a6553');
      for (let i = 1; i < 4; i++) { rect(ctx, cx - 88, y + 58 + i * 13, 60 + (i % 2) * 24, 5, '#7a6553'); rect(ctx, cx + 24, y + 58 + i * 13, 60 - (i % 2) * 16, 5, '#7a6553'); }
      SP.drawBadge(ctx, 'NUEVA ORDEN', cx, y + 166, { align: 'center', bg: '#4a2632', border: '#e0645a', color: '#ffd6e0', scale: 2, maxChars: 11, padX: 4, padY: 2 });
    } else if (k === 'think') {
      deskPOV(ctx, sc, app, th, t, 'think');
    } else if (k === 'speak') {
      deskPOV(ctx, sc, app, th, t, 'speak');
    } else {
      const col = k === 'error' ? '#e0645a' : th.metal;
      rect(ctx, cx - 64, y + 52, 128, 96, SP.OUTLINE); rect(ctx, cx - 60, y + 56, 120, 88, '#1d2638');
      for (let i = 0; i < 4; i++) rect(ctx, cx - 50, y + 68 + i * 16, 40 + ((i * 37 + Math.floor(t / 300) * 11) % 56), 6, col);
      rect(ctx, cx - 32, y + 150, 64, 10, '#3a4250');
      typingHands(ctx, sc, app, t);
    }
  }

  /** info: {kind, name, roleLabel, sub, action, appearance, runtime, office, prompt} */
  function render(canvas, info, themeKey, modelKey, t) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const base = SP.THEMES[themeKey] || SP.THEMES.day;
    const th = OM.mergeTheme(base, modelKey, themeKey);
    const wall = SP.mix(th.wall, '#0d1420', themeKey === 'night' ? 0.25 : 0.12);
    SP.rect(ctx, 0, 0, CW, CH, wall);
    SP.rect(ctx, 0, CH - 34, CW, 34, th.floor);
    SP.rect(ctx, 0, CH - 38, CW, 4, th.baseboard);
    // subtle wall trim + posters
    SP.rect(ctx, 0, 0, CW, 6, th.wallTop);
    for (let x = 0; x < CW; x += 34) SP.rect(ctx, x, 8, 1, 18, SP.rgba(th.wallShade, 0.55));

    const accent = th.gold;
    // left: big portrait panel (or dispatch phone for the Jefe, who has no avatar)
    panel(ctx, 18, 20, 204, 324, th, accent);
    // right: POV scene panel
    panel(ctx, 236, 20, 386, 324, th, info.kind === 'supreme' ? '#e0645a' : SP.actionMeta(info.action ? info.action.kind : 'idle').color);
    // room frame inside scene panel
    ctx.save();
    ctx.beginPath(); ctx.rect(243, 27, 372, 308); ctx.clip();
    drawScene(ctx, info, th, t, 243, 27, 372, 308);
    ctx.restore();
    if (info.kind === 'supreme') {
      // No avatar: the Jefe is only a red hotline phone at the dispatch desk.
      SP.rect(ctx, 24, 26, 192, 312, SP.mix(th.wallTop, '#2a1620', 0.42));
      for (let yy = 34; yy < 262; yy += 16) SP.rect(ctx, 24, yy, 192, 1, 'rgba(255,255,255,0.045)');
      SP.rect(ctx, 24, 266, 192, 72, 'rgba(127,48,56,0.55)');
      SP.rect(ctx, 24, 262, 192, 4, SP.rgba('#7f3038', 0.85));
      const blink = Math.floor(t / 280) % 2;
      for (let i = 0; i < 5; i++) SP.rect(ctx, 48 + i * 26, 62, 14, 8, i % 2 === blink ? '#e0645a' : '#5a2a30');
      ctx.save(); ctx.translate(120, 178); ctx.scale(2.35, 2.35); SP.drawHotlinePhone(ctx, 0, 0, t, { ringing: true }); ctx.restore();
      SP.drawBadge(ctx, 'SOLO TELEFONO', 120, 282, { align: 'center', bg: '#3a1c22', border: '#e0645a', color: '#ffe1dc', scale: 2, maxChars: 13, padX: 4, padY: 2 });
    } else {
      // Portrait backdrop + big face
      SP.rect(ctx, 24, 26, 192, 312, SP.mix(th.wallTop, '#1b2330', 0.26));
      for (let yy = 34; yy < 260; yy += 16) SP.rect(ctx, 24, yy, 192, 1, 'rgba(255,255,255,0.045)');
      SP.rect(ctx, 24, 266, 192, 72, SP.rgba(th.floor, 0.55));
      SP.rect(ctx, 24, 262, 192, 4, SP.rgba(th.baseboard, 0.75));
      const talking = Boolean(info.action && ['speak', 'delegate'].includes(info.action.kind)) || Boolean(info.talking);
      const k = info.action && info.action.kind;
      const act = (info.runtime && info.runtime.activity) || '';
      let mood = 'calm';
      if (k === 'think') mood = 'think';
      else if (k === 'error') mood = 'worry';
      else if (k === 'speak' || k === 'delegate') mood = 'talk';
      else if (k) mood = 'focus';
      else if (act === 'chat' || act === 'meet') mood = 'talk';
      const bob = Math.round(Math.sin(t / 900) * 1.3);
      // clip the bust to panel
      ctx.save(); ctx.beginPath(); ctx.rect(24, 26, 192, 312); ctx.clip();
      if (info.appearance && info.appearance.role === 'operator') {
        drawRobotFace(ctx, 120, 172 + bob, info.appearance, { t, talking });
      } else {
        drawBigFace(ctx, 120, 172 + bob, info.appearance, { t, role: info.appearance && info.appearance.role, talking, mood, look: Math.floor(t / 1300) % 3 - 1 });
      }
      ctx.restore();
    }
    // role badge over portrait
    SP.drawBadge(ctx, info.kind === 'supreme' || info.kind === 'boss' ? 'JEFE' : info.kind === 'staff' ? 'EQUIPO' : 'EMPLEADO', 30, 30, {
      align: 'left', bg: '#1b2330', border: accent, color: '#fff3e0', accent, scale: 2, maxChars: 9, padX: 4, padY: 2, shadow: false
    });
    // footer text (canvas hint)
    PF.draw(ctx, 'CLOSE-UP PIXEL', 18, 350, { color: 'rgba(255,247,230,0.75)', scale: 1 });
    PF.draw(ctx, 'ESC / CERRAR', CW - 20, 350, { color: 'rgba(255,247,230,0.75)', align: 'right', scale: 1 });
  }

  global.OfficeCloseup = { render, drawBigFace, CW, CH };
})(typeof window !== 'undefined' ? window : globalThis);

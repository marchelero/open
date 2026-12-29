/* Office models v3: three selectable layouts/palettes with distributed areas. */
(function (global) {
  'use strict';
  const SP = global.PixelSprites;

  const PALETTES = {
    clasica: {
      wall: '#ecd8ad', wallShade: '#dfc391', wallTop: '#f4e4c2', wainscot: '#c99a66', baseboard: '#6f4a31',
      floor: '#c98f58', floorDark: '#b47a49', floorLight: '#d8a26b', floorLine: '#a86d40',
      frameWood: '#6b4328', frameWoodLight: '#a67345', board: '#f6f1df', boardInk: '#3a2f28', boardFrame: '#8a5a38',
      deskTop: '#d9a96d', deskFront: '#9a673f', deskDark: '#6b4428', deskEdge: '#7a4e2e', metal: '#9aa5b4', metalDark: '#5f6c7d',
      plant: '#3f9657', plantDark: '#2a6f41', plantLight: '#6bbf73', pot: '#b5633b', potDark: '#8b4729',
      sofa: '#2f7f7a', sofaDark: '#215c5b', sofaLight: '#49a39b', rug: '#a9503d', rugDark: '#7f3a2d', rugLight: '#c97458',
      gold: '#f2c14e', goldDark: '#b9842c', frameInner: '#3a2a1e'
    },
    moderna: {
      wall: '#dbe8ee', wallShade: '#c1d4de', wallTop: '#eff7fb', wainscot: '#7c9eab', baseboard: '#365460',
      floor: '#a9bec9', floorDark: '#92a9b5', floorLight: '#c0d3dc', floorLine: '#7c96a3',
      frameWood: '#3f6272', frameWoodLight: '#71a0b1', board: '#f3f8fb', boardInk: '#22333f', boardFrame: '#5b7f8f',
      deskTop: '#eef2f4', deskFront: '#6f93a3', deskDark: '#3d5d6a', deskEdge: '#4c6d7b', metal: '#b8c8d2', metalDark: '#68818f',
      plant: '#2f9e8f', plantDark: '#1f6f68', plantLight: '#71d2c0', pot: '#e07a5f', potDark: '#a8513c',
      sofa: '#e07a5f', sofaDark: '#b5553f', sofaLight: '#f09b82', rug: '#3f7f8f', rugDark: '#2d5f6c', rugLight: '#5aa3b2',
      gold: '#f2c14e', goldDark: '#b9842c', frameInner: '#263d4a'
    },
    loft: {
      wall: '#7b6257', wallShade: '#634d45', wallTop: '#8e7468', wainscot: '#3e3a45', baseboard: '#24212b',
      floor: '#7d5a42', floorDark: '#674936', floorLight: '#916e53', floorLine: '#583e2e',
      frameWood: '#3d2b22', frameWoodLight: '#7a563c', board: '#e9e0d0', boardInk: '#2a2320', boardFrame: '#4a372c',
      deskTop: '#b08a68', deskFront: '#684a35', deskDark: '#3f2d22', deskEdge: '#4d3729', metal: '#8a94a6', metalDark: '#4c5669',
      plant: '#3c8a5a', plantDark: '#235c3b', plantLight: '#66b579', pot: '#b5653d', potDark: '#7e4429',
      sofa: '#b45a3c', sofaDark: '#8b3f2a', sofaLight: '#d27a58', rug: '#7d3b3d', rugDark: '#5a282d', rugLight: '#a25657',
      gold: '#e6b24a', goldDark: '#9f6f26', frameInner: '#2b2028'
    }
  };

  const MODELS = {
    clasica: {
      key: 'clasica', name: 'CLÁSICA',
      work: { x0: 276, x1: 924, y0: 126, y1: 628 },
      corridorL: 268, corridorR: 932, bottomLane: 640,
      exit: { x: 1222, y: 592 },
      operator: { x: 600, y: 626 },
      cart: { x: 780, y: 604 },
      wall: {
        winL: { x: 28, y: 30, w: 104, h: 60 },
        order: { x: 148, y: 16, w: 392, h: 74 }, mission: { x: 552, y: 16, w: 200, h: 74 },
        clock: { x: 850, y: 56 }, winR: { x: 952, y: 28, w: 158, h: 62 }
      },
      zones: {
        lounge: { x: 14, y: 124, w: 246, h: 150, type: 'lounge' },
        kitchen: { x: 14, y: 280, w: 246, h: 112, type: 'kitchen' },
        games: { x: 14, y: 398, w: 246, h: 110, type: 'games' },
        bathroom: { x: 14, y: 514, w: 246, h: 110, type: 'bathroom' },
        meeting: { x: 940, y: 124, w: 246, h: 144, type: 'meeting' },
        library: { x: 940, y: 274, w: 246, h: 160, type: 'library' },
        archive: { x: 940, y: 440, w: 246, h: 88, type: 'archive' },
        reception: { x: 940, y: 534, w: 246, h: 90, type: 'reception' }
      }
    },
    moderna: {
      key: 'moderna', name: 'MODERNA',
      work: { x0: 480, x1: 1184, y0: 126, y1: 628 },
      corridorL: 474, corridorR: 1160, bottomLane: 640,
      exit: { x: 1222, y: 592 },
      operator: { x: 832, y: 626 },
      cart: { x: 1030, y: 604 },
      wall: {
        winL: { x: 28, y: 30, w: 104, h: 60 },
        mission: { x: 144, y: 16, w: 200, h: 74 },
        order: { x: 356, y: 16, w: 418, h: 74 },
        clock: { x: 872, y: 56 }, winR: { x: 1026, y: 28, w: 154, h: 62 }
      },
      zones: {
        meeting: { x: 14, y: 124, w: 218, h: 146, type: 'meeting' },
        lounge: { x: 238, y: 124, w: 226, h: 146, type: 'lounge' },
        kitchen: { x: 14, y: 276, w: 218, h: 112, type: 'kitchen' },
        games: { x: 238, y: 276, w: 226, h: 112, type: 'games' },
        library: { x: 14, y: 394, w: 218, h: 230, type: 'library' },
        bathroom: { x: 238, y: 394, w: 226, h: 110, type: 'bathroom' },
        archive: { x: 238, y: 510, w: 226, h: 114, type: 'archive' }
      }
    },
    loft: {
      key: 'loft', name: 'LOFT',
      work: { x0: 20, x1: 680, y0: 126, y1: 628 },
      corridorL: null, corridorR: 688, bottomLane: 640,
      exit: { x: 1222, y: 592 },
      operator: { x: 350, y: 626 },
      cart: { x: 560, y: 604 },
      wall: {
        winL: { x: 28, y: 30, w: 104, h: 60 },
        order: { x: 152, y: 16, w: 400, h: 74 },
        mission: { x: 564, y: 16, w: 200, h: 74 },
        clock: { x: 872, y: 56 }, winR: { x: 980, y: 28, w: 172, h: 62 }
      },
      zones: {
        lounge: { x: 696, y: 124, w: 236, h: 146, type: 'lounge' },
        games: { x: 940, y: 124, w: 248, h: 146, type: 'games' },
        kitchen: { x: 696, y: 276, w: 236, h: 112, type: 'kitchen' },
        meeting: { x: 940, y: 276, w: 248, h: 112, type: 'meeting' },
        library: { x: 696, y: 394, w: 236, h: 230, type: 'library' },
        bathroom: { x: 940, y: 394, w: 118, h: 110, type: 'bathroom' },
        archive: { x: 1066, y: 394, w: 122, h: 110, type: 'archive' },
        reception: { x: 940, y: 510, w: 248, h: 114, type: 'reception' }
      }
    }
  };

  const ZONE_LABELS = {
    lounge: 'DESCANSO', kitchen: 'COMEDOR', games: 'JUEGOS', bathroom: 'BAÑO',
    meeting: 'REUNIÓN', library: 'BIBLIOTECA', archive: 'ARCHIVO', reception: 'RECEPCIÓN'
  };

  // v12: deterministic office pets per model (zone-relative anchors, decor-only).
  const PETS = {
    clasica: { zone: 'reception', kind: 'cat', name: 'Michi', dx: 92, dy: 72, phase: 1.3, fur: '#d9924e', furHi: '#f0b36a', furSh: '#a45f2e', patch: '#f7ead2', bed: '#b85c6a', ball: '#4f9d69' },
    moderna: { zone: 'games', kind: 'dog', name: 'Byte', dx: 96, dy: 58, phase: 2.1, fur: '#c98a4b', furHi: '#e8b16e', furSh: '#94602f', patch: '#f4ecd8', bed: '#3f7f8f', ball: '#e0645a' },
    loft: { zone: 'games', kind: 'cat', name: 'Nube', dx: 24, dy: 128, phase: 0.7, fur: '#5a5f70', furHi: '#8b92a6', furSh: '#3a3f4c', patch: '#e8e3d6', bed: '#7d3b3d', ball: '#f2c14e' }
  };

  function getModel(key) { return MODELS[key] || MODELS.clasica; }

  function mergeTheme(base, modelKey, themeKey) {
    const pal = (PALETTES[modelKey] || PALETTES.clasica);
    const out = Object.assign({}, base);
    for (const k of Object.keys(pal)) {
      let val = pal[k];
      if (themeKey === 'night') val = SP.shade(val, (k === 'gold' || k === 'goldDark') ? -0.12 : -0.30);
      else if (themeKey === 'dusk') val = SP.shade(val, (k === 'gold' || k === 'goldDark') ? -0.04 : -0.09);
      out[k] = val;
    }
    return out;
  }

  function buildZoneData(model) {
    const spots = [];
    let lib = null; let archive = null; let bathroom = null;
    let currentZone = '';
    const add = (id, x, y, pose, activities, duration, face, tagDy, seat) => {
      spots.push({ id, x: Math.round(x), y: Math.round(y), pose, activities, duration: duration || [8, 15], face: face || 0, tagDy: tagDy || 0, seat: seat || '', zone: currentZone });
    };
    for (const [key, r] of Object.entries(model.zones)) {
      currentZone = key;
      if (key === 'lounge') {
        const sy = r.y + 30;
        add('sofa1', r.x + r.w * 0.34, sy + 46, 'sit', ['nap', 'read', 'chat'], [11, 19], 0, 0, 'builtin');
        add('sofa2', r.x + r.w * 0.64, sy + 46, 'sit', ['read', 'chat', 'nap'], [11, 19], 0, 22, 'builtin');
        add('armchair', r.x + 42, r.y + r.h - 16, 'sit', ['read', 'chat', 'nap'], [10, 18], 0, 0, 'armchair');
      } else if (key === 'kitchen') {
        const baseY = r.y + r.h - 18;
        add('coffee', r.x + r.w * 0.23, baseY, 'stand', ['coffee'], [8, 13], -1, 0, 'mat');
        add('coffee2', r.x + r.w * 0.38, baseY, 'stand', ['coffee', 'chat'], [8, 14], -1, 22, 'mat');
        add('dining1', r.x + r.w * 0.62 - 18, baseY - 2, 'sit', ['eat', 'chat'], [9, 16], 0, 0, 'stool');
        add('dining2', r.x + r.w * 0.62 + 18, baseY - 2, 'sit', ['eat', 'chat'], [9, 16], 0, 22, 'stool');
      } else if (key === 'games') {
        const baseY = r.y + r.h - 18;
        add('game1', r.x + r.w * 0.25, baseY, 'stand', ['game'], [9, 16], 1, 0, 'stool');
        add('game2', r.x + r.w * 0.69, baseY, 'stand', ['game'], [9, 16], -1, 0, 'mat');
        add('game3', r.x + r.w - 35, r.y + r.h - 24, 'sit', ['game'], [10, 17], -1, 0, 'beanbag');
      } else if (key === 'meeting') {
        const ty = r.y + Math.round(r.h * 0.62) + 4;
        add('meet1', r.x + r.w * 0.37, ty, 'sit', ['meet'], [12, 20], 1, 0, 'builtin');
        add('meet2', r.x + r.w * 0.63, ty, 'sit', ['meet', 'chat'], [12, 20], -1, 22, 'builtin');
      } else if (key === 'bathroom') {
        bathroom = { x: Math.round(r.x + r.w * 0.5), y: r.y + r.h - 18 };
        add('bath', bathroom.x, bathroom.y, 'stand', ['wash'], [5, 8], 1, 0, 'mat');
      } else if (key === 'reception') {
        const baseY = r.y + r.h - 18;
        add('recept1', r.x + 31, r.y + 61, 'sit', ['chat', 'phone'], [9, 14], 1, 0, 'builtin');
        add('recept2', r.x + Math.round(r.w * 0.72), baseY, 'sit', ['phone', 'chat'], [9, 14], -1, 22, 'chair');
      } else if (key === 'library') {
        const shelf = { x: r.x + 10, y: r.y + 28, w: r.w - 20, h: Math.min(96, r.h - 92) };
        const baseY = r.y + r.h - 24;
        const xs = [r.x + Math.round(r.w * 0.26), r.x + Math.round(r.w * 0.5)];
        const read = xs.map((x, i) => ({
          x, y: baseY, visitX: Math.min(r.x + r.w - 26, x + 46), visitFacing: -1, slot: i
        }));
        lib = { shelf, signX: r.x + r.w / 2, signY: r.y + 4, home: { x: r.x + r.w - 30, y: baseY - 4 }, read, rect: r };
      } else if (key === 'archive') {
        archive = { x: Math.round(r.x + r.w * 0.56), y: r.y + r.h - 18, rect: r };
      }
    }
    const petCfg = PETS[model.key] || PETS.clasica;
    const petZone = model.zones[petCfg.zone];
    const pet = petZone
      ? Object.assign({}, petCfg, { x: Math.round(petZone.x + petCfg.dx), y: Math.round(petZone.y + petCfg.dy) })
      : null;
    return { spots, lib, archive, bathroom, operator: model.operator, pet };
  }

  // ------------------------------------------------------------- zone drawing

  function base(ctx, r, th, fill, border) {
    const bd = border || th.frameWood;
    SP.rect(ctx, r.x - 1, r.y + 3, r.w + 6, r.h + 4, 'rgba(20,14,10,0.20)');
    SP.rect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, bd);
    SP.rect(ctx, r.x - 2, r.y - 2, r.w + 4, 2, SP.shade(bd, 0.24));
    SP.rect(ctx, r.x - 2, r.y + r.h, r.w + 4, 2, SP.shade(bd, -0.28));
    SP.rect(ctx, r.x, r.y, r.w, r.h, fill);
    SP.rect(ctx, r.x, r.y, r.w, 2, SP.rgba('#ffffff', 0.16));
    SP.rect(ctx, r.x, r.y + 2, r.w, 1, SP.rgba('#ffffff', 0.07));
    SP.rect(ctx, r.x, r.y + r.h - 2, r.w, 2, SP.rgba('#000000', 0.16));
    if (SP.ditherRect) {
      SP.ditherRect(ctx, r.x, r.y + r.h - 14, Math.min(44, r.w), 14, 'rgba(0,0,0,0.06)', 0.32);
      SP.ditherRect(ctx, r.x + r.w - Math.min(52, r.w), r.y + 2, Math.min(52, r.w), 12, 'rgba(255,255,255,0.05)', 0.28);
    }
  }
  function grain(ctx, x, y, w, color, seed) {
    for (let i = 0; i < 4; i++) {
      const gy = y + ((seed * 5 + i * 3) % 9);
      SP.rect(ctx, x + ((i * 17 + seed * 3) % Math.max(1, w - 10)), gy, Math.min(12, Math.max(4, w - 4)), 1, color);
    }
  }
  function sign(ctx, r, th, text, maxChars) {
    SP.drawBadge(ctx, text, r.x + 7, r.y + 4, {
      align: 'left', bg: '#1b2330', border: th.goldDark, color: '#fff3d6', accent: th.gold,
      scale: 2, maxChars: maxChars || 10, padX: 4, padY: 2, shadow: false
    });
  }
  function tileLines(ctx, r, color, step) {
    for (let x = r.x + step; x < r.x + r.w; x += step) SP.rect(ctx, x, r.y + 2, 1, r.h - 4, color);
    for (let y = r.y + step; y < r.y + r.h; y += step) SP.rect(ctx, r.x + 1, y, r.w - 2, 1, color);
  }

  function drawLounge(ctx, r, th, t) {
    base(ctx, r, th, SP.mix(th.rug, th.floor, 0.25));
    SP.rect(ctx, r.x + 8, r.y + 28, r.w - 16, r.h - 36, SP.rgba(th.rugLight, 0.22));
    SP.drawSofa(ctx, r.x + 16, r.y + 30, r.w - 32, 56, th);
    const tx = r.x + Math.round(r.w * 0.42); const ty = r.y + r.h - 38;
    SP.rect(ctx, tx, ty, Math.round(r.w * 0.46), 13, th.deskDark);
    SP.rect(ctx, tx, ty, Math.round(r.w * 0.46), 4, th.deskTop);
    SP.rect(ctx, tx + 6, ty + 15, 5, 9, th.deskDark); SP.rect(ctx, tx + Math.round(r.w * 0.46) - 11, ty + 15, 5, 9, th.deskDark);
    SP.drawMug(ctx, tx + 18, ty - 2, '#e8e1d1', t);
    SP.drawOpenBook(ctx, tx + Math.round(r.w * 0.3), ty - 2, t, '#c0504d');
    SP.drawPlant(ctx, r.x + r.w - 24, r.y + r.h - 12, th, { size: 0.62, flowers: true, seed: 4, t });
    SP.drawFloorLamp(ctx, r.x + r.w - 14, r.y + r.h - 10, th, t, false);
    // cushions, magazine rack and string lights
    SP.rect(ctx, r.x + 30, r.y + 38, 14, 11, SP.OUTLINE); SP.rect(ctx, r.x + 31, r.y + 39, 12, 9, th.gold);
    SP.rect(ctx, r.x + 42, r.y + 39, 10, 8, SP.OUTLINE); SP.rect(ctx, r.x + 43, r.y + 40, 8, 6, th.sofaLight);
    SP.rect(ctx, r.x + 8, r.y + 62, 12, 24, SP.OUTLINE); SP.rect(ctx, r.x + 9, r.y + 63, 10, 22, th.frameWood);
    SP.rect(ctx, r.x + 10, r.y + 66, 8, 4, '#fff7df'); SP.rect(ctx, r.x + 10, r.y + 72, 8, 5, '#e07a5f'); SP.rect(ctx, r.x + 10, r.y + 78, 8, 4, '#63b3ed');
    for (let i = 0; i < 6; i++) SP.rect(ctx, r.x + 34 + i * 32, r.y + 24 + (i % 2 ? 0 : 2), 3, 3, SP.rgba(th.gold, 0.8));
    // framed art, table grain, throw shadow and lamp light pool
    SP.rect(ctx, r.x + 14, r.y + 26, 22, 17, SP.OUTLINE);
    SP.rect(ctx, r.x + 16, r.y + 28, 18, 13, th.frameWoodLight);
    SP.rect(ctx, r.x + 18, r.y + 30, 14, 9, SP.mix(th.skyMid, th.wall, 0.35));
    SP.rect(ctx, r.x + 23, r.y + 33, 5, 3, th.plantLight);
    const tw = Math.round(r.w * 0.46);
    grain(ctx, tx + 4, ty + 3, tw - 8, SP.rgba(th.frameWood, 0.35), 2);
    SP.rect(ctx, r.x + r.w - 46, r.y + r.h - 40, 38, 6, SP.rgba('#000000', 0.08));
    SP.ditherRect(ctx, r.x + r.w - 54, r.y + 28, 44, 42, SP.rgba(th.lamp || '#ffe6a8', 0.18), 0.22);
    sign(ctx, r, th, ZONE_LABELS.lounge, 8);
  }

  function drawKitchen(ctx, r, th, t) {
    base(ctx, r, th, SP.mix(th.floor, '#f2ead8', 0.42));
    tileLines(ctx, r, SP.rgba(th.floorLine, 0.35), 22);
    // fridge
    SP.rect(ctx, r.x + 10, r.y + 30, 28, 50, SP.OUTLINE);
    SP.rect(ctx, r.x + 11, r.y + 31, 26, 48, '#e4ebef');
    SP.rect(ctx, r.x + 11, r.y + 53, 26, 2, '#aab7c0');
    SP.rect(ctx, r.x + 31, r.y + 36, 3, 12, '#8f9eaa'); SP.rect(ctx, r.x + 31, r.y + 58, 3, 12, '#8f9eaa');
    SP.rect(ctx, r.x + 15, r.y + 34, 4, 4, '#e0645a'); SP.rect(ctx, r.x + 15, r.y + 40, 4, 4, '#f2c14e');
    // counter
    const cx0 = r.x + 42; const cw = r.w - 56;
    SP.rect(ctx, cx0, r.y + 32, cw, 28, SP.OUTLINE);
    SP.rect(ctx, cx0 + 1, r.y + 33, cw - 2, 26, th.frameWood);
    SP.rect(ctx, cx0 + 1, r.y + 33, cw - 2, 5, th.frameWoodLight);
    for (let i = 0; i < 3; i++) SP.rect(ctx, cx0 + 6 + i * Math.floor(cw / 3), r.y + 42, Math.floor(cw / 3) - 8, 11, SP.shade(th.frameWood, 0.12));
    // coffee machine + microwave
    SP.rect(ctx, Math.round(r.x + r.w * 0.23) - 15, r.y + 32, 28, 24, SP.OUTLINE);
    SP.rect(ctx, Math.round(r.x + r.w * 0.23) - 14, r.y + 33, 26, 22, '#3b3f4c');
    SP.rect(ctx, Math.round(r.x + r.w * 0.23) - 12, r.y + 36, 14, 7, '#232733');
    SP.rect(ctx, Math.round(r.x + r.w * 0.23) - 10, r.y + 38, 4, 2, '#67d17a'); SP.rect(ctx, Math.round(r.x + r.w * 0.23) - 4, r.y + 38, 4, 2, '#f2c14e');
    SP.rect(ctx, Math.round(r.x + r.w * 0.23) + 6, r.y + 37, 5, 5, '#e0645a');
    SP.drawMug(ctx, Math.round(r.x + r.w * 0.23) + 34, r.y + 43, '#e8e1d1', t);
    SP.rect(ctx, cx0 + cw - 34, r.y + 35, 26, 16, SP.OUTLINE); SP.rect(ctx, cx0 + cw - 33, r.y + 36, 24, 14, '#586273'); SP.rect(ctx, cx0 + cw - 30, r.y + 39, 13, 8, '#222a36'); SP.rect(ctx, cx0 + cw - 14, r.y + 39, 3, 3, '#67d17a');
    // dining table
    const tx = Math.round(r.x + r.w * 0.62 - 38); const ty = r.y + r.h - 42;
    SP.rect(ctx, tx, ty, 76, 15, SP.OUTLINE); SP.rect(ctx, tx + 1, ty + 1, 74, 13, th.deskTop); SP.rect(ctx, tx + 1, ty + 10, 74, 4, th.deskFront);
    SP.rect(ctx, tx + 6, ty + 16, 5, 13, th.deskDark); SP.rect(ctx, tx + 65, ty + 16, 5, 13, th.deskDark);
    SP.drawMug(ctx, tx + 20, ty - 2, '#e0645a', t); SP.drawMug(ctx, tx + 56, ty - 2, '#3f7cac', t);
    SP.rect(ctx, tx + 34, ty + 2, 9, 2, '#f2e6d0'); SP.rect(ctx, tx + 36, ty, 5, 2, '#7fbf6a');
    // shelf with jars, fruit bowl and wall menu
    SP.rect(ctx, r.x + 70, r.y + 30, 46, 4, th.frameWood);
    for (let i = 0; i < 4; i++) { SP.rect(ctx, r.x + 73 + i * 11, r.y + 23, 8, 8, ['#e0645a', '#f2c14e', '#67d17a', '#63b3ed'][i]); SP.rect(ctx, r.x + 74 + i * 11, r.y + 22, 6, 2, th.metalDark || '#5f6c7d'); }
    SP.rect(ctx, tx + 26, ty - 8, 18, 7, SP.OUTLINE); SP.rect(ctx, tx + 27, ty - 7, 16, 5, '#d9b17a'); SP.rect(ctx, tx + 30, ty - 9, 4, 3, '#e0645a'); SP.rect(ctx, tx + 36, ty - 9, 4, 3, '#67d17a');
    SP.rect(ctx, r.x + r.w - 44, r.y + 42, 34, 22, th.frameWood); SP.rect(ctx, r.x + r.w - 42, r.y + 44, 30, 18, '#2f3a2b');
    for (let i = 0; i < 3; i++) SP.rect(ctx, r.x + r.w - 38, r.y + 47 + i * 5, 18 - i * 3, 2, '#d8e8c0');
    // backsplash tiles, fridge glow/magnets, cabinet handles and counter grain
    for (let i = 0; i < 6; i++) SP.rect(ctx, cx0 + 4 + i * 22, r.y + 27, 18, 3, SP.rgba(th.floorLight, 0.3));
    SP.rect(ctx, r.x + 14, r.y + 35, 3, 11, SP.rgba('#ffffff', 0.55));
    SP.rect(ctx, r.x + 22, r.y + 36, 4, 4, th.gold); SP.rect(ctx, r.x + 22, r.y + 43, 4, 3, th.plantLight);
    SP.rect(ctx, r.x + 17, r.y + 52, 12, 1, SP.rgba(th.baseboard, 0.35));
    for (let i = 0; i < 3; i++) {
      SP.rect(ctx, cx0 + 14 + i * Math.floor(cw / 3), r.y + 46, 8, 2, SP.shade(th.frameWood, -0.28));
      SP.rect(ctx, cx0 + 16 + i * Math.floor(cw / 3), r.y + 47, 3, 1, th.gold);
    }
    grain(ctx, cx0 + 4, r.y + 35, cw - 8, SP.rgba(th.frameWoodLight, 0.3), 4);
    SP.rect(ctx, tx + 2, ty + 2, 72, 1, SP.rgba(th.frameWoodLight, 0.35));
    // v12: pendant lamp over the table, water cooler and mop bucket
    SP.drawPendantLamp(ctx, Math.round(r.x + r.w * 0.62), r.y + 4, th);
    SP.drawWaterCooler(ctx, Math.round(r.x + r.w - 18), r.y + r.h - 8, th);
    SP.drawMopBucket(ctx, r.x + 18, r.y + r.h - 8, th);
    sign(ctx, r, th, ZONE_LABELS.kitchen, 7);
  }

  function drawGames(ctx, r, th, t) {
    base(ctx, r, th, SP.mix(th.rugDark, '#2d3550', 0.4));
    SP.rect(ctx, r.x + 8, r.y + 26, r.w - 16, r.h - 34, SP.rgba('#11182c', 0.35));
    // arcade cabinet
    const ax = r.x + 18;
    SP.rect(ctx, ax, r.y + 34, 40, 52, SP.OUTLINE);
    SP.rect(ctx, ax + 1, r.y + 35, 38, 50, '#3a3f5e');
    SP.rect(ctx, ax + 4, r.y + 38, 32, 4, '#f2c14e');
    SP.rect(ctx, ax + 5, r.y + 44, 30, 20, '#10162a');
    for (let i = 0; i < 4; i++) SP.rect(ctx, ax + 8 + ((i * 5) % 20), r.y + 47 + ((i * 3) % 12), 4 + (i % 2) * 3, 2, ['#5fe3ff', '#f2c14e', '#e0645a', '#67d17a'][(i + Math.floor(t / 600)) % 4]);
    SP.rect(ctx, ax + 12, r.y + 68, 3, 3, '#e0645a'); SP.rect(ctx, ax + 22, r.y + 68, 3, 3, '#5fe3ff'); SP.rect(ctx, ax + 16, r.y + 66, 2, 4, '#e6e9f2');
    // foosball table
    const fx = Math.round(r.x + r.w * 0.56); const fy = r.y + 50; const fw = Math.round(r.w * 0.36); const fh = 34;
    SP.rect(ctx, fx, fy, fw, fh, SP.OUTLINE);
    SP.rect(ctx, fx + 1, fy + 1, fw - 2, fh - 2, SP.mix(th.deskFront, '#2f7f4f', 0.4));
    SP.rect(ctx, fx + 4, fy + 4, fw - 8, fh - 8, '#2f6f49');
    SP.rect(ctx, fx + fw / 2 - 1, fy + 5, 2, fh - 10, '#f2e6d0');
    for (let i = 0; i < 4; i++) {
      const ry = fy + 7 + i * 6;
      SP.rect(ctx, fx + 2, ry, fw - 4, 2, '#c9d2dc');
      SP.rect(ctx, fx - 4, ry - 1, 4, 4, '#e0645a'); SP.rect(ctx, fx + fw, ry - 1, 4, 4, '#3f7cac');
      for (let j = 0; j < 3; j++) SP.rect(ctx, fx + 12 + j * Math.round(fw / 4), ry + 2, 3, 3, i % 2 ? '#f2c14e' : '#e6e9f2');
    }
    SP.rect(ctx, fx + fw / 2 - 2, fy + 16, 5, 5, '#fff7e6');
    // console/TV on the wall; the beanbag itself is drawn at its seat spot
    SP.rect(ctx, r.x + r.w - 50, r.y + 40, 26, 16, '#10162a'); SP.rect(ctx, r.x + r.w - 47, r.y + 43, 20, 10, '#25304a');
    SP.rect(ctx, r.x + r.w - 43, r.y + 46, 12, 2, '#5fe3ff'); SP.rect(ctx, r.x + r.w - 43, r.y + 50, 7, 2, '#f2c14e');
    SP.rect(ctx, r.x + r.w - 38, r.y + 56, 4, 5, '#3a4250');
    // neon poster + trophy shelf
    SP.rect(ctx, r.x + r.w - 34, r.y + 28, 22, 22, SP.OUTLINE); SP.rect(ctx, r.x + r.w - 31, r.y + 31, 16, 16, '#2b1f4a');
    SP.rect(ctx, r.x + r.w - 27, r.y + 35, 8, 2, '#ff6ec7'); SP.rect(ctx, r.x + r.w - 29, r.y + 40, 4, 2, '#5fe3ff'); SP.rect(ctx, r.x + r.w - 23, r.y + 40, 4, 2, '#f2c14e');
    SP.rect(ctx, r.x + 8, r.y + r.h - 24, 26, 4, th.frameWood); SP.rect(ctx, r.x + 15, r.y + r.h - 32, 10, 8, th.gold); SP.rect(ctx, r.x + 13, r.y + r.h - 34, 14, 3, th.goldDark);
    // arcade scanlines + joystick, foosball highlights, neon halo and trophy shine
    for (let i = 0; i < 5; i++) SP.rect(ctx, ax + 6, r.y + 46 + i * 4, 28, 1, 'rgba(0,0,0,0.22)');
    SP.rect(ctx, ax + 12, r.y + 74, 4, 4, '#e0645a'); SP.rect(ctx, ax + 11, r.y + 72, 6, 2, '#ffe9a8');
    SP.rect(ctx, fx + 2, fy + 2, fw - 4, 2, SP.rgba('#ffffff', 0.18));
    SP.rect(ctx, fx + fw / 2 - 4, fy + fh - 8, 8, 3, '#e6e9f2'); SP.rect(ctx, fx + fw / 2 - 1, fy + fh - 7, 2, 1, '#9aa5b4');
    const glow = 0.35 + 0.25 * Math.sin((t || 0) / 260);
    SP.rect(ctx, r.x + r.w - 35, r.y + 27, 24, 24, SP.rgba('#ff6ec7', glow * 0.45));
    SP.rect(ctx, r.x + r.w - 31, r.y + 31, 16, 16, '#2b1f4a');
    SP.rect(ctx, r.x + r.w - 27, r.y + 35, 8, 2, '#ff6ec7'); SP.rect(ctx, r.x + r.w - 29, r.y + 40, 4, 2, '#5fe3ff'); SP.rect(ctx, r.x + r.w - 23, r.y + 40, 4, 2, '#f2c14e');
    SP.rect(ctx, r.x + 15, r.y + r.h - 32, 3, 2, '#fff3c4'); SP.rect(ctx, r.x + 18, r.y + r.h - 26, 2, 6, SP.rgba('#ffe9a8', 0.45));
    sign(ctx, r, th, ZONE_LABELS.games, 6);
  }

  function drawMeeting(ctx, r, th, t) {
    base(ctx, r, th, SP.mix(th.rug, th.wall, 0.32));
    SP.rect(ctx, r.x + 10, r.y + 26, r.w - 20, r.h - 32, SP.rgba(th.rugLight, 0.18));
    // whiteboard
    const bx = r.x + Math.round(r.w * 0.2); const bw = Math.round(r.w * 0.6);
    SP.rect(ctx, bx - 2, r.y + 24, bw + 4, 28, th.frameWood);
    SP.rect(ctx, bx, r.y + 26, bw, 24, '#f7fafc');
    SP.rect(ctx, bx + 4, r.y + 30, Math.round(bw * 0.45), 2, '#3f6272');
    SP.rect(ctx, bx + 4, r.y + 34, Math.round(bw * 0.65), 2, '#e07a5f');
    SP.rect(ctx, bx + 4, r.y + 38, Math.round(bw * 0.4), 2, '#2f9e8f');
    SP.rect(ctx, bx + bw - 16, r.y + 30, 9, 9, '#f2c14e');
    // table + chairs
    const ty = r.y + Math.round(r.h * 0.62);
    const tx = r.x + Math.round(r.w * 0.18); const tw = Math.round(r.w * 0.64);
    SP.rect(ctx, tx, ty, tw, 21, SP.OUTLINE);
    SP.rect(ctx, tx + 1, ty + 1, tw - 2, 9, th.deskTop); SP.rect(ctx, tx + 1, ty + 10, tw - 2, 10, th.deskFront);
    SP.rect(ctx, tx + 8, ty + 21, 6, 17, th.deskDark); SP.rect(ctx, tx + tw - 14, ty + 21, 6, 17, th.deskDark);
    SP.rect(ctx, tx + 10, ty + 3, 12, 5, '#fffaf0'); SP.rect(ctx, tx + tw - 24, ty + 3, 12, 5, '#fffaf0');
    // laptop + glasses on the table, sticky notes on the whiteboard, plant
    SP.rect(ctx, tx + tw / 2 - 10, ty - 5, 20, 8, SP.OUTLINE); SP.rect(ctx, tx + tw / 2 - 8, ty - 4, 16, 4, '#3b4a60'); SP.rect(ctx, tx + tw / 2 - 8, ty - 10, 16, 6, SP.OUTLINE); SP.rect(ctx, tx + tw / 2 - 6, ty - 9, 12, 4, '#5fe3ff');
    SP.rect(ctx, bx + bw - 34, r.y + 27, 8, 7, '#ffe06a'); SP.rect(ctx, bx + bw - 22, r.y + 31, 8, 7, '#ff9e7a'); SP.rect(ctx, bx + 8, r.y + 30, 7, 7, '#8fe3f2');
    SP.rect(ctx, tx + 6, ty + 7, 6, 4, '#c9d2dc'); SP.rect(ctx, tx + 8, ty + 7, 2, 4, '#5b6b80');
    SP.drawPlant(ctx, r.x + r.w - 14, r.y + r.h - 10, th, { size: 0.52, flowers: false, seed: 6, t });
    SP.drawMug(ctx, tx + tw / 2 - 12, ty - 1, '#e8e1d1', t); SP.drawMug(ctx, tx + tw / 2 + 8, ty - 1, '#3f7cac', t);
    // chair backs top side
    for (const cx of [r.x + r.w * 0.37, r.x + r.w * 0.63]) {
      SP.rect(ctx, Math.round(cx - 13), ty - 20, 26, 16, SP.OUTLINE);
      SP.rect(ctx, Math.round(cx - 12), ty - 19, 24, 14, '#4a3d36');
      SP.rect(ctx, Math.round(cx - 10), ty - 17, 20, 4, th.sofaDark);
      SP.rect(ctx, Math.round(cx - 10), ty - 17, 20, 1, SP.shade(th.sofa, 0.25));
    }
    // table grain, whiteboard marker tray, sticky pins and laptop glow
    grain(ctx, tx + 4, ty + 3, tw - 8, SP.rgba(th.frameWood, 0.32), 3);
    SP.rect(ctx, bx, r.y + 52, bw, 2, th.metalDark || '#5f6c7d');
    SP.rect(ctx, bx + 4, r.y + 52, bw * 0.58, 1, SP.shade(th.metal || '#9aa5b4', 0.25));
    SP.rect(ctx, bx + bw - 33, r.y + 26, 2, 2, '#e0645a'); SP.rect(ctx, bx + bw - 21, r.y + 30, 2, 2, '#e0645a');
    SP.rect(ctx, tx + tw / 2 - 10, ty - 8, 20, 3, SP.rgba(th.skyMid, 0.35));
    SP.ditherRect(ctx, tx + 4, ty + 22, tw - 8, 10, 'rgba(0,0,0,0.10)', 0.25);
    // v12: pennant banner on the free top-right wall
    SP.drawPennantBanner(ctx, r.x + r.w - 52, r.y + 6, th);
    sign(ctx, r, th, ZONE_LABELS.meeting, 7);
  }

  function drawLibraryZone(ctx, r, lib, th, t) {
    base(ctx, r, th, SP.mix(th.floor, th.rugDark, 0.22));
    SP.rect(ctx, r.x + 8, r.y + 24, r.w - 16, r.h - 32, SP.rgba(th.rugLight, 0.18));
    SP.drawBookshelf(ctx, lib.shelf.x, lib.shelf.y, lib.shelf.w, lib.shelf.h, th, { rows: lib.shelf.h >= 90 ? 4 : 3, seed: 31, lamp: false });
    SP.rect(ctx, r.x + 12, r.y + r.h - 12, r.w - 24, 8, SP.rgba(th.rugDark, 0.65));
    SP.drawPlant(ctx, r.x + 22, r.y + r.h - 12, th, { size: 0.55, flowers: false, seed: 9, t });
    // planet poster, globe and rolling ladder
    SP.rect(ctx, r.x + r.w - 52, r.y + 24, 38, 26, SP.OUTLINE); SP.rect(ctx, r.x + r.w - 50, r.y + 26, 34, 22, '#1f2a44');
    SP.rect(ctx, r.x + r.w - 36, r.y + 32, 10, 10, '#e07a5f'); SP.rect(ctx, r.x + r.w - 32, r.y + 30, 20, 3, '#f2c14e'); SP.rect(ctx, r.x + r.w - 21, r.y + 40, 4, 3, '#63b3ed');
    SP.drawGlobe(ctx, r.x + r.w - 18, r.y + r.h - 24, th, t);
    SP.rect(ctx, r.x + r.w - 16, r.y + 56, 3, 80, th.frameWood); SP.rect(ctx, r.x + r.w - 17, r.y + 56, 1, 80, SP.shade(th.frameWood, 0.28)); SP.rect(ctx, r.x + r.w - 21, r.y + 62, 10, 3, th.frameWoodLight || th.frameWood); SP.rect(ctx, r.x + r.w - 21, r.y + 78, 10, 3, th.frameWoodLight || th.frameWood); SP.rect(ctx, r.x + r.w - 21, r.y + 94, 10, 3, th.frameWoodLight || th.frameWood);
    SP.rect(ctx, r.x + r.w - 18, r.y + 94, 14, 2, SP.shade(th.frameWood, -0.2));
    for (const s of lib.read) {
      SP.drawFloorMat(ctx, s.x, s.y, SP.mix(th.rugLight, '#f2c14e', 0.25), 42);
      SP.ditherRect(ctx, s.x - 20, s.y - 12, 40, 10, 'rgba(0,0,0,0.10)', 0.28);
      SP.drawChair(ctx, s.x, s.y, th, { color: '#7c4b5f' });
      // small reading ledge with lamp + warm light pool
      SP.rect(ctx, s.x + 18, s.y - 18, 22, 4, th.deskDark);
      SP.rect(ctx, s.x + 20, s.y - 22, 6, 5, th.goldDark);
      SP.rect(ctx, s.x + 20, s.y - 22, 6, 2, th.gold);
      SP.rect(ctx, s.x + 21, s.y - 21, 3, 1, '#fff3c4');
      SP.ditherRect(ctx, s.x + 10, s.y - 16, 34, 18, SP.rgba(th.lamp || '#ffe6a8', 0.20), 0.3);
    }
    SP.ditherRect(ctx, r.x + r.w - 44, r.y + 26, 32, 20, 'rgba(0,0,0,0.16)', 0.2);
  }

  function drawArchive(ctx, r, th, t) {
    base(ctx, r, th, SP.mix(th.floor, th.wall, 0.28));
    tileLines(ctx, r, SP.rgba(th.floorLine, 0.25), 26);
    const n = Math.max(3, Math.floor((r.w - 20) / 42));
    const cw = Math.min(35, Math.floor((r.w - 20) / n) - 4);
    const ch = Math.min(46, r.h - 44);
    for (let i = 0; i < n; i++) {
      const cx = r.x + 10 + i * (cw + 4);
      SP.rect(ctx, cx, r.y + 28, cw, ch, SP.OUTLINE);
      SP.rect(ctx, cx + 1, r.y + 29, cw - 2, ch - 2, th.metal || '#8a94a6');
      SP.rect(ctx, cx + 1, r.y + 29, cw - 2, 3, SP.shade(th.metal || '#8a94a6', 0.25));
      const rows = Math.floor(ch / 15);
      for (let d = 0; d < rows; d++) {
        const dy = r.y + 34 + d * 14;
        SP.rect(ctx, cx + 3, dy, cw - 6, 11, SP.shade(th.metal || '#8a94a6', -0.22));
        SP.rect(ctx, cx + 4, dy + 1, cw - 10, 2, '#fffaf0');
        SP.rect(ctx, cx + 4, dy + 1, cw - 10, 1, SP.shade(th.metal || '#8a94a6', 0.35));
        SP.rect(ctx, cx + 3, dy + 9, cw - 6, 2, SP.rgba('#000000', 0.18));
        SP.rect(ctx, cx + Math.floor(cw / 2) - 3, dy + 4, 6, 2, th.gold);
        SP.rect(ctx, cx + Math.floor(cw / 2) - 2, dy + 4, 2, 1, '#fff3c4');
        // small index label on the drawer
        SP.rect(ctx, cx + 6, dy + 4, Math.max(6, cw - 18), 3, 'rgba(255,250,240,0.65)');
      }
      SP.rect(ctx, cx + 1, r.y + 29, 2, ch, SP.rgba('#ffffff', 0.28));
      SP.rect(ctx, cx + cw - 3, r.y + 29, 2, ch, SP.rgba('#000000', 0.25));
      SP.rect(ctx, cx + 4, r.y + 31, 3, 3, '#fff3c4');
    }
    // boxes + small desk with paper detail and tape highlight
    SP.rect(ctx, r.x + 8, r.y + r.h - 22, 22, 16, SP.OUTLINE); SP.rect(ctx, r.x + 9, r.y + r.h - 21, 20, 14, th.deskTop); SP.rect(ctx, r.x + 9, r.y + r.h - 21, 20, 3, SP.shade(th.deskTop, 0.25)); SP.rect(ctx, r.x + 9, r.y + r.h - 15, 20, 2, th.deskDark);
    SP.rect(ctx, r.x + 10, r.y + r.h - 19, 8, 4, '#fff7df'); SP.rect(ctx, r.x + 11, r.y + r.h - 18, 5, 1, '#7d5fd6');
    SP.rect(ctx, r.x + 20, r.y + r.h - 20, 3, 12, SP.rgba('#fff3c4', 0.45));
    SP.drawPlant(ctx, r.x + r.w - 14, r.y + r.h - 10, th, { size: 0.5, flowers: false, seed: 12, t });
    SP.rect(ctx, r.x + 8, r.y + 28, r.w - 16, 4, SP.rgba('#ffffff', 0.12));
    for (let i = 0; i < 3; i++) { SP.rect(ctx, r.x + 12 + i * 14, r.y + 8, 9, 5, ['#e0645a', '#f2c14e', '#63b3ed'][i]); SP.rect(ctx, r.x + 13 + i * 14, r.y + 9, 7, 1, '#fff7df'); SP.rect(ctx, r.x + 13 + i * 14, r.y + 12, 5, 1, SP.rgba('#000000', 0.2)); }
    SP.ditherRect(ctx, r.x + 10, r.y + 30, r.w - 20, 8, 'rgba(0,0,0,0.08)', 0.24);
    sign(ctx, r, th, ZONE_LABELS.archive, 7);
  }

  function drawBathroom(ctx, r, th, t) {
    base(ctx, r, th, SP.mix('#dfeef2', th.wall, 0.22), th.frameWood);
    tileLines(ctx, r, SP.rgba('#7fa9b8', 0.35), 18);
    // mirror + sink (glass reflections + chrome highlight)
    const sx = r.x + Math.round(r.w * 0.5);
    SP.rect(ctx, sx - 18, r.y + 28, 36, 22, th.frameWood);
    SP.rect(ctx, sx - 16, r.y + 30, 32, 18, '#bfe7fb');
    SP.rect(ctx, sx - 12, r.y + 32, 8, 2, '#ffffff');
    SP.rect(ctx, sx - 8, r.y + 34, 4, 2, SP.rgba('#ffffff', 0.65));
    SP.rect(ctx, sx + 6, r.y + 40, 6, 1, SP.rgba('#ffffff', 0.55));
    SP.rect(ctx, sx + 9, r.y + 36, 3, 4, SP.rgba('#ffffff', 0.3));
    SP.rect(ctx, sx - 14, r.y + 54, 28, 14, SP.OUTLINE);
    SP.rect(ctx, sx - 13, r.y + 55, 26, 12, '#eef4f6');
    SP.rect(ctx, sx - 13, r.y + 55, 26, 2, '#ffffff');
    SP.rect(ctx, sx - 8, r.y + 55, 16, 5, '#bfe0ea');
    SP.rect(ctx, sx - 8, r.y + 64, 16, 2, SP.rgba('#7fa9b8', 0.45));
    SP.rect(ctx, sx - 2, r.y + 50, 4, 6, th.metalDark); SP.rect(ctx, sx - 5, r.y + 49, 10, 2, th.metalDark);
    SP.rect(ctx, sx - 4, r.y + 49, 5, 1, SP.shade(th.metal || '#9aa5b4', 0.35));
    // tile grout highlights
    for (let yy = r.y + 34; yy < r.y + r.h - 6; yy += 18) SP.rect(ctx, r.x + 3, yy, r.w - 6, 1, SP.rgba('#ffffff', 0.14));
    // toilet
    const tx = r.x + r.w - 38;
    SP.rect(ctx, tx, r.y + 62, 20, 30, SP.OUTLINE);
    SP.rect(ctx, tx + 1, r.y + 63, 18, 10, '#eef4f6'); SP.rect(ctx, tx + 1, r.y + 74, 18, 17, '#f7fbfc');
    SP.rect(ctx, tx + 4, r.y + 78, 12, 8, '#c9dde5');
    SP.rect(ctx, tx + 1, r.y + 63, 18, 2, '#ffffff');
    SP.rect(ctx, tx + 4, r.y + 82, 12, 2, SP.rgba('#ffffff', 0.45));
    SP.rect(ctx, tx + 16, r.y + 66, 2, 3, th.metal || '#9aa5b4');
    // door + mat
    SP.rect(ctx, r.x + 8, r.y + 40, 24, r.h - 50, th.frameWood);
    SP.rect(ctx, r.x + 10, r.y + 42, 20, r.h - 54, th.frameWoodLight);
    SP.rect(ctx, r.x + 11, r.y + 43, 2, r.h - 58, SP.shade(th.frameWoodLight, 0.25));
    SP.rect(ctx, r.x + 26, r.y + 42 + Math.floor((r.h - 50) / 2), 3, 3, th.gold);
    // towel, soap shelf and floor mat
    SP.rect(ctx, r.x + 10, r.y + 30, 20, 4, th.metalDark || '#5f6c7d');
    SP.rect(ctx, r.x + 12, r.y + 33, 16, 12, '#fff7e6'); SP.rect(ctx, r.x + 12, r.y + 39, 16, 2, '#e07a5f');
    SP.rect(ctx, r.x + 12, r.y + 34, 16, 2, SP.rgba('#ffffff', 0.45));
    SP.rect(ctx, r.x + r.w - 46, r.y + 30, 16, 4, th.frameWood); SP.rect(ctx, r.x + r.w - 42, r.y + 25, 8, 6, '#bfe7fb'); SP.rect(ctx, r.x + r.w - 44, r.y + 34, 4, 4, '#f2c14e');
    SP.rect(ctx, r.x + r.w - 41, r.y + 26, 3, 2, SP.rgba('#ffffff', 0.6));
    SP.drawFloorMat(ctx, r.x + r.w - 36, r.y + r.h - 18, SP.mix(th.sofa, th.wall, 0.25), 26);
    SP.ditherRect(ctx, r.x + 10, r.y + r.h - 26, 70, 16, SP.rgba('#bfe7fb', 0.16), 0.25);
    // v12: wall-mounted fire extinguisher between door and sink
    SP.drawExtinguisher(ctx, Math.round(r.x + r.w * 0.32), r.y + 40, th);
    sign(ctx, r, th, ZONE_LABELS.bathroom, 5);
  }

  function drawReception(ctx, r, th, t) {
    base(ctx, r, th, SP.mix(th.floor, th.wall, 0.32));
    tileLines(ctx, r, SP.rgba(th.floorLine, 0.22), 28);
    // entrance mat/door
    SP.rect(ctx, r.x + r.w - 38, r.y + 26, 26, r.h - 34, th.frameWood);
    SP.rect(ctx, r.x + r.w - 36, r.y + 28, 22, r.h - 46, th.frameWoodLight);
    SP.rect(ctx, r.x + r.w - 38, r.y + r.h - 16, 30, 10, '#7a4e2e');
    // bench with cushion piping/buttons and floor shadow
    const bx = r.x + 10; const by = r.y + 48;
    SP.rect(ctx, bx + 2, by + 13, 42, 4, SP.rgba('#000000', 0.12));
    SP.rect(ctx, bx, by, 42, 12, SP.OUTLINE); SP.rect(ctx, bx + 1, by + 1, 40, 10, th.sofa); SP.rect(ctx, bx + 1, by + 1, 40, 3, th.sofaLight);
    SP.rect(ctx, bx + 1, by + 4, 40, 1, SP.shade(th.sofaLight, 0.24));
    SP.rect(ctx, bx + 10, by + 5, 3, 3, SP.shade(th.sofaDark, -0.1)); SP.rect(ctx, bx + 28, by + 5, 3, 3, SP.shade(th.sofaDark, -0.1));
    SP.rect(ctx, bx + 4, by + 13, 4, 12, th.sofaDark); SP.rect(ctx, bx + 34, by + 13, 4, 12, th.sofaDark);
    // phone booth (glass reflection + frame highlight)
    const px = r.x + r.w - 44; const py = r.y + 30;
    SP.rect(ctx, px, py, 34, 50, SP.OUTLINE);
    SP.rect(ctx, px + 1, py + 1, 32, 48, '#2f5f72');
    SP.rect(ctx, px + 1, py + 1, 32, 2, SP.shade('#2f5f72', 0.28));
    SP.rect(ctx, px + 4, py + 4, 26, 26, '#8fd3e6');
    SP.rect(ctx, px + 6, py + 6, 8, 3, '#ffffff');
    SP.rect(ctx, px + 9, py + 12, 4, 2, SP.rgba('#ffffff', 0.45));
    SP.rect(ctx, px + 22, py + 8, 2, 18, SP.rgba('#ffffff', 0.35));
    SP.drawPhone(ctx, px + 17, py + 36, t, { ringing: false });
    SP.rect(ctx, px + 14, py + 30, 14, 3, SP.rgba('#000000', 0.22));
    // visitor desk/door glint + wall clock/time plaque shadow
    SP.drawPlant(ctx, r.x + r.w - 24, r.y + r.h - 12, th, { size: 0.52, flowers: true, seed: 3, t });
    // reception bell, framed picture and visitor log
    SP.rect(ctx, bx + 28, by - 2, 8, 4, th.gold); SP.rect(ctx, bx + 30, by - 5, 4, 3, '#fff3c4'); SP.rect(ctx, bx + 31, by - 5, 2, 1, '#ffffff');
    SP.rect(ctx, r.x + 14, r.y + 24, 26, 20, th.frameWood); SP.rect(ctx, r.x + 16, r.y + 26, 22, 16, '#e9f2ff');
    SP.rect(ctx, r.x + 20, r.y + 31, 12, 3, '#63b3ed'); SP.rect(ctx, r.x + 20, r.y + 36, 7, 2, '#e07a5f');
    SP.rect(ctx, r.x + 18, r.y + 27, 5, 2, SP.rgba('#ffffff', 0.7));
    SP.rect(ctx, r.x + r.w - 88, r.y + 62, 22, 16, SP.OUTLINE); SP.rect(ctx, r.x + r.w - 86, r.y + 64, 18, 12, '#fffaf0');
    for (let i = 0; i < 3; i++) SP.rect(ctx, r.x + r.w - 83, r.y + 67 + i * 3, 11 - i * 2, 1, '#6b5b4a');
    SP.rect(ctx, r.x + r.w - 85, r.y + 64, 16, 1, SP.rgba('#000000', 0.18));
    const doorX = r.x + r.w - 38;
    SP.rect(ctx, doorX, r.y + 26, 26, r.h - 34, th.frameWood);
    SP.rect(ctx, doorX + 2, r.y + 28, 22, r.h - 46, th.frameWoodLight);
    SP.rect(ctx, doorX + 3, r.y + 29, 2, r.h - 48, SP.shade(th.frameWoodLight, 0.25));
    SP.rect(ctx, doorX + 20, r.y + 26 + Math.floor((r.h - 34) / 2), 3, 4, th.gold);
    SP.rect(ctx, doorX, r.y + r.h - 16, 30, 10, '#7a4e2e');
    SP.rect(ctx, doorX + 2, r.y + r.h - 14, 26, 2, SP.rgba('#ffffff', 0.18));
    // v12: coat rack between the bench and the visitor log
    SP.drawCoatRack(ctx, r.x + r.w - 108, r.y + r.h - 8, th, { coat: SP.mix(th.sofa, '#39506a', 0.4), scarf: th.gold });
    sign(ctx, r, th, ZONE_LABELS.reception, 9);
  }

  function drawZones(ctx, model, zoneData, th, themeKey, t) {
    // first pass: floors/furniture
    for (const [key, r] of Object.entries(model.zones)) {
      if (key === 'lounge') drawLounge(ctx, r, th, t);
      else if (key === 'kitchen') drawKitchen(ctx, r, th, t);
      else if (key === 'games') drawGames(ctx, r, th, t);
      else if (key === 'meeting') drawMeeting(ctx, r, th, t);
      else if (key === 'library') drawLibraryZone(ctx, r, zoneData.lib, th, t);
      else if (key === 'archive') drawArchive(ctx, r, th, t);
      else if (key === 'bathroom') drawBathroom(ctx, r, th, t);
      else if (key === 'reception') drawReception(ctx, r, th, t);
    }
    // second pass: visible seats/mats under idle spots so it reads where people stand or sit
    for (const s of zoneData.spots) {
      if (s.seat === 'chair') SP.drawChair(ctx, s.x, s.y, th, { color: th.sofa });
      else if (s.seat === 'stool') SP.drawStool(ctx, s.x, s.y, th, { color: th.sofaDark });
      else if (s.seat === 'beanbag') SP.drawBeanbag(ctx, s.x, s.y, '#6a5aa8');
      else if (s.seat === 'armchair') SP.drawArmchair(ctx, s.x, s.y, th);
      else if (s.seat === 'mat') SP.drawFloorMat(ctx, s.x, s.y, SP.mix(th.rugDark, th.floor, 0.35), 34);
    }
    // exit mat + arrow at the right-side door where interns leave the office
    if (model.exit) {
      const ex = model.exit.x - 46; const ey = model.exit.y + 10;
      SP.drawFloorMat(ctx, ex, ey, th.rugDark, 44);
      SP.rect(ctx, ex - 6, ey - 4, 16, 3, SP.rgba(th.gold, 0.8));
      SP.rect(ctx, ex + 6, ey - 7, 3, 9, SP.rgba(th.gold, 0.8));
      SP.rect(ctx, ex + 8, ey - 6, 3, 3, SP.rgba(th.gold, 0.8));
      SP.rect(ctx, ex + 8, ey - 1, 3, 3, SP.rgba(th.gold, 0.8));
    }
    // v12: office pet corner (bed, bowl, ball) + pet base, cached in static layer
    const pet = zoneData.pet;
    if (pet) {
      SP.drawPetCorner(ctx, pet.x, pet.y, th, { bed: pet.bed, ball: pet.ball });
      SP.drawPet(ctx, pet.x, pet.y - 2, Object.assign({ t: 0, reducedMotion: true }, pet));
    }
  }

  global.OfficeModels = { MODELS, PALETTES, ZONE_LABELS, getModel, mergeTheme, buildZoneData, drawZones };
})(typeof window !== 'undefined' ? window : globalThis);

/* First-person pixel-art close-up view for a selected agent, boss or the Jefe. */
(function (global) {
  'use strict';
  const SP = global.PixelSprites;
  const PF = global.PixelFont;
  const OM = global.OfficeModels;
  const CW = 640; const CH = 360;

  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  /** v15: big close-up portrait for the rare/extravagant special archetypes. */
  function drawSpecialBigFace(ctx, cx, cy, a, o, special) {
    const olive = SP.OUTLINE;
    const skin = a.skin || '#eab88f'; const skinHi = SP.shade(skin, 0.18); const skinSh = SP.shade(skin, -0.2); const skinDeep = SP.shade(skin, -0.34);
    const female = Boolean(a.female);
    const eyeCol = a.eyeColor || '#2b1d14';
    const look = o.look || 0;
    const mouth = o.mood || 'calm';
    const drawEye = (ex, ey, ew, eh) => {
      if (o.blink) { rect(ctx, ex, ey + Math.floor(eh * 0.35), ew, 4, '#3a241d'); return; }
      rect(ctx, ex, ey, ew, eh, '#fffdf5');
      rect(ctx, ex + Math.floor(ew * 0.25) + look, ey + 4, Math.floor(ew * 0.5), eh - 6, SP.shade(eyeCol, 0.2));
      rect(ctx, ex + Math.floor(ew * 0.32) + look, ey + 6, Math.floor(ew * 0.34), eh - 10, eyeCol);
      rect(ctx, ex + Math.floor(ew * 0.36) + look, ey + 8, 5, 5, '#ffffff');
      rect(ctx, ex + Math.floor(ew * 0.25), ey, ew, 4, SP.shade(skin, -0.16));
      rect(ctx, ex, ey + eh - 3, ew, 3, SP.shade(skin, -0.1));
    };
    const drawLips = (lx, ly, w, h) => {
      if (female) {
        rect(ctx, lx - w / 2, ly, w, h + 4, '#b84556');
        rect(ctx, lx - w / 2 + 3, ly, w - 6, 3, '#d97886');
        rect(ctx, lx - w / 2 + 5, ly + Math.ceil(h / 2), w - 10, 4, '#c45a68');
        rect(ctx, lx - w / 2 - 5, ly - 2, 6, 6, '#b84556'); rect(ctx, lx + w / 2 - 1, ly - 2, 6, 6, '#b84556');
      } else {
        rect(ctx, lx - w / 2, ly + 2, w, Math.max(4, h), '#6b3a30');
        rect(ctx, lx - w / 2 + 4, ly + 3, w - 8, 2, '#8b5a4c');
        rect(ctx, lx - w / 2, ly - 2, w, 2, SP.shade(skin, -0.24));
      }
    };
    if (special === 'luchador') {
      const mask = '#1b8a94'; const maskHi = '#45c4c6'; const maskSh = '#0f5c6a'; const gold = '#f2c14e'; const goldD = '#b9842c';
      // cape behind shoulders
      rect(ctx, cx - 86, cy + 48, 172, 90, olive); rect(ctx, cx - 80, cy + 52, 160, 84, '#b83a4a');
      rect(ctx, cx - 80, cy + 52, 18, 82, '#e0606a'); rect(ctx, cx + 62, cy + 52, 18, 82, '#7e2534');
      rect(ctx, cx - 60, cy + 128, 26, 10, '#b83a4a'); rect(ctx, cx + 34, cy + 128, 26, 10, '#b83a4a');
      // shoulders/singlet
      rect(ctx, cx - 72, cy + 66, 144, 70, olive); rect(ctx, cx - 69, cy + 68, 138, 66, '#243a52');
      rect(ctx, cx - 69, cy + 68, 18, 66, '#385a7a'); rect(ctx, cx + 53, cy + 68, 16, 66, '#172a3e');
      rect(ctx, cx - 52, cy + 66, 34, 68, olive); rect(ctx, cx + 22, cy + 66, 34, 68, olive);
      rect(ctx, cx - 48, cy + 68, 28, 64, skin); rect(ctx, cx + 24, cy + 68, 28, 64, skin);
      rect(ctx, cx - 48, cy + 68, 8, 60, skinHi); rect(ctx, cx + 46, cy + 68, 6, 60, skinSh);
      rect(ctx, cx - 24, cy + 68, 48, 64, olive); rect(ctx, cx - 21, cy + 70, 42, 60, '#1f6f8f');
      rect(ctx, cx - 21, cy + 70, 8, 60, maskHi); rect(ctx, cx + 14, cy + 70, 7, 60, maskSh);
      rect(ctx, cx - 24, cy + 100, 48, 16, gold); rect(ctx, cx - 24, cy + 100, 48, 4, '#fff0a8');
      rect(ctx, cx - 14, cy + 98, 28, 20, olive); rect(ctx, cx - 10, cy + 102, 20, 12, '#fff0a8');
      // mask bands
      const bands = [[-58, 64, 58], [6, 26, 56], [32, 14, 52], [46, 8, 44], [54, 4, 34]];
      for (const [by, bh, half] of bands) rect(ctx, cx - half - 3, cy + by - 3, (half + 3) * 2, bh + 6, olive);
      for (const [by, bh, half] of bands) rect(ctx, cx - half, cy + by, half * 2, bh, mask);
      rect(ctx, cx - 46, cy - 54, 72, 12, maskHi); rect(ctx, cx + 34, cy - 42, 20, 70, maskSh); rect(ctx, cx - 52, cy - 40, 8, 60, maskSh);
      // mask design: gold diamond + stitch lines
      rect(ctx, cx - 8, cy - 52, 16, 10, gold); rect(ctx, cx - 16, cy - 44, 32, 10, gold); rect(ctx, cx - 8, cy - 36, 16, 8, gold);
      rect(ctx, cx - 2, cy - 50, 4, 18, '#fff0a8');
      rect(ctx, cx - 54, cy - 10, 108, 3, maskSh); rect(ctx, cx - 50, cy + 20, 100, 3, maskSh);
      rect(ctx, cx - 58, cy - 22, 8, 40, gold); rect(ctx, cx + 50, cy - 22, 8, 40, goldD);
      for (const sx of [-56, -52, 50, 54]) for (const sy of [12, 26, 40]) rect(ctx, cx + sx, cy + sy, 3, 4, '#fff0a8');
      // eye openings + eyes
      for (const side of [-1, 1]) {
        const ex = side < 0 ? cx - 44 : cx + 8;
        rect(ctx, ex, cy - 24, 36, 34, olive); rect(ctx, ex + 3, cy - 21, 30, 28, skin);
        rect(ctx, ex + 5, cy - 18, 26, 22, '#fffdf5');
        if (!o.blink) {
          rect(ctx, ex + 12 + look, cy - 15, 12, 16, SP.shade(eyeCol, 0.2)); rect(ctx, ex + 14 + look, cy - 13, 8, 12, eyeCol);
          rect(ctx, ex + 15 + look, cy - 11, 4, 4, '#ffffff');
        } else rect(ctx, ex + 5, cy - 9, 26, 4, '#3a241d');
        if (female) { rect(ctx, ex, cy - 26, 12, 4, '#2b1d14'); rect(ctx, ex + 26, cy - 26, 12, 4, '#2b1d14'); }
      }
      // mouth opening
      rect(ctx, cx - 28, cy + 26, 56, 20, olive); rect(ctx, cx - 24, cy + 28, 48, 16, skin);
      if (female) {
        rect(ctx, cx - 20, cy + 31, 40, 11, '#b84556'); rect(ctx, cx - 16, cy + 33, 32, 5, '#c45a68'); rect(ctx, cx - 14, cy + 32, 28, 3, '#d97886'); rect(ctx, cx - 8, cy + 39, 16, 2, '#ef9aa4');
      } else {
        rect(ctx, cx - 20, cy + 32, 40, 6, '#6b3a30'); rect(ctx, cx - 14, cy + 33, 28, 2, '#8b5a4c');
      }
      rect(ctx, cx - 8, cy + 48, 16, 5, skinHi);
      // tiny sparkles on gold trim
      rect(ctx, cx - 60, cy + 78, 4, 4, '#fff0a8'); rect(ctx, cx + 56, cy + 94, 4, 4, '#fff0a8');
    } else if (special === 'mago') {
      const robe = '#4b3a8f'; const robeHi = '#7a63c7'; const robeSh = '#2f2560'; const gold = '#f2c14e'; const goldD = '#b9842c';
      const hat = '#3a2d78'; const hatHi = '#6552b8'; const beard = '#f4f0e6'; const beardSh = '#cfc8bd'; const beardHi = '#ffffff';
      // robe shoulders
      rect(ctx, cx - 72, cy + 66, 144, 70, olive); rect(ctx, cx - 69, cy + 68, 138, 66, robe);
      rect(ctx, cx - 69, cy + 68, 18, 66, robeHi); rect(ctx, cx + 53, cy + 68, 16, 66, robeSh);
      rect(ctx, cx - 30, cy + 66, 60, 70, olive); rect(ctx, cx - 27, cy + 68, 54, 68, robe);
      rect(ctx, cx - 27, cy + 68, 10, 68, robeHi);
      for (const [sx, sy] of [[-52, 86], [-38, 116], [44, 90], [54, 118], [34, 72], [-54, 126], [22, 128]]) {
        rect(ctx, cx + sx, cy + sy, 8, 3, '#ffe06a'); rect(ctx, cx + sx + 2, cy + sy - 2, 4, 7, '#ffe06a');
      }
      rect(ctx, cx - 30, cy + 128, 60, 4, gold); rect(ctx, cx - 26, cy + 132, 52, 2, goldD);
      // white side hair
      rect(ctx, cx - 66, cy - 40, 18, 86, olive); rect(ctx, cx + 48, cy - 40, 18, 86, olive);
      rect(ctx, cx - 62, cy - 38, 12, 82, beard); rect(ctx, cx + 50, cy - 38, 12, 82, beard);
      rect(ctx, cx - 62, cy - 36, 4, 50, beardHi); rect(ctx, cx + 58, cy - 30, 4, 52, beardSh);
      // face bands
      const bands = [[-58, 64, 56], [6, 26, 54], [32, 12, 48], [44, 8, 42], [52, 4, 32]];
      for (const [by, bh, half] of bands) rect(ctx, cx - half - 2, cy + by - 2, (half + 2) * 2, bh + 4, olive);
      for (const [by, bh, half] of bands) rect(ctx, cx - half, cy + by, half * 2, bh, skin);
      rect(ctx, cx - 42, cy - 54, 84, 8, skinHi); rect(ctx, cx - 22, cy + 38, 44, 8, skinSh); rect(ctx, cx - 44, cy + 6, 10, 24, skinSh);
      // brows (white, bushy wizard; finer if female)
      const bw = female ? 20 : 26; const bh = female ? 5 : 7;
      if (female) {
        rect(ctx, cx - 42, cy - 27, 6, bh, beard); rect(ctx, cx - 36, cy - 29, 13, bh, beard); rect(ctx, cx - 23, cy - 27, 5, bh, beard);
        rect(ctx, cx + 18, cy - 27, 5, bh, beard); rect(ctx, cx + 23, cy - 29, 13, bh, beard); rect(ctx, cx + 36, cy - 27, 6, bh, beard);
      } else {
        rect(ctx, cx - 44, cy - 29, bw, bh, beard); rect(ctx, cx + 18, cy - 29, bw, bh, beard);
        rect(ctx, cx - 46, cy - 26, 7, bh + 4, beard); rect(ctx, cx + 38, cy - 26, 7, bh + 4, beard);
      }
      // eyes
      drawEye(cx - 38, cy - 20, 26, 28); drawEye(cx + 12, cy - 20, 26, 28);
      if (female) {
        rect(ctx, cx - 42, cy - 22, 8, 4, '#2b1d14'); rect(ctx, cx + 34, cy - 22, 8, 4, '#2b1d14');
        rect(ctx, cx - 43, cy - 25, 4, 3, '#2b1d14'); rect(ctx, cx + 39, cy - 25, 4, 3, '#2b1d14');
      }
      // nose + cheeks
      rect(ctx, cx - 3, cy + 6, 12, 16, skinSh); rect(ctx, cx - 8, cy + 20, 18, 6, skinSh); rect(ctx, cx - 6, cy + 6, 4, 12, skinHi);
      rect(ctx, cx - 9, cy + 22, 6, 3, skinDeep); rect(ctx, cx + 2, cy + 22, 6, 3, skinDeep);
      rect(ctx, cx - 48, cy + 5, 14, 10, SP.rgba('#e26a6a', female ? 0.32 : 0.18)); rect(ctx, cx + 34, cy + 5, 14, 10, SP.rgba('#e26a6a', female ? 0.32 : 0.18));
      if ((a.seed || 0) % 4 === 0) { const fr = SP.shade(skin, -0.24); for (const [fx, fy] of [[-44, 9], [-34, 13], [32, 9], [40, 13], [-4, 11]]) rect(ctx, cx + fx, cy + fy, 5, 4, fr); }
      // mouth partially visible in beard
      rect(ctx, cx - 16, cy + 30, 32, 8, olive);
      if (female) { rect(ctx, cx - 13, cy + 31, 26, 8, '#b84556'); rect(ctx, cx - 10, cy + 33, 20, 4, '#c45a68'); rect(ctx, cx - 8, cy + 35, 16, 2, '#ef9aa4'); }
      else { rect(ctx, cx - 13, cy + 32, 26, 4, '#6b3a30'); rect(ctx, cx - 8, cy + 33, 16, 2, '#8b5a4c'); }
      // white beard (mustache + full beard layers)
      rect(ctx, cx - 62, cy + 2, 22, 60, olive); rect(ctx, cx + 40, cy + 2, 22, 60, olive);
      rect(ctx, cx - 59, cy + 4, 17, 56, beard); rect(ctx, cx + 42, cy + 4, 17, 56, beard);
      rect(ctx, cx - 59, cy + 4, 6, 40, beardHi); rect(ctx, cx + 54, cy + 10, 5, 46, beardSh);
      rect(ctx, cx - 50, cy + 14, 100, 60, olive); rect(ctx, cx - 46, cy + 16, 92, 56, beard);
      rect(ctx, cx - 36, cy + 68, 72, 30, olive); rect(ctx, cx - 32, cy + 70, 64, 26, beard);
      rect(ctx, cx - 20, cy + 92, 40, 24, olive); rect(ctx, cx - 16, cy + 94, 32, 20, beard);
      rect(ctx, cx - 14, cy + 110, 22, 8, beardSh);
      // moustache over mouth top
      rect(ctx, cx - 42, cy + 20, 84, 14, olive); rect(ctx, cx - 38, cy + 22, 76, 10, beard);
      rect(ctx, cx - 32, cy + 22, 26, 4, beardHi); rect(ctx, cx + 8, cy + 28, 24, 4, beardSh);
      // visible mouth opening inside the beard (rose lips for female wizard)
      rect(ctx, cx - 15, cy + 34, 30, 9, '#3a201b');
      if (female) { rect(ctx, cx - 12, cy + 35, 24, 8, '#b84556'); rect(ctx, cx - 10, cy + 37, 20, 4, '#c45a68'); rect(ctx, cx - 7, cy + 39, 14, 2, '#ef9aa4'); }
      else { rect(ctx, cx - 12, cy + 36, 24, 5, '#6b3a30'); rect(ctx, cx - 8, cy + 37, 16, 2, '#8b5a4c'); }
      for (const [fx, fy, fw, fh] of [[-28, 44, 4, 18], [-8, 52, 4, 22], [14, 46, 4, 22], [28, 40, 4, 20], [-38, 58, 4, 16], [20, 70, 4, 18]]) rect(ctx, cx + fx, cy + fy, fw, fh, beardSh);
      rect(ctx, cx - 58, cy + 22, 4, 30, beardHi); rect(ctx, cx - 44, cy + 34, 5, 26, beardHi);
      // pointed starry hat
      rect(ctx, cx - 88, cy - 62, 176, 16, olive); rect(ctx, cx - 84, cy - 58, 168, 9, hat); rect(ctx, cx - 80, cy - 58, 130, 3, hatHi);
      rect(ctx, cx - 56, cy - 92, 112, 38, olive); rect(ctx, cx - 52, cy - 88, 104, 32, hat); rect(ctx, cx - 52, cy - 88, 28, 22, hatHi);
      rect(ctx, cx - 36, cy - 108, 72, 24, olive); rect(ctx, cx - 32, cy - 104, 64, 18, hat); rect(ctx, cx - 32, cy - 104, 18, 12, hatHi);
      rect(ctx, cx - 10, cy - 116, 24, 16, olive); rect(ctx, cx - 6, cy - 112, 16, 10, hat);
      rect(ctx, cx + 8, cy - 120, 20, 12, olive); rect(ctx, cx + 10, cy - 116, 14, 6, hat);
      // hat band + stars
      rect(ctx, cx - 84, cy - 60, 168, 8, olive); rect(ctx, cx - 80, cy - 58, 160, 4, gold); rect(ctx, cx - 80, cy - 58, 80, 2, '#fff0a8');
      for (const [sx, sy, sw, sh] of [[-40, -86, 10, 4], [-37, -89, 4, 10], [-6, -78, 12, 4], [-2, -82, 4, 12], [26, -92, 10, 4], [29, -95, 4, 10], [6, -100, 8, 3], [8, -102, 3, 8], [-22, -68, 8, 3], [-20, -70, 3, 8], [42, -70, 8, 3], [44, -72, 3, 8]]) {
        rect(ctx, cx + sx, cy + sy, sw, sh, '#ffe06a');
      }
      rect(ctx, cx - 74, cy - 42, 8, 8, '#fff0a8'); rect(ctx, cx + 70, cy - 54, 8, 8, '#ffe06a'); rect(ctx, cx + 58, cy - 112, 8, 8, '#ffffff'); rect(ctx, cx - 80, cy - 100, 6, 6, '#ffe06a');
    } else if (special === 'astronauta') {
      const suit = '#e7edf4'; const suitHi = '#ffffff'; const suitSh = '#b3c1d4'; const visor = '#163a5c'; const visorHi = '#4f9ac4'; const orange = '#e06a4a'; const grey = '#7f8ea3';
      // suit shoulders + chest panel
      rect(ctx, cx - 72, cy + 66, 144, 70, olive); rect(ctx, cx - 69, cy + 68, 138, 66, suit);
      rect(ctx, cx - 69, cy + 68, 18, 66, suitHi); rect(ctx, cx + 53, cy + 68, 16, 66, suitSh);
      rect(ctx, cx - 69, cy + 82, 42, 8, orange); rect(ctx, cx + 28, cy + 82, 41, 8, orange);
      rect(ctx, cx - 69, cy + 82, 42, 3, '#ff9a7a'); rect(ctx, cx + 28, cy + 82, 41, 3, '#ff9a7a');
      rect(ctx, cx - 28, cy + 76, 56, 52, olive); rect(ctx, cx - 24, cy + 80, 48, 44, '#4b5a70');
      rect(ctx, cx - 20, cy + 84, 16, 10, '#67d17a'); rect(ctx, cx + 4, cy + 84, 16, 10, '#e0645a');
      rect(ctx, cx - 20, cy + 100, 16, 10, '#f2c14e'); rect(ctx, cx + 4, cy + 100, 16, 10, '#5fe3ff');
      rect(ctx, cx - 12, cy + 112, 24, 6, '#c5d0de');
      // helmet collar ring
      rect(ctx, cx - 52, cy + 54, 104, 20, olive); rect(ctx, cx - 48, cy + 57, 96, 14, grey);
      rect(ctx, cx - 48, cy + 57, 96, 5, '#c5d0de'); rect(ctx, cx - 12, cy + 57, 24, 14, orange); rect(ctx, cx - 6, cy + 60, 12, 8, '#ff9a7a');
      // bubble helmet (layered bands)
      const hb = [[-80, 16, 34], [-66, 20, 48], [-50, 20, 62], [-34, 20, 70], [-18, 20, 74], [-2, 20, 72], [14, 20, 64], [30, 20, 54], [44, 14, 40], [56, 6, 26]];
      for (const [by, bh, half] of hb) rect(ctx, cx - half - 5, cy + by - 4, (half + 5) * 2, bh + 8, olive);
      for (const [by, bh, half] of hb) rect(ctx, cx - half, cy + by, half * 2, bh, suit);
      rect(ctx, cx - 50, cy - 68, 28, 46, suitHi); rect(ctx, cx + 48, cy - 40, 18, 52, suitSh);
      // dark visor
      const vb = [[-58, 16, 38], [-44, 18, 48], [-28, 18, 54], [-12, 18, 58], [4, 18, 56], [20, 16, 50], [34, 10, 40]];
      for (const [by, bh, half] of vb) rect(ctx, cx - half - 3, cy + by - 3, (half + 3) * 2, bh + 6, '#0e2a42');
      for (const [by, bh, half] of vb) rect(ctx, cx - half, cy + by, half * 2, bh, visor);
      for (const [by, bh, half] of [[-38, 12, 36], [-24, 12, 40], [-10, 12, 44], [4, 10, 42], [16, 8, 34]]) rect(ctx, cx - half, cy + by, half * 2, bh, '#1d4a72');
      // visor glints + star reflection
      rect(ctx, cx - 44, cy - 32, 24, 10, visorHi); rect(ctx, cx - 48, cy - 20, 12, 14, visorHi);
      rect(ctx, cx - 40, cy - 42, 10, 6, '#9fe0ff'); rect(ctx, cx + 30, cy + 8, 14, 6, '#9fe0ff'); rect(ctx, cx + 38, cy - 2, 6, 12, '#9fe0ff');
      rect(ctx, cx - 8, cy - 8, 5, 5, '#ffe06a'); rect(ctx, cx + 14, cy - 26, 4, 4, '#ffffff'); rect(ctx, cx - 20, cy + 12, 4, 4, '#ffffff');
      // suit highlights + antenna
      rect(ctx, cx - 66, cy + 92, 6, 34, suitHi); rect(ctx, cx + 58, cy + 94, 5, 30, suitSh);
      rect(ctx, cx + 68, cy - 86, 8, 40, grey); rect(ctx, cx + 68, cy - 92, 22, 10, olive); rect(ctx, cx + 70, cy - 90, 18, 6, '#e0645a');
      rect(ctx, cx + 72, cy - 88, 6, 2, '#ffb0a6');
    } else if (special === 'detective') {
      const coat = '#a07b54'; const coatHi = '#c49d70'; const coatSh = '#6f5338'; const hat = '#6b4d35'; const hatHi = '#8a6a4a';
      const shirt = '#f2e6d0'; const tie = '#8c3c45';
      // trench coat shoulders + lapels
      rect(ctx, cx - 72, cy + 66, 144, 70, olive); rect(ctx, cx - 69, cy + 68, 138, 66, coat);
      rect(ctx, cx - 69, cy + 68, 18, 66, coatHi); rect(ctx, cx + 53, cy + 68, 16, 66, coatSh);
      rect(ctx, cx - 34, cy + 66, 68, 70, olive); rect(ctx, cx - 30, cy + 68, 60, 68, shirt);
      rect(ctx, cx - 5, cy + 82, 10, 54, tie); rect(ctx, cx - 10, cy + 82, 20, 10, tie);
      rect(ctx, cx - 60, cy + 68, 28, 66, olive); rect(ctx, cx - 56, cy + 70, 22, 62, coatHi);
      rect(ctx, cx + 32, cy + 68, 28, 66, olive); rect(ctx, cx + 36, cy + 70, 22, 62, coatSh);
      rect(ctx, cx - 38, cy + 68, 16, 48, coat); rect(ctx, cx + 22, cy + 68, 16, 48, coatSh);
      rect(ctx, cx - 30, cy + 88, 6, 6, '#4a3a2c'); rect(ctx, cx + 24, cy + 88, 6, 6, '#4a3a2c');
      rect(ctx, cx - 30, cy + 108, 6, 6, '#4a3a2c'); rect(ctx, cx + 24, cy + 108, 6, 6, '#4a3a2c');
      rect(ctx, cx - 69, cy + 122, 138, 8, coatSh);
      // magnifying glass at right chest
      rect(ctx, cx + 46, cy + 72, 34, 34, olive); rect(ctx, cx + 50, cy + 76, 26, 26, '#cfe8f5');
      rect(ctx, cx + 56, cy + 82, 10, 8, '#ffffff'); rect(ctx, cx + 66, cy + 92, 8, 6, '#9fc2d8');
      rect(ctx, cx + 78, cy + 104, 8, 8, '#b9842c'); rect(ctx, cx + 84, cy + 112, 8, 22, olive); rect(ctx, cx + 86, cy + 114, 4, 18, '#6b4d35');
      // neck
      rect(ctx, cx - 20, cy + 42, 40, 28, olive); rect(ctx, cx - 17, cy + 44, 34, 24, skinSh); rect(ctx, cx - 17, cy + 44, 34, 7, skinDeep);
      // hair + face
      rect(ctx, cx - 62, cy - 48, 124, 46, olive); rect(ctx, cx - 58, cy - 44, 116, 40, '#5a3d2b');
      rect(ctx, cx - 62, cy - 22, 16, 44, olive); rect(ctx, cx - 58, cy - 20, 12, 40, '#5a3d2b'); rect(ctx, cx + 46, cy - 22, 16, 44, olive); rect(ctx, cx + 48, cy - 20, 12, 40, '#4a3324');
      const bands = [[-58, 64, 56], [6, 26, 54], [32, 12, 48], [44, 8, 42], [52, 4, 32]];
      for (const [by, bh, half] of bands) rect(ctx, cx - half - 2, cy + by - 2, (half + 2) * 2, bh + 4, olive);
      for (const [by, bh, half] of bands) rect(ctx, cx - half, cy + by, half * 2, bh, skin);
      rect(ctx, cx - 42, cy - 54, 84, 8, skinHi); rect(ctx, cx - 44, cy + 6, 10, 24, skinSh); rect(ctx, cx + 34, cy + 6, 10, 28, skinSh);
      // brows + eyes + nose + mouth
      const bw = female ? 20 : 26; const bh = female ? 4 : 6;
      if (female) { rect(ctx, cx - 42, cy - 28, 5, bh, '#3b2416'); rect(ctx, cx - 37, cy - 30, 14, bh, '#3b2416'); rect(ctx, cx - 23, cy - 28, 5, bh, '#3b2416'); rect(ctx, cx + 18, cy - 28, 5, bh, '#3b2416'); rect(ctx, cx + 23, cy - 30, 14, bh, '#3b2416'); rect(ctx, cx + 37, cy - 28, 5, bh, '#3b2416'); }
      else { rect(ctx, cx - 44, cy - 30, bw, bh, '#3b2416'); rect(ctx, cx + 18, cy - 30, bw, bh, '#3b2416'); }
      drawEye(cx - 38, cy - 20, 26, 28); drawEye(cx + 12, cy - 20, 26, 28);
      if (female) { rect(ctx, cx - 42, cy - 22, 8, 4, '#2b1d14'); rect(ctx, cx + 34, cy - 22, 8, 4, '#2b1d14'); rect(ctx, cx - 43, cy - 25, 4, 3, '#2b1d14'); rect(ctx, cx + 39, cy - 25, 4, 3, '#2b1d14'); }
      rect(ctx, cx - 3, cy + 6, 12, 16, skinSh); rect(ctx, cx - 8, cy + 20, 18, 6, skinSh); rect(ctx, cx - 6, cy + 6, 4, 12, skinHi);
      rect(ctx, cx - 9, cy + 22, 6, 3, skinDeep); rect(ctx, cx + 2, cy + 22, 6, 3, skinDeep);
      rect(ctx, cx - 48, cy + 5, 14, 10, SP.rgba('#e26a6a', female ? 0.32 : 0.16)); rect(ctx, cx + 34, cy + 5, 14, 10, SP.rgba('#e26a6a', female ? 0.32 : 0.16));
      if ((a.seed || 0) % 4 === 0) { const fr = SP.shade(skin, -0.24); for (const [fx, fy] of [[-44, 9], [-34, 13], [32, 9], [40, 13], [-4, 11]]) rect(ctx, cx + fx, cy + fy, 5, 4, fr); }
      if (female) { drawLips(cx, cy + 31, 36, 8); } else { drawLips(cx, cy + 30, 34, 6); rect(ctx, cx - 34, cy + 26, 8, 6, '#5a3d2b'); rect(ctx, cx + 26, cy + 26, 8, 6, '#5a3d2b'); rect(ctx, cx - 20, cy + 32, 14, 4, SP.rgba('#3b2416', 0.25)); rect(ctx, cx + 6, cy + 32, 14, 4, SP.rgba('#3b2416', 0.25)); }
      // fedora
      rect(ctx, cx - 88, cy - 64, 176, 18, olive); rect(ctx, cx - 84, cy - 60, 168, 10, hat); rect(ctx, cx - 80, cy - 60, 130, 3, hatHi);
      rect(ctx, cx - 54, cy - 98, 108, 38, olive); rect(ctx, cx - 50, cy - 94, 100, 32, hat); rect(ctx, cx - 50, cy - 94, 30, 24, hatHi);
      rect(ctx, cx + 28, cy - 86, 22, 24, SP.shade(hat, -0.28));
      rect(ctx, cx - 50, cy - 70, 100, 10, '#7a3038'); rect(ctx, cx - 50, cy - 70, 40, 4, '#b4535a'); rect(ctx, cx + 26, cy - 70, 14, 10, '#f2c14e');
      rect(ctx, cx - 28, cy - 98, 56, 8, SP.shade(hat, -0.2)); rect(ctx, cx - 22, cy - 96, 44, 4, SP.shade(hat, 0.1));
    }
  }

  function drawBigFace(ctx, cx, cy, app, opts) {
    const a = app || {}; const t = opts.t || 0; const role = opts.role || a.role || 'employee';
    const reduced = SP.isReducedMotion ? SP.isReducedMotion() : false;
    const blink = !reduced && Math.floor(t / 150 + 3) % 46 === 0;
    const talking = Boolean(opts.talking) && !blink;
    const special = (SP.SPECIALS || []).includes(a.special) ? a.special : null;
    if (special) { drawSpecialBigFace(ctx, cx, cy, a, { t, talking, mood: opts.mood || 'calm', look: opts.look || 0, blink }, special); return; }
    const skin = a.skin || '#eab88f'; const skinHi = SP.shade(skin, 0.18); const skinSh = SP.shade(skin, -0.2);
    const skinDeep = SP.shade(skin, -0.34); const skinWarm = SP.shade(skin, 0.34);
    const female = Boolean(a.female);
    const faceShapes = (SP.FACE_SHAPES && SP.FACE_SHAPES.length) ? SP.FACE_SHAPES : ['oval', 'round', 'square', 'soft', 'heart', 'long'];
    const faceShape = faceShapes.includes(a.face) ? a.face : 'oval';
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
    // shoulder rim light + fabric folds + collar cast shadow
    rect(ctx, cx - 69, cy + 68, 42, 4, SP.shade(jacket, 0.38));
    rect(ctx, cx - 60, cy + 74, 2, 34, SP.shade(jacket, -0.18));
    rect(ctx, cx + 46, cy + 76, 2, 30, SP.shade(jacket, -0.3));
    rect(ctx, cx + 28, cy + 92, 16, 3, SP.shade(jacket, -0.24));
    rect(ctx, cx - 48, cy + 102, 20, 2, SP.shade(jacket, -0.22));
    rect(ctx, cx - 34, cy + 66, 68, 7, SP.shade(skin, -0.34));
    if (role === 'supreme') {
      rect(ctx, cx - 90, cy + 62, 22, 74, olive); rect(ctx, cx - 88, cy + 64, 18, 70, '#b4414e');
      rect(ctx, cx + 68, cy + 62, 22, 74, olive); rect(ctx, cx + 70, cy + 64, 18, 70, '#65202c');
    }
    // v12: shirt patterns + accessories in the portrait/close-up
    const acc = a.accessory || 'none'; const accCol = a.accessoryColor || '#c0504d';
    const jHi = SP.shade(jacket, 0.22); const jLo = SP.shade(jacket, -0.2);
    if (!suit && role !== 'librarian') {
      if (a.shirtPattern === 'stripe') {
        rect(ctx, cx - 68, cy + 92, 136, 8, jHi); rect(ctx, cx - 68, cy + 110, 136, 8, jHi);
      } else if (a.shirtPattern === 'pocket') {
        rect(ctx, cx + 28, cy + 88, 26, 24, jHi); rect(ctx, cx + 28, cy + 88, 26, 4, jLo); rect(ctx, cx + 30, cy + 112, 22, 3, jLo);
      } else if (a.shirtPattern === 'dots') {
        for (const [dx, dy] of [[-46, 94], [-18, 112], [14, 96], [42, 116], [-38, 124], [48, 90]]) {
          rect(ctx, cx + dx, cy + dy, 6, 6, jHi);
        }
      } else if (a.shirtPattern === 'placket') {
        rect(ctx, cx - 4, cy + 82, 8, 48, jLo);
        rect(ctx, cx, cy + 92, 4, 4, '#fff7e6'); rect(ctx, cx, cy + 108, 4, 4, '#fff7e6'); rect(ctx, cx, cy + 122, 4, 4, '#fff7e6');
      } else if (a.shirtPattern === 'plaid') {
        for (const yy of [90, 104, 118]) rect(ctx, cx - 68, cy + yy, 136, 4, jHi);
        for (const xx of [-42, -14, 14, 42]) rect(ctx, cx + xx, cy + 82, 6, 50, jLo);
        for (const yy of [90, 104, 118]) rect(ctx, cx - 68, cy + yy + 2, 136, 1, jLo);
      } else if (a.shirtPattern === 'vstripe') {
        for (let xx = -62; xx < 64; xx += 18) {
          rect(ctx, cx + xx, cy + 82, 8, 52, jHi);
          rect(ctx, cx + xx + 6, cy + 82, 2, 52, jLo);
        }
      }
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
    if (acc === 'vest') {
      rect(ctx, cx - 68, cy + 68, 34, 64, SP.shade(jacket, -0.3)); rect(ctx, cx + 34, cy + 68, 34, 64, SP.shade(jacket, -0.3));
      rect(ctx, cx - 34, cy + 68, 3, 64, jLo); rect(ctx, cx + 31, cy + 68, 3, 64, jLo);
      rect(ctx, cx - 68, cy + 68, 34, 4, jHi); rect(ctx, cx + 34, cy + 68, 34, 4, jHi);
      rect(ctx, cx - 36, cy + 96, 4, 4, '#f2c14e'); rect(ctx, cx + 32, cy + 96, 4, 4, '#f2c14e');
    } else if (acc === 'scarf') {
      rect(ctx, cx - 40, cy + 58, 80, 18, olive); rect(ctx, cx - 36, cy + 60, 72, 12, accCol);
      rect(ctx, cx - 36, cy + 60, 72, 4, SP.shade(accCol, 0.28));
      rect(ctx, cx + 16, cy + 70, 18, 58, olive); rect(ctx, cx + 19, cy + 72, 12, 52, accCol);
      rect(ctx, cx + 19, cy + 88, 12, 4, SP.shade(accCol, -0.25)); rect(ctx, cx + 19, cy + 106, 12, 4, SP.shade(accCol, -0.25));
    } else if (acc === 'collar') {
      rect(ctx, cx - 26, cy + 62, 24, 20, '#f7f1e4'); rect(ctx, cx + 2, cy + 62, 24, 20, '#f7f1e4');
      rect(ctx, cx - 22, cy + 66, 14, 12, '#d9cfbc'); rect(ctx, cx + 8, cy + 66, 14, 12, '#d9cfbc');
    } else if (acc === 'hoodie') {
      rect(ctx, cx - 44, cy + 58, 88, 20, olive); rect(ctx, cx - 40, cy + 60, 80, 14, jHi);
      rect(ctx, cx - 10, cy + 74, 4, 36, '#e8e1d1'); rect(ctx, cx + 6, cy + 74, 4, 36, '#e8e1d1');
      rect(ctx, cx - 10, cy + 106, 4, 4, '#f2c14e'); rect(ctx, cx + 6, cy + 106, 4, 4, '#f2c14e');
      rect(ctx, cx - 28, cy + 112, 56, 12, jLo); rect(ctx, cx - 24, cy + 115, 48, 4, jHi);
    } else if (acc === 'apron') {
      rect(ctx, cx - 34, cy + 82, 68, 52, olive); rect(ctx, cx - 30, cy + 85, 60, 46, accCol);
      rect(ctx, cx - 30, cy + 85, 60, 5, SP.shade(accCol, 0.28));
      rect(ctx, cx - 28, cy + 60, 5, 26, accCol); rect(ctx, cx + 23, cy + 60, 5, 26, accCol);
      rect(ctx, cx - 14, cy + 104, 28, 16, SP.shade(accCol, -0.25));
    } else if (acc === 'suspenders') {
      rect(ctx, cx - 38, cy + 68, 8, 64, accCol); rect(ctx, cx + 30, cy + 68, 8, 64, accCol);
      rect(ctx, cx - 38, cy + 86, 8, 5, SP.shade(accCol, 0.3)); rect(ctx, cx + 30, cy + 86, 8, 5, SP.shade(accCol, 0.3));
      rect(ctx, cx - 38, cy + 126, 8, 5, '#f2c14e'); rect(ctx, cx + 30, cy + 126, 8, 5, '#f2c14e');
    } else if (acc === 'bowtie') {
      rect(ctx, cx - 24, cy + 62, 20, 14, olive); rect(ctx, cx + 4, cy + 62, 20, 14, olive);
      rect(ctx, cx - 21, cy + 65, 15, 8, accCol); rect(ctx, cx + 6, cy + 65, 15, 8, accCol);
      rect(ctx, cx - 3, cy + 65, 6, 8, SP.shade(accCol, -0.25));
    } else if (acc === 'badge') {
      rect(ctx, cx + 26, cy + 92, 16, 16, olive); rect(ctx, cx + 29, cy + 95, 10, 10, '#f2c14e'); rect(ctx, cx + 31, cy + 97, 4, 4, '#fff3c4');
    } else if (acc === 'lanyard') {
      rect(ctx, cx - 18, cy + 66, 6, 26, accCol); rect(ctx, cx + 12, cy + 66, 6, 26, accCol);
      rect(ctx, cx - 12, cy + 90, 26, 6, accCol); rect(ctx, cx - 2, cy + 92, 6, 12, accCol);
      rect(ctx, cx - 14, cy + 102, 28, 30, olive); rect(ctx, cx - 11, cy + 105, 22, 24, '#fff7e6');
      rect(ctx, cx - 11, cy + 105, 22, 6, accCol); rect(ctx, cx - 6, cy + 115, 12, 8, '#6f7f8f'); rect(ctx, cx - 3, cy + 117, 6, 4, skin);
    } else if (acc === 'cardigan') {
      const cch = SP.shade(accCol, 0.28); const ccs = SP.shade(accCol, -0.26); const ccd = SP.shade(accCol, -0.4);
      rect(ctx, cx - 68, cy + 68, 40, 64, olive); rect(ctx, cx + 28, cy + 68, 40, 64, olive);
      rect(ctx, cx - 65, cy + 68, 34, 62, accCol); rect(ctx, cx + 31, cy + 68, 34, 62, accCol);
      rect(ctx, cx - 65, cy + 68, 10, 62, cch); rect(ctx, cx + 55, cy + 68, 10, 62, ccs);
      rect(ctx, cx - 31, cy + 68, 8, 64, ccd); rect(ctx, cx + 23, cy + 68, 8, 64, ccd);
      for (const yy of [92, 108, 124]) { rect(ctx, cx + 12, cy + yy, 8, 8, olive); rect(ctx, cx + 14, cy + yy + 2, 4, 4, '#f2c14e'); }
    } else if (acc === 'bomber') {
      const bch = SP.shade(accCol, 0.24); const bcs = SP.shade(accCol, -0.3);
      rect(ctx, cx - 72, cy + 64, 144, 72, olive); rect(ctx, cx - 69, cy + 66, 138, 68, accCol);
      rect(ctx, cx - 69, cy + 66, 18, 66, bch); rect(ctx, cx + 53, cy + 66, 16, 66, bcs);
      rect(ctx, cx - 69, cy + 66, 138, 8, bch); rect(ctx, cx - 69, cy + 126, 138, 8, bcs);
      rect(ctx, cx - 5, cy + 74, 10, 52, '#d9c27a'); rect(ctx, cx - 3, cy + 78, 6, 6, '#fff0a8');
      rect(ctx, cx - 52, cy + 108, 36, 10, bcs); rect(ctx, cx - 54, cy + 74, 30, 4, bch);
    }
    // neck
    rect(ctx, cx - 22, cy + 42, 44, 30, olive); rect(ctx, cx - 19, cy + 44, 38, 26, skinSh);
    rect(ctx, cx - 19, cy + 44, 38, 7, skinDeep);
    rect(ctx, cx - 17, cy + 52, 8, 12, SP.shade(skin, -0.12));
    rect(ctx, cx + 8, cy + 60, 9, 6, SP.shade(skin, -0.28));
    // ears (v14: smaller on female faces)
    if (female) {
      rect(ctx, cx - 64, cy - 8, 10, 22, olive); rect(ctx, cx + 54, cy - 8, 10, 22, olive);
      rect(ctx, cx - 61, cy - 5, 7, 17, skin); rect(ctx, cx + 55, cy - 5, 7, 17, skin);
      rect(ctx, cx - 60, cy - 2, 3, 10, skinSh); rect(ctx, cx + 58, cy - 2, 3, 10, skinSh);
      rect(ctx, cx - 61, cy - 5, 2, 4, skinWarm); rect(ctx, cx + 55, cy - 5, 2, 4, skinHi);
    } else {
      rect(ctx, cx - 66, cy - 10, 12, 26, olive); rect(ctx, cx + 54, cy - 10, 12, 26, olive);
      rect(ctx, cx - 63, cy - 7, 8, 20, skin); rect(ctx, cx + 55, cy - 7, 8, 20, skin);
      rect(ctx, cx - 62, cy - 4, 3, 12, skinSh); rect(ctx, cx + 58, cy - 4, 3, 12, skinSh);
      rect(ctx, cx - 63, cy - 7, 2, 4, skinWarm); rect(ctx, cx + 55, cy - 7, 2, 4, skinHi);
    }
    // head shape + three-tone facial planes (v14: silhouette by gender + face variant)
    const faceBands = female
      ? ({
        oval: [[-58, 68, 56], [10, 26, 54], [36, 12, 48], [48, 8, 42], [56, 2, 30]],
        square: [[-58, 68, 56], [10, 26, 55], [36, 12, 52], [48, 8, 46], [56, 2, 32]],
        round: [[-58, 64, 56], [6, 26, 56], [32, 12, 52], [44, 8, 44], [52, 6, 32]],
        soft: [[-58, 68, 56], [10, 24, 53], [34, 12, 47], [46, 8, 40], [54, 4, 28]],
        heart: [[-58, 64, 57], [6, 24, 56], [30, 12, 50], [42, 8, 42], [50, 6, 30], [56, 2, 18]],
        long: [[-58, 66, 55], [8, 26, 52], [34, 12, 48], [46, 8, 42], [54, 4, 30]]
      }[faceShape] || [[-58, 68, 56], [10, 26, 54], [36, 12, 48], [48, 8, 42], [56, 2, 30]])
      : ({
        oval: [[-58, 68, 56], [10, 28, 56], [38, 14, 52], [52, 6, 46]],
        square: [[-58, 68, 56], [10, 28, 56], [38, 16, 56], [54, 4, 54]],
        round: [[-58, 64, 56], [6, 28, 58], [34, 14, 54], [48, 8, 46], [56, 2, 32]],
        soft: [[-58, 68, 56], [10, 26, 55], [36, 14, 50], [50, 8, 42]],
        heart: [[-58, 64, 56], [6, 26, 56], [32, 14, 52], [46, 8, 44], [54, 4, 34]],
        long: [[-58, 68, 55], [10, 30, 54], [40, 12, 50], [52, 8, 44]]
      }[faceShape] || [[-58, 68, 56], [10, 28, 56], [38, 14, 52], [52, 6, 46]]);
    for (const [by, bh, half] of faceBands) rect(ctx, cx - half - 2, cy + by - 2, (half + 2) * 2, bh + 4, olive);
    for (const [by, bh, half] of faceBands) rect(ctx, cx - half, cy + by, half * 2, bh, skin);
    rect(ctx, cx - 45, cy - 56, 90, 9, skinHi);
    rect(ctx, cx - 30, cy + 40, 60, 9, skinSh);
    rect(ctx, cx - 22, cy + 49, 44, 4, skinSh);
    rect(ctx, cx - 40, cy - 52, 76, 8, skinWarm);
    rect(ctx, cx - 48, cy - 40, 8, 40, SP.shade(skin, -0.12));
    rect(ctx, cx + 40, cy - 36, 9, 42, skinSh);
    rect(ctx, cx - 44, cy + 14, 8, 20, SP.shade(skin, -0.14));
    rect(ctx, cx + 34, cy + 18, 12, 20, SP.shade(skin, -0.24));
    rect(ctx, cx - 8, cy + 40, 16, 5, skinHi);
    rect(ctx, cx - 46, cy - 46, 18, 4, SP.shade(skin, 0.32));
    rect(ctx, cx - 46, cy + 12, 6, 20, skinSh);
    if (!female) { rect(ctx, cx - 18, cy + 34, 32, 3, SP.rgba(skinSh, 0.5)); rect(ctx, cx - 30, cy + 24, 6, 4, SP.rgba('#3a241d', 0.1)); }
    // hair / hats (v12: full catalog, coherent with sprite)
    const style = a.hairStyle || 'short';
    if (a.hat === 'cap') {
      rect(ctx, cx - 62, cy - 76, 124, 34, olive);
      rect(ctx, cx - 58, cy - 72, 116, 26, a.capColor || '#b33a3a');
      rect(ctx, cx - 58, cy - 72, 116, 8, SP.shade(a.capColor || '#b33a3a', 0.28));
      rect(ctx, cx - 34, cy - 82, 54, 8, SP.shade(a.capColor || '#b33a3a', 0.2));
      rect(ctx, cx - 68, cy - 46, 136, 12, olive);
      rect(ctx, cx - 64, cy - 44, 128, 7, SP.shade(a.capColor || '#b33a3a', -0.3));
      rect(ctx, cx - 8, cy - 68, 16, 12, '#f2c14e');
    } else if (a.hat === 'capback') {
      const cc = a.capColor || a.hatColor || '#b33a3a';
      rect(ctx, cx - 62, cy - 76, 124, 36, olive); rect(ctx, cx - 58, cy - 72, 116, 28, cc);
      rect(ctx, cx - 58, cy - 72, 116, 9, SP.shade(cc, 0.28)); rect(ctx, cx - 58, cy - 52, 116, 8, SP.shade(cc, -0.25));
      rect(ctx, cx - 16, cy - 60, 32, 20, olive); rect(ctx, cx - 12, cy - 56, 24, 14, SP.shade(cc, -0.12));
      rect(ctx, cx - 6, cy - 60, 12, 6, '#f2c14e');
      rect(ctx, cx - 118, cy - 42, 62, 14, olive); rect(ctx, cx - 114, cy - 39, 56, 8, SP.shade(cc, -0.32));
      rect(ctx, cx - 114, cy - 39, 56, 3, SP.shade(cc, 0.05));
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
      const hairOn = style !== 'bald';
      if (hairOn) {
        rect(ctx, cx - 60, cy - 72, 120, 34, olive);
        rect(ctx, cx - 56, cy - 68, 112, 28, hair);
        rect(ctx, cx - 34, cy - 68, 52, 10, hairHi);
        rect(ctx, cx + 28, cy - 68, 24, 20, hairSh);
        rect(ctx, cx - 62, cy - 46, 14, 36, olive); rect(ctx, cx + 48, cy - 46, 14, 36, olive);
        rect(ctx, cx - 59, cy - 44, 10, 32, hair); rect(ctx, cx + 49, cy - 44, 10, 32, hair);
        const hw = SP.shade(hair, 0.42);
        rect(ctx, cx - 34, cy - 66, 30, 2, hw);
        rect(ctx, cx - 28, cy - 62, 16, 2, SP.shade(hair, 0.3));
        rect(ctx, cx + 22, cy - 64, 6, 14, SP.shade(hair, -0.32));
        rect(ctx, cx - 58, cy - 42, 4, 26, SP.shade(hair, -0.3));
        rect(ctx, cx + 47, cy - 42, 4, 24, SP.shade(hair, -0.36));
      } else {
        // bald: keep skin top with side stubble
        rect(ctx, cx - 60, cy - 44, 8, 26, SP.shade(hair, -0.1)); rect(ctx, cx + 52, cy - 44, 8, 24, SP.shade(hair, -0.14));
        rect(ctx, cx - 32, cy - 66, 40, 3, SP.shade(skin, 0.3));
      }
      if (style === 'long') { rect(ctx, cx - 66, cy - 12, 16, 62, olive); rect(ctx, cx + 50, cy - 12, 16, 62, olive); rect(ctx, cx - 63, cy - 10, 12, 58, hair); rect(ctx, cx + 51, cy - 10, 12, 58, hair); rect(ctx, cx - 61, cy - 6, 3, 34, SP.shade(hair, 0.26)); rect(ctx, cx + 56, cy - 2, 3, 40, SP.shade(hair, -0.28)); }
      else if (style === 'curly') {
        for (const [ox, oy, sz] of [[-56, -84, 22], [-38, -94, 22], [-18, -100, 24], [4, -100, 24], [26, -94, 22], [44, -84, 22], [-64, -62, 18], [52, -62, 18], [-66, -38, 16], [54, -38, 16]]) {
          rect(ctx, cx + ox - 2, cy + oy - 2, sz + 4, sz + 4, olive); rect(ctx, cx + ox, cy + oy, sz, sz, hair);
          rect(ctx, cx + ox + 3, cy + oy + 3, Math.max(4, sz - 10), 4, hairHi);
        }
      } else if (style === 'ponytail') {
        rect(ctx, cx + 50, cy - 74, 26, 26, olive); rect(ctx, cx + 53, cy - 71, 20, 20, hair);
        rect(ctx, cx + 60, cy - 50, 26, 56, olive); rect(ctx, cx + 63, cy - 48, 20, 52, hair);
        rect(ctx, cx + 66, cy - 42, 6, 30, hairHi); rect(ctx, cx + 78, cy - 30, 6, 34, hairSh);
        rect(ctx, cx + 58, cy - 50, 22, 6, '#e0645a');
      } else if (style === 'braids') {
        for (const side of [-1, 1]) {
          const bx = side < 0 ? cx - 70 : cx + 54;
          for (let k = 0; k < 4; k++) {
            rect(ctx, bx - 2, cy - 42 + k * 20, 18, 20, olive);
            rect(ctx, bx, cy - 40 + k * 20, 14, 16, k % 2 ? hairHi : hair);
          }
          rect(ctx, bx + 2, cy + 36, 10, 6, '#f2c14e');
        }
      } else if (style === 'buzz') {
        rect(ctx, cx - 58, cy - 70, 116, 16, olive); rect(ctx, cx - 56, cy - 68, 112, 12, hair);
        for (let i = 0; i < 8; i++) rect(ctx, cx - 50 + i * 13, cy - 64 + (i % 2) * 3, 6, 2, hairSh);
      } else if (style === 'afro') {
        rect(ctx, cx - 78, cy - 108, 156, 66, olive);
        for (const [ox, oy, sz] of [[-76, -100, 30], [-48, -112, 34], [-14, -116, 34], [20, -112, 34], [48, -100, 30], [-82, -70, 28], [58, -70, 28]]) {
          rect(ctx, cx + ox, cy + oy, sz, sz, hair);
        }
        rect(ctx, cx - 66, cy - 100, 30, 8, hairHi); rect(ctx, cx - 20, cy - 110, 26, 8, hairHi); rect(ctx, cx + 28, cy - 100, 22, 8, hairHi);
        rect(ctx, cx + 44, cy - 74, 12, 22, hairSh); rect(ctx, cx - 74, cy - 74, 10, 18, hairSh);
      } else if (style === 'wavy') {
        for (const [ox, oy, sz] of [[-62, -78, 20], [-42, -86, 22], [-20, -90, 22], [2, -90, 22], [24, -86, 22], [44, -78, 20], [-70, -56, 16], [54, -56, 16], [-68, -34, 14], [54, -34, 14]]) {
          rect(ctx, cx + ox - 2, cy + oy - 2, sz + 4, sz + 4, olive); rect(ctx, cx + ox, cy + oy, sz, sz, hair);
        }
        rect(ctx, cx - 56, cy - 78, 26, 5, hairHi); rect(ctx, cx + 10, cy - 76, 18, 5, hairHi);
        rect(ctx, cx + 48, cy - 56, 8, 24, SP.shade(hair, -0.26)); rect(ctx, cx - 64, cy - 52, 6, 22, SP.shade(hair, -0.22));
      } else if (style === 'mohawk') {
        for (let k = 0; k < 5; k++) {
          const bx = cx - 14 + k * 6; const bh = 40 + (k % 2) * 10;
          rect(ctx, bx - 2, cy - 72 - bh, 14, bh + 12, olive); rect(ctx, bx, cy - 70 - bh, 10, bh + 8, hair);
          rect(ctx, bx + 1, cy - 68 - bh, 3, 12, hairHi);
        }
        rect(ctx, cx - 56, cy - 58, 112, 10, SP.shade(hair, -0.3));
      } else if (style === 'pixie') {
        rect(ctx, cx - 58, cy - 76, 116, 22, olive); rect(ctx, cx - 55, cy - 74, 110, 18, hair);
        rect(ctx, cx - 44, cy - 72, 44, 6, hairHi);
        rect(ctx, cx - 62, cy - 42, 14, 20, olive); rect(ctx, cx - 59, cy - 40, 10, 16, hair);
        rect(ctx, cx + 50, cy - 50, 14, 32, olive); rect(ctx, cx + 52, cy - 48, 9, 28, hair);
        rect(ctx, cx - 46, cy - 58, 44, 8, hair); rect(ctx, cx - 38, cy - 52, 20, 6, hairHi);
      } else if (style === 'bob') {
        rect(ctx, cx - 68, cy - 82, 136, 28, olive); rect(ctx, cx - 64, cy - 78, 128, 22, hair);
        rect(ctx, cx - 42, cy - 76, 48, 6, hairHi);
        rect(ctx, cx - 70, cy - 52, 22, 70, olive); rect(ctx, cx + 48, cy - 52, 22, 70, olive);
        rect(ctx, cx - 66, cy - 50, 16, 64, hair); rect(ctx, cx + 50, cy - 50, 16, 64, hair);
        rect(ctx, cx - 64, cy - 44, 4, 36, hairHi); rect(ctx, cx + 60, cy - 40, 4, 44, SP.shade(hair, -0.3));
        rect(ctx, cx - 52, cy - 52, 104, 10, hair);
      } else if (style === 'topknot') {
        rect(ctx, cx - 24, cy - 112, 48, 42, olive); rect(ctx, cx - 20, cy - 108, 40, 34, hair);
        rect(ctx, cx - 12, cy - 104, 20, 8, hairHi); rect(ctx, cx - 14, cy - 78, 28, 6, '#f2c14e');
        rect(ctx, cx - 54, cy - 76, 108, 20, olive); rect(ctx, cx - 51, cy - 74, 102, 16, hair);
        rect(ctx, cx - 32, cy - 72, 34, 6, hairHi);
      } else if (style === 'bun') {
        rect(ctx, cx - 26, cy - 106, 52, 38, olive); rect(ctx, cx - 22, cy - 102, 44, 30, hair); rect(ctx, cx - 12, cy - 98, 22, 8, hairHi);
      } else if (style === 'spiky') {
        for (const [ox, w, h] of [[-46, 20, 24], [-22, 20, 32], [4, 20, 26], [26, 18, 20]]) { rect(ctx, cx + ox - 2, cy - 72 - h + 2, w + 4, h + 4, olive); rect(ctx, cx + ox, cy - 70 - h + 2, w, h, hair); }
      } else if (style === 'side' && hairOn) {
        rect(ctx, cx - 56, cy - 42, 56, 14, hair); rect(ctx, cx - 56, cy - 30, 22, 8, hair);
      } else if (style === 'short' && hairOn) {
        rect(ctx, cx - 56, cy - 42, 16, 12, hair); rect(ctx, cx + 40, cy - 42, 16, 8, hair);
      }
      // v12 hats drawn over the hair silhouette
      const hc = a.hatColor || a.capColor || '#b33a3a';
      if (a.hat === 'headset') {
        rect(ctx, cx - 58, cy - 82, 116, 12, olive); rect(ctx, cx - 58, cy - 80, 116, 7, '#2f3442');
        rect(ctx, cx - 72, cy - 50, 16, 34, olive); rect(ctx, cx + 56, cy - 50, 16, 34, olive);
        rect(ctx, cx - 68, cy - 46, 8, 26, '#2f3442'); rect(ctx, cx + 60, cy - 46, 8, 26, '#2f3442');
        rect(ctx, cx - 31, cy - 80, 62, 4, '#4a5568');
      } else if (a.hat === 'beanie') {
        rect(ctx, cx - 64, cy - 86, 128, 44, olive); rect(ctx, cx - 60, cy - 82, 120, 36, hc);
        rect(ctx, cx - 60, cy - 82, 120, 10, SP.shade(hc, 0.28));
        rect(ctx, cx - 60, cy - 52, 120, 6, SP.shade(hc, -0.25));
        rect(ctx, cx - 66, cy - 50, 132, 14, olive); rect(ctx, cx - 62, cy - 48, 124, 9, SP.shade(hc, -0.08));
        for (let i = 0; i < 6; i++) rect(ctx, cx - 54 + i * 20, cy - 47, 6, 7, SP.shade(hc, 0.16));
        rect(ctx, cx - 12, cy - 100, 24, 16, olive); rect(ctx, cx - 8, cy - 96, 16, 10, SP.shade(hc, 0.24));
      } else if (a.hat === 'visor') {
        rect(ctx, cx - 58, cy - 56, 116, 16, olive); rect(ctx, cx - 55, cy - 54, 110, 11, SP.shade(hc, -0.06));
        rect(ctx, cx - 70, cy - 44, 140, 14, olive); rect(ctx, cx - 66, cy - 42, 132, 8, hc);
        rect(ctx, cx - 66, cy - 42, 132, 2, SP.shade(hc, 0.25));
        rect(ctx, cx - 16, cy - 56, 32, 8, '#f2c14e');
      } else if (a.hat === 'beret') {
        rect(ctx, cx - 62, cy - 86, 120, 38, olive); rect(ctx, cx - 58, cy - 82, 112, 32, hc);
        rect(ctx, cx - 58, cy - 82, 112, 10, SP.shade(hc, 0.25));
        rect(ctx, cx + 24, cy - 96, 30, 14, olive); rect(ctx, cx + 28, cy - 92, 22, 8, hc);
        rect(ctx, cx - 48, cy - 54, 92, 8, SP.shade(hc, -0.25));
        rect(ctx, cx - 6, cy - 104, 10, 10, SP.shade(hc, 0.2));
      } else if (a.hat === 'bandana') {
        rect(ctx, cx - 60, cy - 72, 120, 26, olive); rect(ctx, cx - 56, cy - 68, 112, 18, hc);
        rect(ctx, cx - 56, cy - 68, 112, 4, SP.shade(hc, 0.25));
        for (let i = 0; i < 5; i++) rect(ctx, cx - 46 + i * 22, cy - 62 + (i % 2) * 5, 7, 7, '#fff7e6');
        rect(ctx, cx + 52, cy - 68, 24, 14, olive); rect(ctx, cx + 55, cy - 65, 18, 8, hc);
        rect(ctx, cx + 64, cy - 52, 14, 26, olive); rect(ctx, cx + 67, cy - 49, 8, 20, hc);
        rect(ctx, cx + 68, cy - 34, 8, 6, SP.shade(hc, -0.2));
      } else if (a.hat === 'cowboy') {
        rect(ctx, cx - 46, cy - 104, 92, 46, olive); rect(ctx, cx - 42, cy - 100, 84, 40, hc);
        rect(ctx, cx - 42, cy - 100, 84, 10, SP.shade(hc, 0.26));
        rect(ctx, cx - 46, cy - 72, 92, 12, SP.shade(hc, -0.3));
        rect(ctx, cx - 22, cy - 104, 8, 10, SP.shade(hc, -0.25));
        rect(ctx, cx - 88, cy - 66, 176, 16, olive); rect(ctx, cx - 84, cy - 63, 168, 10, hc);
        rect(ctx, cx - 88, cy - 70, 24, 18, olive); rect(ctx, cx + 64, cy - 70, 24, 18, olive);
        rect(ctx, cx - 84, cy - 68, 16, 12, hc); rect(ctx, cx + 68, cy - 68, 16, 12, hc);
        rect(ctx, cx - 10, cy - 78, 20, 10, '#f2c14e');
      } else if (a.hat === 'strawhat') {
        const sc = '#e8c872';
        rect(ctx, cx - 42, cy - 96, 84, 38, olive); rect(ctx, cx - 38, cy - 92, 76, 32, sc);
        rect(ctx, cx - 38, cy - 92, 76, 8, '#f7e2a0');
        rect(ctx, cx - 44, cy - 64, 88, 12, '#8a5a3c'); rect(ctx, cx - 44, cy - 64, 88, 3, '#b07a52');
        rect(ctx, cx - 90, cy - 56, 180, 16, olive); rect(ctx, cx - 86, cy - 53, 172, 10, sc);
        rect(ctx, cx - 86, cy - 53, 172, 3, '#f7e2a0');
        for (let i = 0; i < 6; i++) rect(ctx, cx - 70 + i * 26, cy - 48, 12, 2, 'rgba(138,90,60,0.45)');
      } else if (a.hat === 'bucket') {
        rect(ctx, cx - 48, cy - 88, 96, 36, olive); rect(ctx, cx - 44, cy - 84, 88, 30, hc);
        rect(ctx, cx - 44, cy - 84, 88, 8, SP.shade(hc, 0.24));
        rect(ctx, cx - 48, cy - 60, 96, 8, SP.shade(hc, -0.25));
        rect(ctx, cx - 68, cy - 56, 136, 16, olive); rect(ctx, cx - 64, cy - 53, 128, 10, hc);
        rect(ctx, cx - 64, cy - 53, 128, 3, SP.shade(hc, -0.16));
      } else if (a.hat === 'flower') {
        const fx = cx + 38; const fy = cy - 62;
        rect(ctx, fx - 4, fy - 4, 34, 34, olive);
        for (const [ox, oy] of [[10, 0], [20, 10], [10, 20], [0, 10]]) rect(ctx, fx + ox, fy + oy, 10, 10, '#e86f8a');
        rect(ctx, fx + 10, fy + 10, 10, 10, '#ffd35c');
        rect(ctx, fx + 12, fy + 12, 4, 4, '#fff3c4');
      } else if (a.hat === 'headphones') {
        rect(ctx, cx - 62, cy - 88, 124, 12, olive); rect(ctx, cx - 58, cy - 86, 116, 6, '#2f3442');
        rect(ctx, cx - 72, cy - 34, 22, 40, olive); rect(ctx, cx + 50, cy - 34, 22, 40, olive);
        rect(ctx, cx - 68, cy - 30, 14, 32, '#2f3442'); rect(ctx, cx + 54, cy - 30, 14, 32, '#2f3442');
        rect(ctx, cx - 64, cy - 22, 6, 12, '#e0645a'); rect(ctx, cx + 58, cy - 22, 6, 12, '#e0645a');
      } else if (a.hat === 'glasseshead') {
        rect(ctx, cx - 44, cy - 84, 40, 26, olive); rect(ctx, cx - 40, cy - 80, 32, 18, '#26324a');
        rect(ctx, cx + 4, cy - 84, 40, 26, olive); rect(ctx, cx + 8, cy - 80, 32, 18, '#26324a');
        rect(ctx, cx - 8, cy - 74, 16, 8, '#f2c14e'); rect(ctx, cx - 66, cy - 74, 22, 8, '#f2c14e'); rect(ctx, cx + 44, cy - 74, 22, 8, '#f2c14e');
        rect(ctx, cx - 32, cy - 74, 12, 5, 'rgba(255,255,255,0.45)'); rect(ctx, cx + 16, cy - 74, 12, 5, 'rgba(255,255,255,0.45)');
      } else if (a.hat === 'headband') {
        const hc = a.capColor || a.hatColor || '#b33a3a';
        rect(ctx, cx - 64, cy - 66, 128, 16, olive); rect(ctx, cx - 60, cy - 62, 120, 9, hc);
        rect(ctx, cx - 60, cy - 62, 54, 4, SP.shade(hc, 0.32)); rect(ctx, cx - 60, cy - 55, 120, 2, SP.shade(hc, -0.24));
        rect(ctx, cx + 50, cy - 76, 24, 20, olive); rect(ctx, cx + 54, cy - 72, 16, 12, hc);
        rect(ctx, cx + 66, cy - 60, 12, 34, olive); rect(ctx, cx + 69, cy - 58, 7, 29, hc);
        rect(ctx, cx + 70, cy - 38, 6, 6, SP.shade(hc, -0.22));
      }
    }
    // eyebrows / expression (v14: thick masculine vs thin arched feminine)
    const mood = opts.mood || 'calm';
    const bw = female ? 20 : 26;
    const bh = female ? 4 : 6;
    const browOuter = (left, y) => {
      if (female) {
        const x0 = left ? cx - 40 : cx + 14;
        rect(ctx, x0, y + 2, 4, bh - 1, hair);
        rect(ctx, x0 + 4, y, 12, bh, hair);
        rect(ctx, x0 + 14, y + 1, 4, bh - 2, hair);
      } else {
        const x0 = left ? cx - 40 : cx + 14;
        rect(ctx, x0, y, bw, bh, hair);
        rect(ctx, left ? cx - 40 : cx + 36, y - 1, 4, bh, hair);
      }
    };
    if (mood === 'think') {
      browOuter(true, cy - 29); browOuter(false, cy - 24);
      rect(ctx, cx - 24, cy - 23, 10, bh - 1, hair); rect(ctx, cx + 14, cy - 23, 10, bh - 1, hair);
    } else if (mood === 'worry') {
      browOuter(true, cy - 33); browOuter(false, cy - 33);
      rect(ctx, cx - 34, cy - 28, 10, bh - 1, hair); rect(ctx, cx + 24, cy - 28, 10, bh - 1, hair);
    } else if (mood === 'focus') {
      browOuter(true, cy - 28); browOuter(false, cy - 28);
    } else if (mood === 'talk') {
      browOuter(true, cy - 30); browOuter(false, cy - 30);
    } else {
      browOuter(true, cy - 28); browOuter(false, cy - 28);
    }
    // eyes
    if (blink) {
      rect(ctx, cx - 36, cy - 8, 22, 5, '#3a241d'); rect(ctx, cx + 14, cy - 8, 22, 5, '#3a241d');
    } else {
      rect(ctx, cx - 38, cy - 20, 26, 28, '#fffdf5'); rect(ctx, cx + 12, cy - 20, 26, 28, '#fffdf5');
      const look = opts.look || 0;
      // iris with ring + pupil glint + eyelid cast shadow
      rect(ctx, cx - 32 + look, cy - 14, 16, 20, SP.shade(a.eyeColor || '#2b1d14', 0.2));
      rect(ctx, cx + 18 + look, cy - 14, 16, 20, SP.shade(a.eyeColor || '#2b1d14', 0.2));
      rect(ctx, cx - 30 + look, cy - 12, 12, 16, a.eyeColor || '#2b1d14'); rect(ctx, cx + 20 + look, cy - 12, 12, 16, a.eyeColor || '#2b1d14');
      rect(ctx, cx - 28 + look, cy - 10, 6, 6, '#ffffff'); rect(ctx, cx + 22 + look, cy - 10, 6, 6, '#ffffff');
      rect(ctx, cx - 24 + look, cy - 4, 3, 3, 'rgba(255,255,255,0.55)'); rect(ctx, cx + 26 + look, cy - 4, 3, 3, 'rgba(255,255,255,0.55)');
      rect(ctx, cx - 38, cy - 20, 26, 5, SP.shade(skin, -0.16)); rect(ctx, cx + 12, cy - 20, 26, 5, SP.shade(skin, -0.16));
      rect(ctx, cx - 38, cy + 3, 26, 4, SP.shade(skin, -0.1)); rect(ctx, cx + 12, cy + 3, 26, 4, SP.shade(skin, -0.1));
      if (!reduced && Math.floor(t / 900) % 4 === 0) { rect(ctx, cx - 38, cy - 20, 26, 6, skin); rect(ctx, cx + 12, cy - 20, 26, 6, skin); }
      // v15: lower-lid sock shadow + second catchlight
      rect(ctx, cx - 34, cy + 8, 18, 2, SP.shade(skin, -0.1)); rect(ctx, cx + 16, cy + 8, 18, 2, SP.shade(skin, -0.1));
    }
    if (female) {
      // v14: eyeliner + lashes on female faces
      rect(ctx, cx - 42, cy - 22, 8, 4, '#2b1d14'); rect(ctx, cx + 34, cy - 22, 8, 4, '#2b1d14');
      rect(ctx, cx - 43, cy - 25, 4, 3, '#2b1d14'); rect(ctx, cx + 39, cy - 25, 4, 3, '#2b1d14');
      rect(ctx, cx - 40, cy - 19, 3, 3, '#2b1d14'); rect(ctx, cx + 37, cy - 19, 3, 3, '#2b1d14');
      rect(ctx, cx - 41, cy - 26, 3, 2, hair); rect(ctx, cx + 38, cy - 26, 3, 2, hair);
    }
    // glasses (v12: 6 styles coherent with sprite)
    if (a.glasses) {
      const frame = '#221b18'; const gs = a.glassesStyle || 'round';
      if (gs === 'shades') {
        const dark = '#1f2430';
        rect(ctx, cx - 46, cy - 26, 40, 36, SP.OUTLINE); rect(ctx, cx + 6, cy - 26, 40, 36, SP.OUTLINE);
        rect(ctx, cx - 42, cy - 22, 32, 28, dark); rect(ctx, cx + 10, cy - 22, 32, 28, dark);
        rect(ctx, cx - 42, cy - 22, 32, 4, '#3a4050'); rect(ctx, cx + 10, cy - 22, 32, 4, '#3a4050');
        rect(ctx, cx - 36, cy - 18, 9, 12, 'rgba(150,210,255,0.38)'); rect(ctx, cx + 16, cy - 18, 9, 12, 'rgba(150,210,255,0.38)');
        rect(ctx, cx - 6, cy - 10, 12, 6, frame);
        rect(ctx, cx - 64, cy - 10, 18, 6, frame); rect(ctx, cx + 46, cy - 10, 18, 6, frame);
      } else if (gs === 'halfmoon') {
        const lens = 'rgba(190,235,255,0.24)';
        rect(ctx, cx - 42, cy - 20, 34, 20, lens); rect(ctx, cx + 8, cy - 20, 34, 20, lens);
        rect(ctx, cx - 42, cy - 24, 34, 6, frame); rect(ctx, cx + 8, cy - 24, 34, 6, frame);
        for (const x of [-42, 8]) {
          rect(ctx, cx + x, cy + 2, 34, 6, frame);
          rect(ctx, cx + x, cy - 2, 5, 12, frame); rect(ctx, cx + x + 29, cy - 2, 5, 12, frame);
        }
        rect(ctx, cx - 8, cy - 12, 16, 5, frame);
        rect(ctx, cx - 58, cy - 12, 16, 5, frame); rect(ctx, cx + 42, cy - 12, 16, 5, frame);
        rect(ctx, cx - 36, cy - 16, 7, 5, 'rgba(255,255,255,0.7)');
      } else if (gs === 'cateye') {
        const lens = 'rgba(190,235,255,0.26)';
        rect(ctx, cx - 42, cy - 24, 34, 32, lens); rect(ctx, cx + 8, cy - 24, 34, 32, lens);
        for (const x of [-42, 8]) {
          rect(ctx, cx + x, cy - 24, 34, 5, frame); rect(ctx, cx + x, cy + 4, 34, 5, frame);
          rect(ctx, cx + x, cy - 24, 5, 33, frame); rect(ctx, cx + x + 29, cy - 24, 5, 33, frame);
        }
        rect(ctx, cx - 56, cy - 30, 16, 5, frame); rect(ctx, cx + 40, cy - 30, 16, 5, frame);
        rect(ctx, cx - 42, cy - 28, 20, 3, frame); rect(ctx, cx + 22, cy - 28, 20, 3, frame);
        rect(ctx, cx - 8, cy - 10, 16, 5, frame);
        rect(ctx, cx - 58, cy - 12, 16, 5, frame); rect(ctx, cx + 42, cy - 12, 16, 5, frame);
        rect(ctx, cx - 36, cy - 18, 7, 5, 'rgba(255,255,255,0.7)');
      } else if (gs === 'rimless') {
        rect(ctx, cx - 42, cy - 22, 34, 32, 'rgba(210,240,255,0.14)'); rect(ctx, cx + 8, cy - 22, 34, 32, 'rgba(210,240,255,0.14)');
        rect(ctx, cx - 40, cy - 14, 26, 4, 'rgba(255,255,255,0.38)'); rect(ctx, cx + 10, cy - 14, 26, 4, 'rgba(255,255,255,0.38)');
        rect(ctx, cx - 42, cy - 8, 4, 8, '#7c8798'); rect(ctx, cx - 12, cy - 8, 4, 8, '#7c8798');
        rect(ctx, cx + 8, cy - 8, 4, 8, '#7c8798'); rect(ctx, cx + 38, cy - 8, 4, 8, '#7c8798');
        rect(ctx, cx - 8, cy - 10, 16, 4, '#8a93a3');
        rect(ctx, cx - 56, cy - 12, 14, 4, '#8a93a3'); rect(ctx, cx + 42, cy - 12, 14, 4, '#8a93a3');
      } else if (gs === 'round') {
        const lens = 'rgba(190,235,255,0.26)';
        rect(ctx, cx - 42, cy - 22, 34, 34, lens); rect(ctx, cx + 8, cy - 22, 34, 34, lens);
        for (const x of [-42, 8]) {
          rect(ctx, cx + x, cy - 26, 34, 5, frame); rect(ctx, cx + x, cy + 8, 34, 5, frame);
          rect(ctx, cx + x, cy - 22, 5, 34, frame); rect(ctx, cx + x + 29, cy - 22, 5, 34, frame);
          rect(ctx, cx + x - 3, cy - 20, 4, 8, frame); rect(ctx, cx + x + 33, cy - 20, 4, 8, frame);
        }
        rect(ctx, cx - 8, cy - 10, 16, 5, frame);
        rect(ctx, cx - 58, cy - 12, 16, 5, frame); rect(ctx, cx + 42, cy - 12, 16, 5, frame);
        rect(ctx, cx - 36, cy - 18, 7, 5, 'rgba(255,255,255,0.7)');
      } else {
        const lens = 'rgba(190,235,255,0.26)';
        rect(ctx, cx - 42, cy - 24, 34, 36, lens); rect(ctx, cx + 8, cy - 24, 34, 36, lens);
        for (const [x, w] of [[-42, 34], [8, 34]]) {
          rect(ctx, cx + x, cy - 24, w, 5, frame); rect(ctx, cx + x, cy + 8, w, 4, frame);
          rect(ctx, cx + x, cy - 24, 5, 36, frame); rect(ctx, cx + x + w - 5, cy - 24, 5, 36, frame);
        }
        rect(ctx, cx - 8, cy - 10, 16, 5, frame);
        rect(ctx, cx - 58, cy - 12, 16, 5, frame); rect(ctx, cx + 42, cy - 12, 16, 5, frame);
        rect(ctx, cx - 38, cy - 20, 6, 4, 'rgba(255,255,255,0.7)');
      }
    }
    // nose + cheeks (v14: gender-aware plane + blush)
    if (female) {
      rect(ctx, cx - 2, cy + 7, 8, 15, skinSh); rect(ctx, cx - 6, cy + 20, 13, 5, skinSh);
      rect(ctx, cx - 4, cy + 7, 3, 11, skinHi);
      rect(ctx, cx - 6, cy + 22, 4, 2, skinDeep); rect(ctx, cx + 2, cy + 22, 4, 2, skinDeep);
      rect(ctx, cx - 48, cy + 6, 14, 10, SP.rgba('#e26a6a', 0.32)); rect(ctx, cx + 34, cy + 6, 14, 10, SP.rgba('#e26a6a', 0.32));
      rect(ctx, cx - 46, cy + 8, 6, 4, SP.rgba('#ffb7a6', 0.38)); rect(ctx, cx + 38, cy + 8, 6, 4, SP.rgba('#ffb7a6', 0.38));
      rect(ctx, cx - 46, cy + 20, 10, 3, SP.rgba('#e26a6a', 0.16)); rect(ctx, cx + 36, cy + 20, 10, 3, SP.rgba('#e26a6a', 0.16));
    } else {
      rect(ctx, cx - 3, cy + 6, 12, 16, skinSh); rect(ctx, cx - 8, cy + 20, 18, 6, skinSh);
      rect(ctx, cx - 6, cy + 6, 4, 12, skinHi);
      rect(ctx, cx - 9, cy + 22, 6, 3, skinDeep); rect(ctx, cx + 2, cy + 22, 6, 3, skinDeep);
      rect(ctx, cx - 48, cy + 6, 12, 9, SP.rgba('#e26a6a', 0.16)); rect(ctx, cx + 36, cy + 6, 12, 9, SP.rgba('#e26a6a', 0.16));
      rect(ctx, cx - 46, cy + 8, 5, 4, SP.rgba('#ffb7a6', 0.18)); rect(ctx, cx + 38, cy + 8, 5, 4, SP.rgba('#ffb7a6', 0.18));
    }
    // v15: deterministic freckles across nose bridge and cheeks
    if ((a.seed || 0) % 4 === 0) {
      const fr = SP.shade(skin, -0.24);
      for (const [fx, fy, fw, fh] of [[-50, 10, 4, 3], [-42, 15, 4, 4], [-32, 8, 3, 3], [34, 10, 4, 3], [40, 16, 4, 3], [30, 20, 3, 3], [-4, 12, 3, 3], [4, 15, 3, 3]]) {
        rect(ctx, cx + fx, cy + fy, fw, fh, fr);
      }
    }
    // mouth / lips (v14: fuller rose lips for female, neutral for male)
    const lipDark = female ? '#7a2d3a' : '#5a2a26';
    const lipMid = female ? '#c45a68' : '#8b5a4c';
    const lipHi = female ? '#ec9aa4' : '#8b5a4c';
    if (talking) {
      const open = !reduced && Math.floor(t / 140) % 2 === 0;
      rect(ctx, cx - (female ? 18 : 18), cy + 30, female ? 36 : 36, open ? 16 : 6, lipDark);
      if (open) {
        rect(ctx, cx - 12, cy + 34, 24, 7, female ? '#c45a68' : '#b85a54');
        rect(ctx, cx - 10, cy + 30, 20, 4, '#fff7e6');
        rect(ctx, cx - 12, cy + 42, 24, 2, female ? '#ec9aa4' : '#e08d86');
      } else {
        rect(ctx, cx - 14, cy + 31, 28, female ? 3 : 2, female ? '#c45a68' : '#7a4036');
        rect(ctx, cx - 16, cy + 34, 32, 2, female ? '#a84f5e' : '#4a211e');
      }
    } else if (mood === 'worry') {
      rect(ctx, cx - 14, cy + 32, 28, 8, lipDark);
      rect(ctx, cx - 4, cy + 34, 8, 4, lipMid);
      rect(ctx, cx - 15, cy + 31, 4, 3, SP.shade(skin, -0.28)); rect(ctx, cx + 12, cy + 31, 4, 3, SP.shade(skin, -0.28));
    } else if (mood === 'think') {
      rect(ctx, cx - 14, cy + 34, 28, female ? 6 : 4, lipMid);
      rect(ctx, cx + 10, cy + 31, 7, 4, lipMid);
      rect(ctx, cx - 12, cy + 35, 18, 2, lipHi);
    } else if (female) {
      rect(ctx, cx - 16, cy + 31, 32, 9, '#b84556');
      rect(ctx, cx - 13, cy + 31, 26, 3, '#d97886');
      rect(ctx, cx - 11, cy + 36, 22, 4, '#c45a68');
      rect(ctx, cx - 7, cy + 37, 14, 2, '#ef9aa4');
      rect(ctx, cx - 22, cy + 29, 6, 5, '#b84556'); rect(ctx, cx + 16, cy + 29, 6, 5, '#b84556');
      rect(ctx, cx - 22, cy + 29, 2, 2, '#d97886'); rect(ctx, cx + 20, cy + 29, 2, 2, '#d97886');
      rect(ctx, cx - 15, cy + 29, 30, 2, SP.shade(skin, -0.24));
    } else {
      rect(ctx, cx - 16, cy + 33, 32, 5, '#6b3a30');
      rect(ctx, cx - 12, cy + 34, 24, 2, '#8b5a4c');
      rect(ctx, cx - 22, cy + 28, 6, 5, '#6b3a30'); rect(ctx, cx + 16, cy + 28, 6, 5, '#6b3a30');
      rect(ctx, cx - 22, cy + 28, 2, 2, '#8b5a4c'); rect(ctx, cx + 20, cy + 28, 2, 2, '#8b5a4c');
    }
    const canFacial = !a.female && !a.beard && role !== 'librarian' && role !== 'operator' && role !== 'supreme';
    const fh = canFacial
      ? (a.facialHair || ((a.seed || 0) % 7 === 0 ? 'full' : ((a.seed || 0) % 11 === 0 ? 'mustache' : 'none')))
      : 'none';
    const hHi = SP.shade(hair, 0.1);
    if (fh === 'full') {
      rect(ctx, cx - 54, cy + 14, 10, 32, hair); rect(ctx, cx + 44, cy + 14, 10, 32, hair);
      rect(ctx, cx - 46, cy + 36, 92, 14, hair); rect(ctx, cx - 34, cy + 50, 68, 10, hair);
      rect(ctx, cx - 34, cy + 38, 20, 4, hHi);
      rect(ctx, cx - 18, cy + 30, 36, 8, '#6b3a30');
      rect(ctx, cx - 24, cy + 24, 48, 8, hair); rect(ctx, cx - 30, cy + 26, 8, 5, hair); rect(ctx, cx + 22, cy + 26, 8, 5, hair);
    } else if (fh === 'stubble') {
      rect(ctx, cx - 48, cy + 28, 96, 6, SP.rgba(hair, 0.32));
      rect(ctx, cx - 44, cy + 34, 88, 8, SP.rgba(hair, 0.26));
      rect(ctx, cx - 52, cy + 18, 8, 26, SP.rgba(hair, 0.24)); rect(ctx, cx + 44, cy + 18, 8, 26, SP.rgba(hair, 0.24));
      for (let i = 0; i < 6; i++) rect(ctx, cx - 34 + i * 12, cy + 42 + (i % 2) * 3, 4, 2, SP.rgba(hair, 0.4));
    } else if (fh === 'goatee') {
      rect(ctx, cx - 22, cy + 24, 44, 8, hair); rect(ctx, cx - 28, cy + 26, 8, 5, hair); rect(ctx, cx + 20, cy + 26, 8, 5, hair);
      rect(ctx, cx - 16, cy + 44, 32, 12, hair); rect(ctx, cx - 10, cy + 56, 20, 6, SP.shade(hair, -0.2));
      rect(ctx, cx - 12, cy + 46, 16, 4, hHi);
    } else if (fh === 'mustache') {
      rect(ctx, cx - 22, cy + 24, 44, 8, hair); rect(ctx, cx - 28, cy + 26, 8, 5, hair); rect(ctx, cx + 20, cy + 26, 8, 5, hair);
      rect(ctx, cx - 18, cy + 24, 20, 3, hHi);
    } else if (fh === 'walrus') {
      rect(ctx, cx - 26, cy + 22, 52, 10, hair); rect(ctx, cx - 34, cy + 26, 10, 10, hair); rect(ctx, cx + 24, cy + 26, 10, 10, hair);
      rect(ctx, cx - 14, cy + 32, 28, 4, hair); rect(ctx, cx - 10, cy + 22, 20, 3, hHi);
    } else if (fh === 'sideburns') {
      rect(ctx, cx - 56, cy + 8, 10, 26, hair); rect(ctx, cx + 46, cy + 8, 10, 26, hair);
      rect(ctx, cx - 54, cy + 6, 6, 6, hHi); rect(ctx, cx + 48, cy + 6, 6, 6, hHi);
      rect(ctx, cx - 48, cy + 32, 8, 4, SP.rgba(hair, 0.35)); rect(ctx, cx + 40, cy + 32, 8, 4, SP.rgba(hair, 0.35));
    } else if (fh === 'chin') {
      rect(ctx, cx - 54, cy + 14, 10, 32, hair); rect(ctx, cx + 44, cy + 14, 10, 32, hair);
      rect(ctx, cx - 46, cy + 42, 92, 10, hair); rect(ctx, cx - 34, cy + 52, 68, 8, SP.shade(hair, -0.15));
      rect(ctx, cx - 14, cy + 44, 28, 4, hHi);
    }
  }

  function drawRobotFace(ctx, cx, cy, app, opts) {
    const a = app || {}; const t = (opts && opts.t) || 0; const out = SP.OUTLINE;
    const reduced = SP.isReducedMotion ? SP.isReducedMotion() : false;
    const metal = '#c8d1de'; const metalHi = '#e8eef4'; const metalMid = '#d6dee8'; const metalSh = '#8f9bb0'; const metalDk = '#5f6c7d';
    const accent = a.accent || '#e0b25c';
    // shoulders / torso with bevels, seams and rim light
    rect(ctx, cx - 72, cy + 66, 144, 74, out);
    rect(ctx, cx - 69, cy + 68, 138, 72, metalSh);
    rect(ctx, cx - 69, cy + 68, 138, 8, metal);
    rect(ctx, cx - 69, cy + 68, 52, 4, metalHi);
    rect(ctx, cx - 69, cy + 68, 16, 72, metalDk);
    rect(ctx, cx + 53, cy + 68, 16, 72, metalDk);
    rect(ctx, cx + 50, cy + 70, 3, 64, SP.shade(metalDk, 0.22));
    rect(ctx, cx - 50, cy + 78, 2, 54, SP.shade(metalSh, -0.28));
    rect(ctx, cx + 40, cy + 84, 2, 46, SP.shade(metalSh, -0.34));
    for (const [rx, ry] of [[-58, 76], [-58, 126], [52, 76], [52, 126]]) {
      rect(ctx, cx + rx, cy + ry, 5, 5, out); rect(ctx, cx + rx + 1, cy + ry + 1, 3, 3, metalMid); rect(ctx, cx + rx + 1, cy + ry + 1, 1, 1, metalHi);
    }
    rect(ctx, cx - 26, cy + 82, 52, 40, out);
    rect(ctx, cx - 23, cy + 84, 46, 36, '#2b3444');
    rect(ctx, cx - 23, cy + 84, 46, 3, '#42536e');
    rect(ctx, cx - 23, cy + 84, 4, 36, metalDk);
    rect(ctx, cx + 19, cy + 84, 4, 36, '#1c2433');
    rect(ctx, cx - 18, cy + 89, 36, 10, '#101a2c');
    for (let i = 0; i < 3; i++) rect(ctx, cx - 14 + i * 11, cy + 92, 6, 4, ['#5fe3ff', '#f2c14e', '#67d17a'][i]);
    rect(ctx, cx - 16, cy + 104, 32, 4, accent);
    rect(ctx, cx - 14, cy + 104, 12, 1, SP.shade(accent, 0.35));
    for (let i = 0; i < 4; i++) rect(ctx, cx - 14 + i * 8, cy + 111, 5, 2, '#1c2433');
    // neck
    rect(ctx, cx - 16, cy + 42, 32, 28, out);
    rect(ctx, cx - 12, cy + 44, 24, 24, metalDk);
    rect(ctx, cx - 8, cy + 48, 16, 4, metalSh);
    rect(ctx, cx - 12, cy + 44, 4, 24, SP.shade(metalDk, 0.22));
    for (let i = 0; i < 3; i++) rect(ctx, cx - 9, cy + 54 + i * 5, 18, 1, '#3c485c');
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
    // head casing with layered panels, seams, rivets highlight and rim light
    rect(ctx, cx - 62, cy - 72, 124, 116, out);
    rect(ctx, cx - 58, cy - 68, 116, 108, metal);
    rect(ctx, cx - 58, cy - 68, 116, 8, metalHi);
    rect(ctx, cx - 58, cy - 68, 46, 3, SP.shade(metalHi, 0.3));
    rect(ctx, cx - 58, cy + 30, 116, 10, metalSh);
    rect(ctx, cx - 58, cy + 30, 116, 3, metalDk);
    rect(ctx, cx - 58, cy - 60, 8, 88, metalHi);
    rect(ctx, cx + 50, cy - 60, 8, 88, metalSh);
    rect(ctx, cx + 52, cy - 60, 3, 88, metalDk);
    rect(ctx, cx - 58, cy - 14, 12, 2, SP.shade(metal, -0.2));
    rect(ctx, cx + 44, cy - 14, 14, 2, SP.shade(metal, -0.24));
    rect(ctx, cx - 36, cy - 66, 2, 14, SP.shade(metal, -0.18)); rect(ctx, cx + 34, cy - 66, 2, 14, SP.shade(metal, -0.22));
    // rivets
    for (const [rx, ry] of [[-50, -60], [46, -60], [-50, 24], [46, 24]]) { rect(ctx, cx + rx, cy + ry, 5, 5, out); rect(ctx, cx + rx + 1, cy + ry + 1, 3, 3, metalDk); rect(ctx, cx + rx + 1, cy + ry + 1, 1, 1, metalHi); }
    // visor screen: glass reflection, inner bezel, scanline
    rect(ctx, cx - 48, cy - 54, 96, 68, out);
    rect(ctx, cx - 44, cy - 50, 88, 60, '#101a2c');
    rect(ctx, cx - 44, cy - 50, 88, 4, '#1d2b45');
    rect(ctx, cx - 44, cy - 50, 3, 56, '#0b1322');
    rect(ctx, cx - 38, cy - 46, 22, 2, 'rgba(140,205,255,0.22)');
    rect(ctx, cx - 30, cy - 44, 10, 1, 'rgba(140,205,255,0.14)');
    const scanY = reduced ? 0 : Math.floor(t / 180) % 8;
    rect(ctx, cx - 40, cy - 44 + scanY, 80, 1, 'rgba(95,227,255,0.12)');
    // glowing eyes with halo
    const eyeBlink = !reduced && Math.floor(t / 150 + 2) % 44 === 0;
    if (eyeBlink) {
      rect(ctx, cx - 32, cy - 22, 20, 5, '#5fe3ff'); rect(ctx, cx + 12, cy - 22, 20, 5, '#5fe3ff');
    } else {
      const look = reduced ? 0 : Math.floor(t / 1400) % 3 - 1;
      rect(ctx, cx - 36 + look, cy - 30, 28, 18, 'rgba(95,227,255,0.16)');
      rect(ctx, cx + 8 + look, cy - 30, 28, 18, 'rgba(95,227,255,0.16)');
      rect(ctx, cx - 34 + look, cy - 28, 24, 14, '#5fe3ff');
      rect(ctx, cx + 10 + look, cy - 28, 24, 14, '#5fe3ff');
      rect(ctx, cx - 30 + look, cy - 26, 8, 5, '#d8fbff');
      rect(ctx, cx + 14 + look, cy - 26, 8, 5, '#d8fbff');
      rect(ctx, cx - 34 + look, cy - 14, 24, 3, '#2f8fbf');
      rect(ctx, cx + 10 + look, cy - 14, 24, 3, '#2f8fbf');
    }
    // speaker mouth LEDs
    const talk = Boolean(opts && opts.talking) && !reduced;
    for (let i = 0; i < 6; i++) {
      const hgt = talk ? 5 + (Math.floor(t / 110 + i) % 2) * 5 : 5;
      rect(ctx, cx - 28 + i * 10, cy - 2, 6, hgt, i % 2 ? '#5fe3ff' : '#67d17a');
    }
    // chin grille
    rect(ctx, cx - 26, cy + 18, 52, 5, metalDk);
    rect(ctx, cx - 26, cy + 18, 52, 1, SP.shade(metalDk, 0.25));
    for (let i = 0; i < 6; i++) rect(ctx, cx - 22 + i * 8, cy + 19, 3, 3, '#101a2c');
    // status decal + antenna pulse
    rect(ctx, cx + 34, cy - 66, 16, 6, accent);
    rect(ctx, cx + 36, cy - 64, 12, 2, '#fff3c4');
    rect(ctx, cx + 36, cy - 64, 4, 1, '#ffffff');
    rect(ctx, cx - 56, cy + 34, 112, 2, SP.shade(metalSh, 0.24));
    const pulse = reduced || Math.floor(t / 420) % 2 === 0;
    rect(ctx, cx - 7, cy - 94, 14, 8, pulse ? '#e0645a' : '#a8433b');
    rect(ctx, cx - 5, cy - 92, 4, 3, pulse ? '#ffb1a9' : '#d07a72');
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
    const ac = accent || th.gold;
    rect(ctx, x - 4, y - 4, w + 8, h + 8, 'rgba(8,6,10,0.42)');
    rect(ctx, x - 3, y - 3, w + 6, h + 6, SP.OUTLINE);
    rect(ctx, x, y, w, h, SP.mix(th.wallTop, '#101620', 0.18));
    rect(ctx, x, y, w, 4, ac);
    rect(ctx, x, y, w, 1, SP.shade(ac, 0.32));
    rect(ctx, x, y, 3, h, SP.shade(ac, -0.28));
    rect(ctx, x + 3, y + 4, w - 6, 2, 'rgba(255,255,255,0.08)');
    rect(ctx, x, y + h - 4, w, 4, SP.rgba('#000000', 0.22));
    rect(ctx, x + 4, y + h - 4, w - 8, 1, SP.rgba('#000000', 0.28));
    // pixel corners + rivets
    rect(ctx, x, y, 6, 6, th.gold); rect(ctx, x + w - 6, y, 6, 6, th.gold);
    rect(ctx, x, y + h - 6, 6, 6, th.goldDark); rect(ctx, x + w - 6, y + h - 6, 6, 6, th.goldDark);
    rect(ctx, x + 1, y + 1, 2, 2, SP.shade(th.gold, 0.35)); rect(ctx, x + w - 4, y + 1, 2, 2, SP.shade(th.gold, 0.35));
    rect(ctx, x + 7, y + h - 5, 2, 2, SP.shade(th.goldDark, -0.3)); rect(ctx, x + w - 9, y + h - 5, 2, 2, SP.shade(th.goldDark, -0.3));
  }

  function sceneTitle(ctx, text, x, y, th, color) {
    SP.drawBadge(ctx, text, x, y, { align: 'left', bg: '#1b2330', border: th.goldDark, color: '#fff3e0', accent: color || th.gold, scale: 2, maxChars: 22, padX: 4, padY: 2, shadow: false });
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
    pixelLimb(ctx, sx - 1, sy, wx - 1, wy, 5, SP.shade(sleeve, 0.26));
    pixelLimb(ctx, sx + 4, sy, wx + 4, wy, 4, SP.shade(sleeve, -0.24));
    // elbow fold shading along the arm
    const mx = Math.round((sx + wx) / 2); const my = Math.round((sy + wy) / 2);
    rect(ctx, mx - 6, my - 2, 12, 2, SP.shade(sleeve, -0.18));
    rect(ctx, mx - 4, my + 1, 9, 1, SP.shade(sleeve, 0.2));
    // cuff at the wrist, same visual scale as the hand
    rect(ctx, wx - 13, wy - 2, 26, 12, SP.OUTLINE);
    rect(ctx, wx - 10, wy, 20, 8, SP.shade(sleeve, 0.36));
    rect(ctx, wx - 10, wy, 20, 2, SP.shade(sleeve, 0.5));
    rect(ctx, wx - 10, wy + 6, 20, 2, SP.shade(sleeve, -0.22));
  }

  function drawHand(ctx, hx, hy, app, side, opts) {
    const o = opts || {};
    const a = app || {};
    const t = o.t || 0;
    const reduced = SP.isReducedMotion ? SP.isReducedMotion() : false;
    const skin = a.skin || '#eab88f';
    const skinSh = SP.shade(skin, -0.2); const skinDk = SP.shade(skin, -0.32); const skinHi = SP.shade(skin, 0.16); const out = SP.OUTLINE;
    const px = Math.round(hx); const py = Math.round(hy);
    // wrist shadow on the palm/cuff
    rect(ctx, px - 12, py + 7, 24, 4, 'rgba(20,14,10,0.18)');
    const tapOff = o.tap && !reduced ? Math.round(Math.sin(t / 110 + (side > 0 ? 1.7 : 0)) * 2) : 0;
    // four fingers (behind palm top) with knuckle + nail highlight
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
      rect(ctx, fx + 1, py - 9 + off, 4, 1, skinSh);
      rect(ctx, fx + 2, py - 17 + off, 2, 2, SP.shade(skin, 0.3));
    }
    // palm with heel shadow, tendon highlight and crease
    rect(ctx, px - 15, py - 8, 30, 21, out);
    rect(ctx, px - 12, py - 6, 24, 17, skin);
    rect(ctx, px - 12, py - 6, 24, 4, skinHi);
    rect(ctx, px - 12, py - 6, 8, 3, SP.shade(skin, 0.3));
    rect(ctx, px - 12, py + 8, 24, 3, skinSh);
    rect(ctx, px - 8, py + 9, 16, 2, skinDk);
    rect(ctx, px - 10, py + 2, 20, 2, SP.rgba(skinSh, 0.55));
    rect(ctx, px + 2, py + 1, 6, 1, SP.shade(skin, 0.1));
    rect(ctx, px - 5, py + 4, 3, 3, skinSh);
    // thumb
    if (side < 0) { rect(ctx, px + 12, py - 4, 9, 10, out); rect(ctx, px + 14, py - 2, 5, 6, skin); rect(ctx, px + 14, py - 2, 5, 2, skinHi); rect(ctx, px + 17, py - 1, 2, 2, SP.shade(skin, 0.28)); }
    else { rect(ctx, px - 21, py - 4, 9, 10, out); rect(ctx, px - 19, py - 2, 5, 6, skin); rect(ctx, px - 19, py - 2, 5, 2, skinHi); rect(ctx, px - 16, py - 1, 2, 2, SP.shade(skin, 0.28)); }
    if (o.grip) { rect(ctx, px - 11, py - 2, 22, 4, out); rect(ctx, px - 10, py - 1, 20, 2, skinSh); rect(ctx, px - 8, py - 1, 8, 1, SP.shade(skin, 0.14)); }
  }

  function drawKeyboard(ctx, cx, top, t) {
    const w = 166; const x = Math.round(cx - w / 2); const y = Math.round(top);
    rect(ctx, x - 4, y - 4, w + 8, 40, SP.OUTLINE);
    rect(ctx, x, y, w, 32, '#cbd3de');
    rect(ctx, x, y, w, 5, '#edf1f6');
    rect(ctx, x, y, w, 1, '#ffffff');
    rect(ctx, x, y + 28, w, 4, '#8f9db0');
    rect(ctx, x, y + 5, 6, 24, '#bcc7d5');
    rect(ctx, x + w - 4, y + 5, 4, 24, '#aebac9');
    const reduced = SP.isReducedMotion ? SP.isReducedMotion() : false;
    const press = reduced ? -1 : Math.floor(t / 130) % 120;
    const press2 = reduced ? -1 : (press + 47) % 120;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        const kx = x + 6 + c * 13; const ky = y + 8 + r * 7;
        const idx = r * 12 + c;
        const down = idx === press || idx === press2;
        rect(ctx, kx, ky + (down ? 1 : 0), 10, 5, down ? '#7f8ea3' : '#f4f7fb');
        rect(ctx, kx, ky + (down ? 1 : 0), 10, 1, down ? '#a9b5c5' : '#ffffff');
        rect(ctx, kx, ky + (down ? 5 : 4), 10, 1, down ? '#5f6c7d' : '#c2ccd8');
        if (!down && (idx % 7 === 0)) rect(ctx, kx + 2, ky + 2, 2, 1, '#dbe3ec');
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
    const cover = o.cover || '#8f3c3c';
    // v12: desk surface, warm lamp pool and page depth behind the book
    rect(ctx, bx - 26, by + bh + 2, bw + 52, 34, 'rgba(18,12,10,0.18)');
    rect(ctx, bx - 30, by + bh + 8, bw + 60, 20, SP.mix('#6b4328', '#2a1a10', 0.35));
    rect(ctx, bx - 30, by + bh + 8, bw + 60, 3, SP.shade('#6b4328', 0.28));
    for (let gx = bx - 20; gx < bx + bw + 26; gx += 34) rect(ctx, gx, by + bh + 14, 20, 1, 'rgba(255,220,160,0.16)');
    rect(ctx, bx - 6, by + bh + 2, bw + 12, 6, 'rgba(0,0,0,0.25)');
    drawArm(ctx, sc, app, -1, bx - 2, by + 96, { t });
    drawArm(ctx, sc, app, 1, bx + bw + 2, by + 96, { t });
    // page stack edges (3-tone layers)
    rect(ctx, bx - 4, by - 4, bw + 8, bh + 8, SP.OUTLINE);
    rect(ctx, bx - 2, by - 2, bw + 4, bh + 4, SP.shade(cover, -0.2));
    rect(ctx, bx, by, bw, bh, cover);
    rect(ctx, bx, by, bw, 3, SP.shade(cover, 0.28));
    rect(ctx, bx, by + bh - 4, bw, 4, SP.shade(cover, -0.32));
    rect(ctx, bx + 2, by + bh - 2, bw - 4, 2, '#d9cdb8');
    rect(ctx, bx + 2, by + bh, bw - 4, 2, '#b9a98c');
    for (let k = 0; k < 3; k++) {
      rect(ctx, bx + 6 + k * 2, by + 4 + k, bw - 12 - k * 4, 1, k === 0 ? '#fffaf0' : '#eadfc8');
    }
    rect(ctx, bx + 3, by + 3, bw - 6, bh - 6, '#f4eddc');
    rect(ctx, bx + 3, by + 3, bw - 6, 6, '#fffaf0');
    rect(ctx, bx + 3, by + bh - 8, bw - 6, 5, SP.shade('#f4eddc', -0.14));
    rect(ctx, bx + bw - 8, by + 4, 4, bh - 8, SP.rgba('#3a2a1e', 0.18));
    // spine + gutter shading
    rect(ctx, sc.cx - 7, by + 3, 14, bh - 6, SP.rgba('#3a2a1e', 0.22));
    rect(ctx, sc.cx - 5, by + 3, 10, bh - 6, '#b9a98c');
    rect(ctx, sc.cx - 1, by + 3, 2, bh - 6, '#8f7b60');
    rect(ctx, sc.cx - 5, by + 3, 2, bh - 6, '#d9cdb8');
    for (let i = 0; i < 7; i++) {
      const ly = by + 17 + i * 14;
      const lw = 68 - (i % 3) * 11;
      const rw = 68 - ((i + 1) % 3) * 9;
      rect(ctx, bx + 18, ly, lw, 4, '#6b5b4a');
      rect(ctx, bx + 18, ly, Math.max(10, lw - 14), 1, '#8f7b60');
      rect(ctx, bx + 18 + lw - 8, ly + 3, 8, 1, SP.rgba('#3a2a1e', 0.35));
      rect(ctx, bx + bw - 86, ly, rw, 4, '#6b5b4a');
      rect(ctx, bx + bw - 86, ly, Math.max(10, rw - 12), 1, '#8f7b60');
      if (i === 0 && !o.glow) { rect(ctx, bx + 18, ly - 1, 9, 10, SP.shade(cover, -0.15)); rect(ctx, bx + 20, ly + 1, 5, 6, SP.shade(cover, 0.3)); }
      if (i === 2 || i === 5) rect(ctx, bx + 22, ly - 2, 26 + i * 7, 8, 'rgba(242,193,78,0.5)');
      if (i === 4) rect(ctx, bx + bw - 60, ly - 2, 28, 8, 'rgba(99,179,237,0.48)');
    }
    // page numbers, corner curl, bookmark ribbon
    rect(ctx, bx + 56, by + bh - 10, 12, 2, '#9a8a72'); rect(ctx, bx + bw - 70, by + bh - 10, 12, 2, '#9a8a72');
    rect(ctx, bx + bw - 15, by + bh - 16, 11, 11, '#eadfc8'); rect(ctx, bx + bw - 11, by + bh - 12, 7, 7, '#d9cdb8');
    rect(ctx, sc.cx + 3, by + bh - 4, 6, 18, '#c0504d'); rect(ctx, sc.cx + 3, by + bh + 8, 6, 6, '#a33f3c');
    rect(ctx, sc.cx + 4, by + bh - 4, 2, 14, '#e07a70');
    const flip = SP.isReducedMotion() ? 0 : Math.floor(t / 900) % 4;
    if (flip === 2) {
      rect(ctx, sc.cx - 2, by - 14, 50, 28, SP.OUTLINE);
      rect(ctx, sc.cx + 2, by - 10, 42, 23, '#fffaf0');
      rect(ctx, sc.cx + 4, by - 8, 38, 2, '#d9cdb8');
      rect(ctx, sc.cx + 4, by + 1, 30, 1, '#6b5b4a'); rect(ctx, sc.cx + 4, by + 5, 24, 1, '#8f7b60');
      rect(ctx, sc.cx + 40, by - 3, 6, 10, '#d9cdb8');
      rect(ctx, sc.cx + 2, by + 8, 42, 3, 'rgba(0,0,0,0.18)');
    }
    drawHand(ctx, bx - 2, by + 96, app, -1, { t, grip: true });
    drawHand(ctx, bx + bw + 2, by + 96, app, 1, { t, grip: true });
    if (o.glow) { ctx.save(); ctx.globalAlpha = 0.16 + 0.16 * Math.sin(t / 250); rect(ctx, bx, by, bw, bh, '#ffe06a'); ctx.restore(); }
    if (o.badge) {
      SP.drawBadge(ctx, o.badge, sc.cx, by - 36, {
        align: 'center', bg: o.badgeBg || '#173a4d', border: o.badgeBorder || '#63b3ed',
        color: '#d8f2ff', scale: 2, maxChars: 13, padX: 4, padY: 2
      });
    }
  }

  function eatPOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    // v12: dining table edge + placemat + rim light
    rect(ctx, cx - 116, base - 12, 232, 24, SP.OUTLINE);
    rect(ctx, cx - 112, base - 9, 224, 18, SP.mix('#9a6a3f', '#3a2416', 0.25));
    rect(ctx, cx - 112, base - 9, 224, 4, SP.shade('#9a6a3f', 0.3));
    rect(ctx, cx - 112, base + 6, 224, 3, '#5a3823');
    for (let gx = cx - 100; gx < cx + 100; gx += 36) rect(ctx, gx, base - 1, 22, 1, 'rgba(255,220,160,0.16)');
    rect(ctx, cx - 80, base - 20, 160, 20, 'rgba(20,14,10,0.22)');
    rect(ctx, cx - 78, base - 22, 156, 18, SP.OUTLINE);
    rect(ctx, cx - 76, base - 20, 152, 14, '#c0504d');
    rect(ctx, cx - 74, base - 20, 148, 3, SP.shade('#c0504d', 0.28));
    for (let i = 0; i < 8; i++) rect(ctx, cx - 66 + i * 18, base - 16, 8, 2, 'rgba(255,247,230,0.4)');
    drawArm(ctx, sc, app, -1, cx - 72, base - 10, { t });
    const lift = (Math.sin(t / 520) + 1) / 2;
    const hx = cx + 34; const hy = base - 32 - Math.round(lift * 34);
    drawArm(ctx, sc, app, 1, hx, hy, { t });
    // plate: 3-tone rim + inner well + shadow
    rect(ctx, cx - 64, base - 17, 128, 24, SP.OUTLINE);
    rect(ctx, cx - 60, base - 15, 120, 20, '#d7dee6');
    rect(ctx, cx - 60, base - 15, 120, 4, '#f4f7fa');
    rect(ctx, cx - 60, base + 2, 120, 3, '#9aa8b6');
    rect(ctx, cx - 46, base - 13, 92, 12, '#eef2f5');
    rect(ctx, cx - 46, base - 13, 92, 2, '#ffffff');
    rect(ctx, cx - 42, base - 2, 84, 2, '#b9c4cf');
    // rice + curry + veg with highlights/shade
    rect(ctx, cx - 32, base - 36, 54, 26, SP.OUTLINE);
    rect(ctx, cx - 30, base - 34, 50, 22, '#e8c17a');
    rect(ctx, cx - 30, base - 34, 50, 5, '#f7dca2');
    rect(ctx, cx - 30, base - 29, 50, 4, '#7fbf6a');
    rect(ctx, cx - 30, base - 25, 50, 3, '#c95a4e');
    rect(ctx, cx - 28, base - 16, 46, 4, '#b98b45');
    for (let i = 0; i < 7; i++) rect(ctx, cx - 24 + i * 6, base - 30 + (i % 3), 2, 2, i % 2 ? '#5da34f' : '#e07a5f');
    rect(ctx, cx - 22, base - 32, 12, 2, '#fff3d4'); rect(ctx, cx + 12, base - 22, 8, 2, '#f2d49a');
    // glass of water + napkin
    rect(ctx, cx + 62, base - 34, 16, 26, SP.OUTLINE);
    rect(ctx, cx + 64, base - 32, 12, 22, 'rgba(191,231,251,0.75)');
    rect(ctx, cx + 64, base - 32, 12, 4, '#e6f6ff');
    rect(ctx, cx + 66, base - 26, 3, 12, 'rgba(255,255,255,0.55)');
    rect(ctx, cx + 64, base - 12, 12, 2, '#8fd3e6');
    rect(ctx, cx + 84, base - 12, 16, 12, SP.OUTLINE); rect(ctx, cx + 85, base - 11, 14, 10, '#fffaf0');
    rect(ctx, cx + 85, base - 11, 14, 2, '#e8dfce'); rect(ctx, cx + 88, base - 6, 8, 1, '#c9bda8');
    // steam wisps
    if (!SP.isReducedMotion()) {
      for (let i = 0; i < 3; i++) {
        const sy = base - 52 - ((Math.floor(t / 360) + i * 5) % 16);
        rect(ctx, cx - 16 + i * 12 + Math.round(Math.sin(t / 380 + i) * 2), sy, 3, 7, 'rgba(255,255,255,0.4)');
      }
    }
    drawHand(ctx, cx - 72, base - 10, app, -1, { t });
    // fork + bite lifted toward the camera/mouth
    rect(ctx, hx - 2, hy - 36, 5, 25, SP.OUTLINE);
    rect(ctx, hx, hy - 34, 1, 21, '#c9d2dc');
    rect(ctx, hx + 1, hy - 33, 1, 18, '#f4f7fa');
    rect(ctx, hx - 10, hy - 46, 20, 4, SP.OUTLINE);
    rect(ctx, hx - 8, hy - 45, 16, 1, '#e6ecf2');
    rect(ctx, hx - 8, hy - 51, 4, 6, '#c9d2dc');
    rect(ctx, hx - 1, hy - 51, 4, 6, '#c9d2dc');
    rect(ctx, hx + 7, hy - 51, 4, 6, '#c9d2dc');
    rect(ctx, hx - 8, hy - 51, 1, 6, '#f4f7fa'); rect(ctx, hx - 1, hy - 51, 1, 5, '#f4f7fa'); rect(ctx, hx + 7, hy - 51, 1, 5, '#f4f7fa');
    rect(ctx, hx - 9, hy - 52, 19, 11, SP.OUTLINE);
    rect(ctx, hx - 6, hy - 50, 13, 7, '#e8c17a');
    rect(ctx, hx - 6, hy - 50, 13, 2, '#f2d49a');
    rect(ctx, hx - 4, hy - 47, 9, 2, '#c95a4e');
    drawHand(ctx, hx, hy, app, 1, { t, grip: true });
  }

  function coffeePOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    const sip = Math.max(0, Math.sin(t / 700)) * 6;
    // v12: counter edge, coaster, side plate and sugar jar
    rect(ctx, cx - 118, base - 8, 236, 20, SP.OUTLINE);
    rect(ctx, cx - 114, base - 6, 228, 16, '#b98a5f');
    rect(ctx, cx - 114, base - 6, 228, 4, '#d8a77a');
    rect(ctx, cx - 114, base + 7, 228, 3, '#8a5f3f');
    rect(ctx, cx - 70, base - 14, 52, 12, 'rgba(20,14,10,0.18)');
    rect(ctx, cx + 36, base - 42, 22, 38, SP.OUTLINE);
    rect(ctx, cx + 38, base - 40, 18, 34, '#e8e1d1');
    rect(ctx, cx + 38, base - 40, 18, 4, '#fffaf0');
    rect(ctx, cx + 38, base - 26, 18, 2, '#c0504d');
    rect(ctx, cx + 42, base - 36, 4, 22, 'rgba(255,255,255,0.35)');
    rect(ctx, cx + 40, base - 48, 14, 8, SP.OUTLINE); rect(ctx, cx + 41, base - 47, 12, 6, '#b9842c'); rect(ctx, cx + 43, base - 46, 8, 2, '#ffe06a');
    drawArm(ctx, sc, app, 1, cx + 30, base - 24 - sip, { t });
    drawArm(ctx, sc, app, -1, cx - 70, base - 8, { t });
    // saucer + coffee ring
    rect(ctx, cx - 44, base - 6, 66, 8, SP.OUTLINE);
    rect(ctx, cx - 41, base - 5, 60, 5, '#cfd8e0'); rect(ctx, cx - 36, base - 5, 50, 2, '#eef2f5');
    drawBigMug(ctx, cx - 12, base - sip, '#e8e1d1', t);
    // notebook + pen peek on left
    rect(ctx, cx - 86, base - 14, 50, 18, SP.OUTLINE); rect(ctx, cx - 83, base - 12, 44, 14, '#c9a16b'); rect(ctx, cx - 83, base - 12, 44, 3, '#e2c18a');
    for (let i = 0; i < 3; i++) rect(ctx, cx - 78, base - 7 + i * 4, 28 - i * 4, 1, '#7a5a3c');
    rect(ctx, cx - 44, base - 12, 4, 14, '#3f7cac');
    drawHand(ctx, cx - 70, base - 8, app, -1, { t });
    drawHand(ctx, cx + 30, base - 24 - sip, app, 1, { t, grip: true });
  }

  function gamepadHands(ctx, sc, app, t) {
    const gx = sc.cx - 74; const gy = sc.baseY - 50;
    const press = SP.isReducedMotion() ? -1 : Math.floor(t / 140) % 4;
    // v12: controller glow rim + desk shadow + cable
    rect(ctx, gx - 10, gy + 42, 168, 6, 'rgba(18,12,10,0.22)');
    rect(ctx, gx + 66, gy + 36, 14, 14, '#141824');
    rect(ctx, gx + 72, gy + 46, 4, 12, SP.OUTLINE);
    rect(ctx, gx + 72, gy + 46, 2, 10, '#3b4a60');
    drawArm(ctx, sc, app, -1, gx + 6, gy + 28, { t });
    drawArm(ctx, sc, app, 1, gx + 142, gy + 28, { t });
    rect(ctx, gx - 4, gy - 6, 156, 46, SP.OUTLINE);
    rect(ctx, gx, gy - 2, 148, 38, '#2b2f3d');
    rect(ctx, gx, gy - 2, 148, 5, '#474e63');
    rect(ctx, gx, gy + 32, 148, 4, '#1b1f2b');
    rect(ctx, gx + 4, gy + 30, 140, 2, '#5a6378');
    rect(ctx, gx - 10, gy + 14, 26, 28, SP.OUTLINE); rect(ctx, gx - 7, gy + 16, 20, 24, '#2b2f3d');
    rect(ctx, gx - 7, gy + 16, 20, 4, '#3f4557');
    rect(ctx, gx + 132, gy + 14, 26, 28, SP.OUTLINE); rect(ctx, gx + 135, gy + 16, 20, 24, '#2b2f3d');
    rect(ctx, gx + 135, gy + 16, 20, 4, '#3f4557');
    // shoulder bumpers
    rect(ctx, gx + 8, gy - 8, 34, 5, SP.OUTLINE); rect(ctx, gx + 10, gy - 7, 30, 3, '#4a5268');
    rect(ctx, gx + 106, gy - 8, 34, 5, SP.OUTLINE); rect(ctx, gx + 108, gy - 7, 30, 3, '#4a5268');
    // D-pad with bevel highlight
    rect(ctx, gx + 18, gy + 12, 22, 8, '#1d2230');
    rect(ctx, gx + 25, gy + 5, 8, 22, '#1d2230');
    rect(ctx, gx + 20, gy + 14, 18, 2, '#4a5268');
    rect(ctx, gx + 27, gy + 7, 2, 18, '#4a5268');
    // analog sticks
    for (const [sx, sy] of [[gx + 58, gy + 10], [gx + 96, gy + 10]]) {
      rect(ctx, sx, sy, 12, 12, '#1a1e2a'); rect(ctx, sx + 2, sy + 2, 8, 8, '#3a4250'); rect(ctx, sx + 3, sy + 3, 3, 3, '#5a6378');
    }
    // center buttons + speaker holes
    rect(ctx, gx + 73, gy + 20, 6, 6, '#3f4557'); rect(ctx, gx + 81, gy + 20, 6, 6, '#3f4557');
    rect(ctx, gx + 74, gy + 21, 4, 1, '#8b94a8'); rect(ctx, gx + 82, gy + 21, 4, 1, '#8b94a8');
    for (let i = 0; i < 4; i++) rect(ctx, gx + 43 + i * 4, gy + 24, 2, 2, '#1a1e2a');
    const cols = ['#e0645a', '#f2c14e', '#67d17a', '#5fe3ff'];
    for (let i = 0; i < 4; i++) {
      const bx = gx + 98 + (i % 2) * 18; const by = gy + 6 + Math.floor(i / 2) * 14;
      const dy = press === i ? 2 : 0;
      rect(ctx, bx - 1, by - 1 + dy, 15, 12, '#161a25');
      rect(ctx, bx, by + dy, 13, 10, cols[i]);
      rect(ctx, bx, by + dy, 13, 3, SP.shade(cols[i], 0.3));
      rect(ctx, bx, by + 7 + dy, 13, 2, SP.shade(cols[i], -0.25));
      if (press === i && !SP.isReducedMotion()) rect(ctx, bx + 2, by - 4, 9, 2, 'rgba(255,255,255,0.35)');
    }
    // screen glow reflection on the controller shell
    rect(ctx, gx + 40, gy + 2, 68, 4, 'rgba(120,200,255,0.12)');
    drawHand(ctx, gx + 6, gy + 28, app, -1, { t, tap: press === 0 || press === 1, grip: true });
    drawHand(ctx, gx + 142, gy + 28, app, 1, { t, tap: press === 2 || press === 3, grip: true });
  }

  function phonePOV(ctx, sc, app, t, opts) {
    const o = opts || {};
    const cx = sc.cx; const base = sc.baseY;
    if (o.big) {
      const px = cx - 31; const py = sc.y + 116;
      // v12: hand shadow, side buttons and desk reflection behind the phone
      rect(ctx, px - 14, py + 118, 92, 10, 'rgba(18,12,10,0.22)');
      rect(ctx, px - 8, py + 6, 4, 12, SP.OUTLINE); rect(ctx, px - 8, py + 8, 3, 8, '#3a4250');
      rect(ctx, px + 66, py + 24, 4, 20, SP.OUTLINE); rect(ctx, px + 67, py + 26, 3, 16, '#3a4250');
      drawArm(ctx, sc, app, 1, px + 64, py + 82, { t });
      drawArm(ctx, sc, app, -1, px - 4, py + 104, { t });
      rect(ctx, px - 4, py - 4, 70, 126, SP.OUTLINE);
      rect(ctx, px, py, 62, 118, '#222a38');
      rect(ctx, px, py, 62, 3, '#3a4558');
      rect(ctx, px, py + 114, 62, 4, '#141a24');
      // screen with status bar, chat bubbles, input bar and camera notch
      rect(ctx, px + 5, py + 8, 52, 88, o.screen || '#9fd8f0');
      rect(ctx, px + 5, py + 8, 52, 6, 'rgba(20,30,44,0.32)');
      rect(ctx, px + 8, py + 10, 10, 2, '#d8f2ff'); rect(ctx, px + 46, py + 10, 8, 2, '#d8f2ff');
      rect(ctx, px + 24, py + 6, 14, 3, '#101620');
      rect(ctx, px + 8, py + 18, 26, 9, '#ffffff'); rect(ctx, px + 8, py + 18, 26, 2, '#e6f0f8');
      rect(ctx, px + 8, py + 19, 14, 1, '#6b8a9e');
      rect(ctx, px + 18, py + 31, 30, 9, '#3f8fb0'); rect(ctx, px + 18, py + 31, 30, 2, '#63b3ed');
      rect(ctx, px + 22, py + 33, 20, 1, '#d8f2ff');
      rect(ctx, px + 8, py + 44, 34, 9, '#ffffff'); rect(ctx, px + 8, py + 44, 34, 2, '#e6f0f8');
      rect(ctx, px + 8, py + 46, 24, 1, '#6b8a9e');
      rect(ctx, px + 8, py + 58, 20, 9, '#ffffff');
      rect(ctx, px + 8, py + 60, 12, 1, '#6b8a9e');
      rect(ctx, px + 10, py + 76, 42, 10, '#dfe9f1'); rect(ctx, px + 13, py + 79, 20, 2, '#7c8d9c');
      rect(ctx, px + 44, py + 78, 6, 5, '#3f8fb0');
      const dots = SP.isReducedMotion() ? 2 : 1 + (Math.floor(t / 380) % 3);
      for (let i = 0; i < dots; i++) rect(ctx, px + 24 + i * 5, py + 100, 3, 3, '#8fa8bb');
      rect(ctx, px + 22, py + 108, 18, 4, '#5c687b');
      // screen glare + ring waves
      rect(ctx, px + 7, py + 16, 4, 40, 'rgba(255,255,255,0.28)');
      drawHand(ctx, px + 64, py + 82, app, 1, { t, grip: true });
      drawHand(ctx, px - 4, py + 104, app, -1, { t, grip: true });
      SP.drawRingWaves(ctx, cx, py - 20, t);
    } else {
      const px = cx - 62; const py = base - 32;
      // v12: desk edge under the ringing phone + folder details
      rect(ctx, cx - 104, base - 8, 208, 14, SP.OUTLINE);
      rect(ctx, cx - 100, base - 6, 200, 10, '#b98a5f');
      rect(ctx, cx - 100, base - 6, 200, 3, '#d8a77a');
      drawArm(ctx, sc, app, -1, px - 10, py + 8, { t });
      drawArm(ctx, sc, app, 1, cx + 54, base - 28, { t });
      SP.drawPhone(ctx, cx - 30, base - 24, t, { ringing: true });
      rect(ctx, cx + 34, base - 40, 36, 22, SP.OUTLINE); rect(ctx, cx + 37, base - 37, 30, 16, '#e0b25c');
      rect(ctx, cx + 37, base - 37, 30, 4, '#c99541'); rect(ctx, cx + 40, base - 31, 18, 2, '#8a5a3c');
      rect(ctx, cx + 40, base - 26, 12, 1, '#b98b45');
      drawHand(ctx, px - 10, py + 8, app, -1, { t, grip: true });
      drawHand(ctx, cx + 54, base - 28, app, 1, { t, grip: true });
      SP.drawRingWaves(ctx, cx - 30, base - 32, t);
    }
  }

  function washPOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    const reduced = SP.isReducedMotion ? SP.isReducedMotion() : false;
    // v12: brushed-metal faucet with 3-tone chrome, handle and counter props
    rect(ctx, cx - 5, sc.y + 70, 10, 36, SP.OUTLINE);
    rect(ctx, cx - 2, sc.y + 72, 4, 32, '#c8d3dc');
    rect(ctx, cx - 2, sc.y + 72, 1, 28, '#eef4f8');
    rect(ctx, cx, sc.y + 74, 2, 28, '#96a7b6');
    rect(ctx, cx - 14, sc.y + 96, 28, 12, SP.OUTLINE);
    rect(ctx, cx - 11, sc.y + 98, 22, 8, '#c8d3dc');
    rect(ctx, cx - 11, sc.y + 98, 22, 2, '#eef4f8');
    rect(ctx, cx - 4, sc.y + 68, 8, 5, '#e6edf1');
    rect(ctx, cx - 22, sc.y + 86, 12, 4, '#8fa0b0'); rect(ctx, cx - 24, sc.y + 82, 5, 10, '#c8d3dc');
    for (let i = 0; i < 10; i++) {
      const wy = sc.y + 108 + ((Math.floor(t / 70) + i * 7) % 76);
      rect(ctx, cx - 4 + (i % 3) * 3, wy, 3, 8, '#8fe3f2');
      rect(ctx, cx - 3 + (i % 3) * 3, wy, 1, 6, '#d8f6ff');
    }
    // basin: rim, inner well, drain, splashback tiles
    rect(ctx, cx - 122, base - 2, 244, 34, SP.OUTLINE);
    rect(ctx, cx - 118, base + 2, 236, 26, '#dfe9ee');
    rect(ctx, cx - 118, base + 2, 236, 4, '#f6fafc');
    rect(ctx, cx - 104, base + 2, 208, 8, '#b9ccd5');
    rect(ctx, cx - 88, base + 10, 176, 12, '#8fa8b5');
    rect(ctx, cx - 88, base + 10, 176, 2, '#6f8797');
    rect(ctx, cx - 4, base + 18, 8, 4, '#5a7180');
    rect(ctx, cx - 122, base + 2, 6, 24, '#c8d3dc'); rect(ctx, cx + 116, base + 2, 6, 24, '#aab9c5');
    // soap dispenser + folded towel + small plant
    rect(ctx, cx + 128, base - 26, 16, 28, SP.OUTLINE); rect(ctx, cx + 130, base - 24, 12, 24, '#bfe7fb');
    rect(ctx, cx + 130, base - 24, 12, 4, '#e6f6ff'); rect(ctx, cx + 133, base - 34, 6, 10, '#9aa5b4');
    rect(ctx, cx + 134, base - 38, 8, 4, '#5f6c7d');
    rect(ctx, cx - 150, base - 14, 22, 16, SP.OUTLINE); rect(ctx, cx - 148, base - 12, 18, 12, '#fff7e6');
    rect(ctx, cx - 148, base - 6, 18, 2, '#e07a5f'); rect(ctx, cx - 148, base - 12, 18, 2, '#ffffff');
    for (let ty = sc.y + 36; ty < sc.y + 64; ty += 14) { rect(ctx, cx - 150, ty, 24, 1, 'rgba(127,169,184,0.35)'); }
    const hy = base - 26;
    const sleeve = SP.shade((app && app.shirt) || '#3f7cac', 0.1);
    drawArm(ctx, sc, app, -1, cx - 30, hy, { t, sleeve });
    drawArm(ctx, sc, app, 1, cx + 30, hy, { t, sleeve });
    drawHand(ctx, cx - 31, hy, app, -1, { t, tap: true });
    drawHand(ctx, cx + 31, hy, app, 1, { t, tap: true });
    for (let i = 0; i < 6; i++) {
      const bx = cx - 54 + i * 20 + Math.round(Math.sin(t / 300 + i) * 4);
      const by = hy - 34 - (i % 3) * 8 + Math.round(Math.cos(t / 260 + i) * 3);
      rect(ctx, bx, by, 10, 10, 'rgba(255,255,255,0.65)');
      rect(ctx, bx + 2, by + 2, 5, 5, 'rgba(190,235,255,0.9)');
      rect(ctx, bx + 3, by + 3, 2, 2, 'rgba(255,255,255,0.85)');
      if (!reduced) rect(ctx, bx + 7, by - 2, 3, 3, 'rgba(255,255,255,0.4)');
    }
  }

  function stretchPOV(ctx, sc, app, t, th) {
    const reduced = SP.isReducedMotion ? SP.isReducedMotion() : false;
    const cx = sc.cx; const base = sc.baseY;
    const wood = (th && th.frameWood) || '#6b4328';
    const woodL = (th && th.frameWoodLight) || '#a67345';
    // v12: sunlit window wall + light rays + foreground desk with plant/mug
    for (let i = 0; i < 5; i++) {
      const rx = sc.x + 60 + i * 54;
      rect(ctx, rx, sc.y + 34, 22 + i * 8, 110, 'rgba(255,243,196,0.06)');
    }
    rect(ctx, sc.x + 44, sc.y + 42, 86, 66, SP.OUTLINE);
    rect(ctx, sc.x + 48, sc.y + 46, 78, 58, wood);
    rect(ctx, sc.x + 48, sc.y + 46, 78, 3, SP.shade(wood, 0.28));
    rect(ctx, sc.x + 52, sc.y + 50, 70, 50, SP.mix('#8fd3e6', '#ffe9b0', 0.55));
    rect(ctx, sc.x + 85, sc.y + 50, 4, 50, wood); rect(ctx, sc.x + 52, sc.y + 73, 70, 4, wood);
    rect(ctx, sc.x + 58, sc.y + 56, 20, 3, '#ffffff');
    rect(ctx, sc.x + 44, sc.y + 108, 86, 5, woodL);
    // motion arcs around both hands
    const hxL = sc.x + 34 + Math.round(Math.sin(t / 320) * 5);
    const hxR = sc.x + sc.w - 34 - Math.round(Math.sin(t / 320) * 5);
    const hy = sc.y + 68 + Math.round(Math.sin(t / 430) * 4);
    if (!reduced) {
      for (let i = 0; i < 3; i++) {
        rect(ctx, hxL - 22 - i * 6, hy - 18 + i * 10, 8 + i * 2, 3, 'rgba(255,243,196,0.35)');
        rect(ctx, hxR + 16 + i * 6, hy - 18 + i * 10, 8 + i * 2, 3, 'rgba(255,243,196,0.35)');
      }
    }
    drawArm(ctx, sc, app, -1, hxL, hy, { t, sx: sc.x + 8, sy: sc.y + sc.h + 10 });
    drawArm(ctx, sc, app, 1, hxR, hy, { t, sx: sc.x + sc.w - 8, sy: sc.y + sc.h + 10 });
    // wristwatch on the left wrist
    rect(ctx, hxL - 2, hy + 14, 14, 8, SP.OUTLINE); rect(ctx, hxL, hy + 16, 10, 4, '#3a4250');
    rect(ctx, hxL + 3, hy + 15, 4, 6, '#ffe06a');
    drawHand(ctx, hxL, hy, app, -1, { t });
    drawHand(ctx, hxR, hy, app, 1, { t });
    // foreground desk edge with mug and plant silhouette
    rect(ctx, sc.x, base + 22, sc.w, 22, SP.OUTLINE);
    rect(ctx, sc.x, base + 25, sc.w, 17, SP.mix('#8a5a38', '#2a1a10', 0.2));
    rect(ctx, sc.x, base + 25, sc.w, 4, SP.shade('#8a5a38', 0.28));
    rect(ctx, cx + 92, base + 2, 16, 20, SP.OUTLINE); rect(ctx, cx + 94, base + 4, 12, 16, '#e8e1d1');
    rect(ctx, cx + 94, base + 4, 12, 3, '#fffaf0'); rect(ctx, cx + 106, base + 8, 4, 8, '#e8e1d1');
    rect(ctx, cx + 97, base + 10, 4, 8, 'rgba(255,255,255,0.35)');
    rect(ctx, cx - 112, base + 2, 22, 20, SP.OUTLINE); rect(ctx, cx - 110, base + 10, 18, 12, '#b5633b');
    rect(ctx, cx - 110, base + 10, 18, 3, '#8b4729');
    rect(ctx, cx - 104, base - 12, 4, 22, '#2a6f41'); rect(ctx, cx - 114, base - 8, 10, 5, '#3f9657'); rect(ctx, cx - 100, base - 14, 12, 6, '#6bbf73'); rect(ctx, cx - 108, base - 18, 10, 6, '#3f9657');
  }

  function gazePOV(ctx, sc, app, t, th) {
    const cx = sc.cx;
    const wx = cx - 100; const wy = sc.y + 56; const ww = 200; const wh = 108;
    // v12: curtains, distant skyline, glass reflections and sill props
    rect(ctx, wx - 22, wy - 14, 28, wh + 22, SP.OUTLINE);
    rect(ctx, wx - 19, wy - 11, 22, wh + 16, SP.shade(th.curtain || '#c0504d', -0.1));
    for (let i = 0; i < 3; i++) rect(ctx, wx - 17 + i * 7, wy - 9, 2, wh + 12, SP.rgba('#000000', 0.22));
    rect(ctx, wx + ww - 6, wy - 14, 28, wh + 22, SP.OUTLINE);
    rect(ctx, wx + ww - 3, wy - 11, 22, wh + 16, SP.shade(th.curtain || '#c0504d', -0.15));
    for (let i = 0; i < 3; i++) rect(ctx, wx + ww - 1 + i * 7, wy - 9, 2, wh + 12, SP.rgba('#000000', 0.24));
    rect(ctx, wx - 28, wy - 18, ww + 56, 5, SP.OUTLINE);
    rect(ctx, wx - 26, wy - 17, ww + 52, 3, th.frameWoodLight || '#a67345');
    rect(ctx, wx - 5, wy - 5, ww + 10, wh + 10, SP.OUTLINE);
    rect(ctx, wx - 2, wy - 2, ww + 4, wh + 4, th.frameWood);
    rect(ctx, wx - 2, wy - 2, ww + 4, 3, SP.shade(th.frameWood, 0.28));
    rect(ctx, wx, wy, ww, wh, th.skyTop || '#6dbfee');
    if (th.name === 'Noche') {
      rect(ctx, wx + 126, wy + 20, 30, 30, th.moon || '#f4efc9');
      rect(ctx, wx + 138, wy + 16, 20, 22, th.skyTop || '#121a3a');
      rect(ctx, wx + 132, wy + 24, 8, 8, SP.shade(th.moon || '#f4efc9', -0.14));
      for (let i = 0; i < 12; i++) rect(ctx, wx + 10 + ((i * 47) % 176), wy + 12 + ((i * 31) % 66), 3, 3, i % 3 ? '#fff4c9' : '#bfd8ff');
      // city lights
      for (let i = 0; i < 12; i++) {
        const bx = wx + 4 + i * 16; const bh = 10 + ((i * 13) % 22);
        rect(ctx, bx, wy + wh - 18 - bh, 12, bh + 18, SP.mix(th.skyLow || '#2a3550', '#0b1020', 0.4));
        for (let j = 0; j < 3; j++) rect(ctx, bx + 2 + (j % 2) * 5, wy + wh - 14 - bh + (j * 7), 2, 3, j === 1 ? '#ffd96a' : '#ffe9a8');
      }
    } else {
      rect(ctx, wx + 112, wy + 22, 44, 44, th.sun || '#ffd96a');
      rect(ctx, wx + 102, wy + 32, 64, 24, th.sun || '#ffd96a');
      rect(ctx, wx + 116, wy + 26, 18, 6, SP.shade(th.sun || '#ffd96a', 0.3));
      rect(ctx, wx + 20, wy + 60, 58, 12, th.cloud || '#ffffff');
      rect(ctx, wx + 52, wy + 76, 48, 10, th.cloud || '#ffffff');
      rect(ctx, wx + 24, wy + 62, 30, 3, 'rgba(255,255,255,0.85)');
      for (let i = 0; i < 2; i++) {
        const bx = wx + 46 + i * 44 + (SP.isReducedMotion() ? 0 : Math.round(Math.sin(t / 900 + i) * 2));
        const by = wy + 28 + i * 9;
        rect(ctx, bx, by, 2, 2, '#3f6272'); rect(ctx, bx + 3, by + 1, 2, 2, '#3f6272'); rect(ctx, bx + 6, by, 2, 2, '#3f6272');
      }
      for (let i = 0; i < 10; i++) {
        const bx = wx + 4 + i * 19; const bh = 9 + ((i * 11) % 18);
        rect(ctx, bx, wy + wh - 18 - bh, 15, bh + 18, SP.mix(th.skyLow || '#8fb8c9', '#4a6f7a', 0.35));
        rect(ctx, bx + 2, wy + wh - 14 - bh, 2, 2, 'rgba(255,255,255,0.4)');
      }
    }
    for (let i = 0; i < 2; i++) rect(ctx, wx + i * 70 + 12, wy + 52 + i * 14, 32, 4, SP.rgba(th.skyTop || '#6dbfee', 0.5));
    rect(ctx, wx, wy + wh - 18, ww, 18, SP.rgba(th.floorLine || '#7a4e2e', 0.45));
    rect(ctx, wx + ww / 2 - 2, wy, 4, wh, th.frameWood);
    rect(ctx, wx + ww / 2 - 2, wy, 1, wh, SP.shade(th.frameWood, 0.3));
    rect(ctx, wx, wy + wh / 2 - 2, ww, 4, th.frameWood);
    rect(ctx, wx, wy + wh / 2 - 2, ww, 1, SP.shade(th.frameWood, 0.28));
    // diagonal glass reflections
    rect(ctx, wx + 150, wy, 4, wh, 'rgba(255,255,255,0.14)');
    rect(ctx, wx + 24, wy, 3, wh, 'rgba(255,255,255,0.10)');
    rect(ctx, wx + 12, wy + 8, 18, 3, 'rgba(255,255,255,0.35)');
    rect(ctx, wx + ww - 40, wy + wh - 34, 16, 2, 'rgba(255,255,255,0.25)');
    // latch + sill
    rect(ctx, wx + ww / 2 - 4, wy + wh / 2 - 8, 8, 12, SP.OUTLINE); rect(ctx, wx + ww / 2 - 2, wy + wh / 2 - 6, 4, 8, th.gold);
    const hy = sc.baseY - 6;
    drawArm(ctx, sc, app, -1, cx - 56, hy, { t });
    drawArm(ctx, sc, app, 1, cx + 56, hy, { t });
    rect(ctx, cx - 140, hy + 12, 280, 16, SP.OUTLINE);
    rect(ctx, cx - 136, hy + 14, 272, 11, th.frameWoodLight || '#a67345');
    rect(ctx, cx - 136, hy + 14, 272, 3, SP.shade(th.frameWoodLight || '#a67345', 0.25));
    rect(ctx, cx - 136, hy + 23, 272, 2, SP.shade(th.frameWoodLight || '#a67345', -0.28));
    // small cactus + watering can on the sill
    rect(ctx, cx + 92, hy - 2, 12, 14, SP.OUTLINE); rect(ctx, cx + 94, hy, 8, 10, '#b5633b');
    rect(ctx, cx + 96, hy - 12, 4, 12, '#3f9657'); rect(ctx, cx + 94, hy - 8, 3, 4, '#6bbf73'); rect(ctx, cx + 100, hy - 10, 3, 4, '#3f9657');
    rect(ctx, cx - 108, hy, 14, 10, SP.OUTLINE); rect(ctx, cx - 106, hy + 2, 10, 6, '#5f8fa8'); rect(ctx, cx - 112, hy + 3, 5, 2, '#5f8fa8');
    drawHand(ctx, cx - 56, hy, app, -1, { t });
    drawHand(ctx, cx + 56, hy, app, 1, { t });
  }

  function chatPOV(ctx, sc, app, t) {
    const cx = sc.cx; const base = sc.baseY;
    // v12: table edge with wood grain, placemats, cookies, mugs and steam
    rect(ctx, cx - 108, base - 16, 216, 24, SP.OUTLINE);
    rect(ctx, cx - 104, base - 13, 208, 18, '#b98a5f');
    rect(ctx, cx - 104, base - 13, 208, 4, '#d8a77a');
    rect(ctx, cx - 104, base + 2, 208, 3, '#8a5f3f');
    for (let i = 0; i < 4; i++) rect(ctx, cx - 92 + i * 52, base - 4 + (i % 2) * 3, 30, 1, 'rgba(255,220,160,0.25)');
    rect(ctx, cx - 74, base - 18, 44, 12, SP.OUTLINE); rect(ctx, cx - 72, base - 16, 40, 8, '#c9a16b');
    rect(ctx, cx - 8, base - 18, 46, 12, SP.OUTLINE); rect(ctx, cx - 6, base - 16, 42, 8, '#c9a16b');
    SP.drawMug(ctx, cx - 34, base - 18, '#e8e1d1', t);
    SP.drawMug(ctx, cx + 30, base - 18, '#3f7cac', t);
    // cookie plate in the middle
    rect(ctx, cx - 18, base - 8, 36, 4, SP.OUTLINE); rect(ctx, cx - 16, base - 7, 32, 2, '#dfe9ee');
    rect(ctx, cx - 10, base - 12, 9, 6, '#d9a05b'); rect(ctx, cx + 2, base - 13, 9, 7, '#c98a45');
    rect(ctx, cx - 8, base - 11, 3, 2, '#5a3823'); rect(ctx, cx + 4, base - 12, 2, 2, '#5a3823');
    // steam from the left mug (frozen under reduced motion because t=0)
    for (let i = 0; i < 2; i++) {
      const sy = base - 38 - ((Math.floor(t / 420) + i * 6) % 14);
      rect(ctx, cx - 36 + i * 8 + Math.round(Math.sin(t / 380 + i) * 2), sy, 3, 6, 'rgba(255,255,255,0.42)');
    }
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
    // foreground desk surface (3-tone wood + mat)
    rect(ctx, x, y + 186, w, h - 186, SP.OUTLINE);
    rect(ctx, x, y + 189, w, h - 189, th.deskTop);
    rect(ctx, x, y + 189, w, 6, SP.shade(th.deskTop, 0.22));
    rect(ctx, x, y + 195, w, 2, th.deskEdge);
    rect(ctx, x, y + h - 10, w, 10, SP.shade(th.deskTop, -0.2));
    for (let i = 0; i < 4; i++) rect(ctx, x, y + 216 + i * 22, w, 1, SP.rgba(th.deskEdge, 0.25));
    for (let gx = x + 14; gx < x + w - 20; gx += 58) rect(ctx, gx, y + 205 + ((gx / 58) % 2 ? 12 : 0), 26, 1, SP.rgba('#ffffff', 0.10));
    // monitor on desk with 3-tone bezel, rim light, stand neck and glare
    const mw = Math.min(198, w - 74); const mh = 104;
    const mx = cx - Math.round(mw / 2); const my = y + 76;
    rect(ctx, mx + 6, my + mh + 12, mw, 10, 'rgba(20,14,10,0.22)');
    rect(ctx, mx - 4, my - 4, mw + 8, mh + 8, SP.OUTLINE);
    rect(ctx, mx, my, mw, mh, '#2b3444');
    rect(ctx, mx, my, mw, 3, '#46546c');
    rect(ctx, mx, my + mh - 4, mw, 4, '#1b2331');
    rect(ctx, mx, my, 2, mh, 'rgba(255,255,255,0.10)');
    rect(ctx, mx + mw - 3, my, 3, mh, 'rgba(0,0,0,0.22)');
    drawPCScreen(ctx, mx + 5, my + 5, mw - 10, mh - 10, mode, t);
    // diagonal glass reflection on the screen
    rect(ctx, mx + mw - 54, my + 8, 4, 78, 'rgba(255,255,255,0.06)');
    rect(ctx, mx + mw - 62, my + 8, 2, 60, 'rgba(255,255,255,0.05)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const glowKey = 'pc|' + cx + '|' + my + '|' + mw + '|' + mh;
    const g = cachedGlowGradient(ctx, glowKey, (c) => {
      const grad = c.createRadialGradient(cx, my + mh / 2, 8, cx, my + mh / 2, mw * 0.75);
      grad.addColorStop(0, 'rgba(99,179,237,0.16)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      return grad;
    });
    ctx.fillStyle = g; ctx.fillRect(mx - 56, my - 36, mw + 112, mh + 100);
    ctx.restore();
    // stand
    rect(ctx, cx - 16, my + mh + 2, 32, 10, SP.OUTLINE); rect(ctx, cx - 12, my + mh + 3, 24, 7, '#39475c');
    rect(ctx, cx - 12, my + mh + 3, 24, 2, '#5b6d86');
    rect(ctx, cx - 28, my + mh + 12, 56, 5, SP.OUTLINE); rect(ctx, cx - 25, my + mh + 13, 50, 3, '#2f3a4c');
    // pen cup at rear-left, mug + sticky notes, mouse + pad right
    rect(ctx, x + 18, y + 196, 22, 24, SP.OUTLINE); rect(ctx, x + 20, y + 198, 18, 20, '#3f7f8f');
    rect(ctx, x + 20, y + 198, 18, 3, '#63b3ed'); rect(ctx, x + 20, y + 214, 18, 4, '#2d5f6c');
    rect(ctx, x + 23, y + 188, 3, 14, '#f2c14e'); rect(ctx, x + 29, y + 190, 3, 12, '#e0645a'); rect(ctx, x + 34, y + 189, 2, 13, '#67d17a');
    SP.drawMug(ctx, x + 74, baseY - 18, '#e8e1d1', t);
    rect(ctx, x + 62, baseY - 20, 26, 4, SP.OUTLINE); rect(ctx, x + 64, baseY - 19, 22, 2, th.rugDark || '#7f3a2d');
    rect(ctx, x + 16, baseY - 38, 34, 26, SP.OUTLINE); rect(ctx, x + 18, baseY - 36, 30, 22, '#fff3c4');
    rect(ctx, x + 18, baseY - 36, 30, 3, '#fffaf0'); rect(ctx, x + 22, baseY - 30, 22, 2, '#6b5b4a'); rect(ctx, x + 22, baseY - 25, 16, 2, '#6b5b4a');
    rect(ctx, x + 22, baseY - 20, 19, 2, '#6b5b4a'); rect(ctx, x + 28, baseY - 40, 6, 6, '#e0645a');
    rect(ctx, x + w - 64, baseY - 30, 42, 26, 'rgba(20,14,10,0.18)');
    rect(ctx, x + w - 62, baseY - 32, 38, 26, SP.OUTLINE); rect(ctx, x + w - 60, baseY - 30, 34, 22, '#2f4f6a');
    rect(ctx, x + w - 60, baseY - 30, 34, 3, '#4a7b9e');
    rect(ctx, x + w - 48, baseY - 26, 12, 16, SP.OUTLINE); rect(ctx, x + w - 46, baseY - 25, 8, 13, '#d9e3ec');
    rect(ctx, x + w - 46, baseY - 25, 3, 13, '#f4f8fb'); rect(ctx, x + w - 43, baseY - 18, 1, 4, '#7f8ea3');
    rect(ctx, x + w - 40, baseY - 21, 2, 3, '#39475c');
    // hands on keyboard
    typingHands(ctx, sc, app, t);
    if (mode === 'think') {
      const fm = ['X+Y=42', 'F(X)=X2', '3.14*R', '2X+3=Y'][Math.floor(t / 2200) % 4];
      SP.drawBadge(ctx, fm, x + 16, y + 48, { align: 'left', bg: '#1b2330', border: '#63b3ed', color: '#d8f2ff', accent: '#63b3ed', scale: 2, maxChars: 10, padX: 4, padY: 2 });
      rect(ctx, x + 16, y + 100, 58, 38, SP.OUTLINE); rect(ctx, x + 18, y + 102, 54, 34, '#fff3c4');
      rect(ctx, x + 22, y + 108, 34, 2, '#6b5b4a'); rect(ctx, x + 22, y + 114, 26, 2, '#6b5b4a');
      rect(ctx, x + 22, y + 124, 18, 3, '#7d5fd6');
    } else if (mode === 'speak') {
      SP.drawBadge(ctx, 'HABLANDO', x + 16, y + 48, { align: 'left', bg: '#1d3a2a', border: '#67d17a', color: '#d8f5e0', accent: '#67d17a', scale: 2, maxChars: 8, padX: 4, padY: 2 });
      for (let i = 0; i < 4; i++) {
        const bh = 5 + Math.round(Math.abs(Math.sin(t / 220 + i * 0.9)) * 10);
        rect(ctx, x + 22 + i * 7, y + 98, 4, bh, i % 2 ? '#67d17a' : '#63b3ed');
      }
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
      // v12: arcade screen with bezel, scanlines, cabinet top and side speakers
      rect(ctx, cx - 92, sc.y + 40, 184, 108, SP.OUTLINE);
      rect(ctx, cx - 88, sc.y + 44, 176, 100, '#28304a');
      rect(ctx, cx - 88, sc.y + 44, 176, 4, '#3f4a6a');
      rect(ctx, cx - 86, sc.y + 48, 172, 92, '#10162a');
      for (let i = 0; i < 5; i++) {
        rect(ctx, cx - 72 + (i % 2) * 44, sc.y + 60 + i * 13, 24 + (i % 3) * 14, 4, ['#5fe3ff', '#f2c14e', '#e0645a', '#67d17a'][(i + Math.floor(t / 400)) % 4]);
      }
      for (let i = 0; i < 6; i++) rect(ctx, cx - 86, sc.y + 50 + i * 15, 172, 1, 'rgba(0,0,0,0.18)');
      rect(ctx, cx - 92, sc.y + 40, 10, 108, SP.OUTLINE); rect(ctx, cx + 82, sc.y + 40, 10, 108, SP.OUTLINE);
      rect(ctx, cx - 90, sc.y + 42, 6, 104, '#1f2638'); rect(ctx, cx + 84, sc.y + 42, 6, 104, '#1f2638');
      rect(ctx, cx - 88, sc.y + 54, 4, 12, '#5fe3ff'); rect(ctx, cx + 84, sc.y + 54, 4, 12, '#5fe3ff');
      rect(ctx, cx - 86, sc.y + 52, 172, 2, 'rgba(255,255,255,0.18)');
      rect(ctx, cx - 30, sc.y + 146, 60, 12, SP.OUTLINE);
      rect(ctx, cx - 26, sc.y + 148, 52, 8, '#3a4250');
      rect(ctx, cx - 16, sc.y + 158, 32, 8, SP.OUTLINE); rect(ctx, cx - 14, sc.y + 159, 28, 6, '#2b3140');
      rect(ctx, cx - 4, sc.y + 150, 8, 3, '#67d17a');
      gamepadHands(ctx, sc, app, t);
      SP.drawBadge(ctx, 'PUNTAJE 9-7', cx, sc.y + 22, { align: 'center', bg: '#3a3f5e', border: '#5fe3ff', color: '#d8f2ff', scale: 2, maxChars: 12, padX: 4, padY: 2 });
    } else {
      // v12: whiteboard with pie/line chart, pins, marker tray and sticky notes
      rect(ctx, cx - 86, sc.y + 32, 164, 100, SP.OUTLINE);
      rect(ctx, cx - 82, sc.y + 36, 156, 92, '#f7fafc');
      rect(ctx, cx - 82, sc.y + 36, 156, 4, SP.shade('#f7fafc', 0.2));
      rect(ctx, cx - 82, sc.y + 122, 156, 6, th.sofaDark || '#215c5b');
      rect(ctx, cx - 82, sc.y + 36, 148, 8, th.sofaDark || '#215c5b');
      for (let i = 0; i < 3; i++) {
        rect(ctx, cx - 68, sc.y + 54 + i * 18, 17, 17, ['#ffe08a', '#bfe3c0', '#c9dcf5'][i]);
        rect(ctx, cx - 68, sc.y + 54 + i * 18, 17, 3, 'rgba(255,255,255,0.45)');
        rect(ctx, cx - 44, sc.y + 58 + i * 18, 60 - i * 12, 4, '#3f6272');
        rect(ctx, cx - 44, sc.y + 64 + i * 18, 40 - i * 8, 2, '#9ab5c2');
      }
      rect(ctx, cx + 26, sc.y + 52, 34, 34, '#63b3ed'); rect(ctx, cx + 26, sc.y + 52, 34, 2, '#d8f2ff');
      rect(ctx, cx + 34, sc.y + 60, 18, 18, '#f2c14e'); rect(ctx, cx + 40, sc.y + 66, 6, 6, '#f7fafc');
      rect(ctx, cx + 28, sc.y + 94, 32, 3, '#e07a5f'); rect(ctx, cx + 28, sc.y + 101, 24, 3, '#2f9e8f');
      rect(ctx, cx + 66, sc.y + 46, 10, 10, '#ffe06a'); rect(ctx, cx + 70, sc.y + 50, 2, 2, '#e0645a');
      rect(ctx, cx - 70, sc.y + 126, 62, 3, th.metalDark || '#5f6c7d');
      rect(ctx, cx - 64, sc.y + 126, 10, 3, '#e0645a'); rect(ctx, cx - 50, sc.y + 126, 10, 3, '#3f6272'); rect(ctx, cx - 36, sc.y + 126, 10, 3, '#67d17a');
      if (partner) drawPartner(ctx, sc, partner, th, t, { sitting: true, x: sc.x + sc.w - 58, baseline: sc.baseY - 8, line: partnerReply(partner, t), bubble: true });
      // meeting table (3-tone wood + grain) + notebook + coffee + plant + laptop edge
      rect(ctx, cx - 112, base - 22, 224, 28, SP.OUTLINE);
      rect(ctx, cx - 108, base - 19, 216, 22, '#b98a5f');
      rect(ctx, cx - 108, base - 19, 216, 4, '#d8a77a');
      rect(ctx, cx - 108, base - 19, 216, 1, '#f0c79a');
      rect(ctx, cx - 108, base + 1, 216, 4, '#8a5f3f');
      for (let i = 0; i < 4; i++) rect(ctx, cx - 96 + i * 52, base - 4 + (i % 2) * 4, 30, 1, 'rgba(255,220,160,0.25)');
      rect(ctx, cx - 44, base - 22, 36, 4, SP.OUTLINE); rect(ctx, cx - 42, base - 21, 32, 2, '#dfe9ee');
      SP.drawMug(ctx, cx - 30, base - 24, '#e8e1d1', t);
      rect(ctx, cx + 6, base - 42, 50, 34, SP.OUTLINE);
      rect(ctx, cx + 9, base - 39, 44, 28, '#fffaf0');
      rect(ctx, cx + 9, base - 39, 44, 3, '#e8dfce');
      for (let i = 0; i < 4; i++) rect(ctx, cx + 21, base - 36 + i * 5, 4, 4, '#b9b0a0');
      for (let i = 0; i < 3; i++) rect(ctx, cx + 28, base - 35 + i * 6, 20 + (i % 2) * 8, 2, '#6b5b4a');
      rect(ctx, cx + 9, base - 32, 2, 20, 'rgba(0,0,0,0.18)');
      if (!partner) {
        SP.drawBadge(ctx, 'NOTAS', cx + 31, base - 58, { align: 'center', bg: '#26354d', border: '#63b3ed', color: '#d8f2ff', scale: 1, maxChars: 8, padX: 3, padY: 1 });
      }
      // small plant in the back-right corner + floor shadows
      if (!partner) {
        rect(ctx, cx + 120, base - 54, 22, 16, SP.OUTLINE); rect(ctx, cx + 122, base - 52, 18, 12, th.pot || '#b5633b');
        rect(ctx, cx + 122, base - 60, 4, 10, th.plant || '#3f9657'); rect(ctx, cx + 128, base - 64, 5, 14, th.plantLight || '#6bbf73'); rect(ctx, cx + 134, base - 58, 5, 10, th.plantDark || '#2a6f41');
      }
      drawArm(ctx, sc, app, -1, cx - 58, base - 14, { t });
      drawArm(ctx, sc, app, 1, cx + 46, base - 24, { t });
      drawHand(ctx, cx - 58, base - 14, app, -1, { t });
      // right hand holds a pen over the notebook
      const wig = Math.round(Math.sin(t / 220) * 3);
      rect(ctx, cx + 46 + wig, base - 46, 4, 26, SP.OUTLINE);
      rect(ctx, cx + 47 + wig, base - 44, 2, 20, '#e3b23c');
      rect(ctx, cx + 47 + wig, base - 44, 1, 16, '#ffe06a');
      rect(ctx, cx + 46 + wig, base - 50, 4, 5, '#e26a6a');
      drawHand(ctx, cx + 46, base - 24, app, 1, { t, grip: true });
    }
  }

  function napPOV(ctx, sc, app, t, th) {
    const cx = sc.cx; const base = sc.baseY;
    const sofa = th.sofa || '#2f7f7a'; const sofaL = th.sofaLight || '#49a39b'; const sofaD = th.sofaDark || '#215c5b';
    // v12: sofa back + arms + cushions + blanket + side table with lamp and mug
    rect(ctx, cx - 126, base - 44, 252, 48, SP.OUTLINE);
    rect(ctx, cx - 122, base - 41, 244, 42, sofaD);
    rect(ctx, cx - 122, base - 41, 244, 4, SP.shade(sofaD, 0.26));
    rect(ctx, cx - 20, base - 41, 2, 42, SP.rgba('#000000', 0.22));
    rect(ctx, cx - 118, base - 34, 118, 14, SP.rgba(sofaL, 0.35));
    rect(ctx, cx + 4, base - 34, 114, 14, SP.rgba(sofaL, 0.28));
    rect(ctx, cx - 118, base - 32, 118, 2, SP.rgba('#ffffff', 0.16)); rect(ctx, cx + 4, base - 32, 114, 2, SP.rgba('#ffffff', 0.14));
    // armrests
    rect(ctx, cx - 134, base - 36, 16, 38, SP.OUTLINE); rect(ctx, cx - 131, base - 33, 10, 32, sofa); rect(ctx, cx - 131, base - 33, 10, 3, sofaL);
    rect(ctx, cx + 118, base - 36, 16, 38, SP.OUTLINE); rect(ctx, cx + 121, base - 33, 10, 32, sofa); rect(ctx, cx + 121, base - 33, 10, 3, sofaL);
    // pillow (left) with seams and button
    rect(ctx, cx - 108, base - 44, 90, 22, SP.OUTLINE);
    rect(ctx, cx - 105, base - 42, 84, 18, sofaL);
    rect(ctx, cx - 105, base - 42, 84, 5, SP.shade(sofaL, 0.24));
    rect(ctx, cx - 105, base - 27, 84, 3, SP.shade(sofaL, -0.22));
    rect(ctx, cx - 64, base - 37, 3, 3, SP.shade(sofaD, -0.12));
    rect(ctx, cx - 92, base - 40, 14, 5, SP.rgba('#ffffff', 0.2));
    // folded blanket on the right cushion
    rect(ctx, cx + 34, base - 38, 74, 18, SP.OUTLINE);
    rect(ctx, cx + 36, base - 36, 70, 14, '#c97458');
    rect(ctx, cx + 36, base - 36, 70, 4, '#e08d72');
    for (let i = 0; i < 3; i++) rect(ctx, cx + 44 + i * 20, base - 31, 3, 8, '#a2563f');
    rect(ctx, cx + 36, base - 24, 70, 2, '#8f4533');
    // side table right with lamp glow + mug
    rect(ctx, cx + 132, base - 26, 38, 8, SP.OUTLINE); rect(ctx, cx + 135, base - 24, 32, 5, '#8a5a38');
    rect(ctx, cx + 142, base - 18, 5, 20, '#6b4328'); rect(ctx, cx + 157, base - 18, 5, 20, '#6b4328');
    rect(ctx, cx + 136, base - 62, 18, 30, SP.OUTLINE); rect(ctx, cx + 139, base - 60, 12, 26, SP.rgba('#ffe6a8', 0.28));
    rect(ctx, cx + 136, base - 34, 18, 8, SP.OUTLINE); rect(ctx, cx + 138, base - 36, 14, 8, '#f2c14e');
    rect(ctx, cx + 138, base - 36, 14, 2, '#fff3c4');
    if (!SP.isReducedMotion()) rect(ctx, cx + 133, base - 56, 24, 22, SP.rgba('#ffe6a8', 0.16));
    SP.drawMug(ctx, cx + 154, base - 27, '#e8e1d1', t);
    // lap blanket edge
    rect(ctx, cx - 104, base - 12, 208, 18, SP.OUTLINE);
    rect(ctx, cx - 100, base - 10, 200, 14, SP.mix(sofa, '#c97458', 0.4));
    rect(ctx, cx - 100, base - 10, 200, 4, SP.mix(sofaL, '#e08d72', 0.4));
    for (let i = 0; i < 5; i++) rect(ctx, cx - 90 + i * 40, base - 4, 24, 1, 'rgba(0,0,0,0.18)');
    drawArm(ctx, sc, app, -1, cx - 28, base - 14, { t });
    drawArm(ctx, sc, app, 1, cx + 28, base - 14, { t });
    drawHand(ctx, cx - 28, base - 14, app, -1, { t, grip: true });
    drawHand(ctx, cx + 28, base - 14, app, 1, { t, grip: true });
    // open book on the lap edge + sleepy Zs
    rect(ctx, cx - 46, base - 26, 30, 16, SP.OUTLINE); rect(ctx, cx - 44, base - 24, 26, 12, '#fffaf0');
    rect(ctx, cx - 31, base - 24, 2, 12, '#c9b79c');
    rect(ctx, cx - 41, base - 20, 8, 1, '#6b5b4a'); rect(ctx, cx - 26, base - 20, 8, 1, '#6b5b4a');
    SP.drawSleepZ(ctx, cx + 48, base - 62, t, 1);
    SP.drawSleepZ(ctx, cx + 78, base - 86, t, 2);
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
    // room base with wall light falloff and panel seams
    rect(ctx, x, y, w, h, SP.mix(th.wall, '#1f2a38', 0.16));
    for (let i = 0; i < 6; i++) rect(ctx, x, y + i * 2, w, 1, SP.rgba(th.wallTop || th.wall, 0.1 - i * 0.014));
    rect(ctx, x, y, w, 30, SP.mix(th.wallTop || th.wall, '#1f2a38', 0.12));
    rect(ctx, x, y + 26, w, 5, th.wainscot);
    rect(ctx, x, y + 26, w, 1, SP.shade(th.wainscot, 0.28));
    for (let px = x + 24; px < x + w; px += 64) rect(ctx, px, y + 32, 1, 32, SP.rgba(th.wallShade || '#634d45', 0.32));
    // end wall of the corridor
    rect(ctx, cx - 86, y + 46, 172, 58, SP.mix(th.wallShade, '#1f2a38', 0.25));
    rect(ctx, cx - 86, y + 46, 172, 2, SP.rgba(th.wallTop || th.wall, 0.25));
    rect(ctx, cx - 58, y + 58, 54, 46, th.frameWood);
    rect(ctx, cx - 54, y + 62, 46, 42, SP.mix(th.skyTop || '#6dbfee', '#1f2a38', 0.28));
    rect(ctx, cx - 54, y + 62, 46, 6, SP.rgba(th.skyMid || '#a4ddf7', 0.35));
    rect(ctx, cx - 31, y + 62, 2, 42, th.frameWood);
    rect(ctx, cx - 52, y + 66, 8, 2, 'rgba(255,255,255,0.35)');
    rect(ctx, cx + 10, y + 62, 38, 42, SP.mix(th.frameWoodLight || '#a67345', '#1f2a38', 0.25));
    rect(ctx, cx + 10, y + 62, 38, 2, SP.shade(th.frameWoodLight || '#a67345', 0.25));
    rect(ctx, cx + 28, y + 80, 4, 4, th.gold);
    rect(ctx, cx + 29, y + 81, 2, 2, '#fff3c4');
    rect(ctx, cx - 86, y + 100, 172, 4, 'rgba(0,0,0,0.16)');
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
    // ceiling lamps with warm halo bands
    for (let i = 0; i < 3; i++) {
      const ly = y + 10 + i * 4; const lw = 70 - i * 16;
      rect(ctx, cx - lw / 2 - 8, ly + 7, lw + 16, 3, 'rgba(255,243,196,0.10)');
      rect(ctx, cx - lw / 2, ly, lw, 4, 'rgba(255,243,196,0.68)');
      rect(ctx, cx - lw / 2 + 4, ly, lw - 8, 1, 'rgba(255,255,255,0.55)');
      rect(ctx, cx - lw / 2 + 4, ly + 4, lw - 8, 2, 'rgba(255,243,196,0.28)');
    }
    // side-wall rail + skirting hints in perspective
    rect(ctx, x + 4, horizon + 8, 4, y + h - horizon - 14, SP.rgba(th.frameWood || '#6b4328', 0.35));
    rect(ctx, x + w - 8, horizon + 8, 4, y + h - horizon - 14, SP.rgba(th.frameWood || '#6b4328', 0.35));
    // floor sheen near the horizon and rug fringe at the camera edge
    rect(ctx, cx - 70, horizon + 6, 140, 2, 'rgba(255,246,220,0.10)');
    for (let fx = cx - botHalf; fx < cx + botHalf; fx += 8) rect(ctx, fx, rBotY - 4, 4, 4, SP.rgba(th.gold, 0.5));
    // v12: ceiling beam + warm light pools on the floor under each lamp
    rect(ctx, x, y + 4, w, 3, SP.rgba(th.frameWood, 0.35));
    rect(ctx, x, y + 7, w, 1, SP.rgba('#000000', 0.2));
    for (let i = 0; i < 3; i++) {
      const py = y + 152 + i * 44; const pw = 78 + i * 38;
      rect(ctx, cx - pw / 2, py, pw, 5, 'rgba(255,243,196,0.10)');
      rect(ctx, cx - pw / 3, py + 5, (pw * 2) / 3, 3, 'rgba(255,243,196,0.07)');
    }
    // wall sconces on both side walls (warm halo) and framed poster on the right
    for (const sx of [x + 8, x + w - 16]) {
      rect(ctx, sx, y + 34, 8, 12, SP.OUTLINE);
      rect(ctx, sx + 1, y + 35, 6, 10, th.goldDark || '#b9842c');
      rect(ctx, sx + 2, y + 36, 4, 5, '#fff3c4');
      rect(ctx, sx - 4, y + 32, 16, 16, 'rgba(255,243,196,0.10)');
    }
    rect(ctx, x + w - 58, y + 114, 48, 38, SP.OUTLINE);
    rect(ctx, x + w - 55, y + 117, 42, 32, th.frameWoodLight || '#a67345');
    rect(ctx, x + w - 52, y + 120, 36, 26, SP.mix(th.skyMid || '#a4ddf7', th.wall, 0.3));
    rect(ctx, x + w - 46, y + 130, 18, 12, th.plantDark || '#2a6f41');
    rect(ctx, x + w - 38, y + 124, 10, 10, th.plantLight || '#6bbf73');
    rect(ctx, x + w - 52, y + 120, 36, 3, 'rgba(255,255,255,0.25)');
    // skirting boards in perspective along both side walls
    for (const side of [-1, 1]) {
      const bx = side < 0 ? x + 2 : x + w - 8;
      rect(ctx, bx, horizon + 6, 6, y + h - horizon - 6, SP.rgba(th.baseboard || '#365460', 0.65));
      rect(ctx, side < 0 ? bx + 5 : bx, horizon + 6, 1, y + h - horizon - 6, SP.rgba(th.wallTop || '#ffffff', 0.14));
    }
    // potted plant passing on the left
    SP.drawPlant(ctx, x + 26, y + 126, th, { size: 0.9, flowers: false, seed: 5, t });
    // foreground doorframe vignette (dark edges for depth)
    rect(ctx, x, y, 4, h, 'rgba(10,14,20,0.32)'); rect(ctx, x + w - 4, y, 4, h, 'rgba(10,14,20,0.32)');
    rect(ctx, x, y + h - 5, w, 5, 'rgba(10,14,20,0.22)');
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
      for (let yy = y + 12; yy < y + h - 104; yy += 22) rect(ctx, x, yy + 1, w, 1, 'rgba(255,255,255,0.18)');
      // mirror, chrome tap, towel and soap shelf
      rect(ctx, cx + 48, y + 36, 54, 56, SP.OUTLINE); rect(ctx, cx + 52, y + 40, 46, 48, th.frameWood);
      rect(ctx, cx + 56, y + 44, 38, 40, '#bfe7fb');
      rect(ctx, cx + 60, y + 48, 16, 4, '#ffffff'); rect(ctx, cx + 72, y + 54, 8, 3, 'rgba(255,255,255,0.6)');
      rect(ctx, cx + 80, y + 66, 10, 2, 'rgba(255,255,255,0.45)');
      rect(ctx, cx - 108, y + 58, 42, 8, 'rgba(255,255,255,0.75)'); rect(ctx, cx - 104, y + 66, 34, 4, 'rgba(224,122,95,0.7)');
      rect(ctx, cx - 68, y + 52, 4, 4, th.metalDark || '#5f6c7d'); rect(ctx, cx - 64, y + 54, 16, 4, th.metal || '#9aa5b4');
      rect(ctx, cx - 50, y + 56, 2, 8, th.metalDark || '#5f6c7d');
      rect(ctx, x + 22, y + 30, 18, 14, th.frameWood); rect(ctx, x + 24, y + 32, 14, 10, '#e9f2ff');
      // v12: soap dispenser, bucket shadow, mirror rim light and tile floor edge
      rect(ctx, cx - 156, y + 150, 14, 24, SP.OUTLINE); rect(ctx, cx - 154, y + 152, 10, 20, '#bfe7fb');
      rect(ctx, cx - 154, y + 152, 10, 4, '#e6f6ff'); rect(ctx, cx - 151, y + 144, 4, 8, '#9aa5b4'); rect(ctx, cx - 149, y + 140, 8, 4, '#5f6c7d');
      rect(ctx, cx + 52, y + 40, 46, 3, '#ffffff'); rect(ctx, cx + 52, y + 40, 3, 44, 'rgba(255,255,255,0.35)');
      rect(ctx, x, y + h - 106, w, 4, 'rgba(0,0,0,0.16)');
      if (!SP.isReducedMotion() && Math.floor(t / 640) % 4 === 0) rect(ctx, cx - 52, y + 64, 3, 5, '#bfe7fb');
    } else if (zone === 'kitchen') {
      rect(ctx, x, y, w, h - 104, SP.mix(th.wall, '#f2ead8', 0.25));
      for (let yy = y + 10; yy < y + h - 104; yy += 20) rect(ctx, x, yy, w, 1, SP.rgba(th.floorLine, 0.2));
      for (let xx = x + 16; xx < x + w; xx += 26) rect(ctx, xx, y, 1, h - 104, SP.rgba(th.floorLine, 0.16));
      for (let i = 0; i < 7; i++) rect(ctx, x + 20 + i * 26, y + 30, 22, 4, SP.rgba(th.floorLight, 0.28));
      rect(ctx, cx - 100, y + 34, 76, 10, th.frameWood); rect(ctx, cx - 100, y + 34, 76, 2, SP.shade(th.frameWood, 0.3));
      rect(ctx, cx - 92, y + 26, 10, 8, '#e8e1d1'); rect(ctx, cx - 74, y + 24, 10, 10, '#e0645a'); rect(ctx, cx - 56, y + 26, 10, 8, '#3f7cac');
      rect(ctx, cx - 92, y + 26, 4, 2, 'rgba(255,255,255,0.6)'); rect(ctx, cx - 74, y + 24, 4, 2, 'rgba(255,255,255,0.5)');
      rect(ctx, cx + 42, y + 34, 56, 34, SP.OUTLINE); rect(ctx, cx + 45, y + 37, 50, 28, th.frameWood); rect(ctx, cx + 48, y + 40, 44, 22, '#2f3a2b');
      for (let i = 0; i < 3; i++) rect(ctx, cx + 52, y + 44 + i * 5, 28 - i * 5, 2, '#d8e8c0');
      rect(ctx, cx + 10, y + 52, 20, 22, SP.OUTLINE); rect(ctx, cx + 13, y + 55, 14, 16, '#eef2f5'); rect(ctx, cx + 15, y + 57, 4, 10, 'rgba(255,255,255,0.7)');
      // v12: pendant lamp glow over the table, water cooler far right, counter edge shadow
      rect(ctx, cx + 4, y, 2, 18, th.metalDark || '#5f6c7d'); rect(ctx, cx - 12, y + 18, 34, 4, SP.OUTLINE);
      rect(ctx, cx - 10, y + 19, 30, 5, th.goldDark || '#b9842c'); rect(ctx, cx - 4, y + 24, 18, 4, '#fff3c4');
      rect(ctx, cx - 46, y + 34, 92, 16, 'rgba(255,238,170,0.08)');
      rect(ctx, x + w - 42, y + 114, 18, 46, SP.OUTLINE); rect(ctx, x + w - 40, y + 118, 14, 26, '#e6edf3');
      rect(ctx, x + w - 38, y + 104, 10, 16, SP.OUTLINE); rect(ctx, x + w - 36, y + 106, 6, 12, '#7fc8e8');
      rect(ctx, x + w - 36, y + 108, 2, 8, '#c5ecfa'); rect(ctx, x + w - 37, y + 144, 12, 4, th.metalDark || '#5f6c7d');
      rect(ctx, cx - 92, y + 122, 184, 4, 'rgba(0,0,0,0.16)');
    } else if (zone === 'library') {
      for (let i = 0; i < 2; i++) {
        const bx = i === 0 ? x + 6 : x + w - 64;
        rect(ctx, bx, y + 30, 58, 104, th.frameWood);
        rect(ctx, bx, y + 30, 58, 3, SP.shade(th.frameWood, 0.28));
        rect(ctx, bx + 2, y + 34, 3, 98, SP.shade(th.frameWood, 0.16));
        for (let r = 0; r < 4; r++) {
          rect(ctx, bx + 4, y + 36 + r * 24, 50, 18, SP.shade(th.frameWood, -0.25));
          for (let b = 0; b < 7; b++) {
            const col = SP.BOOK_COLORS[(r * 5 + b * 3) % SP.BOOK_COLORS.length];
            rect(ctx, bx + 6 + b * 7, y + 38 + r * 24, 5, 14, col);
            rect(ctx, bx + 6 + b * 7, y + 38 + r * 24, 5, 1, SP.shade(col, 0.25));
            if (b % 3 === 0) rect(ctx, bx + 7 + b * 7, y + 44 + r * 24, 3, 1, '#f2d98b');
          }
          rect(ctx, bx + 4, y + 52 + r * 24, 50, 2, SP.shade(th.frameWood, 0.28));
        }
      }
      rect(ctx, cx - 60, y + 30, 120, 44, SP.OUTLINE); rect(ctx, cx - 56, y + 33, 112, 38, SP.rgba(th.wallTop, 0.18));
      // v12: warm reading lamp glow, ladder, floor rug border and book spine highlights
      rect(ctx, cx + 34, y + 104, 26, 18, SP.OUTLINE); rect(ctx, cx + 38, y + 90, 18, 16, 'rgba(255,230,168,0.32)');
      rect(ctx, cx + 38, y + 106, 18, 4, '#f2c14e'); rect(ctx, cx + 40, y + 102, 14, 4, '#ffe06a');
      rect(ctx, x + w - 22, y + 56, 3, 78, th.frameWood); rect(ctx, x + w - 26, y + 64, 10, 3, th.frameWoodLight || '#a67345');
      rect(ctx, x + w - 26, y + 82, 10, 3, th.frameWoodLight || '#a67345'); rect(ctx, x + w - 26, y + 100, 10, 3, th.frameWoodLight || '#a67345');
      rect(ctx, cx - 78, y + h - 84, 156, 3, 'rgba(255,255,255,0.10)');
      for (let i = 0; i < 6; i++) rect(ctx, x + 10 + (i % 2) * (w - 84), y + 40 + i * 12, 3, 8, SP.rgba('#ffffff', 0.18));
      SP.drawGlobe(ctx, cx + 68, y + 118, th, t);
    } else if (zone === 'meeting') {
      rect(ctx, cx - 92, y + 34, 184, 74, SP.OUTLINE); rect(ctx, cx - 88, y + 38, 176, 66, '#f7fafc');
      rect(ctx, cx - 88, y + 38, 176, 4, SP.shade('#f7fafc', 0.25));
      rect(ctx, cx - 80, y + 46, 76, 4, '#3f6272'); rect(ctx, cx - 80, y + 56, 110, 4, '#e07a5f'); rect(ctx, cx - 80, y + 66, 58, 4, '#2f9e8f');
      rect(ctx, cx + 52, y + 46, 20, 20, '#f2c14e'); rect(ctx, cx + 54, y + 48, 16, 2, '#fff3c4');
      rect(ctx, cx - 84, y + 104, 172, 4, th.metalDark || '#5f6c7d');
      rect(ctx, cx - 20, y + 82, 14, 2, '#3f6272'); rect(ctx, cx + 8, y + 82, 10, 2, '#e07a5f');
      rect(ctx, cx + 40, y + 72, 16, 2, '#3f6272'); rect(ctx, cx + 60, y + 78, 12, 2, '#2f9e8f');
      // v12: pie chart + meeting table edge + plant silhouette + banner
      rect(ctx, cx + 48, y + 66, 22, 22, '#63b3ed'); rect(ctx, cx + 58, y + 66, 12, 12, '#f7fafc'); rect(ctx, cx + 58, y + 76, 12, 12, '#f7fafc');
      rect(ctx, cx - 82, y + 44, 32, 24, '#ffe08a'); rect(ctx, cx - 75, y + 50, 18, 2, '#6b5b4a'); rect(ctx, cx - 75, y + 56, 12, 2, '#6b5b4a');
      rect(ctx, cx - 100, y + h - 48, 200, 8, 'rgba(0,0,0,0.14)');
      rect(ctx, x + w - 34, y + 100, 16, 26, SP.OUTLINE); rect(ctx, x + w - 31, y + 102, 10, 22, th.pot || '#b5633b');
      rect(ctx, x + w - 32, y + 86, 6, 18, th.plant || '#3f9657'); rect(ctx, x + w - 25, y + 82, 6, 22, th.plantLight || '#6bbf73');
      for (let i = 0; i < 4; i++) {
        const fx = cx - 86 + i * 12; const fy = y + 4 + (i % 2) * 2;
        rect(ctx, fx, fy, 8, 10, ['#e0645a', '#f2c14e', '#4f9d69', '#63b3ed'][i]);
      }
    } else if (zone === 'games') {
      rect(ctx, x, y, w, h - 104, SP.mix(th.wall, '#1b2338', 0.45));
      for (let i = 0; i < 4; i++) rect(ctx, x + 16, y + 26 + i * 16, 36, 2, 'rgba(95,227,255,0.12)');
      rect(ctx, x + 22, y + 44, 62, 96, SP.OUTLINE); rect(ctx, x + 26, y + 48, 54, 88, '#3a3f5e');
      rect(ctx, x + 26, y + 48, 54, 3, SP.shade('#3a3f5e', 0.28));
      rect(ctx, x + 30, y + 54, 46, 30, '#10162a');
      const scan = SP.isReducedMotion() ? 0 : Math.floor(t / 180) % 28;
      rect(ctx, x + 30, y + 54 + scan, 46, 1, 'rgba(95,227,255,0.25)');
      rect(ctx, x + 34, y + 60, 20, 4, '#5fe3ff'); rect(ctx, x + 34, y + 70, 30, 4, '#f2c14e');
      rect(ctx, x + 38, y + 78, 8, 2, '#e0645a');
      rect(ctx, x + 34, y + 110, 10, 5, '#e0645a'); rect(ctx, x + 52, y + 110, 10, 5, '#5fe3ff');
      rect(ctx, x + w - 92, y + 52, 64, 32, '#10162a'); rect(ctx, x + w - 88, y + 56, 24, 20, '#e0645a'); rect(ctx, x + w - 58, y + 56, 24, 20, '#67d17a');
      rect(ctx, x + w - 94, y + 44, 68, 4, '#3a3f5e');
      for (let i = 0; i < 3; i++) { rect(ctx, x + w - 82 + i * 20, y + 92, 10, 4, ['#5fe3ff', '#f2c14e', '#e0645a'][i]); }
      rect(ctx, x + w - 30, y + 30, 18, 34, SP.rgba('#ff6ec7', 0.18 + 0.08 * Math.sin(t / 300)));
      // v12: neon rim light, joystick, trophy shelf and floor reflection
      rect(ctx, x + w - 94, y + 42, 68, 4, '#ffffff'); rect(ctx, x + w - 94, y + 42, 4, 40, 'rgba(255,255,255,0.25)');
      rect(ctx, x + 34, y + 122, 6, 6, '#e0645a'); rect(ctx, x + 36, y + 112, 2, 10, '#c9d2dc'); rect(ctx, x + 32, y + 108, 10, 4, '#e0645a');
      rect(ctx, x + 76, y + 132, 38, 4, SP.OUTLINE); rect(ctx, x + 84, y + 124, 10, 8, '#f2c14e'); rect(ctx, x + 96, y + 126, 10, 6, '#d9b17a');
      rect(ctx, cx - 90, y + h - 42, 180, 6, 'rgba(95,227,255,0.10)');
    } else if (zone === 'lounge') {
      rect(ctx, x, y, w, h - 104, SP.mix(th.wall, th.rugLight, 0.12));
      rect(ctx, cx - 90, y + 40, 180, 20, SP.rgba(th.rugDark, 0.5));
      rect(ctx, cx - 80, y + 56, 160, 56, SP.rgba(th.sofaDark, 0.55));
      rect(ctx, cx - 74, y + 60, 74, 42, SP.rgba(th.sofa, 0.7));
      rect(ctx, cx + 6, y + 60, 70, 42, SP.rgba(th.sofa, 0.62));
      rect(ctx, cx - 74, y + 60, 74, 4, SP.rgba(th.sofaLight, 0.8));
      rect(ctx, cx + 6, y + 60, 70, 4, SP.rgba(th.sofaLight, 0.7));
      rect(ctx, cx - 12, y + 66, 24, 32, SP.rgba(th.gold, 0.25));
      for (const bx of [cx - 56, cx - 36, cx + 26, cx + 46]) rect(ctx, bx, y + 78, 3, 3, SP.rgba(th.sofaDark, 0.9));
      rect(ctx, x + 22, y + 32, 16, 20, SP.OUTLINE); rect(ctx, x + 24, y + 34, 12, 16, th.frameWood);
      rect(ctx, x + 26, y + 36, 8, 6, th.skyMid); rect(ctx, x + 28, y + 44, 4, 3, th.plantLight);
      rect(ctx, x + w - 52, y + 46, 34, 8, th.frameWood); rect(ctx, x + w - 48, y + 40, 8, 6, th.pot); rect(ctx, x + w - 44, y + 34, 4, 7, th.plant);
      rect(ctx, x + w - 46, y + 30, 7, 5, th.plantLight);
      // v12: floor lamp halo, rug pattern, pet corner and wall sconce
      rect(ctx, x + w - 52, y + 24, 38, 46, 'rgba(255,230,168,0.10)');
      rect(ctx, x + w - 24, y + 14, 4, 34, th.frameWood); rect(ctx, x + w - 32, y + 12, 20, 9, th.gold); rect(ctx, x + w - 30, y + 14, 16, 4, '#fff3c4');
      for (let i = 0; i < 4; i++) rect(ctx, cx - 80 + i * 42, y + h - 64, 24, 2, SP.rgba(th.rugLight || '#c97458', 0.5));
      rect(ctx, cx - 60, y + h - 46, 120, 3, 'rgba(0,0,0,0.14)');
      rect(ctx, x + 18, y + 112, 30, 8, SP.OUTLINE); rect(ctx, x + 20, y + 114, 26, 5, SP.mix(th.rugDark, th.floor, 0.4));
      rect(ctx, x + 26, y + 118, 14, 6, '#b85c6a'); rect(ctx, x + 28, y + 117, 10, 2, '#d98c98');
    } else if (zone === 'archive') {
      for (let i = 0; i < 3; i++) {
        const ax = x + 30 + i * 104;
        rect(ctx, ax, y + 34, 72, 112, SP.OUTLINE); rect(ctx, ax + 2, y + 36, 68, 108, th.metal || '#9aa5b4');
        rect(ctx, ax + 2, y + 36, 68, 4, SP.shade(th.metal || '#9aa5b4', 0.28));
        rect(ctx, ax + 4, y + 40, 3, 100, SP.rgba('#ffffff', 0.25));
        rect(ctx, ax + 66, y + 40, 3, 100, SP.rgba('#000000', 0.18));
        for (let r = 0; r < 4; r++) {
          rect(ctx, ax + 8, y + 42 + r * 25, 56, 20, SP.shade(th.metal || '#9aa5b4', -0.22));
          rect(ctx, ax + 8, y + 42 + r * 25, 56, 2, SP.shade(th.metal || '#9aa5b4', 0.18));
          rect(ctx, ax + 30, y + 50 + r * 25, 12, 3, th.gold);
          rect(ctx, ax + 32, y + 50 + r * 25, 4, 1, '#fff3c4');
          rect(ctx, ax + 12, y + 48 + r * 25, 14, 6, 'rgba(255,250,240,0.6)');
        }
      }
      rect(ctx, x + 26, y + 120, 64, 16, 'rgba(20,14,10,0.14)');
      // v12: wall extinguisher + paper boxes + cabinet rim light
      rect(ctx, x + w - 40, y + 30, 14, 26, SP.OUTLINE); rect(ctx, x + w - 38, y + 32, 10, 22, '#d2404a');
      rect(ctx, x + w - 38, y + 34, 3, 16, '#f06a60'); rect(ctx, x + w - 35, y + 42, 6, 4, '#fff7e6');
      rect(ctx, x + w - 36, y + 24, 6, 8, '#2f3442'); rect(ctx, x + w - 30, y + 28, 6, 3, '#2f3442');
      for (let i = 0; i < 3; i++) { const bx = x + 36 + i * 28; rect(ctx, bx, y + 126 + (i % 2) * 6, 24, 18, SP.OUTLINE); rect(ctx, bx + 1, y + 127 + (i % 2) * 6, 22, 16, th.deskTop); rect(ctx, bx + 1, y + 127 + (i % 2) * 6, 22, 3, SP.shade(th.deskTop, 0.24)); rect(ctx, bx + 10, y + 131 + (i % 2) * 6, 4, 10, '#c9a16b'); }
      for (let i = 0; i < 3; i++) { const ax = x + 30 + i * 104; rect(ctx, ax + 2, y + 36, 6, 108, 'rgba(255,255,255,0.16)'); }
    } else if (zone === 'reception') {
      rect(ctx, cx - 80, y + 38, 160, 74, SP.OUTLINE); rect(ctx, cx - 76, y + 42, 152, 66, SP.mix(th.sofa, th.wall, 0.45));
      rect(ctx, cx - 76, y + 42, 152, 4, SP.shade(th.sofaLight || th.sofa, 0.25));
      rect(ctx, cx - 68, y + 52, 44, 8, SP.rgba('#ffffff', 0.22));
      rect(ctx, cx - 68, y + 74, 52, 2, SP.rgba(th.sofaDark, 0.5));
      rect(ctx, cx + 38, y + 48, 34, 54, '#2f5f72'); rect(ctx, cx + 43, y + 54, 24, 26, '#8fd3e6');
      rect(ctx, cx + 45, y + 56, 6, 3, '#ffffff'); rect(ctx, cx + 55, y + 62, 3, 12, 'rgba(255,255,255,0.35)');
      rect(ctx, cx + 58, y + 84, 12, 6, th.gold); rect(ctx, cx + 62, y + 82, 4, 4, th.goldDark);
      rect(ctx, cx - 120, y + 36, 26, 20, th.frameWood); rect(ctx, cx - 118, y + 38, 22, 16, '#e9f2ff');
      rect(ctx, cx - 114, y + 42, 12, 3, '#63b3ed'); rect(ctx, cx - 114, y + 47, 7, 2, '#e07a5f');
      const shine = 0.35 + 0.2 * Math.sin(t / 500);
      rect(ctx, cx - 30, y + 28, 4, 8, SP.rgba('#ffe06a', shine));
      // v12: coat rack, reception bell, framed-picture rim light and bench shadow
      rect(ctx, cx + 64, y + 34, 4, 62, th.frameWood); rect(ctx, cx + 63, y + 34, 1, 54, SP.shade(th.frameWood, 0.3));
      rect(ctx, cx + 54, y + 44, 12, 20, SP.OUTLINE); rect(ctx, cx + 55, y + 45, 10, 18, SP.mix(th.sofa, '#39506a', 0.4));
      rect(ctx, cx + 55, y + 45, 2, 12, SP.shade(SP.mix(th.sofa, '#39506a', 0.4), 0.28));
      rect(ctx, cx + 68, y + 40, 8, 16, SP.OUTLINE); rect(ctx, cx + 69, y + 41, 6, 14, th.gold || '#f2c14e');
      rect(ctx, cx + 70, y + 43, 6, 2, SP.shade(th.gold || '#f2c14e', 0.3));
      rect(ctx, cx + 58, y + 30, 10, 5, SP.OUTLINE); rect(ctx, cx + 59, y + 31, 8, 3, '#2f3442'); rect(ctx, cx + 54, y + 34, 18, 2, SP.OUTLINE);
      rect(ctx, cx - 124, y + 58, 12, 5, SP.OUTLINE); rect(ctx, cx - 122, y + 59, 8, 3, th.gold || '#f2c14e'); rect(ctx, cx - 120, y + 56, 4, 4, '#fff3c4');
      rect(ctx, cx - 120, y + 36, 24, 2, 'rgba(255,255,255,0.35)');
      rect(ctx, cx - 80, y + 112, 160, 6, 'rgba(0,0,0,0.15)');
      rect(ctx, cx + 96, y + 46, 10, 28, SP.OUTLINE); rect(ctx, cx + 98, y + 48, 6, 24, '#bfe7fb'); rect(ctx, cx + 98, y + 48, 2, 18, 'rgba(255,255,255,0.6)');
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
    // room backdrop (first-person view): wall dither bands, wainscot panels and plank floor
    rect(ctx, x, y, w, h, SP.mix(th.wall, '#1f2a38', 0.2));
    if (SP.ditherRect) {
      SP.ditherRect(ctx, x, y + 6, w, 28, th.wallTop, 0.16);
      SP.ditherRect(ctx, x, y + h - 132, w, 26, th.wallShade, 0.16);
    }
    rect(ctx, x, y, w, 6, th.wallTop);
    rect(ctx, x, y + 6, w, 2, th.wallShade);
    for (let px = x + 42; px < x + w; px += 94) rect(ctx, px, y + 14, 1, h - 118, SP.rgba(th.wallShade, 0.35));
    rect(ctx, x, y + h - 102, w, 24, th.wainscot);
    rect(ctx, x, y + h - 102, w, 2, SP.shade(th.wainscot, 0.28));
    for (let px = x + 14; px < x + w; px += 34) {
      rect(ctx, px, y + h - 98, 1, 16, SP.rgba(th.wallShade, 0.65));
      rect(ctx, px + 2, y + h - 98, 12, 1, SP.rgba(th.wallTop, 0.22));
    }
    rect(ctx, x, y + h - 80, w, 3, th.baseboard);
    rect(ctx, x, y + h - 80, w, 1, SP.shade(th.baseboard, 0.25));
    rect(ctx, x, y + h - 78, w, 78, th.floor);
    for (let yy = y + h - 62; yy < y + h - 28; yy += 14) rect(ctx, x, yy, w, 1, SP.rgba(th.floorLine, 0.42));
    for (let px = x + 18; px < x + w; px += 52) rect(ctx, px + ((Math.floor(px / 52) % 2) ? 16 : 0), y + h - 76, 1, 50, SP.rgba(th.floorLine, 0.26));
    rect(ctx, x, y + h - 76, w, 4, 'rgba(0,0,0,0.15)');
    rect(ctx, x, y + h - 24, w, 24, SP.shade(th.deskFront, -0.1));
    rect(ctx, x, y + h - 28, w, 6, th.deskTop);
    rect(ctx, x, y + h - 28, w, 2, SP.shade(th.deskTop, 0.25));
    rect(ctx, x, y + h - 24, w, 2, th.deskEdge);
    // background details: small window (sky gradient + reflection), clock and pinned note
    rect(ctx, x + 16, y + 46, 68, 54, th.frameWood);
    rect(ctx, x + 19, y + 49, 62, 48, th.skyTop);
    rect(ctx, x + 19, y + 64, 62, 15, th.skyMid); rect(ctx, x + 19, y + 79, 62, 18, th.skyLow);
    if (SP.ditherRect) {
      SP.ditherRect(ctx, x + 19, y + 60, 62, 8, th.skyMid, 0.5);
      SP.ditherRect(ctx, x + 19, y + 75, 62, 8, th.skyLow, 0.5);
    }
    rect(ctx, x + 52, y + 49, 3, 48, th.frameWood);
    rect(ctx, x + 19, y + 71, 62, 3, th.frameWood);
    rect(ctx, x + 19, y + 49, 62, 2, SP.shade(th.frameWood, 0.25));
    rect(ctx, x + 14, y + 100, 72, 4, th.frameWoodLight);
    rect(ctx, x + 27, y + 57, 14, 7, th.cloud || '#ffffff'); rect(ctx, x + 50, y + 78, 18, 5, th.cloud || '#ffffff');
    rect(ctx, x + 22, y + 52, 20, 2, 'rgba(255,255,255,0.28)');
    const ck = { x: x + w - 44, y: y + 58 };
    rect(ctx, ck.x - 14, ck.y - 14, 28, 28, th.frameWood); rect(ctx, ck.x - 11, ck.y - 11, 22, 22, '#fffaf0');
    rect(ctx, ck.x - 14, ck.y - 14, 28, 2, SP.shade(th.frameWood, 0.28));
    rect(ctx, ck.x - 1, ck.y - 8, 2, 9, '#2b211c'); rect(ctx, ck.x - 1, ck.y - 1, 7, 2, '#2b211c');
    rect(ctx, x + w - 104, y + 56, 38, 30, '#fff3c4');
    rect(ctx, x + w - 104, y + 56, 38, 2, '#fffaf0');
    rect(ctx, x + w - 100, y + 60, 30, 3, '#6b5b4a'); rect(ctx, x + w - 100, y + 66, 22, 3, '#6b5b4a'); rect(ctx, x + w - 100, y + 72, 26, 3, '#6b5b4a');
    rect(ctx, x + w - 88, y + 54, 6, 6, '#e0645a');
    rect(ctx, x + w - 88, y + 54, 2, 2, '#ffb1a9');
    // v12: depth layer — hanging lamp cone, wall poster, shelf with plant, light pool and desk mat
    rect(ctx, cx - 24, y, 3, 20, th.frameWood); rect(ctx, cx - 30, y, 15, 6, SP.OUTLINE); rect(ctx, cx - 27, y + 6, 9, 3, '#fff3c4');
    rect(ctx, cx - 42, y + 9, 40, 20, 'rgba(255,240,190,0.07)');
    rect(ctx, cx - 34, y + 46, 68, 42, SP.OUTLINE);
    rect(ctx, cx - 31, y + 49, 62, 36, th.frameWood);
    rect(ctx, cx - 28, y + 52, 56, 30, SP.mix(th.skyLow, th.wall, 0.35));
    rect(ctx, cx - 26, y + 68, 24, 12, th.plantDark || '#2a6f41'); rect(ctx, cx, y + 62, 26, 18, th.plant || '#3f9657');
    rect(ctx, cx + 12, y + 54, 12, 12, th.gold || '#f2c14e');
    rect(ctx, cx - 28, y + 52, 56, 3, 'rgba(255,255,255,0.25)');
    rect(ctx, cx + 22, y + 110, 68, 4, th.frameWood);
    for (let i = 0; i < 4; i++) rect(ctx, cx + 28 + i * 14, y + 98, 8, 12, SP.BOOK_COLORS[(i * 7 + 3) % SP.BOOK_COLORS.length]);
    rect(ctx, cx + 76, y + 104, 8, 6, th.pot || '#b5633b'); rect(ctx, cx + 74, y + 92, 4, 12, th.plant || '#3f9657'); rect(ctx, cx + 80, y + 88, 5, 16, th.plantLight || '#6bbf73');
    rect(ctx, x + 8, y + h - 86, w - 16, 8, 'rgba(255,240,190,0.06)');
    rect(ctx, x + 6, y + h - 30, w - 12, 2, SP.rgba(th.deskEdge, 0.55));
    SP.drawPlant(ctx, x + 28, y + h - 40, th, { size: 0.9, flowers: false, seed: 2, t });

    if (info.kind === 'supreme') {
      sceneTitle(ctx, 'LLAMADA DEL JEFE', x + 12, y + 12, th, '#e0645a');
      // v12: executive desk surface with wood 3-tone, lamp glow, hotline cord and stamped sheet
      rect(ctx, x + 12, baseY - 36, w - 24, 38, SP.OUTLINE);
      rect(ctx, x + 16, baseY - 33, w - 32, 32, '#8a5a38');
      rect(ctx, x + 16, baseY - 33, w - 32, 5, '#a67345');
      rect(ctx, x + 16, baseY - 6, w - 32, 5, '#5a3823');
      for (let gx = x + 30; gx < x + w - 40; gx += 52) rect(ctx, gx, baseY - 14 + ((gx / 52) % 2 ? 6 : 0), 26, 1, 'rgba(255,220,160,0.2)');
      rect(ctx, cx - 190, baseY - 34, 120, 26, 'rgba(255,230,150,0.08)');
      // coiled phone cord to the desk edge
      for (let i = 0; i < 6; i++) rect(ctx, cx - 126 - i * 7, baseY - 42 + (i % 2) * 3, 6, 3, '#8a2f38');
      // dispatch desk: big red hotline ringing, order sheet and one hand picking up the handset
      drawArm(ctx, sc, app, 1, cx + 86, baseY - 48, { t });
      ctx.save(); ctx.translate(cx - 72, baseY - 52); ctx.scale(1.55, 1.55);
      SP.drawHotlinePhone(ctx, 0, 0, t, { ringing: true });
      ctx.restore();
      rect(ctx, cx - 104, baseY - 18, 116, 8, 'rgba(18,12,10,0.28)');
      // order note
      const nx = cx + 24; const ny = baseY - 138;
      rect(ctx, nx - 6, ny - 4, 142, 100, 'rgba(18,12,10,0.22)');
      rect(ctx, nx - 4, ny - 4, 136, 96, SP.OUTLINE);
      rect(ctx, nx, ny, 128, 88, '#fffaf0');
      rect(ctx, nx, ny, 128, 14, '#e0645a');
      rect(ctx, nx, ny, 128, 3, '#f08a7a');
      rect(ctx, nx + 8, ny + 4, 44, 4, '#ffe9e4');
      const lines = PF.wrap(String(info.prompt || ''), 18, 4);
      for (let i = 0; i < lines.length; i++) rect(ctx, nx + 10, ny + 24 + i * 14, Math.max(20, PF.measure(lines[i], 1)), 4, '#6b5b4a');
      rect(ctx, nx + 4, ny + 18, 120, 1, 'rgba(224,100,90,0.5)');
      for (let i = 0; i < 4; i++) rect(ctx, nx + 10, ny + 52 + i * 9, 86 - (i % 2) * 22, 3, '#c8bfae');
      // paper clip + red stamp mark
      rect(ctx, nx + 104, ny + 2, 14, 4, '#c8d2dc'); rect(ctx, nx + 116, ny + 4, 3, 6, '#c8d2dc');
      rect(ctx, nx + 86, ny + 52, 34, 22, 'rgba(224,100,90,0.35)'); rect(ctx, nx + 86, ny + 52, 34, 2, '#e0645a'); rect(ctx, nx + 86, ny + 72, 34, 2, '#e0645a');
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

    if (info.partner && info.partner.reason === 'team') {
      const pname = PF.truncate(String(info.partner.firstName || info.partner.name || 'COLEGA').toUpperCase(), 12);
      sceneTitle(ctx, 'EN EQUIPO CON ' + pname, x + 12, y + 12, th, '#63b3ed');
      meetPOV(ctx, sc, app, t, th, 'meet', info.partner);
      return;
    }

    if (task && task.type === 'archive' && (task.phase === 'go' || task.phase === 'file' || task.phase === 'back')) {
      sceneTitle(ctx, task.phase === 'file' ? 'ARCHIVANDO' : 'GUARDAR DOC', x + 12, y + 12, th, '#7d5fd6');
      const dx = x + 64; const dy = y + 76;
      // v12: archive room depth — floor shadow, second cabinet silhouette, folder tabs and labels
      rect(ctx, dx - 22, dy + 138, 300, 14, 'rgba(18,12,10,0.18)');
      rect(ctx, dx + 168, dy + 12, 94, 132, SP.OUTLINE); rect(ctx, dx + 172, dy + 16, 86, 124, SP.shade(th.metal || '#9aa5b4', -0.28));
      for (let r = 0; r < 3; r++) rect(ctx, dx + 180, dy + 26 + r * 38, 70, 6, SP.shade(th.metal || '#9aa5b4', -0.42));
      drawArm(ctx, sc, app, 1, dx + 112, dy + 74, { t });
      rect(ctx, dx - 4, dy - 4, 94, 150, SP.OUTLINE);
      rect(ctx, dx, dy, 86, 142, th.metal || '#9aa5b4');
      rect(ctx, dx, dy, 86, 3, SP.shade(th.metal || '#9aa5b4', 0.3));
      rect(ctx, dx, dy, 3, 142, SP.shade(th.metal || '#9aa5b4', 0.22));
      rect(ctx, dx + 82, dy, 4, 142, SP.shade(th.metal || '#9aa5b4', -0.35));
      for (let r = 0; r < 3; r++) {
        rect(ctx, dx + 8, dy + 10 + r * 42, 70, 34, SP.shade(th.metal || '#9aa5b4', -0.22));
        rect(ctx, dx + 8, dy + 10 + r * 42, 70, 3, SP.shade(th.metal || '#9aa5b4', 0.12));
        rect(ctx, dx + 8, dy + 41 + r * 42, 70, 3, SP.shade(th.metal || '#9aa5b4', -0.4));
        rect(ctx, dx + 34, dy + 24 + r * 42, 18, 5, th.gold);
        rect(ctx, dx + 36, dy + 25 + r * 42, 6, 2, '#fff3c4');
        rect(ctx, dx + 14, dy + 15 + r * 42, 26, 8, '#fffaf0');
        rect(ctx, dx + 16, dy + 17 + r * 42, 16 + r * 3, 2, '#6b5b4a');
        // folder tabs poking above each drawer
        rect(ctx, dx + 12 + r * 6, dy + 7 + r * 42, 16, 5, SP.shade(th.metal || '#9aa5b4', -0.12));
        rect(ctx, dx + 13 + r * 6, dy + 8 + r * 42, 14, 3, ['#e0645a', '#f2c14e', '#63b3ed'][r]);
      }
      const open = task.phase === 'file' ? 1 : 0;
      rect(ctx, dx + 10, dy + 52 + 16 * open, 66, 10, SP.OUTLINE); rect(ctx, dx + 12, dy + 54 + 16 * open, 62, 6, th.deskTop);
      rect(ctx, dx + 12, dy + 54 + 16 * open, 62, 2, SP.shade(th.deskTop, 0.3));
      const py = dy + 34 + (task.phase === 'file' ? Math.round(Math.sin(t / 170) * 4) + 14 : -18);
      SP.drawMemo(ctx, dx + 112, py, 'write', t, { wave: task.phase === 'file' });
      rect(ctx, dx + 112, dy + 118, 44, 30, SP.OUTLINE); rect(ctx, dx + 114, dy + 120, 40, 26, '#d9c9a8');
      rect(ctx, dx + 118, dy + 124, 32, 3, '#8a7a5c'); rect(ctx, dx + 118, dy + 131, 22, 2, '#a89a80');
      SP.drawBadge(ctx, String(task.target || 'DOC').toUpperCase().slice(0, 12), dx + 132, dy + 78, {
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
        stretchPOV(ctx, sc, app, t, th);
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
      rect(ctx, px - 12, py + 132, 152, 12, 'rgba(18,12,10,0.18)');
      rect(ctx, px + 12, py + 136, 114, 5, '#d9c9a8');
      drawArm(ctx, sc, app, -1, px + 14, py + 126, { t });
      const gesture = (Math.sin(t / 130) + 1) / 2;
      const hx = px + 94 + Math.round(Math.sin(t / 190) * 20);
      const hy = py + 42 + Math.round(gesture * 46);
      drawArm(ctx, sc, app, 1, hx + 12, hy + 8, { t });
      rect(ctx, px - 4, py - 4, 136, 148, SP.OUTLINE);
      rect(ctx, px, py, 128, 140, '#fffaf0');
      rect(ctx, px, py, 128, 10, '#e8dfce');
      rect(ctx, px, py, 128, 3, '#ffffff');
      rect(ctx, px + 102, py, 26, 24, '#e8dfce');
      rect(ctx, px + 110, py + 24, 18, 3, 'rgba(0,0,0,0.14)');
      rect(ctx, px + 12, py + 12, 2, 118, 'rgba(224,100,90,0.35)');
      for (let i = 0; i < 9; i++) rect(ctx, px + 16, py + 22 + i * 12, 104, 1, SP.rgba('#3b3029', 0.12));
      const count = 2 + Math.floor(t / 700) % 6;
      for (let i = 0; i < count; i++) {
        const lw = 46 + ((i * 29) % 50);
        rect(ctx, px + 20, py + 24 + i * 12, lw, 4, '#3b3029');
        rect(ctx, px + 20, py + 24 + i * 12, Math.max(8, lw - 18), 1, '#6b5b4a');
      }
      const phase = (t / 450) % count; const li = Math.floor(phase);
      rect(ctx, px + 20, py + 24 + Math.min(li, count - 1) * 12, 34, 4, '#7d5fd6');
      // signature scribble, stamp, eraser and clip
      rect(ctx, px + 70, py + 112, 34, 12, 'rgba(125,95,214,0.25)'); rect(ctx, px + 74, py + 116, 22, 2, '#3b3029');
      rect(ctx, px + 70, py + 112, 34, 2, '#7d5fd6'); rect(ctx, px + 70, py + 124, 34, 2, '#7d5fd6');
      rect(ctx, px + 20, py - 6, 14, 16, '#c8d2dc'); rect(ctx, px + 22, py - 4, 10, 8, '#f4f7fa'); rect(ctx, px + 31, py - 2, 3, 8, '#9aa5b4');
      // pencil in right hand
      rect(ctx, hx - 24, hy - 5, 42, 10, SP.OUTLINE);
      rect(ctx, hx - 22, hy - 3, 34, 6, '#f2c14e');
      rect(ctx, hx - 22, hy - 3, 34, 2, '#ffe06a');
      rect(ctx, hx - 22, hy + 1, 34, 2, '#c99541');
      rect(ctx, hx + 10, hy - 3, 6, 6, '#e26a6a');
      rect(ctx, hx + 12, hy - 1, 2, 2, '#f2c14e');
      rect(ctx, hx - 30, hy - 3, 8, 6, '#f2d9a0');
      rect(ctx, hx - 36, hy - 1, 8, 2, '#3b3029');
      drawHand(ctx, px + 14, py + 126, app, -1, { t });
      drawHand(ctx, hx, hy, app, 1, { t, grip: true });
      // desk props on the right: mug + post-its
      SP.drawMug(ctx, x + w - 48, baseY - 18, '#e8e1d1', t);
      rect(ctx, x + w - 72, y + 96, 34, 26, SP.OUTLINE); rect(ctx, x + w - 70, y + 98, 30, 22, '#fff3c4');
      rect(ctx, x + w - 70, y + 98, 30, 3, '#fffaf0'); rect(ctx, x + w - 66, y + 104, 20, 2, '#6b5b4a'); rect(ctx, x + w - 66, y + 110, 14, 2, '#6b5b4a');
      rect(ctx, x + w - 58, y + 92, 6, 6, '#e0645a');
      SP.drawBadge(ctx, 'DOC', px + 6, py - 4, { align: 'left', bg: '#3a2b63', border: '#7d5fd6', color: '#efe4ff', scale: 2, maxChars: 4, padX: 3, padY: 1 });
      SP.drawSparkle(ctx, px + 122, py + 114, t, 1, ['#ffe06a', '#fff3c4']);
    } else if (k === 'read') {
      drawMiniPC(ctx, sc, th, t);
      bookPOV(ctx, sc, app, t, { badge: 'PAGINA ' + (1 + Math.floor(t / 1800) % 9), badgeBg: '#173a4d', badgeBorder: '#63b3ed' });
    } else if (k === 'shell' || k === 'work' || k === 'error' || k === 'compact') {
      // giant CRT terminal + keyboard + typing hands (v12: 3-tone shell, glare, LEDs, cable, props)
      rect(ctx, cx - 110, y + 34, 220, 144, 'rgba(18,12,10,0.22)');
      rect(ctx, cx - 104, y + 40, 208, 132, SP.OUTLINE);
      rect(ctx, cx - 100, y + 44, 200, 124, '#c8d1de');
      rect(ctx, cx - 100, y + 44, 200, 5, '#eef2f7');
      rect(ctx, cx - 100, y + 44, 5, 124, '#dbe2ea');
      rect(ctx, cx - 100, y + 162, 200, 6, '#9aa5b4');
      rect(ctx, cx + 94, y + 44, 6, 124, '#9aa5b4');
      rect(ctx, cx - 94, y + 50, 188, 106, SP.OUTLINE);
      rect(ctx, cx - 92, y + 52, 184, 102, '#101a2c');
      rect(ctx, cx - 92, y + 52, 184, 8, '#1c2a40');
      rect(ctx, cx - 76, y + 62, 60, 6, '#67d17a');
      rect(ctx, cx - 76, y + 74, 96, 5, '#67d17a'); rect(ctx, cx - 76, y + 86, 48, 5, '#5fe3ff');
      const n = Math.floor(t / 260) % 4;
      for (let i = 0; i < 4; i++) {
        const lw = 30 + ((i * 37 + n * 13) % 110);
        rect(ctx, cx - 76, y + 100 + i * 11, lw, 5, i === n ? '#f2c14e' : '#67d17a');
        if (i === n) rect(ctx, cx - 76, y + 100 + i * 11, lw, 2, '#ffe06a');
      }
      if (Math.floor(t / 300) % 2 === 0) { rect(ctx, cx - 76, y + 144, 12, 6, '#67d17a'); rect(ctx, cx - 78, y + 146, 16, 2, 'rgba(103,209,122,0.3)'); }
      for (let i = 0; i < 6; i++) rect(ctx, cx - 92, y + 58 + i * 16, 184, 1, 'rgba(0,0,0,0.14)');
      rect(ctx, cx + 40, y + 56, 14, 78, 'rgba(255,255,255,0.06)');
      rect(ctx, cx + 60, y + 56, 4, 54, 'rgba(255,255,255,0.05)');
      // bezel LEDs + stickers
      rect(ctx, cx + 78, y + 158, 6, 4, '#67d17a'); rect(ctx, cx + 86, y + 158, 6, 4, '#f2c14e');
      rect(ctx, cx - 88, y + 150, 16, 9, '#e0645a'); rect(ctx, cx - 86, y + 152, 12, 5, '#ffe9e4');
      rect(ctx, cx + 58, y + 148, 22, 12, '#63b3ed'); rect(ctx, cx + 61, y + 151, 16, 3, '#d8f2ff');
      rect(ctx, cx - 20, y + 154, 34, 3, '#5f6c7d');
      // stand + cable
      rect(ctx, cx - 46, y + 172, 92, 12, SP.OUTLINE); rect(ctx, cx - 42, y + 173, 84, 10, '#3a4250'); rect(ctx, cx - 42, y + 173, 84, 3, '#5b6a80');
      rect(ctx, cx - 16, y + 184, 32, 8, SP.OUTLINE); rect(ctx, cx - 13, y + 185, 26, 6, '#2b3140');
      rect(ctx, cx + 46, y + 180, 26, 3, '#1f2430'); rect(ctx, cx + 70, y + 180, 3, 10, '#1f2430'); rect(ctx, cx + 70, y + 188, 18, 3, '#1f2430');
      // desk props: mug + sticky note + keyboard shadow
      SP.drawMug(ctx, x + w - 50, baseY - 16, '#e8e1d1', t);
      rect(ctx, x + w - 76, y + 96, 32, 24, SP.OUTLINE); rect(ctx, x + w - 74, y + 98, 28, 20, '#fff3c4');
      rect(ctx, x + w - 70, y + 104, 18, 2, '#6b5b4a'); rect(ctx, x + w - 70, y + 110, 12, 2, '#6b5b4a');
      rect(ctx, x + 18, y + 100, 36, 24, SP.rgba('#67d17a', 0.10));
      typingHands(ctx, sc, app, t);
    } else if (k === 'plan' || k === 'review') {
      const bx = cx - 92; const by = y + 46;
      drawArm(ctx, sc, app, -1, bx + 10, by + 112, { t });
      drawArm(ctx, sc, app, 1, bx + 150, by + 96, { t });
      rect(ctx, bx - 8, by + 126, 200, 10, 'rgba(18,12,10,0.2)');
      rect(ctx, bx - 4, by - 4, 192, 136, SP.OUTLINE);
      rect(ctx, bx, by, 184, 128, '#9a6a3f');
      rect(ctx, bx, by, 184, 4, '#c9945c');
      rect(ctx, bx, by, 4, 128, '#b57f4d');
      rect(ctx, bx + 180, by, 4, 128, '#6f4a2a');
      rect(ctx, bx + 8, by + 8, 168, 112, '#fffaf0');
      rect(ctx, bx + 8, by + 8, 168, 4, '#ffffff');
      rect(ctx, bx + 8, by + 116, 168, 4, '#e8dfce');
      // metal clip with highlight + rivet
      rect(ctx, bx + 60, by - 12, 44, 20, SP.OUTLINE);
      rect(ctx, bx + 63, by - 9, 38, 16, '#c9c2b2');
      rect(ctx, bx + 63, by - 9, 38, 4, '#eef0ea');
      rect(ctx, bx + 77, by - 11, 10, 12, '#8f939e'); rect(ctx, bx + 80, by - 8, 4, 6, '#f4f7fa');
      for (let i = 0; i < 4; i++) {
        const done = i <= Math.floor(t / 500) % 4;
        rect(ctx, bx + 26, by + 26 + i * 21, 16, 16, SP.OUTLINE);
        rect(ctx, bx + 28, by + 28 + i * 21, 12, 12, done ? '#4f9d69' : '#d9d2c2');
        if (done) { rect(ctx, bx + 30, by + 32 + i * 21, 4, 4, '#ffffff'); rect(ctx, bx + 33, by + 35 + i * 21, 6, 3, '#ffffff'); }
        rect(ctx, bx + 54, by + 31 + i * 21, 88 - (i % 2) * 16, 5, '#5b4a3a');
        rect(ctx, bx + 54, by + 31 + i * 21, 40, 2, '#7a6553');
        if (i === 1) rect(ctx, bx + 54, by + 36 + i * 21, 58, 2, '#d9d2c2');
      }
      for (let i = 0; i < 4; i++) {
        const cy2 = by + 24 + i * 21; const col = ['#e0645a', '#f2c14e', '#63b3ed', '#b98cf0'][i];
        rect(ctx, bx + 156, cy2, 16, 10, SP.OUTLINE); rect(ctx, bx + 158, cy2 + 2, 12, 6, col); rect(ctx, bx + 158, cy2 + 2, 12, 2, SP.shade(col, 0.3));
      }
      drawHand(ctx, bx + 10, by + 112, app, -1, { t });
      drawHand(ctx, bx + 150, by + 96, app, 1, { t, tap: true });
      // props right: mug + sticky notes + tape
      SP.drawMug(ctx, x + w - 52, baseY - 16, '#e8e1d1', t);
      rect(ctx, x + w - 74, y + 92, 34, 28, SP.OUTLINE); rect(ctx, x + w - 72, y + 94, 30, 24, '#ffe08a');
      rect(ctx, x + w - 68, y + 101, 20, 2, '#6b5b4a'); rect(ctx, x + w - 68, y + 107, 14, 2, '#6b5b4a');
      rect(ctx, x + w - 54, y + 88, 8, 8, '#e0645a');
      SP.drawSparkle(ctx, cx + 70, y + 64 + Math.round(Math.sin(t / 200) * 4), t, 1, ['#ffe06a', '#fff3c4']);
    } else if (k === 'research' || k === 'browse') {
      // v12: monitor frame + stand + richer browser chrome/page content
      rect(ctx, cx - 104, y + 32, 208, 148, 'rgba(18,12,10,0.2)');
      rect(ctx, cx - 100, y + 26, 200, 148, SP.OUTLINE);
      rect(ctx, cx - 96, y + 30, 192, 140, '#2b3444');
      rect(ctx, cx - 96, y + 30, 192, 4, '#46546c');
      rect(ctx, cx - 96, y + 166, 192, 4, '#1b2331');
      rect(ctx, cx - 92, y + 38, 184, 122, '#f3f8fb');
      rect(ctx, cx - 92, y + 38, 184, 22, '#3f6272');
      rect(ctx, cx - 92, y + 38, 184, 4, '#5b8ea6');
      rect(ctx, cx - 84, y + 45, 8, 8, '#e0645a'); rect(ctx, cx - 72, y + 45, 8, 8, '#f2c14e'); rect(ctx, cx - 60, y + 45, 8, 8, '#67d17a');
      rect(ctx, cx - 44, y + 43, 46, 12, '#2f5062'); rect(ctx, cx - 40, y + 47, 26, 3, '#b8d4e2');
      rect(ctx, cx + 8, y + 43, 68, 12, '#2f5062'); rect(ctx, cx + 12, y + 47, 44, 3, '#8fb4c4');
      rect(ctx, cx - 82, y + 68, 164, 18, '#dce8ee');
      rect(ctx, cx - 76, y + 75, 80 + Math.floor((t / 60) % 60), 5, '#5b7f8f');
      rect(ctx, cx + 78, y + 68, 4, 16, '#e0645a');
      rect(ctx, cx - 90, y + 94, 2, 56, '#9ab5c2');
      if (k === 'research') {
        rect(ctx, cx - 54, y + 98, 24, 24, SP.OUTLINE); rect(ctx, cx - 52, y + 100, 20, 20, '#4f9d69'); rect(ctx, cx - 48, y + 104, 12, 4, '#8fe3a8');
        rect(ctx, cx - 24, y + 98, 10, 24, '#bfe3f0');
        rect(ctx, cx - 8, y + 98, 14, 24, '#4f9d69'); rect(ctx, cx - 5, y + 102, 8, 3, '#8fe3a8');
        rect(ctx, cx + 14, y + 98, 24, 24, SP.OUTLINE); rect(ctx, cx + 16, y + 100, 20, 20, '#bfe3f0'); rect(ctx, cx + 20, y + 104, 12, 3, '#e6f6ff');
        rect(ctx, cx + 44, y + 100, 40, 5, '#5b7f8f'); rect(ctx, cx + 44, y + 110, 30, 5, '#9ab5c2'); rect(ctx, cx + 44, y + 120, 36, 5, '#9ab5c2');
        rect(ctx, cx + 44, y + 130, 24, 4, '#d9e3ea');
      } else {
        SP.drawGlobe(ctx, cx - 48, y + 114, th, t);
        rect(ctx, cx - 8, y + 100, 88, 6, '#5b7f8f'); rect(ctx, cx - 8, y + 112, 68, 6, '#9ab5c2'); rect(ctx, cx - 8, y + 124, 78, 6, '#9ab5c2');
        rect(ctx, cx - 8, y + 136, 50, 5, '#c5d4de');
        rect(ctx, cx + 68, y + 104, 20, 30, '#dce8ee'); rect(ctx, cx + 72, y + 108, 12, 4, '#9ab5c2');
      }
      // mouse cursor + bezel LED + reflections
      const cxp = cx + 24 + (SP.isReducedMotion() ? 0 : Math.round(Math.sin(t / 700) * 14));
      rect(ctx, cxp, y + 118, 6, 10, '#1b2330'); rect(ctx, cxp + 2, y + 128, 4, 4, '#1b2330'); rect(ctx, cxp + 1, y + 120, 2, 4, '#ffffff');
      rect(ctx, cx + 84, y + 162, 4, 3, '#67d17a');
      rect(ctx, cx - 84, y + 42, 60, 4, 'rgba(255,255,255,0.12)');
      rect(ctx, cx - 52, y + 172, 104, 12, SP.OUTLINE); rect(ctx, cx - 48, y + 173, 96, 10, '#3a4250'); rect(ctx, cx - 48, y + 173, 96, 3, '#5b6a80');
      rect(ctx, cx - 20, y + 184, 40, 6, SP.OUTLINE); rect(ctx, cx - 17, y + 185, 34, 4, '#2b3140');
      // desk props
      SP.drawMug(ctx, x + w - 48, baseY - 16, '#e8e1d1', t);
      rect(ctx, x + 16, y + 102, 32, 24, SP.OUTLINE); rect(ctx, x + 18, y + 104, 28, 20, '#fff3c4');
      rect(ctx, x + 22, y + 110, 18, 2, '#6b5b4a'); rect(ctx, x + 22, y + 116, 12, 2, '#6b5b4a');
      typingHands(ctx, sc, app, t);
    } else if (k === 'skill') {
      rect(ctx, x, y, w, h, SP.mix(th.wall, '#3a2f4a', 0.35));
      // v12: arcane glow, floating pages/runes and rim-lit shelf
      for (let i = 0; i < 3; i++) rect(ctx, cx - 170 + i * 20, y + 34, 6, 6, ['#ffe06a', '#b98cf0', '#63b3ed'][i]);
      rect(ctx, cx - 152, y + 46, 304, 62, SP.OUTLINE);
      rect(ctx, cx - 148, y + 50, 296, 54, '#4a3a58'); rect(ctx, cx - 148, y + 50, 296, 4, '#6e5a82');
      for (let j = 0; j < 20; j++) {
        const bh = 36 + (j % 3) * 5; const col = SP.BOOK_COLORS[(j * 3) % SP.BOOK_COLORS.length];
        rect(ctx, cx - 142 + j * 14, y + 54, 9, bh, col);
        rect(ctx, cx - 142 + j * 14, y + 54, 9, 2, SP.shade(col, 0.28));
        if (j % 4 === 0) rect(ctx, cx - 140 + j * 14, y + 64, 5, 2, '#ffe06a');
      }
      rect(ctx, cx - 152, y + 46, 304, 4, SP.rgba('#ffe06a', 0.35));
      for (let i = 0; i < 5; i++) {
        const fy = y + 118 + i * 16;
        rect(ctx, cx - 130 + i * 18, fy, 12, 8, SP.rgba('#b98cf0', 0.22));
        rect(ctx, cx + 60 + i * 16, fy - 8, 10, 7, SP.rgba('#ffe06a', 0.18));
      }
      rect(ctx, cx - 60, y + 110, 120, 2, SP.rgba('#ffe06a', 0.18));
      bookPOV(ctx, sc, app, t, {
        cover: '#c2911f', glow: true, badge: PF.truncate(String((info.action && (info.action.skill || info.action.target)) || 'SKILL').toUpperCase(), 14),
        badgeBg: '#443618', badgeBorder: '#f2c14e'
      });
      if (!SP.isReducedMotion()) {
        for (let i = 0; i < 3; i++) rect(ctx, cx - 120 + i * 100, y + 88 + Math.round(Math.sin(t / 300 + i) * 4), 5, 5, i % 2 ? '#ffe06a' : '#b98cf0');
      }
    } else if (k === 'delegate') {
      drawMiniPC(ctx, sc, th, t);
      phonePOV(ctx, sc, app, t, { big: false });
      // v12: two task sheets with 3-tone paper, arrows, envelopes and small planes
      for (const side of [-1, 1]) {
        const sx = side < 0 ? cx - 92 : cx + 12;
        rect(ctx, sx - 2, y + 52, 76, 68, 'rgba(18,12,10,0.18)');
        rect(ctx, sx, y + 50, 72, 66, SP.OUTLINE);
        rect(ctx, sx + 2, y + 52, 68, 62, '#fffaf0');
        rect(ctx, sx + 2, y + 52, 68, 5, side < 0 ? '#63b3ed' : '#e0645a');
        rect(ctx, sx + 2, y + 52, 68, 2, '#ffffff');
        for (let i = 0; i < 4; i++) {
          rect(ctx, sx + 8, y + 64 + i * 11, 50 - (i % 2) * 14, 4, '#7a6553');
          rect(ctx, sx + 8, y + 64 + i * 11, 30, 2, '#a3927c');
        }
        rect(ctx, sx + 44, y + 100, 16, 9, side < 0 ? '#63b3ed' : '#e0645a'); rect(ctx, sx + 46, y + 102, 12, 5, '#fff7e6');
      }
      for (let i = 0; i < 3; i++) {
        const ay = y + 70 + i * 14;
        rect(ctx, cx - 12, ay, 12, 3, '#f2c14e'); rect(ctx, cx - 4, ay - 2, 4, 7, '#f2c14e');
        if (i === 1) { rect(ctx, cx - 16, ay - 6, 20, 12, 'rgba(242,193,78,0.18)'); rect(ctx, cx + 4, ay - 8, 8, 8, '#fff7e6'); }
      }
      rect(ctx, cx - 6, y + 118, 12, 12, '#63b3ed'); rect(ctx, cx - 10, y + 122, 20, 4, '#63b3ed'); rect(ctx, cx - 2, y + 114, 4, 12, '#63b3ed');
      rect(ctx, cx + 78, y + 92, 18, 12, SP.OUTLINE); rect(ctx, cx + 80, y + 94, 14, 8, '#e8dfce'); rect(ctx, cx + 80, y + 94, 14, 2, '#fffaf0');
      rect(ctx, x + 14, y + 100, 34, 26, SP.OUTLINE); rect(ctx, x + 16, y + 102, 30, 22, '#fff3c4');
      rect(ctx, x + 20, y + 108, 20, 2, '#6b5b4a'); rect(ctx, x + 20, y + 114, 14, 2, '#6b5b4a');
      rect(ctx, x + w - 46, y + 96, 26, 30, SP.OUTLINE); rect(ctx, x + w - 44, y + 98, 22, 24, '#3f7f8f');
      rect(ctx, x + w - 40, y + 104, 14, 3, '#bfe7fb'); rect(ctx, x + w - 40, y + 112, 10, 3, '#bfe7fb');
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
    if (SP.isReducedMotion && SP.isReducedMotion()) t = 0;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const base = SP.THEMES[themeKey] || SP.THEMES.day;
    const th = OM.mergeTheme(base, modelKey, themeKey);
    const wall = SP.mix(th.wall, '#0d1420', themeKey === 'night' ? 0.25 : 0.12);
    SP.rect(ctx, 0, 0, CW, CH, wall);
    // room light falloff via cheap fixed dither bands (no per-pixel loop)
    for (let i = 0; i < 10; i++) SP.rect(ctx, 0, i * 2, CW, 1, SP.rgba(th.wallTop, 0.10 - i * 0.006));
    for (let i = 0; i < 8; i++) SP.rect(ctx, i * 60, 0, 1, CH - 34, SP.rgba(th.wallShade, 0.10));
    SP.rect(ctx, 0, CH - 34, CW, 34, th.floor);
    for (let x = 0; x < CW; x += 48) SP.rect(ctx, x + ((Math.floor(x / 48) % 2) ? 18 : 0), CH - 30, 1, 26, SP.rgba(th.floorLine, 0.32));
    SP.rect(ctx, 0, CH - 34, CW, 3, SP.rgba(th.floorLight, 0.22));
    SP.rect(ctx, 0, CH - 38, CW, 4, th.baseboard);
    SP.rect(ctx, 0, CH - 38, CW, 1, SP.shade(th.baseboard, 0.26));
    // subtle wall trim + posters / seam lines
    SP.rect(ctx, 0, 0, CW, 6, th.wallTop);
    SP.rect(ctx, 0, 6, CW, 2, SP.rgba(th.wallShade, 0.5));
    for (let x = 0; x < CW; x += 34) SP.rect(ctx, x, 10, 1, 18, SP.rgba(th.wallShade, 0.55));
    SP.rect(ctx, 228, 12, 6, 4, SP.rgba(th.goldDark, 0.7)); SP.rect(ctx, 624 - 8, 12, 4, 4, SP.rgba(th.goldDark, 0.7));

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
    // inner vignette + glass glint on the scene frame
    SP.rect(ctx, 243, 27, 372, 5, 'rgba(0,0,0,0.20)');
    SP.rect(ctx, 243, 27, 5, 308, 'rgba(0,0,0,0.16)');
    SP.rect(ctx, 610, 27, 5, 308, 'rgba(0,0,0,0.16)');
    SP.rect(ctx, 243, 330, 372, 5, 'rgba(0,0,0,0.22)');
    SP.rect(ctx, 248, 32, 2, 96, 'rgba(255,255,255,0.07)');
    SP.rect(ctx, 251, 32, 1, 42, 'rgba(255,255,255,0.05)');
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
      // Portrait backdrop + big face (wall panels, poster, floor and vignette)
      SP.rect(ctx, 24, 26, 192, 312, SP.mix(th.wallTop, '#1b2330', 0.26));
      for (let yy = 34; yy < 260; yy += 16) SP.rect(ctx, 24, yy, 192, 1, 'rgba(255,255,255,0.045)');
      for (let xx = 34; xx < 214; xx += 44) { SP.rect(ctx, xx, 30, 1, 232, SP.rgba(th.wallShade, 0.4)); SP.rect(ctx, xx + 1, 30, 1, 232, SP.rgba(th.wallTop, 0.12)); }
      SP.rect(ctx, 28, 116, 184, 2, SP.rgba(th.wallShade, 0.45)); SP.rect(ctx, 28, 118, 184, 1, SP.rgba(th.wallTop, 0.14));
      SP.rect(ctx, 32, 62, 28, 36, SP.OUTLINE); SP.rect(ctx, 35, 65, 22, 30, th.frameWood); SP.rect(ctx, 38, 68, 16, 24, SP.mix(th.skyMid, th.wall, 0.35));
      SP.rect(ctx, 42, 76, 8, 4, SP.rgba(th.plantLight, 0.8)); SP.rect(ctx, 48, 82, 4, 3, SP.rgba(th.skyLow, 0.7));
      SP.rect(ctx, 24, 266, 192, 72, SP.rgba(th.floor, 0.55));
      for (let xx = 28; xx < 214; xx += 36) SP.rect(ctx, xx, 272, 1, 62, SP.rgba(th.floorLine, 0.28));
      SP.rect(ctx, 24, 262, 192, 4, SP.rgba(th.baseboard, 0.75));
      SP.rect(ctx, 24, 266, 192, 3, 'rgba(0,0,0,0.16)');
      SP.rect(ctx, 24, 26, 8, 312, 'rgba(0,0,0,0.12)');
      SP.rect(ctx, 208, 26, 8, 312, 'rgba(0,0,0,0.14)');
      SP.rect(ctx, 24, 26, 192, 6, 'rgba(0,0,0,0.16)');
      const talking = Boolean(info.action && ['speak', 'delegate'].includes(info.action.kind)) || Boolean(info.talking);
      const k = info.action && info.action.kind;
      const act = (info.runtime && info.runtime.activity) || '';
      let mood = 'calm';
      if (k === 'think') mood = 'think';
      else if (k === 'error') mood = 'worry';
      else if (k === 'speak' || k === 'delegate') mood = 'talk';
      else if (k) mood = 'focus';
      else if (act === 'chat' || act === 'meet') mood = 'talk';
      const reduced = SP.isReducedMotion ? SP.isReducedMotion() : false;
      const bob = reduced ? 0 : Math.round(Math.sin(t / 900) * 1.3);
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

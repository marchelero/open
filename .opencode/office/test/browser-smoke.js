#!/usr/bin/env node
'use strict';

/**
 * Optional end-to-end browser smoke test for OpenCode Office.
 * Requires a Chromium-family browser (Chrome/Chromium/Edge) and Node 22+
 * (global WebSocket for the DevTools protocol). Skips cleanly if missing.
 *
 *   node .opencode/office/test/browser-smoke.js
 */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const net = require('net');
const { findAppBrowser } = require('../office');

const ROOT = path.join(__dirname, '..');

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d) => body += d);
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.setTimeout(1500, () => req.destroy(new Error('timeout')));
  });
}

async function waitFor(fn, timeout = 12000, step = 80) {
  const start = Date.now();
  let lastErr = null;
  while (Date.now() - start < timeout) {
    try { const value = await fn(); if (value) return value; } catch (err) { lastErr = err; }
    await sleep(step);
  }
  throw lastErr || new Error('waitFor timeout');
}

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id); this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails || {};
        this.errors.push('exception: ' + (d.text || '') + ' ' + ((d.exception && d.exception.description) || ''));
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.errors.push('console.error: ' + (msg.params.args || []).map((a) => a.value || a.description || '').join(' '));
      } else if (msg.method === 'Log.entryAdded') {
        const e = msg.params.entry || {};
        if (e.level === 'error') this.errors.push('log: ' + e.text + ' ' + (e.url || ''));
      }
    };
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text + ' ' + ((res.exceptionDetails.exception && res.exceptionDetails.exception.description) || ''));
    return res.result ? res.result.value : undefined;
  }

  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

const UI_SCRIPT = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const o = window.__office;
  const $ = (id) => document.getElementById(id);
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail: detail === undefined ? '' : String(detail) });
  const waitFor = async (fn, ms) => { const start = Date.now(); while (Date.now() - start < (ms || 5000)) { try { if (fn()) return true; } catch {} await sleep(60); } return false; };

  const snap = o.snapshot();
  check('demo source', snap.source === 'demo' && snap.connected === true, snap.source);
  check('varias oficinas', snap.offices.length >= 3, snap.offices.length);
  check('oficina seleccionada con jefes y agentes', snap.selectedOffice && snap.selectedOffice.bosses.length >= 2 && snap.selectedOffice.agents.length >= 2, snap.selectedOffice && snap.selectedOffice.name);
  check('jefe con orden', Boolean(snap.selectedOffice && snap.selectedOffice.supreme && snap.selectedOffice.supreme.length > 8));
  const noAvatar = snap.selectedOffice && snap.selectedOffice.supremeAppearance === false && document.querySelector('canvas[data-portrait="supreme"]') === null;
  check('jefe sin avatar (orden solo por telefono)', noAvatar);
  const noSupremeDesk = o.renderer.hitboxes.every((h) => h.type !== 'supreme') && !o.renderer.layout.model.supreme;
  check('sin escritorio telefonico del Jefe en el escenario', noSupremeDesk);
  const bossNamesOk = (snap.selectedOffice.bosses || []).every((b) => b.firstName && b.cargo);
  const agentNamesOk = (snap.selectedOffice.agents || []).every((a) => a.firstName && a.firstName !== a.name && a.cargo);
  check('cada personaje tiene nombre y cargo', bossNamesOk && agentNamesOk, (snap.selectedOffice.bosses || []).map((b) => b.firstName + ' - ' + b.cargo).join(','));
  const tabs = document.querySelectorAll('.office-tab').length;
  check('tabs renderizadas', tabs === snap.offices.length, tabs + '/' + snap.offices.length);
  check('feed con acciones', document.querySelectorAll('.feed-item').length >= 1, document.querySelectorAll('.feed-item').length);
  const cv = $('officeCanvas');
  const ctx = cv.getContext('2d');
  const canvasRect = cv.getBoundingClientRect();
  const data = ctx.getImageData(0, 0, 1200, 675).data;
  const colors = new Set();
  for (let i = 0; i < data.length; i += 4 * 997) colors.add(data[i] + ',' + data[i + 1] + ',' + data[i + 2]);
  check('canvas pixel art dibujado', colors.size > 40, colors.size);
  check('sin overlay offline en demo', $('stageEmpty').hidden === true);

  // model selector (3 office models)
  const sel = $('modelSelect');
  sel.value = 'moderna'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(200);
  const modOk = o.model === 'moderna' && o.renderer.layout.model.key === 'moderna';
  sel.value = 'loft'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(200);
  const loftOk = o.model === 'loft' && o.renderer.layout.model.key === 'loft';
  sel.value = 'clasica'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(200);
  check('3 modelos de oficina seleccionables', modOk && loftOk && o.model === 'clasica', 'moderna=' + modOk + ' loft=' + loftOk);
  const zones = Object.keys(o.renderer.layout.model.zones);
  check('areas distribuidas (reunion, descanso, comedor, juegos, bano, biblioteca, archivo)', ['meeting', 'lounge', 'kitchen', 'games', 'bathroom', 'library', 'archive'].every((z) => zones.includes(z)), zones.join(','));
  const cap = o.renderer.layout.pods.reduce((n, p) => n + (p.maxSlots || 0), 0);
  check('mas escritorios (capacidad >= 18)', cap >= 18, cap);
  const bossSpace = o.renderer.layout.pods.every((p) => p.bossPos.y <= 200) && o.renderer.layout.work.y0 <= 130;
  check('jefe IA con espacio y escritorio ampliado arriba', bossSpace, o.renderer.layout.pods.map((p) => p.bossPos.y).join(','));
  const deskKit = typeof window.PixelSprites.drawLaptop === 'function' && typeof window.PixelSprites.drawBossDesk === 'function';
  check('escritorios con laptop y telefono', deskKit);
  const exit = o.renderer.layout.model.exit;
  const noBottomWalk = Boolean(exit && exit.y <= 620 && o.renderer.layout.lanes.every((y) => y <= 620));
  check('nadie camina por el borde inferior (salida lateral)', noBottomWalk, 'exit=' + JSON.stringify(exit) + ' lanes=' + o.renderer.layout.lanes.join(','));
  const spots = o.renderer.layout.zoneData.spots;
  const seatSet = new Set(spots.map((s) => s.seat).filter(Boolean));
  check('sillas y puestos visibles en las areas', spots.length >= 12 && seatSet.has('stool') && seatSet.has('chair') && seatSet.has('beanbag') && seatSet.has('armchair'), [...seatSet].join(','));

  // Space must NOT toggle pause anymore; button only
  window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
  await sleep(80);
  check('espacio no pausa por accidente', o.paused === false);

  // theme cycle
  const theme0 = o.theme;
  $('btnTheme').click();
  const theme1 = o.theme;
  check('boton tema cambia tema', theme1 !== theme0, theme0 + ' -> ' + theme1);
  // labels toggle
  $('btnLabels').click();
  check('boton etiquetas alterna', $('btnLabels').getAttribute('aria-pressed') === 'false');
  $('btnLabels').click();

  // office switching via tab click
  const other = snap.offices.find((x) => x.id !== snap.selectedOfficeId);
  const tabBtn = document.querySelector('[data-office-id="' + other.id.replace(/"/g, '\\\\"') + '"]');
  if (tabBtn) tabBtn.click();
  await sleep(150);
  check('cambiar oficina con tab', o.selectedOfficeId === other.id, o.selectedOfficeId);

  // agent selection via sidebar row -> opens close-up
  const row = document.querySelector('.agent-row');
  if (row) row.click();
  await sleep(160);
  const modalOpen = Boolean(o.closeup) && $('closeupModal').hidden === false && document.getElementById('closeupTitle').textContent.includes(' - ');
  const detailTitle = document.querySelector('.detail-name');
  const agentRowsNamed = [...document.querySelectorAll('.agent-name')].every((el) => el.textContent.includes(' - '));
  check('seleccionar agente en panel abre close-up con NOMBRE - CARGO', Boolean(o.selectedAgentId) && Boolean(detailTitle && detailTitle.textContent.includes(' - ')) && agentRowsNamed && modalOpen, document.getElementById('closeupTitle').textContent);
  const closeupCanvas = $('closeupCanvas');
  const cuCtx = closeupCanvas.getContext('2d');
  const cuData = cuCtx.getImageData(0, 0, 640, 360).data;
  const cuColors = new Set();
  for (let i = 0; i < cuData.length; i += 4 * 331) cuColors.add(cuData[i] + ',' + cuData[i + 1] + ',' + cuData[i + 2]);
  check('close-up pixel art dibujado', cuColors.size > 25, cuColors.size);
  $('closeupClose').click();
  await sleep(80);
  check('close-up se cierra', o.closeup === null && $('closeupModal').hidden === true);
  o.openCloseup('supreme', 'supreme');
  await sleep(160);
  const supCtx = closeupCanvas.getContext('2d');
  const supData = supCtx.getImageData(0, 0, 640, 360).data;
  const supColors = new Set();
  for (let i = 0; i < supData.length; i += 4 * 331) supColors.add(supData[i] + ',' + supData[i + 1] + ',' + supData[i + 2]);
  check('close-up del Jefe sin avatar (telefono)', Boolean(o.closeup) && o.closeup.kind === 'supreme' && $('closeupTitle').textContent === 'JEFE' && supColors.size > 25, supColors.size);
  $('closeupClose').click();
  await sleep(60);

  // canvas click hits a character -> opens its close-up
  const hit = o.renderer.hitboxes.find((h) => h.type === 'agent');
  check('hitboxes de agentes presentes', Boolean(hit));
  check('tooltip de personajes con NOMBRE - CARGO', Boolean(hit) && / - /.test(hit.label), hit ? hit.label : '');
  if (hit) {
    const rect = cv.getBoundingClientRect();
    const cx = rect.left + (hit.x + hit.w / 2) * rect.width / 1200;
    const cy = rect.top + (hit.y + hit.h / 2) * rect.height / 675;
    cv.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
    await sleep(90);
    check('clic en canvas selecciona personaje', o.selectedAgentId === hit.id, hit.id);
    check('clic en canvas abre close-up', Boolean(o.closeup) && o.closeup.id === hit.id, JSON.stringify(o.closeup));
    $('closeupClose').click();
    await sleep(60);
  }

  // pause freezes updates, resume catches up
  $('btnPause').click();
  const paused = o.paused;
  const frozenAt = o.state.updatedAt;
  await sleep(500);
  const stillFrozen = o.state.updatedAt === frozenAt;
  $('btnPause').click();
  await sleep(350);
  check('pausa congela y reanuda', Boolean(paused) && stillFrozen && !o.paused, 'paused=' + paused + ' frozen=' + stillFrozen + ' resumed=' + !o.paused);

  // live mode without service -> offline overlay -> back to demo
  $('btnLive').click();
  const wentLive = await waitFor(() => o.state.source === 'live' && o.state.connected === false && o.state.offices.length === 0, 6000);
  await sleep(150);
  check('modo live sin servicio muestra vacio', wentLive && $('stageEmpty').hidden === false && $('emptyTitle').textContent.length > 5, $('emptyTitle').textContent);
  $('btnEmptyDemo').click();
  const backDemo = await waitFor(() => o.state.source === 'demo' && o.state.offices.length >= 3, 6000);
  await sleep(200);
  check('volver a demo desde overlay', backDemo && $('stageEmpty').hidden === true);
  // night theme for final screenshot
  o.setTheme('night');
  await sleep(350);
  return { checks, snapshot: o.snapshot() };
})()`;

const DIRECTOR_SCRIPT = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const o = window.__office;
  const r = o.renderer;
  const $ = (id) => document.getElementById(id);
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail: detail === undefined ? '' : String(detail) });
  o.setTheme('day');

  // ---- idle office: people leave desks, walk to lounge spots and do activities
  o.selectOffice('demo/descanso');
  const idleStart = Date.now();
  let idleSnapshot = null;
  while (Date.now() - idleStart < 22000) {
    await sleep(220);
    const actors = [...r.actors.values()];
    const atSpots = actors.filter((a) => a.mode === 'atSpot');
    const activities = [...new Set(atSpots.map((a) => a.activity).filter(Boolean))];
    const walked = actors.some((a) => a.mode === 'toSpot' || a.mode === 'toDesk') || actors.some((a) => {
      return a.mode === 'atSpot' && a.spot && Math.hypot(a.pos.x - a.desk.seat.x, a.pos.y - a.desk.seat.y) > 40;
    });
    if (atSpots.length >= 3 && activities.length >= 2 && walked) { idleSnapshot = { atSpots: atSpots.length, activities, walked }; break; }
  }
  check('idle: 3+ personajes fuera del escritorio en areas recreativas', Boolean(idleSnapshot), idleSnapshot ? JSON.stringify(idleSnapshot) : 'timeout');
  check('idle: 2+ actividades distintas y caminata', Boolean(idleSnapshot && idleSnapshot.activities.length >= 2 && idleSnapshot.walked));
  const dialogActors = [...r.actors.values()].filter((a) => a.type === 'agent').slice(0, 2);
  let pairDialogOk = false; let partnerInfo = null; let partnerCloseupOk = false;
  if (dialogActors.length === 2) {
    for (const a of dialogActors) {
      a.mode = 'atSpot'; a.task = null; a.activity = 'chat'; a.activityStart = r.t / 1000; a.activityTimer = 999;
      a.spot = { id: 'dlg-' + a.key, pose: 'stand', activities: ['chat'], duration: [999, 999], tagDy: 0 };
      a.pos = { x: 500, y: 420 };
    }
    dialogActors[1].pos = { x: 532, y: 423 };
    for (let k = 0; k < 120; k++) {
      const m = r._pairDialogues(k * 0.31 + 0.7);
      if (m && m.size > 0) { pairDialogOk = true; break; }
    }
    partnerInfo = r.actorPartner(dialogActors[0].id, 'agent');
    o.selectAgent(dialogActors[0].id);
    o.openCloseup('agent', dialogActors[0].id);
    await sleep(180);
    const pc = $('closeupCanvas').getContext('2d');
    const pdata = pc.getImageData(0, 0, 640, 360).data;
    const pcolors = new Set();
    for (let i = 0; i < pdata.length; i += 4 * 331) pcolors.add(pdata[i] + ',' + pdata[i + 1] + ',' + pdata[i + 2]);
    partnerCloseupOk = Boolean(partnerInfo && partnerInfo.firstName) && pcolors.size > 25;
    o.closeCloseup();
    await sleep(60);
  }
  check('dialogos aleatorios entre personajes cercanos', pairDialogOk);
  check('close-up muestra al acompanante con quien habla', Boolean(partnerInfo && partnerInfo.firstName) && partnerCloseupOk, partnerInfo ? partnerInfo.firstName + ' - ' + partnerInfo.cargo : '');
  const allActors = [...r.actors.values()].map((a) => a.shortName + ':' + a.mode + (a.spot ? '/' + a.spot.id : '') + (a.activity ? ':' + a.activity : ''));
  // walking back to desk instead of teleporting when an instruction arrives
  const walker = [...r.actors.values()].find((a) => a.type === 'agent' && a.mode === 'atSpot');
  let walkOk = false; let walkDetail = 'sin actor en spot';
  if (walker) {
    const before = { x: walker.pos.x, y: walker.pos.y }; const modeBefore = walker.mode;
    r._sendToDeskWalk(walker, r.layout, 160);
    const started = walker.mode === 'toDesk' && walker.task && walker.task.type === 'summon';
    r._advanceWalk(walker, 0.12);
    const moved = Math.abs(walker.pos.x - before.x) + Math.abs(walker.pos.y - before.y) > 0.5;
    walkOk = modeBefore === 'atSpot' && started && moved && Math.hypot(walker.pos.x - walker.desk.seat.x, walker.pos.y - walker.desk.seat.y) > 3;
    walkDetail = 'modo=' + walker.mode + ' moved=' + moved;
  }
  check('instruccion nueva: vuelve caminando (sin teletransporte)', walkOk, walkDetail);
  let walkCloseupOk = false; let walkCloseupDetail = '';
  if (walker) {
    o.selectAgent(walker.id);
    o.openCloseup('agent', walker.id);
    o.setPaused(true);
    await sleep(180);
    const wctx = $('closeupCanvas').getContext('2d');
    const wdata = wctx.getImageData(0, 0, 640, 360).data;
    const wcolors = new Set();
    for (let i = 0; i < wdata.length; i += 4 * 331) wcolors.add(wdata[i] + ',' + wdata[i + 1] + ',' + wdata[i + 2]);
    const wrt = r.actorRuntime(walker.id, 'agent');
    walkCloseupOk = Boolean(wrt && wrt.walking) && wcolors.size > 25;
    walkCloseupDetail = 'walking=' + Boolean(wrt && wrt.walking) + ' colors=' + wcolors.size + ' mode=' + (wrt && wrt.mode) + ' task=' + (wrt && wrt.task && wrt.task.type);
    o.closeCloseup();
    o.setPaused(false);
    await sleep(60);
  }
  check('close-up de caminata muestra pasillo (walking)', walkCloseupOk, walkCloseupDetail);
  // simulation keeps advancing even if rAF is throttled (fallback step)
  const tBefore = r.t;
  r._step(Date.now() + 450);
  const advanced = r.t > tBefore + 100;
  r._lastStep = Date.now();
  check('simulacion no se congela (paso por reloj real)', advanced, 'dt=' + Math.round(r.t - tBefore));

  // ---- active office: interns, boss calls/visits, library trips
  o.selectOffice('demo/estudio-pixel');
  o.setTheme('day');
  const seen = { internKinds: new Set(), handoff: false, phone: false, visit: false, bossWalk: false, library: false, archive: false, motion: 0, internLeave: false, internName: '', walkMaxY: 0 };
  const prev = new Map();
  const collect = async (ms) => {
    const start = Date.now();
    while (Date.now() - start < ms) {
      await sleep(140);
      for (const a of r.actors.values()) {
        if (a.path && a.path.length > 0) { seen.motion += 1; seen.walkMaxY = Math.max(seen.walkMaxY, a.pos.y); }
        const p = prev.get(a.key);
        if (p && (Math.abs(p.x - a.pos.x) > 2 || Math.abs(p.y - a.pos.y) > 2)) seen.motion += 1;
        prev.set(a.key, { x: a.pos.x, y: a.pos.y });
        if (a.task && a.task.type === 'library' && (a.task.phase === 'handoff' || a.task.phase === 'read')) seen.library = true;
        if (a.task && a.task.type === 'archive' && (a.task.phase === 'go' || a.task.phase === 'file')) seen.archive = true;
        if (a.type === 'boss' && a.task && a.task.type === 'phone' && a.task.phase === 'talk') seen.phone = true;
        if (a.type === 'boss' && a.mode === 'bossVisit' && a.task && a.task.phase === 'talk') seen.visit = true;
        if (a.type === 'boss' && a.mode === 'bossVisit' && a.task && a.task.phase === 'go') seen.bossWalk = true;
      }
      for (const it of r.interns) {
        seen.internKinds.add(it.kind);
        if (it.phase === 'handoff') seen.handoff = true;
        if (it.phase === 'leave') seen.internLeave = true;
        if (it.name) seen.internName = it.name;
        if (it.path && it.path.length) { seen.motion += 1; seen.walkMaxY = Math.max(seen.walkMaxY, it.pos.y); }
      }
      const done = seen.library && seen.archive && seen.phone && seen.visit && seen.handoff && seen.internKinds.size >= 3;
      if (done) return true;
    }
    return false;
  };
  let done = await collect(24000);
  if (!done) {
    // fallback: another active office with different teams
    o.selectOffice('demo/tienda-demo');
    done = await collect(16000);
  }
  if (!seen.internLeave) {
    // accelerate simulation steps (1s each) to observe the intern walking out via the exit
    let simNow = Date.now();
    for (let k = 0; k < 60 && !seen.internLeave; k++) {
      simNow += 1000;
      r._step(simNow);
      for (const it of r.interns) {
        if (it.phase === 'leave') { seen.internLeave = true; if (it.name) seen.internName = it.name; }
      }
      for (const a of r.actors.values()) if (a.path && a.path.length) seen.walkMaxY = Math.max(seen.walkMaxY, a.pos.y);
      for (const it of r.interns) if (it.path && it.path.length) seen.walkMaxY = Math.max(seen.walkMaxY, it.pos.y);
    }
    r._lastStep = Date.now();
  }
  const kinds = [...seen.internKinds].sort();
  check('pasantes: 3+ tipos de instruccion y entrega en mano', seen.internKinds.size >= 3 && seen.handoff, kinds.join(','));
  check('pasantes: incluye write y read', seen.internKinds.has('write') && seen.internKinds.has('read'), kinds.join(','));
  check('pasantes: nombre, caminan y salen de escena (leave)', Boolean(seen.internName && seen.internLeave), seen.internName + ' leave=' + seen.internLeave);
  check('biblioteca: agente camina, recibe libro y lee', seen.library);
  check('archivo: agente lleva su documento al archivador', seen.archive);
  check('jefe: llamada telefonica desde el escritorio', seen.phone);
  check('jefe: camina hasta un agente y le habla', seen.visit && seen.bossWalk, 'visit=' + seen.visit + ' walk=' + seen.bossWalk);
  check('personajes no caminan por el borde inferior', seen.walkMaxY <= 624, 'maxY=' + Math.round(seen.walkMaxY));
  check('movimiento: actores y pasantes caminando', seen.motion > 5, seen.motion);
  await sleep(180);
  return { checks, idleActors: allActors, kinds, seen: { ...seen, internKinds: kinds } };
})()`;

async function main() {
  const browser = findAppBrowser(process.env, process.platform);
  if (!browser) { console.log('browser-smoke: SKIP (no Chrome/Chromium/Edge found)'); return 0; }
  if (typeof WebSocket === 'undefined') { console.log('browser-smoke: SKIP (Node 22+ needed for built-in WebSocket)'); return 0; }

  const artifacts = process.env.OFFICE_SMOKE_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'office-smoke-artifacts-'));
  fs.mkdirSync(artifacts, { recursive: true });
  const port = await getFreePort();
  const debugPort = await getFreePort();
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'office-smoke-home-'));
  const childEnv = Object.assign({}, process.env, {
    HOME: tmpHome,
    XDG_CONFIG_HOME: path.join(tmpHome, '.config'),
    OPENCODE_SERVICE_FILE: path.join(tmpHome, 'nonexistent.json'),
    APPDATA: path.join(tmpHome, 'AppData', 'Roaming'),
    LOCALAPPDATA: path.join(tmpHome, 'AppData', 'Local')
  });
  delete childEnv.OPENCODE_SERVER_URL;
  delete childEnv.OPENCODE_SERVER_PASSWORD;

  const server = spawn(process.execPath, [path.join(ROOT, 'office.js'), '--demo', '--no-open', '--port', String(port)], {
    env: childEnv, stdio: ['ignore', 'pipe', 'pipe']
  });
  let serverLog = '';
  server.stdout.on('data', (d) => { serverLog += d; });
  server.stderr.on('data', (d) => { serverLog += d; });
  let chrome = null; let cdp = null; let exitCode = 0;
  try {
    await waitFor(async () => {
      const h = await httpGetJson(`http://127.0.0.1:${port}/api/health`);
      return h && h.ok;
    }, 8000, 120);

    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'office-smoke-chrome-'));
    chrome = spawn(browser, [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions',
      '--window-size=1440,920', `--user-data-dir=${profile}`, `--remote-debugging-port=${debugPort}`, 'about:blank'
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    let browserStderr = '';
    chrome.stderr.on('data', (d) => { browserStderr += d; });

    const target = await waitFor(async () => {
      const list = await httpGetJson(`http://127.0.0.1:${debugPort}/json`);
      return list.find((t) => t.type === 'page');
    }, 8000, 120);
    cdp = new Cdp(target.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 920, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    await waitFor(() => cdp.evaluate('Boolean(window.__officeReady && window.__office && window.__office.state.offices.length)'), 8000, 120);
    await sleep(1400);
    const shotDay = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const dayPath = path.join(artifacts, 'office-smoke-day.png');
    fs.writeFileSync(dayPath, Buffer.from(shotDay.data, 'base64'));

    const result = await cdp.evaluate(UI_SCRIPT);
    const shotNight = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const nightPath = path.join(artifacts, 'office-smoke-night.png');
    fs.writeFileSync(nightPath, Buffer.from(shotNight.data, 'base64'));

    const director = await cdp.evaluate(DIRECTOR_SCRIPT);
    const shotDirector = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const directorPath = path.join(artifacts, 'office-smoke-director.png');
    fs.writeFileSync(directorPath, Buffer.from(shotDirector.data, 'base64'));

    const checks = (result.checks || []).concat(director.checks || []);
    let failed = 0;
    for (const c of checks) {
      console.log((c.ok ? '  ok   ' : '  FAIL ') + c.name + (c.detail ? '  [' + c.detail + ']' : ''));
      if (!c.ok) failed += 1;
    }
    if (cdp.errors.length) {
      failed += cdp.errors.length;
      console.log('  FAIL errores de navegador: ' + JSON.stringify(cdp.errors.slice(0, 5)));
    }
    console.log(`  screenshots: ${dayPath}`);
    console.log(`                 ${nightPath}`);
    console.log(`                 ${directorPath}`);
    if (failed) {
      console.error(`browser-smoke: ${failed} failure(s)`);
      if (browserStderr) console.error(browserStderr.split('\n').slice(-5).join('\n'));
      exitCode = 1;
    } else {
      console.log(`browser-smoke: PASS (${checks.length} checks)`);
    }
  } catch (err) {
    console.error('browser-smoke: ERROR ' + (err && err.stack ? err.stack : err));
    if (serverLog) console.error(serverLog.split('\n').slice(-8).join('\n'));
    exitCode = 1;
  } finally {
    try { if (cdp) cdp.close(); } catch { /* ignore */ }
    try { if (chrome) chrome.kill('SIGKILL'); } catch { /* ignore */ }
    try { server.kill('SIGTERM'); } catch { /* ignore */ }
    await sleep(250);
    try { fs.rmSync(tmpHome, { recursive: true, force: true }); } catch { /* ignore */ }
  }
  process.exit(exitCode);
}

main();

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
  const activeTab = document.querySelector('.office-tab.active');
  const tabsA11y = Boolean(activeTab && activeTab.getAttribute('role') === 'tab' && activeTab.getAttribute('aria-selected') === 'true' &&
    activeTab.getAttribute('tabindex') === '0' && [...document.querySelectorAll('.office-tab')].every((t) => t.getAttribute('aria-controls') === 'stagePanel' && t.getAttribute('role') === 'tab'));
  check('tabs con roles ARIA y roving tabindex', tabsA11y);
  const cvA11y = $('officeCanvas');
  check('canvas accesible con tabindex, rol y texto alternativo', cvA11y.tabIndex === 0 && cvA11y.getAttribute('role') === 'application' && cvA11y.textContent.length > 20);
  check('boton reiniciar presente y etiquetado', Boolean($('btnReset')) && $('btnReset').getAttribute('aria-label').length > 8);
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
  check('escenario estatico cacheado por modelo y tema', Boolean(o.renderer._staticLayer && o.renderer._staticKey === o.renderer.layout.model.key + '|' + o.theme), o.renderer._staticKey);
  check('panel de metricas visible', document.querySelectorAll('#metricsCard .metric').length >= 4, document.querySelectorAll('#metricsCard .metric').length);
  // zoom + reset
  $('btnZoomIn').click();
  await sleep(40);
  const zoomed = o.view.zoom > 1.01;
  o.resetView();
  await sleep(40);
  check('zoom y reset de camara', zoomed && o.view.zoom === 1 && o.view.panX === 0, o.view.zoom);
  // photo mode
  $('btnPhoto').click();
  await sleep(90);
  const photoOn = o.photoMode && document.body.classList.contains('photo-mode') && $('btnPhotoExit').hidden === false;
  const photoFocus = document.activeElement === $('btnPhotoExit');
  const photoAnnounce = $('a11yStatus').textContent.toLowerCase().includes('modo foto');
  $('btnPhotoExit').click();
  await sleep(90);
  check('modo foto oculta paneles y se cierra', photoOn && !o.photoMode && $('btnPhotoExit').hidden === true);
  check('modo foto gestiona foco y anuncia estado', photoFocus && photoAnnounce);
  // search filter
  const rowsBefore = document.querySelectorAll('.agent-row').length;
  $('agentSearch').value = '__no-existe__';
  $('agentSearch').dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(40);
  const noMatch = document.querySelectorAll('.agent-row').length === 0;
  const searchStatus = $('searchStatus').textContent;
  $('agentSearch').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await sleep(40);
  check('busqueda de agentes filtra el equipo y Escape limpia', rowsBefore > 0 && noMatch && $('agentSearch').value === '' && document.querySelectorAll('.agent-row').length === rowsBefore && /0 agentes/.test(searchStatus), rowsBefore + '->0->' + document.querySelectorAll('.agent-row').length + ' status=' + searchStatus);
  // feed filter
  $('feedFilter').value = 'running';
  $('feedFilter').dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(40);
  const feedOk = [...document.querySelectorAll('.feed-item')].every((el) => Boolean(el.querySelector('.status-running')));
  $('feedFilter').value = 'all';
  $('feedFilter').dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(40);
  check('filtro de feed por estado', feedOk && o.feedFilter === 'all');
  // zone click
  const zr = o.renderer.layout.model.zones.lounge;
  if (zr) {
    const rectZ = cv.getBoundingClientRect();
    const zx = rectZ.left + ((zr.x + 12) / 1200) * rectZ.width;
    const zy = rectZ.top + ((zr.y + zr.h - 8) / 675) * rectZ.height;
    cv.dispatchEvent(new MouseEvent('click', { clientX: zx, clientY: zy, bubbles: true }));
    await sleep(80);
    const zoneSel = o.selectedZone === 'lounge' && Boolean(document.querySelector('.zone-detail'));
    cv.dispatchEvent(new MouseEvent('click', { clientX: zx, clientY: zy, bubbles: true }));
    await sleep(60);
    check('clic en zona muestra detalle y se quita con otro clic', zoneSel && o.selectedZone === null, o.selectedZone);
  }
  // sound toggle
  $('btnSound').click();
  const soundOn = o.debug.soundOn === true;
  $('btnSound').click();
  check('aviso sonoro opcional', soundOn && o.debug.soundOn === false);
  const pngOk = typeof o.exportPng === 'function' && cv.toDataURL('image/png').startsWith('data:image/png');
  check('exportar captura PNG disponible', pngOk);
  // auto theme + keyboard model shortcut
  o.setTheme('auto');
  await sleep(30);
  const autoOk = o.themeMode === 'auto' && ['day', 'dusk', 'night'].includes(o.theme);
  o.setTheme('day');
  window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true }));
  await sleep(50);
  const keyModel = o.model === 'moderna';
  window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
  await sleep(50);
  window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', ctrlKey: true, bubbles: true }));
  await sleep(40);
  check('tema automatico por hora', autoOk);
  check('atajo de teclado cambia modelo', keyModel && o.model === 'clasica', o.model);
  check('atajos ignoran Ctrl/Meta/Alt', o.model === 'clasica', o.model);
  // debug memory metrics
  $('btnDebug').click();
  const gotMetrics = await waitFor(() => Boolean(o.debug.serverMetrics && o.debug.serverMetrics.rssBytes > 0), 3000);
  check('metricas de memoria del servidor', Boolean(gotMetrics && o.debug.debugMetrics && o.debug.serverMetrics.sessions >= 1));
  $('btnDebug').click();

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
  check('URL profunda sincronizada con oficina', new URLSearchParams(location.search).get('office') === other.id, location.search);
  check('URL sin parametro demo residual', !new URLSearchParams(location.search).has('demo'), location.search);

  // agent selection via sidebar row -> opens close-up
  const row = document.querySelector('.agent-row');
  if (row) row.click();
  await sleep(160);
  const modalOpen = Boolean(o.closeup) && $('closeupModal').hidden === false && document.getElementById('closeupTitle').textContent.includes(' - ');
  const detailTitle = document.querySelector('.detail-name');
  const agentRowsNamed = [...document.querySelectorAll('.agent-name')].every((el) => el.textContent.includes(' - '));
  check('seleccionar agente en panel abre close-up con NOMBRE - CARGO', Boolean(o.selectedAgentId) && Boolean(detailTitle && detailTitle.textContent.includes(' - ')) && agentRowsNamed && modalOpen, document.getElementById('closeupTitle').textContent);
  const modalA11y = Boolean(o.closeup) && document.querySelector('.app').inert === true && $('closeupModal').getAttribute('aria-modal') === 'true' &&
    $('closeupAction').getAttribute('aria-live') === 'polite' && Boolean($('closeupPause')) && $('closeupCanvas').getAttribute('aria-label').length > 8;
  check('close-up con inert, ARIA y pausa accesible', modalA11y);
  $('closeupPause').click();
  await sleep(40);
  const cpPaused = o.paused === true && $('closeupPause').getAttribute('aria-pressed') === 'true';
  $('closeupPause').click();
  await sleep(40);
  check('pausa desde close-up', cpPaused && o.paused === false);
  const closeupCanvas = $('closeupCanvas');
  const cuCtx = closeupCanvas.getContext('2d');
  const cuData = cuCtx.getImageData(0, 0, 640, 360).data;
  const cuColors = new Set();
  for (let i = 0; i < cuData.length; i += 4 * 331) cuColors.add(cuData[i] + ',' + cuData[i + 1] + ',' + cuData[i + 2]);
  check('close-up pixel art dibujado', cuColors.size > 25, cuColors.size);
  $('closeupClose').click();
  await sleep(80);
  check('close-up se cierra', o.closeup === null && $('closeupModal').hidden === true && document.querySelector('.app').inert === false);
  o.openCloseup('supreme', 'supreme');
  await sleep(160);
  const supCtx = closeupCanvas.getContext('2d');
  const supData = supCtx.getImageData(0, 0, 640, 360).data;
  const supColors = new Set();
  for (let i = 0; i < supData.length; i += 4 * 331) supColors.add(supData[i] + ',' + supData[i + 1] + ',' + supData[i + 2]);
  check('close-up del Jefe sin avatar (telefono)', Boolean(o.closeup) && o.closeup.kind === 'supreme' && $('closeupTitle').textContent === 'JEFE' && supColors.size > 25, supColors.size);
  $('closeupClose').click();
  await sleep(60);
  o.openCloseup('staff', 'operator');
  await sleep(140);
  const opCtx = closeupCanvas.getContext('2d');
  const opData = opCtx.getImageData(0, 0, 640, 360).data;
  let opMetal = 0;
  for (let i = 0; i < opData.length; i += 4) {
    if (Math.abs(opData[i] - 200) < 8 && Math.abs(opData[i + 1] - 209) < 8 && Math.abs(opData[i + 2] - 222) < 8) opMetal += 1;
  }
  const opTitle = $('closeupTitle').textContent;
  check('operador robot con close-up robotico', /OPERADOR/.test(opTitle) && opMetal > 120, opTitle + ' metal=' + opMetal);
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
  await sleep(320);
  $('btnEmptyDemo').click();
  const backDemo = await waitFor(() => o.state.source === 'demo' && o.state.offices.length >= 3, 6000);
  await sleep(200);
  check('volver a demo desde overlay', backDemo && $('stageEmpty').hidden === true);
  // reset button: new names/looks, cleared selection/view and cart
  const preResetSnap = o.snapshot();
  const preResetNames = (preResetSnap.selectedOffice.agents || []).map((a) => a.firstName).join(',') + '|' + (preResetSnap.selectedOffice.bosses || []).map((b) => b.firstName).join(',');
  $('btnZoomIn').click();
  const firstAgentRow = document.querySelector('.agent-row');
  if (firstAgentRow) firstAgentRow.click();
  o.selectZone('lounge');
  await sleep(80);
  $('btnReset').click();
  const resetDone = await waitFor(() => {
    if (o.paused) return false;
    const s = o.snapshot();
    if (!s.selectedOffice || s.source !== 'demo') return false;
    const names = (s.selectedOffice.agents || []).map((a) => a.firstName).join(',') + '|' + (s.selectedOffice.bosses || []).map((b) => b.firstName).join(',');
    return names && names !== preResetNames && o.selectedAgentId === null && o.selectedZone === null && o.view.zoom === 1 && o.renderer.paperCart.papers === 0;
  }, 6000);
  check('boton reiniciar regenera nombres/aspecto y limpia runtime, seleccion y vista', Boolean(resetDone), 'zoom=' + o.view.zoom + ' sel=' + o.selectedAgentId + ' office=' + (o.selectedOfficeId || ''));
  const resetAnnounced = await waitFor(() => /reiniciad/i.test($('a11yStatus').textContent), 1500);
  check('reinicio anuncia estado accesible', resetAnnounced, $('a11yStatus').textContent);
  await sleep(140);
  // canvas keyboard navigation
  cv.focus();
  cv.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
  await sleep(90);
  const navAnnounce = $('a11yStatus').textContent;
  check('Tab en canvas recorre personajes y anuncia', navAnnounce.includes(' - '), navAnnounce);
  cv.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await sleep(120);
  check('Enter en canvas abre close-up', Boolean(o.closeup));
  if (o.closeup) o.closeCloseup();
  await sleep(60);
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
  const seen = {
    internKinds: new Set(), handoff: false, phone: false, visit: false, bossWalk: false, library: false, archive: false,
    motion: 0, internLeave: false, internName: '', walkMaxY: 0,
    passantArchive: false, passantRobot: false, passantLibrary: false, shellTask: false, archiveTask: false, readTask: false,
    batchMax: 0, cartMoved: false, cartGrew: 0, cartCollected: false, cartToArchive: false, cartUnload: false, cartArchived: false
  };
  const prev = new Map();
  let prevCart = null;
  const scan = () => {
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
      if (it.kind) seen.internKinds.add(it.kind);
      if (it.phase === 'handoff') seen.handoff = true;
      if (it.phase === 'leave') seen.internLeave = true;
      if (it.name) seen.internName = it.name;
      if (it.path && it.path.length) { seen.motion += 1; seen.walkMaxY = Math.max(seen.walkMaxY, it.pos.y); }
      if (it.items) {
        if (it.items.length > seen.batchMax) seen.batchMax = it.items.length;
        for (const item of it.items) {
          if (item.kind === 'write') seen.writeTask = true;
          for (const stop of item.stops || []) {
            if (stop.kind === 'archive') seen.archiveTask = true;
            if (stop.role === 'robot') seen.shellTask = true;
            if (stop.role === 'librarian') seen.readTask = true;
          }
        }
        const item = it.items[Math.min(it.index, it.items.length - 1)];
        const stop = item && item.stops && item.stops[item.stopIdx];
        if (it.phase === 'file' && stop && stop.kind === 'archive') seen.passantArchive = true;
        if (it.phase === 'handoff' && stop && stop.role === 'robot') seen.passantRobot = true;
        if (it.phase === 'handoff' && stop && stop.role === 'librarian') seen.passantLibrary = true;
      }
    }
    const cart = r.paperCart;
    if (cart && cart.pos) {
      if (prevCart && (Math.abs(cart.pos.x - prevCart.x) > 2 || Math.abs(cart.pos.y - prevCart.y) > 2)) seen.cartMoved = true;
      if (cart.path && cart.path.length) seen.cartMoved = true;
      prevCart = { x: cart.pos.x, y: cart.pos.y };
      if ((cart.papers || 0) > seen.cartGrew) seen.cartGrew = cart.papers;
      if (cart.phase === 'toArchive') seen.cartToArchive = true;
      if (cart.phase === 'unload') seen.cartUnload = true;
    }
    if ((r._cartCollected || 0) > 0) seen.cartCollected = true;
    if ((r._cartArchived || 0) > 0) seen.cartArchived = true;
  };
  const collect = async (ms) => {
    const start = Date.now();
    while (Date.now() - start < ms) {
      await sleep(140);
      scan();
      const done = seen.library && (seen.passantArchive || seen.archiveTask) && seen.phone && seen.visit && seen.handoff &&
        seen.internKinds.size >= 3 && seen.cartMoved && (seen.cartGrew > 0) && seen.cartToArchive;
      if (done) return true;
    }
    return false;
  };
  let done = await collect(26000);
  if (!done) {
    // fallback: another active office with different teams
    o.selectOffice('demo/tienda-demo');
    done = await collect(18000);
  }
  // Controlled shell task: a passant must visit the robot operator at its desk.
  if (!seen.shellTask || !seen.passantRobot) {
    const ag = [...r.actors.values()].find((a) => a.type === 'agent');
    if (ag) {
      const task = r._makeInternTask(ag.def, { key: 'smoke-shell-task', kind: 'shell', target: 'echo ok', internName: 'Test' }, r.layout);
      r.pendingInternTasks.push(task);
      r._dispatchInternTasks(r.layout);
      let simNow = Date.now();
      for (let k = 0; k < 90 && !(seen.passantRobot && seen.passantArchive); k++) {
        simNow += 500;
        r._step(simNow);
        scan();
      }
      r._lastStep = Date.now();
    }
  }
  if (!seen.internLeave || !seen.cartArchived) {
    // accelerate simulation steps (1s each) to observe the intern walking out and the cart unloading
    let simNow = Date.now();
    for (let k = 0; k < 90 && !(seen.internLeave && seen.cartArchived); k++) {
      simNow += 1000;
      r._step(simNow);
      scan();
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
  check('pasantes: llevan documentos al archivo (write/compact)', seen.archiveTask && seen.passantArchive, 'task=' + seen.archiveTask + ' file=' + seen.passantArchive);
  check('pasantes: shell va al robot operador', seen.shellTask && seen.passantRobot, 'task=' + seen.shellTask + ' robot=' + seen.passantRobot);
  check('pasantes: agrupan tareas en lote (2+ por pasante)', seen.batchMax >= 2, 'max=' + seen.batchMax);
  check('biblioteca: agente camina, recibe libro y lee', seen.library);
  check('archivo: nadie del equipo va caminando al archivador', !seen.archive);
  check('jefe: llamada telefonica desde el escritorio', seen.phone);
  check('jefe: camina hasta un agente y le habla', seen.visit && seen.bossWalk, 'visit=' + seen.visit + ' walk=' + seen.bossWalk);
  const cartModel = r.layout.model;
  const rec = cartModel.zones && cartModel.zones.reception;
  const cartStart = cartModel.cart;
  const cartInReception = Boolean(rec && cartStart && cartStart.x >= rec.x && cartStart.x <= rec.x + rec.w && cartStart.y >= rec.y && cartStart.y <= rec.y + rec.h);
  check('carrito: no se queda estacionado en recepcion', !cartInReception && seen.cartMoved, 'seed=' + JSON.stringify(cartStart) + ' moved=' + seen.cartMoved);
  check('carrito: recoge pilas y crece', seen.cartCollected && seen.cartGrew >= 1, 'max=' + seen.cartGrew);
  check('carrito: va al archivo, descarga y archiva', seen.cartToArchive && (seen.cartUnload || seen.cartArchived) && (seen.cartArchived || seen.cartUnload), 'to=' + seen.cartToArchive + ' unload=' + seen.cartUnload + ' archived=' + seen.cartArchived);
  check('operador: escritorio terminal propio con hitbox', r.hitboxes.some((h) => h.type === 'operator' && /Operador/.test(h.label || '')) && Boolean(r.layout.zoneData.operator));
  check('personajes no caminan por el borde inferior', seen.walkMaxY <= 624, 'maxY=' + Math.round(seen.walkMaxY));
  check('movimiento: actores, pasantes y carrito caminando', seen.motion > 5, seen.motion);
  await sleep(180);
  check('carrito: hitbox visible en el escenario', r.hitboxes.some((h) => h.type === 'cart'));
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

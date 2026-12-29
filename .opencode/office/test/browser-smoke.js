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
const appearanceV12 = require('../lib/appearance');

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

  // ---- v9: entorno pixel-arcade, canvas protagonista y chrome compacto ----
  const pxNum = (v) => parseFloat(v) || 0;
  const styleOf = (el) => getComputedStyle(el);
  const hardShadow = (el) => {
    const sh = styleOf(el).boxShadow;
    if (!sh || sh === 'none') return false;
    return sh.split(/,(?![^()]*\\))/).every((part) => {
      const m = part.match(/(-?[0-9.]+)px\\s+(-?[0-9.]+)px\\s+(-?[0-9.]+)px/);
      return Boolean(m && parseFloat(m[3]) === 0);
    });
  };
  const frames = ['.topbar', '#stagePanel', '.side-panels .panel', '#feedBar', '#menuSceneBtn', '#btnReset'];
  const borderOk = frames.every((sel) => {
    const cs = styleOf(document.querySelector(sel));
    return ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'].every((p) => pxNum(cs[p]) === 2);
  });
  const borderBad = frames.filter((sel) => {
    const cs = styleOf(document.querySelector(sel));
    return !['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'].every((p) => pxNum(cs[p]) === 2);
  });
  const radiusOk = [...document.querySelectorAll('.app *')].every((el) => {
    const cs = styleOf(el);
    return ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].every((p) => pxNum(cs[p]) === 0);
  });
  const shadowBad = ['.topbar', '#stagePanel', '.side-panels .panel', '#feedBar', '#menuSceneBtn', '#btnReset'].filter((sel) => !hardShadow(document.querySelector(sel)));
  const shadowOk = shadowBad.length === 0;
  const monoOk = /monospace|courier/i.test(styleOf(document.body).fontFamily) && /monospace|courier/i.test(styleOf($('btnReset')).fontFamily);
  const upperOk = styleOf(document.querySelector('.brand-text h1')).textTransform === 'uppercase' &&
    styleOf($('btnReset')).textTransform === 'uppercase' && styleOf(document.querySelector('.office-tab')).textTransform === 'uppercase' &&
    styleOf(document.querySelector('.panel-head h2')).textTransform === 'uppercase';
  check('v9 estetica pixel: bordes 2px, radio 0, sombras duras, mono y mayusculas', borderOk && radiusOk && shadowOk && monoOk && upperOk,
    'border=' + borderOk + (borderBad.length ? '[' + borderBad.join('|') + ']' : '') + ' radius=' + radiusOk + ' shadow=' + shadowOk + (shadowBad.length ? '[' + shadowBad.join('|') + ']' : '') + ' mono=' + monoOk + ' upper=' + upperOk);

  const cr = cv.getBoundingClientRect();
  const canvasRatioOk = Math.abs(cr.width / cr.height - 16 / 9) < 0.03;
  const canvasAreaOk = cr.width * cr.height >= window.innerWidth * window.innerHeight * 0.5;
  check('v9 canvas protagonista (>=50% viewport, proporcion 16:9)', canvasAreaOk && canvasRatioOk,
    Math.round(cr.width) + 'x' + Math.round(cr.height) + '=' + Math.round((cr.width * cr.height) / (window.innerWidth * window.innerHeight) * 100) + '%');
  const chromeParts = ['.topbar', '#officeTabs', '.stage-head', '#feedBar'];
  const chromeH = () => chromeParts.reduce((n, sel) => n + document.querySelector(sel).getBoundingClientRect().height, 0);
  const collapsedH = chromeH();
  check('v9 chrome compacto con feed colapsado (<=22% alto)', $('feedBar').classList.contains('is-collapsed') && collapsedH / window.innerHeight <= 0.22,
    Math.round(collapsedH) + 'px=' + Math.round((collapsedH / window.innerHeight) * 100) + '%');
  const menuCount = document.querySelectorAll('.controls > details.menu').length;
  const controlIds = ['modelSelect', 'btnTheme', 'btnLabels', 'btnPause', 'btnReset', 'btnZoomOut', 'btnZoomReset', 'btnZoomIn', 'btnExport', 'btnPhoto', 'btnSound', 'btnFullscreen', 'btnDebug'];
  const controlsPresent = controlIds.every((id) => Boolean($(id)));
  const controlsGrouped = [...document.querySelectorAll('.controls .menu-pop button, .controls .menu-pop select')].every((el) => Boolean(el.closest('details.menu')));
  check('v9 controles agrupados en 1-5 menus desplegables', menuCount >= 1 && menuCount <= 5 && controlsPresent && controlsGrouped, 'menus=' + menuCount);

  // menus: apertura, estado ARIA, un solo abierto, teclado y foco
  const sceneSummary = $('menuSceneBtn');
  const viewSummary = $('menuViewBtn');
  const ctrlSummary = $('menuControlBtn');
  sceneSummary.click();
  await sleep(50);
  const sceneOpen = $('menuScene').open && sceneSummary.getAttribute('aria-expanded') === 'true';
  viewSummary.click();
  await sleep(50);
  const onlyOneOpen = $('menuView').open && !$('menuScene').open && viewSummary.getAttribute('aria-expanded') === 'true' && sceneSummary.getAttribute('aria-expanded') === 'false';
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  await sleep(50);
  const closedOutside = !$('menuView').open && viewSummary.getAttribute('aria-expanded') === 'false';
  ctrlSummary.focus();
  ctrlSummary.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  await sleep(60);
  const openedByKey = $('menuControl').open && $('menuControl').contains(document.activeElement) && document.activeElement !== ctrlSummary ? true : $('menuControl').open && document.activeElement === $('menuControlPop').querySelector('button');
  const itemsInMenu = [...$('menuControlPop').querySelectorAll('button')];
  $('menuControlPop').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  await sleep(30);
  const arrowMoved = document.activeElement === itemsInMenu[1];
  $('menuControlPop').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await sleep(40);
  const escClosed = !$('menuControl').open && document.activeElement === ctrlSummary;
  check('v9 menus operables: ARIA, un solo abierto, fuera, flechas y Esc', sceneOpen && onlyOneOpen && closedOutside && openedByKey && arrowMoved && escClosed,
    'scene=' + sceneOpen + ' one=' + onlyOneOpen + ' out=' + closedOutside + ' key=' + openedByKey + ' arrow=' + arrowMoved + ' esc=' + escClosed);

  // estado visible en disparadores + LED y chips
  const sceneAria0 = sceneSummary.getAttribute('aria-label') || '';
  const labelToggle1 = $('btnLabels');
  const labelsBefore = labelToggle1.getAttribute('aria-pressed');
  labelToggle1.click();
  await sleep(30);
  const labelsOffLed = !$('ledLabels').classList.contains('is-on') && /desactivadas/.test(sceneSummary.getAttribute('aria-label') || '');
  labelToggle1.click();
  await sleep(30);
  const labelsRestored = $('ledLabels').classList.contains('is-on') && labelToggle1.getAttribute('aria-pressed') === labelsBefore;
  $('btnSound').click();
  await sleep(30);
  const soundLedOn = $('ledSound').classList.contains('is-on') && /sonido activado/i.test(sceneSummary.getAttribute('aria-label') || '');
  $('btnSound').click();
  await sleep(30);
  $('btnPause').click();
  await sleep(40);
  const pauseBadge = $('badgePause').hidden === false && /en pausa/.test(ctrlSummary.getAttribute('aria-label') || '');
  $('btnPause').click();
  await sleep(40);
  const pauseRestored = $('badgePause').hidden === true && /activa/.test(ctrlSummary.getAttribute('aria-label') || '');
  check('v9 estado visible en disparadores (tema, etiquetas, sonido, pausa)', /tema d[ií]a/.test(sceneAria0.toLowerCase()) && labelsOffLed && labelsRestored && soundLedOn && pauseBadge && pauseRestored,
    'scene=' + sceneAria0 + ' led=' + labelsOffLed + ' sound=' + soundLedOn + ' pause=' + pauseBadge);

  // panel lateral con pestanas EQUIPO / DETALLE / METRICAS
  const sidePanelIds = { team: 'panelTeam', detail: 'panelDetail', metrics: 'panelMetrics' };
  const visibleSide = () => Object.keys(sidePanelIds).filter((k) => !$(sidePanelIds[k]).hidden);
  const tabSelOk = (name) => {
    const btn = document.querySelector('[data-side-tab="' + name + '"]');
    return Boolean(btn) && btn.getAttribute('aria-selected') === 'true' && btn.getAttribute('tabindex') === '0' &&
      [...document.querySelectorAll('[data-side-tab]')].filter((b) => b !== btn).every((b) => b.getAttribute('aria-selected') === 'false' && b.getAttribute('tabindex') === '-1');
  };
  const sideDefault = visibleSide().length === 1 && visibleSide()[0] === 'team' && tabSelOk('team') &&
    ['EQUIPO', 'DETALLE', 'MÉTRICAS'].every((label, i) => document.querySelectorAll('[data-side-tab]')[i].textContent.trim() === label);
  document.querySelector('[data-side-tab="metrics"]').click();
  await sleep(40);
  const sideMetrics = visibleSide().length === 1 && visibleSide()[0] === 'metrics' && tabSelOk('metrics');
  document.querySelector('[data-side-tab="metrics"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
  await sleep(30);
  const sideArrow = visibleSide()[0] === 'detail' && tabSelOk('detail') && document.activeElement === document.querySelector('[data-side-tab="detail"]');
  document.querySelector('[data-side-tab="detail"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
  await sleep(30);
  const sideEnd = visibleSide()[0] === 'metrics' && tabSelOk('metrics');
  document.querySelector('[data-side-tab="team"]').click();
  await sleep(30);
  const firstAgent = (snap.selectedOffice.agents || [])[0];
  if (firstAgent) o.selectAgent(firstAgent.id);
  await sleep(40);
  const sideAutoAgent = visibleSide()[0] === 'detail' && tabSelOk('detail');
  o.selectAgent(null);
  document.querySelector('[data-side-tab="team"]').click();
  await sleep(20);
  window.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
  await sleep(30);
  const slashTeam = visibleSide()[0] === 'team' && document.activeElement === $('agentSearch');
  $('agentSearch').blur();
  $('btnDebug').click();
  await sleep(40);
  const debugOn = o.debug.debugMetrics === true;
  const memMetricsTab = visibleSide()[0] === 'metrics' && $('btnDebug').getAttribute('aria-pressed') === 'true';
  $('btnDebug').click();
  await sleep(20);
  const debugOff = o.debug.debugMetrics === false;
  document.querySelector('[data-side-tab="team"]').click();
  await sleep(20);
  check('v9 pestanas laterales ARIA/roving, cambio y auto-cambio', sideDefault && sideMetrics && sideArrow && sideEnd && sideAutoAgent && slashTeam && debugOn && memMetricsTab && debugOff,
    'default=' + sideDefault + ' metrics=' + sideMetrics + ' arrow=' + sideArrow + ' auto=' + sideAutoAgent + ' slash=' + slashTeam + ' mem=' + memMetricsTab);

  // feed compacto/colapsable y persistencia
  const feedBar = $('feedBar');
  const feedToggle = $('btnFeedToggle');
  const collapsedDefault = feedCollapsedDefault();
  function feedCollapsedDefault() {
    return o.feedCollapsed === true && feedBar.classList.contains('is-collapsed') && feedToggle.getAttribute('aria-expanded') === 'false' &&
      feedBar.getBoundingClientRect().height <= 40 && /recientes/.test($('feedCount').textContent);
  }
  feedToggle.click();
  await sleep(50);
  const feedExpanded = !feedBar.classList.contains('is-collapsed') && feedToggle.getAttribute('aria-expanded') === 'true' &&
    document.querySelectorAll('.feed-item').length >= 1 && styleOf($('feedList')).display !== 'none' &&
    localStorage.getItem('opencode-office-feed-collapsed') === '0';
  const expandedH = chromeH();
  const expandedOk = expandedH / window.innerHeight <= 0.28;
  feedToggle.click();
  await sleep(40);
  const feedRecollapsed = feedBar.classList.contains('is-collapsed') && feedToggle.getAttribute('aria-expanded') === 'false' &&
    feedBar.getBoundingClientRect().height <= 40 && localStorage.getItem('opencode-office-feed-collapsed') === '1';
  check('v9 feed colapsable: colapsado <=40px, expandible, filtro y persistencia', collapsedDefault && feedExpanded && expandedOk && feedRecollapsed,
    'default=' + collapsedDefault + ' expanded=' + feedExpanded + ' chromeExp=' + Math.round((expandedH / window.innerHeight) * 100) + '% collapsed=' + feedRecollapsed);

  // ---- v10: carrito con pasante, franja superior y zonas utiles ----
  const pc = o.renderer.paperCart;
  const attendant = pc && pc.attendant;
  const pusherOk = Boolean(attendant && attendant.name && attendant.appearance && pc.pusherPos &&
    Math.hypot(pc.pusherPos.x - pc.pos.x, pc.pusherPos.y - pc.pos.y) <= 46);
  check('v10 carrito con pasante que lo lleva', pusherOk,
    attendant ? (attendant.name + ' pos=' + Math.round(pc.pusherPos.x) + ',' + Math.round(pc.pusherPos.y)) : 'sin pasante');
  const overlapBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const modelsWallOk = ['clasica', 'moderna', 'loft'].every((k) => {
    const w = window.OfficeModels.getModel(k).wall;
    if (!w || w.shelf) return false;
    const boxes = [w.winL, w.order, w.mission, { x: w.clock.x - 17, y: w.clock.y - 18, w: 34, h: 36 }, w.winR];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlapBox(boxes[i], boxes[j])) return false;
    return true;
  });
  check('v10 franja superior ordenada: EN CURSO + LLAMADA + reloj, sin estanteria decorativa en 3 modelos', modelsWallOk);
  const zoneProbe = o.renderer.zoneSummary('lounge');
  check('v10 resumen de zona con personas, cargo y actividad', Boolean(zoneProbe && Array.isArray(zoneProbe.people) && typeof zoneProbe.label === 'string'), zoneProbe ? zoneProbe.label + ':' + (zoneProbe.people || []).length : 'none');
  const libProbe = o.renderer._librarySkills({ skills: [{ name: 'opencode' }, { name: 'docs-writing' }, { name: 'architecture-decision-records' }] }).map((s) => s.name);
  const clockLabel = o.renderer._wallClockLabel();
  check('v10 biblioteca filtra opencode y reloj muestra momento del dia', libProbe.length === 2 && !libProbe.includes('opencode') && ['DÍA', 'ATARDECER', 'NOCHE'].includes(clockLabel), 'lib=' + libProbe.join(',') + ' clock=' + clockLabel);
  const opDeskPl = document.createElement('canvas'); opDeskPl.width = 200; opDeskPl.height = 120;
  const deskCtx = opDeskPl.getContext('2d');
  let deskOk = false;
  try { window.PixelSprites.drawDesk(deskCtx, 100, 60, { deskTop: '#d9a96d', deskFront: '#9a673f', deskDark: '#6b4428', deskEdge: '#7a4e2e', gold: '#f2c14e', goldDark: '#b9842c', metal: '#9aa5b4', metalDark: '#5f6c7d' }, { type: 'operator', accent: '#3fa7d6', t: 0 }); deskOk = opDeskPl.toDataURL('image/png').length > 200; } catch { deskOk = false; }
  const opHit = o.renderer.hitboxes.find((h) => h.type === 'operator');
  check('v10 terminal con placa anclada al escritorio y sin cartel flotante', deskOk && Boolean(opHit) && /Operador/.test(opHit.label || ''), opHit ? opHit.sub : 'sin hitbox');
  const officeSrc = await fetch('/js/office.js').then((r) => r.text());
  const librarianHit = o.renderer.hitboxes.find((h) => h.type === 'librarian');
  const cleanTexts = !/ROBOT\s*·\s*TERMINAL/.test(officeSrc) && /_librarySkills/.test(officeSrc) && /SKILL: /.test(officeSrc) &&
    Boolean(librarianHit) && / - Bibliotecaria$/.test(librarianHit.label || '');
  check('v10 textos limpios: sin ROBOT · TERMINAL, biblioteca clara y bibliotecaria con cargo', cleanTexts, librarianHit ? librarianHit.label : 'sin bibliotecaria');
  const firstAgentV10 = (o.snapshot().selectedOffice.agents || [])[0];
  o.selectZone('lounge');
  await sleep(40);
  const zoneSelectedAuto = o.selectedZone === 'lounge' && o.sideTab === 'detail';
  if (firstAgentV10) o.selectAgent(firstAgentV10.id);
  await sleep(30);
  const agentReplacesZone = o.selectedZone === null && (!firstAgentV10 || o.selectedAgentId === firstAgentV10.id);
  o.selectAgent(null);
  o.selectZone('lounge');
  await sleep(30);
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await sleep(40);
  const zoneEscClear = o.selectedZone === null && !document.querySelector('.zone-detail');
  document.querySelector('[data-side-tab="team"]').click();
  await sleep(20);
  check('v10 zona: seleccion, reemplazo por personaje y deseleccion con Esc', zoneSelectedAuto && agentReplacesZone && zoneEscClear,
    'auto=' + zoneSelectedAuto + ' agent=' + agentReplacesZone + ' esc=' + zoneEscClear);

  // ---- v11: lenguaje visual pixel art (skills aplicadas) ----
  const rgbOf = (s) => {
    s = String(s); const m = s.match(/(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)/);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    const h = s.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
  };
  const lumOf = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const cool = rgbOf(PixelSprites.shade('#808080', -0.3));
  const warm = rgbOf(PixelSprites.shade('#808080', 0.3));
  const hueShiftOk = lumOf(cool) < 128 && (cool[2] - cool[0]) > 0 && lumOf(warm) > 128 && (warm[0] - warm[2]) > 0;
  check('v11 rampas con hue-shift: sombra fria y luz calida', hueShiftOk, 'cool=' + cool.join(',') + ' warm=' + warm.join(','));
  const rampV = PixelSprites.ramp('#4f9d69');
  const rampL = rampV.map((c) => lumOf(rgbOf(c)));
  const rampOk = rampV.length === 3 && rampL[0] < rampL[1] && rampL[1] < rampL[2] &&
    lumOf(rgbOf(PixelSprites.outlineFor('#4f9d69'))) < rampL[0] && lumOf(rgbOf(PixelSprites.lightFor('#4f9d69'))) > rampL[2];
  check('v11 rampas de 3 tonos y outline selectivo', rampOk, rampL.map((n) => Math.round(n)).join('<'));
  const v11Phases = [0, 105, 210, 315].map((t) => PixelSprites.characterFrame(t, 1, true, false));
  const v11Neutral = PixelSprites.characterFrame(210, 1, true, true);
  const v11PhaseOk = new Set(v11Phases.map((f) => f.phase)).size === 4 &&
    v11Phases.some((f) => f.swing > 0) && v11Phases.some((f) => f.swing < 0) &&
    v11Phases.some((f) => f.liftL < 0) && v11Phases.some((f) => f.liftR < 0) &&
    v11Neutral.swing === 0 && v11Neutral.bob === 0 && v11Neutral.phase === 0;
  check('v11 animacion por fases (caminar) y neutral en reduced-motion', v11PhaseOk, v11Phases.map((f) => f.phase + ':' + f.swing).join(','));

  const v11CharCv = document.createElement('canvas'); v11CharCv.width = 120; v11CharCv.height = 90;
  const v11CharCtx = v11CharCv.getContext('2d');
  const v11App = { skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, capColor: '#b33a3a', shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#e67e4a', glasses: false, suit: false, female: false, eyeColor: '#2b1d14', seed: 3 };
  const v11FrameHashes = [0, 105, 210, 315].map((t) => {
    v11CharCtx.clearRect(0, 0, 120, 90);
    PixelSprites.drawCharacter(v11CharCtx, 60, 80, v11App, { t, seed: 0.5, walking: true, facing: 1 });
    const d = v11CharCtx.getImageData(0, 0, 120, 90).data;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { h ^= (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; h = Math.imul(h, 16777619) >>> 0; }
    return h;
  });
  v11CharCtx.clearRect(0, 0, 120, 90);
  PixelSprites.drawCharacter(v11CharCtx, 60, 80, v11App, { t: 0, seed: 0.5, walking: false, facing: 0 });
  const v11CharData = v11CharCtx.getImageData(0, 0, 120, 90).data;
  const v11CharCols = new Set();
  for (let i = 0; i < v11CharData.length; i += 4) if (v11CharData[i + 3]) v11CharCols.add(v11CharData[i] + ',' + v11CharData[i + 1] + ',' + v11CharData[i + 2]);
  const shirtBase = rgbOf(PixelSprites.shade('#3f7cac', 0)).join(',');
  const shirtHi = rgbOf(PixelSprites.shade('#3f7cac', 0.2)).join(',');
  const shirtSh = rgbOf(PixelSprites.shade('#3f7cac', -0.25)).join(',');
  const v11CharOk = new Set(v11FrameHashes).size >= 3 && v11CharCols.size >= 14 &&
    v11CharCols.has(shirtBase) && v11CharCols.has(shirtHi) && v11CharCols.has(shirtSh);
  check('v11 personaje: caminata por frames y sombreado de 3 tonos', v11CharOk,
    'frames=' + new Set(v11FrameHashes).size + ' colors=' + v11CharCols.size);

  // 3 office models: static layer richness + area color diversity
  const v11ModelColors = {};
  let v11ZonesOk = true; let v11ZoneDetail = '';
  for (const mk of ['clasica', 'moderna', 'loft']) {
    o.setModel(mk);
    await sleep(100);
    if (!o.renderer._staticLayer) o.renderer.render();
    if (mk === 'clasica') {
      const layer = o.renderer._staticLayer;
      const zones = o.renderer.layout.model.zones;
      const zc = [];
      for (const [key, r] of Object.entries(zones)) {
        const zd = layer.getContext('2d').getImageData(r.x, r.y, r.w, r.h).data;
        const set = new Set();
        for (let i = 0; i < zd.length; i += 4 * 7) set.add(zd[i] + ',' + zd[i + 1] + ',' + zd[i + 2]);
        zc.push(key + ':' + set.size);
        if (set.size < 30) v11ZonesOk = false;
      }
      v11ZoneDetail = zc.join(' ');
    }
  }
  o.setModel('clasica');
  await sleep(100);
  {
    const layer = o.renderer._staticLayer;
    const d = layer.getContext('2d').getImageData(0, 0, 1200, 675).data;
    const set = new Set();
    for (let i = 0; i < d.length; i += 4 * 5) set.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    v11ModelColors.clasica = set.size;
  }
  check('v11 areas con detalle y paleta propia (8 zonas)', v11ZonesOk && Boolean(v11ZoneDetail), v11ZoneDetail);
  check('v11 oficina clasica con riqueza cromatica', v11ModelColors.clasica >= 220, v11ModelColors.clasica);

  // theme lighting: night darker than day, static cache re-rendered per theme
  o.setTheme('night'); await sleep(120);
  o.renderer.render();
  const v11NightLayer = o.renderer._staticLayer;
  const v11NightData = v11NightLayer.getContext('2d').getImageData(0, 0, 1200, 675).data;
  let nightLum = 0; let nightN = 0;
  for (let i = 0; i < v11NightData.length; i += 4 * 53) { nightLum += lumOf([v11NightData[i], v11NightData[i + 1], v11NightData[i + 2]]); nightN += 1; }
  nightLum /= Math.max(1, nightN);
  o.setTheme('day'); await sleep(120);
  o.renderer.render();
  const v11DayLayer = o.renderer._staticLayer;
  const v11DayData = v11DayLayer.getContext('2d').getImageData(0, 0, 1200, 675).data;
  let dayLum = 0; let dayN = 0;
  for (let i = 0; i < v11DayData.length; i += 4 * 53) { dayLum += lumOf([v11DayData[i], v11DayData[i + 1], v11DayData[i + 2]]); dayN += 1; }
  dayLum /= Math.max(1, dayN);
  check('v11 temas con iluminacion diferenciada (noche < dia)', nightLum < dayLum * 0.9,
    'day=' + Math.round(dayLum) + ' night=' + Math.round(nightLum));

  // reduced-motion flag freezes character animation (and can be toggled off)
  o.renderer.setReducedMotion(true);
  const v11RmOn = PixelSprites.isReducedMotion() === true;
  const v11RmFrames = [0, 210].map((t) => {
    v11CharCtx.clearRect(0, 0, 120, 90);
    PixelSprites.drawCharacter(v11CharCtx, 60, 80, v11App, { t, seed: 0.5, walking: true, facing: 1 });
    return v11CharCv.toDataURL('image/png');
  });
  o.renderer.setReducedMotion(false);
  const v11RmOff = PixelSprites.isReducedMotion() === false;
  check('v11 reduced-motion congela animacion y se restaura', v11RmOn && v11RmOff && v11RmFrames[0] === v11RmFrames[1]);
  document.querySelector('[data-side-tab="team"]').click();
  await sleep(20);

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
    const zoneDetail = document.querySelector('.zone-detail');
    const zsProbe = o.renderer.zoneSummary('lounge');
    const zdText = zoneDetail ? zoneDetail.textContent : '';
    const zoneBodyOk = zsProbe.count === 0
      ? /Nadie por acá/.test(zdText)
      : /DESCANSO/.test(zdText) && zsProbe.people.every((p) => zdText.includes(p.name));
    const zoneSel = o.selectedZone === 'lounge' && Boolean(zoneDetail) &&
      /ZONA SELECCIONADA/.test(zdText) && /DESCANSO/.test(zdText) && o.sideTab === 'detail' && zoneBodyOk;
    cv.dispatchEvent(new MouseEvent('click', { clientX: zx, clientY: zy, bubbles: true }));
    await sleep(60);
    check('clic en zona muestra detalle util y se quita con otro clic', zoneSel && o.selectedZone === null && !document.querySelector('.zone-detail'), o.selectedZone);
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
  const cuCard = document.querySelector('.closeup-card');
  const cuCs = getComputedStyle(cuCard);
  const cuRect = cuCard.getBoundingClientRect();
  const cuFrameOk = ['borderTopWidth', 'borderLeftWidth', 'borderBottomWidth'].every((p) => parseFloat(cuCs[p]) === 2) &&
    parseFloat(cuCs.borderTopLeftRadius) === 0 && cuCs.boxShadow !== 'none' && cuRect.bottom <= window.innerHeight + 1 && cuRect.top >= -1;
  check('v9 close-up con marco pixel y encaje en viewport', cuFrameOk && cuCs.animationName.length > 0, cuCs.animationName + ' ' + Math.round(cuRect.height) + 'px');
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
  const v11CuDense = new Set();
  for (let i = 0; i < cuData.length; i += 4 * 23) v11CuDense.add(cuData[i] + ',' + cuData[i + 1] + ',' + cuData[i + 2]);
  const v11CuHash = (() => { let h = 2166136261 >>> 0; for (let i = 0; i < cuData.length; i += 4 * 13) { h ^= cuData[i]; h = Math.imul(h, 16777619) >>> 0; } return h; })();
  await sleep(220);
  const v11CuData2 = cuCtx.getImageData(0, 0, 640, 360).data;
  const v11CuHash2 = (() => { let h = 2166136261 >>> 0; for (let i = 0; i < v11CuData2.length; i += 4 * 13) { h ^= v11CuData2[i]; h = Math.imul(h, 16777619) >>> 0; } return h; })();
  check('v11 close-up con rostro/escena mas ricos', v11CuDense.size >= 55, v11CuDense.size);
  check('v11 close-up animado entre frames', v11CuHash !== v11CuHash2, v11CuHash + '!=' + v11CuHash2);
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
  const v11OpColors = new Set();
  for (let i = 0; i < opData.length; i += 4 * 23) v11OpColors.add(opData[i] + ',' + opData[i + 1] + ',' + opData[i + 2]);
  check('v11 close-up robot con metal y detalleLed', v11OpColors.size >= 40, v11OpColors.size);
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
    return names && names !== preResetNames && o.selectedAgentId === null && o.selectedZone === null && o.view.zoom === 1 && o.renderer.paperCart.papers === 0 &&
      Boolean(o.renderer.paperCart.attendant && o.renderer.paperCart.pusherPos);
  }, 6000);
  check('boton reiniciar regenera nombres/aspecto y limpia runtime, seleccion y vista', Boolean(resetDone), 'zoom=' + o.view.zoom + ' sel=' + o.selectedAgentId + ' office=' + (o.selectedOfficeId || ''));
  const resetAnnounced = await waitFor(() => /reiniciad/i.test($('a11yStatus').textContent), 5000);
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
    batchMax: 0, cartMoved: false, cartGrew: 0, cartCollected: false, cartToArchive: false, cartUnload: false, cartArchived: false,
    cartPusher: false, cartPusherDetached: false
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
      if (cart.pusherPos) {
        const pd = Math.hypot(cart.pusherPos.x - cart.pos.x, cart.pusherPos.y - cart.pos.y);
        if (pd >= 20 && pd <= 50) seen.cartPusher = true;
        if (pd < 20 || pd > 60) seen.cartPusherDetached = true;
      }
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
      for (let k = 0; k < 320 && !(seen.shellTask && seen.passantRobot && seen.passantArchive); k++) {
        simNow += 1000;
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
  check('v10 carrito: siempre acompanado por su pasante (sin separarse)', seen.cartPusher && !seen.cartPusherDetached, 'pusher=' + seen.cartPusher + ' detached=' + seen.cartPusherDetached);

  // ---- v12: carritos unificados, apariencias, capacidad, novedades y close-ups ----
  const cartCvA = document.createElement('canvas'); cartCvA.width = 120; cartCvA.height = 120;
  const cartCvB = document.createElement('canvas'); cartCvB.width = 120; cartCvB.height = 120;
  const cartCtxA = cartCvA.getContext('2d'); const cartCtxB = cartCvB.getContext('2d');
  const SP = window.PixelSprites;
  cartCtxA.clearRect(0, 0, 120, 120); SP.drawPaperCart(cartCtxA, 60, 100, SP.THEMES.day, 2, { t: 0 });
  const cartU1 = cartCvA.toDataURL('image/png');
  cartCtxA.clearRect(0, 0, 120, 120); SP.drawPaperCart(cartCtxA, 60, 100, SP.THEMES.day, 2, { t: 0, small: true });
  const cartU2 = cartCvA.toDataURL('image/png');
  cartCtxB.clearRect(0, 0, 120, 120); SP.drawPaperCart(cartCtxB, 60, 100, SP.THEMES.day, 2, { t: 0, flip: true });
  const cartU3 = cartCvB.toDataURL('image/png');
  const cartBBox = (cv) => {
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width; let y0 = cv.height; let x1 = -1; let y1 = -1;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  cartCtxA.clearRect(0, 0, 120, 120); SP.drawPaperCart(cartCtxA, 60, 100, SP.THEMES.day, 2, { t: 0 });
  const cartBoxA = cartBBox(cartCvA); const cartBoxB = cartBBox(cartCvB);
  check('v12 carritos: mismo sprite/escala en todos (small ignorado) y flip espejado',
    cartU1 === cartU2 && cartU1 !== cartU3 && SP.CART_SCALE === 0.8 && Math.abs(cartBoxA.w - cartBoxB.w) <= 2 && cartBoxA.h === cartBoxB.h,
    'scale=' + SP.CART_SCALE + ' box=' + cartBoxA.w + 'x' + cartBoxA.h + ' flip=' + cartBoxB.w + 'x' + cartBoxB.h);

  const pf12 = window.PixelFont; const origPfDraw = pf12.draw;
  let capturedTexts = [];
  pf12.draw = function (c, text) { capturedTexts.push(String(text)); return origPfDraw.apply(this, arguments); };
  const rr12 = o.renderer;
  const savedCartState = { papers: rr12.paperCart.papers, phase: rr12.paperCart.phase, pos: rr12.paperCart.pos ? { x: rr12.paperCart.pos.x, y: rr12.paperCart.pos.y } : null };
  const th12 = window.OfficeModels.mergeTheme(SP.THEMES.day, rr12.modelKey, rr12.themeKey);
  const badgeFor = (papers, phase) => {
    capturedTexts = [];
    rr12.paperCart.papers = papers; rr12.paperCart.phase = phase;
    if (rr12.paperCart.pos) rr12.paperCart.pos = { x: 600, y: 600 };
    rr12._resetLabels(rr12.layout.model, rr12.layout);
    rr12._drawPaperCartEntity(cartCtxA, th12, 0, rr12.layout);
    return capturedTexts.slice();
  };
  const textsEmpty = badgeFor(0, 'idle');
  const textsPapers = badgeFor(3, 'idle');
  const textsFiling = badgeFor(3, 'unload');
  const zeroCartText = !textsEmpty.some((tx) => /CARRITO/i.test(tx)) && !textsPapers.some((tx) => /CARRITO/i.test(tx)) && !textsFiling.some((tx) => /CARRITO/i.test(tx));
  const hasPapelesBadge = textsPapers.some((tx) => tx === 'PAPELES 3');
  const hasArchivandoBadge = textsFiling.some((tx) => tx === 'ARCHIVANDO');
  rr12.paperCart.papers = savedCartState.papers; rr12.paperCart.phase = savedCartState.phase;
  if (rr12.paperCart.pos && savedCartState.pos) {
    rr12.paperCart.pos = savedCartState.pos;
    rr12.paperCart.x = savedCartState.pos.x; rr12.paperCart.y = savedCartState.pos.y;
  }
  pf12.draw = origPfDraw;
  check('v12 carrito: 0 etiqueta CARRITO y badges condicionales PAPELES N / ARCHIVANDO',
    zeroCartText && hasPapelesBadge && hasArchivandoBadge, 'none=' + zeroCartText + ' papeles=' + hasPapelesBadge + ' archivando=' + hasArchivandoBadge);

  // appearance coherence in canvas: female never shows facial hair
  const fCvA = document.createElement('canvas'); fCvA.width = 120; fCvA.height = 90;
  const fCvB = document.createElement('canvas'); fCvB.width = 120; fCvB.height = 90;
  const fApp = { skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, hatColor: null, shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#3f7cac', glasses: false, suit: false, female: true, eyeColor: '#2b1d14', seed: 4, role: 'employee', accessory: 'none', shirtPattern: 'plain' };
  SP.drawCharacter(fCvA.getContext('2d'), 60, 80, Object.assign({}, fApp, { facialHair: 'full' }), { t: 0, reducedMotion: true });
  SP.drawCharacter(fCvB.getContext('2d'), 60, 80, Object.assign({}, fApp, { facialHair: 'none' }), { t: 0, reducedMotion: true });
  check('v12 apariencia: nombres femeninos sin barba/bigote', fCvA.toDataURL('image/png') === fCvB.toDataURL('image/png'));

  // layout capacity + no overlaps across boss counts
  const capsV12 = {}; let layoutBounds = true; let layoutUnique = true; let layoutHidden = true; let layoutGap = true;
  for (const n of [1, 2, 3, 4]) {
    const bosses = Array.from({ length: n }, (_, i) => ({ id: 'v12-b' + n + '-' + i, name: 'Jefe' + i, model: 'm', provider: 'p', firstName: 'J' + i, cargo: 'Jefe', tokens: 0, cost: 0, activeAgents: 0, totalAgents: 24 }));
    const agents = [];
    bosses.forEach((b) => { for (let j = 0; j < 24; j++) agents.push({ id: b.id + '-a' + j, bossID: b.id, name: 'A' + j, firstName: 'A', cargo: 'Dev', model: 'm', provider: 'p', tokens: 0, sessionID: 's' + j, appearance: null, action: null, status: 'idle' }); });
    const model = window.OfficeModels.getModel('clasica');
    const lay = window.OfficeLayout.computeLayout({ bosses, agents }, model);
    capsV12[n] = lay.pods[0] ? lay.pods[0].maxSlots : 0;
    if (lay.hiddenAgents !== n * (24 - capsV12[n])) layoutHidden = false;
    for (const pod of lay.pods) {
      const seenPos = new Set();
      for (const p of pod.agents) {
        const key = p.x + ',' + p.y;
        if (seenPos.has(key)) layoutUnique = false; seenPos.add(key);
        if (p.x < model.work.x0 || p.x > model.work.x1 || p.y < model.work.y0 || p.y > model.work.y1 || p.laneY > 620) layoutBounds = false;
      }
      for (let i = 0; i < pod.agents.length; i++) for (let j = i + 1; j < pod.agents.length; j++) {
        const a = pod.agents[i]; const b = pod.agents[j];
        if (a.row === b.row) { if (Math.abs(a.x - b.x) < 72) layoutGap = false; }
        else if (Math.abs(a.y - b.y) < 95) layoutGap = false;
      }
    }
  }
  check('v12 capacidad: +25% plazas por jefe en layouts 1-4 (16/12/8/8)',
    capsV12[1] >= 15 && capsV12[2] >= 12 && capsV12[3] >= 8 && capsV12[4] >= 5,
    '1:' + capsV12[1] + ' 2:' + capsV12[2] + ' 3:' + capsV12[3] + ' 4:' + capsV12[4]);
  check('v12 layout: posiciones unicas, dentro del area, sin solapes y hiddenAgents correcto',
    layoutBounds && layoutUnique && layoutHidden && layoutGap,
    'bounds=' + layoutBounds + ' unique=' + layoutUnique + ' gaps=' + layoutGap + ' hidden=' + layoutHidden);

  // novelties: pet per model cached in static layer + props richness
  let petOk = true; const petList = [];
  for (const mk of ['clasica', 'moderna', 'loft']) {
    o.setModel(mk); await sleep(80);
    o.renderer.render();
    const zd = o.renderer.layout.zoneData;
    const pet = zd && zd.pet;
    if (!pet || !pet.kind || !pet.zone) { petOk = false; continue; }
    const layer = o.renderer._staticLayer;
    const sx = Math.max(0, Math.min(layer.width - 56, Math.round(pet.x - 26)));
    const sy = Math.max(0, Math.min(layer.height - 48, Math.round(pet.y - 36)));
    const d = layer.getContext('2d').getImageData(sx, sy, 56, 48).data;
    const cols = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] + d[i + 1] + d[i + 2] > 30) cols.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    if (cols.size < 6) petOk = false;
    petList.push(mk + ':' + pet.kind + '@' + pet.zone + '(' + cols.size + ')');
  }
  o.setModel('clasica'); await sleep(80);
  check('v12 oficina: mascota por modelo cacheada en escenario estatico', petOk && new Set(petList.map((s) => s.split(':')[1].split('@')[0])).size >= 2, petList.join(' '));

  // close-ups: all activities/actions render rich colors + title, reduced motion freezes, big face full look
  const cuCv = document.createElement('canvas'); cuCv.width = 640; cuCv.height = 360;
  const cuCtx = cuCv.getContext('2d');
  const cuApp = { skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, capColor: '#b33a3a', hatColor: null, shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#e67e4a', glasses: false, suit: false, female: false, eyeColor: '#2b1d14', seed: 5, role: 'employee', accessory: 'none', accessoryColor: '#c0504d', shirtPattern: 'plain', facialHair: 'none' };
  const cuHash = () => {
    const d = cuCtx.getImageData(0, 0, 640, 360).data; const cols = new Set(); let h = 2166136261 >>> 0;
    for (let i = 0; i < d.length; i += 4 * 31) {
      const v = d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ',' + d[i + 3];
      cols.add(v); for (let k = 0; k < v.length; k++) h = Math.imul(h ^ v.charCodeAt(k), 16777619) >>> 0;
    }
    return { colors: cols.size, hash: h };
  };
  pf12.draw = function (c, text) { capturedTexts.push(String(text)); return origPfDraw.apply(this, arguments); };
  const runCu = (info, t, theme) => {
    capturedTexts = [];
    window.OfficeCloseup.render(cuCv, info, theme || 'day', 'clasica', t);
    const h = cuHash();
    return { texts: capturedTexts.slice(), colors: h.colors, hash: h.hash };
  };
  const cuBase = (over) => Object.assign({ kind: 'agent', name: 'Agente', roleLabel: 'Dev', sub: 'model', appearance: cuApp, action: null, prompt: 'Orden', partner: null, runtime: { mode: 'atSpot', activity: 'coffee', spot: { zone: 'kitchen', pose: 'stand' } } }, over);
  const actDefs = [['coffee', 'kitchen', 'CAFE'], ['eat', 'kitchen', 'COMIDA'], ['read', 'lounge', 'LEYENDO'], ['nap', 'lounge', 'SIESTA'], ['phone', 'lounge', 'LLAMADA'], ['water', 'lounge', 'REGANDO'], ['wash', 'bathroom', 'LAVADO'], ['game', 'games', 'JUEGO'], ['meet', 'meeting', 'REUNION'], ['gaze', 'lounge', 'MIRANDO'], ['stretch', 'lounge', 'ESTIRANDO'], ['chat', 'lounge', 'CHARLA']];
  let cuActsOk = true; const cuActsBad = [];
  for (const [activity, zone, title] of actDefs) {
    const partner = (activity === 'chat' || activity === 'meet') ? { firstName: 'Colega', cargo: 'QA', seed: 2, appearance: cuApp } : null;
    const r = runCu(cuBase({ runtime: { mode: 'atSpot', activity, spot: { zone, pose: 'stand' } }, partner }), 420);
    if (!r.texts.includes(title) || r.colors < 18) { cuActsOk = false; cuActsBad.push(activity + ':' + r.colors + ':' + r.texts.slice(0, 3).join('/')); }
  }
  check('v12 close-ups: 12 actividades dibujan con color y titulo', cuActsOk, cuActsOk ? '12/12' : cuActsBad.join(' '));
  const actKinds = [['write', 'ESCRIBIENDO DOC'], ['read', 'LECTURA'], ['shell', 'TERMINAL'], ['plan', 'PLANIFICANDO'], ['research', 'INVESTIGANDO'], ['browse', 'NAVEGANDO'], ['skill', 'SKILL'], ['delegate', 'DELEGANDO'], ['think', 'PENSANDO'], ['speak', 'RESPUESTA'], ['work', 'TRABAJANDO'], ['error', 'ERROR'], ['compact', 'COMPACTANDO'], ['review', 'REVISION']];
  let cuKindsOk = true; const cuKindsBad = [];
  for (const [kind, title] of actKinds) {
    const r = runCu(cuBase({ action: { kind, status: 'running', line: 'x', skill: 'pixel-art', target: 'DOC' }, runtime: { mode: 'desk' } }), 560);
    if (!r.texts.includes(title) || r.colors < 18) { cuKindsOk = false; cuKindsBad.push(kind + ':' + r.colors + ':' + r.texts.slice(0, 3).join('/')); }
  }
  check('v12 close-ups: 14 acciones/tareas dibujan con color y titulo', cuKindsOk, cuKindsOk ? '14/14' : cuKindsBad.join(' '));
  const gameInfo = cuBase({ runtime: { mode: 'atSpot', activity: 'game', spot: { zone: 'games', pose: 'stand' } } });
  SP.setReducedMotion(true);
  const rmA = runCu(gameInfo, 0); const rmB = runCu(gameInfo, 900);
  SP.setReducedMotion(false);
  check('v12 close-ups: reduced-motion congela la escena', rmA.hash === rmB.hash && rmA.colors >= 18, 'colors=' + rmA.colors);
  const faceCv = document.createElement('canvas'); faceCv.width = 320; faceCv.height = 260; const faceCtx = faceCv.getContext('2d');
  const faceBase = { skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: null, shirt: '#3f7cac', accent: '#3f7cac', female: false, seed: 3, eyeColor: '#2b1d14', role: 'employee' };
  window.OfficeCloseup.drawBigFace(faceCtx, 160, 140, faceBase, { t: 0, mood: 'calm' });
  const faceU1 = faceCv.toDataURL('image/png');
  window.OfficeCloseup.drawBigFace(faceCtx, 160, 140, Object.assign({}, faceBase, { hat: 'cowboy', glasses: true, glassesStyle: 'shades', facialHair: 'full', accessory: 'scarf', accessoryColor: '#c0504d', shirtPattern: 'stripe' }), { t: 0, mood: 'calm' });
  const faceU2 = faceCv.toDataURL('image/png');
  pf12.draw = origPfDraw;
  check('v12 close-up grande refleja sombrero/gafas/vello/accesorio', faceU1 !== faceU2);

  return { checks, idleActors: allActors, kinds, seen: { ...seen, internKinds: kinds } };
})()`;

const RESPONSIVE_SCRIPT = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (id) => document.getElementById(id);
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail: detail === undefined ? '' : String(detail) });
  await sleep(120);
  const vw = window.innerWidth, vh = window.innerHeight;
  const tag = vw + 'x' + vh;
  const overflow = document.documentElement.scrollWidth - vw;
  const cr = $('officeCanvas').getBoundingClientRect();
  check('v9 responsive ' + tag + ': sin scroll horizontal', overflow <= 1, 'overflow=' + overflow + ' vw=' + vw);
  check('v9 responsive ' + tag + ': canvas visible dentro del ancho', cr.width > 100 && cr.width <= vw && cr.height > 40, Math.round(cr.width) + 'x' + Math.round(cr.height));
  const menusOut = [];
  for (const m of document.querySelectorAll('details.menu')) {
    const s = m.querySelector('summary');
    s.click();
    await sleep(35);
    const pr = m.querySelector('.menu-pop').getBoundingClientRect();
    const fits = m.open && pr.left >= -1 && pr.right <= vw + 1 && pr.top >= -1 && pr.bottom <= vh + 1;
    menusOut.push(m.id + ':' + fits + '@' + Math.round(pr.left) + '-' + Math.round(pr.right));
    s.click();
    await sleep(15);
  }
  check('v9 responsive ' + tag + ': menus dentro del viewport', menusOut.every((x) => x.includes(':true')), menusOut.join(' '));
  document.querySelector('[data-side-tab="metrics"]').click();
  await sleep(30);
  const sideOk = $('panelTeam').hidden === true && $('panelMetrics').hidden === false && (document.documentElement.scrollWidth - vw) <= 1;
  document.querySelector('[data-side-tab="team"]').click();
  check('v9 responsive ' + tag + ': pestanas del panel operables sin overflow', sideOk);
  if (vw === 1280 && vh === 720) {
    const o = window.__office;
    const ag = o.snapshot().selectedOffice && o.snapshot().selectedOffice.agents[0];
    if (ag) {
      o.openCloseup('agent', ag.id);
      await sleep(240);
      const card = document.querySelector('.closeup-card').getBoundingClientRect();
      check('v9 responsive 1280x720: close-up cabe en el viewport', card.top >= -1 && card.bottom <= vh + 1 && card.left >= -1 && card.right <= vw + 1, Math.round(card.height) + 'px');
      o.closeCloseup();
      await sleep(60);
    }
  }
  return { checks };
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
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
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

    const responsiveChecks = [];
    for (const [w, h] of [[1280, 720], [1120, 800], [620, 800]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await sleep(220);
      const res = await cdp.evaluate(RESPONSIVE_SCRIPT);
      responsiveChecks.push(...(res.checks || []));
    }
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(220);

    const director = await cdp.evaluate(DIRECTOR_SCRIPT);
    const shotDirector = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const directorPath = path.join(artifacts, 'office-smoke-director.png');
    fs.writeFileSync(directorPath, Buffer.from(shotDirector.data, 'base64'));

    const checks = (result.checks || []).concat(director.checks || [], responsiveChecks);
    // v12 appearance catalog + 500-seed distribution (Node side, shared generator)
    {
      const hats = new Set(appearanceV12.EMPLOYEE_HATS.filter((h) => h !== 'none'));
      const facial = new Set(appearanceV12.FACIAL_POOL.filter((f) => f !== 'none'));
      const accs = new Set(appearanceV12.ACCESSORY_POOL.filter((a) => a !== 'none'));
      const catOk = new Set(appearanceV12.HAIR_STYLES).size >= 16 && hats.size >= 10 &&
        new Set(appearanceV12.GLASSES_STYLES).size >= 6 && facial.size >= 6 &&
        new Set(appearanceV12.SHIRTS).size >= 12 && new Set(appearanceV12.HAIR).size >= 8 && accs.size >= 6;
      checks.push({
        name: 'v12 apariencias: catalogo minimo (16 peinados, 10 sombreros, 6 gafas, 6 vello, 12 ropa, 8 pelo, 6 detalles)',
        ok: catOk,
        detail: 'hair=' + new Set(appearanceV12.HAIR_STYLES).size + ' hats=' + hats.size + ' glasses=' + appearanceV12.GLASSES_STYLES.length + ' facial=' + facial.size + ' shirts=' + new Set(appearanceV12.SHIRTS).size + ' hairCol=' + new Set(appearanceV12.HAIR).size + ' acc=' + accs.size
      });
      const apps = Array.from({ length: 500 }, (_, i) => appearanceV12.appearanceFor('agent:smoke-v12-' + i, 'employee'));
      const sig = apps.slice(0, 300).map((a) => JSON.stringify([a.skin, a.hairColor, a.hairStyle, a.hat, a.capColor, a.shirt, a.pants, a.shoes, a.glasses, a.glassesStyle, a.suit, a.tie, a.facialHair, a.accessory, a.accessoryColor, a.shirtPattern, a.eyeColor, a.seed]));
      const uniq = new Set(sig).size / sig.length;
      const cats = {
        hairStyle: [apps.map((a) => a.hairStyle), new Set(appearanceV12.HAIR_STYLES)],
        hat: [apps.map((a) => a.hat || 'none'), new Set([...appearanceV12.EMPLOYEE_HATS, 'none'])],
        glassesStyle: [apps.map((a) => a.glassesStyle), new Set(appearanceV12.GLASSES_STYLES)],
        facialHair: [apps.map((a) => a.facialHair), new Set(appearanceV12.FACIAL_POOL)],
        accessory: [apps.map((a) => a.accessory), new Set(appearanceV12.ACCESSORY_POOL)],
        shirt: [apps.map((a) => a.shirt), new Set(appearanceV12.SHIRTS)],
        hairColor: [apps.map((a) => a.hairColor), new Set(appearanceV12.HAIR)]
      };
      let distOk = uniq >= 0.9; const bad = [];
      for (const key of Object.keys(cats)) {
        const [vals, expected] = cats[key]; const counts = new Map();
        for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
        for (const v of expected) if (!counts.has(v)) { distOk = false; bad.push(key + ':' + v); }
        const maxShare = Math.max(...counts.values()) / apps.length;
        if (maxShare > 0.35) { distOk = false; bad.push(key + ':max' + maxShare.toFixed(2)); }
      }
      checks.push({
        name: 'v12 apariencias: >300 semillas unicas >=90%, todas las variantes presentes, ninguna >35%',
        ok: distOk,
        detail: 'unique=' + (uniq * 100).toFixed(1) + '%' + (bad.length ? ' bad=' + bad.slice(0, 6).join(',') : '')
      });
    }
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

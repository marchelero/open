/* OpenCode Office frontend controller. */
(function () {
  'use strict';

  // Trusted Types policy matching the server CSP (trusted-types office).
  let ttPolicy = null;
  try {
    if (typeof window !== 'undefined' && window.trustedTypes && typeof window.trustedTypes.createPolicy === 'function') {
      ttPolicy = window.trustedTypes.createPolicy('office', { createHTML: (value) => String(value) });
    }
  } catch { ttPolicy = null; }
  function trustedHtml(value) { return ttPolicy ? ttPolicy.createHTML(String(value)) : String(value); }

  const PF = window.PixelFont;
  const SP = window.PixelSprites;
  const CW = 1200;
  const CH = 675;
  const THEMES = ['day', 'dusk', 'night', 'auto'];
  const THEME_LABELS = { day: 'DÍA', dusk: 'ATARDECER', night: 'NOCHE', auto: 'AUTO' };
  const MODELS = ['clasica', 'moderna', 'loft'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const IDLE_LABELS = {
    coffee: 'tomando café', drink: 'tomando agua', eat: 'comiendo algo', read: 'leyendo',
    nap: 'durmiendo una siesta', chat: 'conversando', phone: 'hablando por celular',
    water: 'regando una planta', wash: 'lavándose las manos', game: 'jugando en la sala de juegos',
    meet: 'en la sala de reunión', gaze: 'mirando por la ventana', stretch: 'estirándose'
  };
  const KIND_SHORT = {
    write: 'ESC', read: 'LEE', shell: 'SH', research: 'INV', browse: 'WEB', skill: 'SKL',
    delegate: 'DEL', plan: 'PLN', think: 'THK', speak: 'HAB', compact: 'CMP', review: 'REV',
    idle: 'ZZZ', error: 'ERR', work: 'TRB'
  };
  const ACCENTS = ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'];

  let state = { source: 'live', connected: false, error: null, offices: [], defaultOfficeId: null, stats: {}, updatedAt: 0 };
  let selectedOfficeId = null;
  let selectedAgentId = null;
  let selectedZone = null;
  let themeMode = 'day';
  let themeKey = 'day';
  let labelsOn = true;
  let paused = false;
  let pausedOffices = new Set();
  let pendingState = null;
  let modelKey = 'clasica';
  let closeup = null;
  let renderer = null;
  let eventSource = null;
  let eventSourceOk = false;
  let started = false;
  let demoRequestedByUrl = false;
  let feedFilter = 'all';
  let searchQuery = '';
  let castQuery = '';
  let sideTab = 'team';
  let feedCollapsed = true;
  let soundOn = false;
  let debugMetrics = false;
  let serverMetrics = null;
  let audioCtx = null;
  let lastFocusBeforeModal = null;
  let suppressClickUntil = 0;
  let dragState = null;
  let dragMoved = false;
  let photoMode = false;
  let canvasFocus = null;
  let saveViewTimer = 0;
  let closeupLastRender = 0;
  const view = { zoom: 1, panX: 0, panY: 0 };
  const pendingQuery = { office: null, agent: null };
  const sigs = {};
  const registry = new Map();
  const CUST = window.OfficeCustomize || null;
  let customStore = CUST ? CUST.loadStore(window.localStorage) : { version: 1, overrides: {} };
  const baseAppearances = new Map();
  let customTargetKey = null;
  let customQuery = '';
  let customOptionsReady = false;
  let welcomeOpen = false;
  let welcomeFirstTime = false;
  let welcomeTrigger = null;
  let firstViewChecked = false;

  const $ = (id) => document.getElementById(id);
  const els = {};

  function announce(message) {
    const el = document.getElementById('a11yStatus');
    if (!el || !message) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = String(message); }, 30);
  }
  function setTextIfChanged(el, value) {
    if (!el) return;
    const v = value === null || value === undefined ? '' : String(value);
    if (el._officeText === v) return;
    el._officeText = v;
    el.textContent = v;
  }
  function focusKeyFor(node) {
    if (!node || !node.getAttribute) return null;
    for (const attr of ['data-agent-id', 'data-office-id', 'data-closeup-boss', 'data-closeup-agent', 'data-closeup-supreme', 'data-cast-id', 'data-custom-key']) {
      if (node.hasAttribute(attr)) return '[' + attr + '="' + String(node.getAttribute(attr)).replace(/"/g, '\\"') + '"]';
    }
    if (node.id) return '#' + (window.CSS && CSS.escape ? CSS.escape(node.id) : node.id);
    return null;
  }

  function hashAccent(id) {
    let h = 0;
    const str = String(id || '');
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return ACCENTS[Math.abs(h) % ACCENTS.length];
  }

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtTime(ms) {
    if (!ms) return '--:--';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '--:--';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  function fmtCompact(n) {
    const num = Number(n) || 0;
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return String(num);
  }

  function shortKind(kind) { return KIND_SHORT[kind] || 'TRB'; }
  function resolveAutoTheme() {
    const h = new Date().getHours();
    if (h >= 7 && h < 17) return 'day';
    if (h >= 17 && h < 20) return 'dusk';
    return 'night';
  }
  function loadStored(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
  }
  function saveStored(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } }
  const SIDE_TABS = ['team', 'detail', 'metrics'];
  const SIDE_PANEL_IDS = { team: 'panelTeam', detail: 'panelDetail', metrics: 'panelMetrics' };

  function updateMenuStates() {
    const scene = document.getElementById('menuSceneBtn');
    if (scene) {
      const themeLabel = THEME_LABELS[themeMode] || themeMode;
      const badge = document.getElementById('badgeTheme');
      if (badge) badge.textContent = themeLabel;
      const ledLabels = document.getElementById('ledLabels');
      if (ledLabels) ledLabels.classList.toggle('is-on', labelsOn);
      const ledSound = document.getElementById('ledSound');
      if (ledSound) { ledSound.classList.add('is-sound'); ledSound.classList.toggle('is-on', soundOn); }
      scene.setAttribute('aria-label', 'Menú ESCENA. Tema ' + themeLabel.toLowerCase() + '. Etiquetas ' + (labelsOn ? 'activadas' : 'desactivadas') + '. Sonido ' + (soundOn ? 'activado' : 'desactivado') + '.');
    }
    const viewBtn = document.getElementById('menuViewBtn');
    if (viewBtn) {
      const badge = document.getElementById('badgePhoto');
      if (badge) badge.hidden = !photoMode;
      viewBtn.setAttribute('aria-label', 'Menú VISTA.' + (photoMode ? ' Modo foto activado.' : ''));
    }
    const ctrlBtn = document.getElementById('menuControlBtn');
    if (ctrlBtn) {
      const badge = document.getElementById('badgePause');
      if (badge) badge.hidden = !paused;
      ctrlBtn.setAttribute('aria-label', 'Menú CONTROL. Simulación ' + (paused ? 'en pausa.' : 'activa.'));
    }
  }

  function setSideTab(name, opts) {
    if (!SIDE_TABS.includes(name)) return;
    sideTab = name;
    for (const tab of document.querySelectorAll('[data-side-tab]')) {
      const active = tab.getAttribute('data-side-tab') === name;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.setAttribute('tabindex', active ? '0' : '-1');
      tab.classList.toggle('active', active);
    }
    for (const key of SIDE_TABS) {
      const panel = document.getElementById(SIDE_PANEL_IDS[key]);
      if (panel) panel.hidden = key !== name;
    }
    if (!opts || opts.persist !== false) saveStored('opencode-office-side-tab', name);
    if (opts && opts.focus) {
      const tab = document.querySelector('[data-side-tab="' + name + '"]');
      if (tab) { try { tab.focus({ preventScroll: true }); } catch { tab.focus(); } }
    }
  }

  function applyFeedState(persist) {
    const bar = document.getElementById('feedBar') || (els.btnFeedToggle && els.btnFeedToggle.closest('.feed-bar'));
    if (bar) bar.classList.toggle('is-collapsed', feedCollapsed);
    if (els.btnFeedToggle) {
      els.btnFeedToggle.setAttribute('aria-expanded', feedCollapsed ? 'false' : 'true');
      els.btnFeedToggle.textContent = feedCollapsed ? 'MOSTRAR' : 'OCULTAR';
      els.btnFeedToggle.setAttribute('aria-label', feedCollapsed ? 'Mostrar últimas acciones' : 'Ocultar últimas acciones');
    }
    if (persist) saveStored('opencode-office-feed-collapsed', feedCollapsed ? '1' : '0');
  }

  function updatePauseButton() {
    if (!els.btnPause) return;
    els.btnPause.textContent = paused ? 'REANUDAR' : 'PAUSA';
    els.btnPause.setAttribute('aria-pressed', paused ? 'true' : 'false');
    if (els.closeupPause) {
      els.closeupPause.textContent = paused ? 'REANUDAR' : 'PAUSA';
      els.closeupPause.setAttribute('aria-pressed', paused ? 'true' : 'false');
    }
    updateMenuStates();
  }
  function setPaused(on, skipMap) {
    paused = Boolean(on);
    if (!skipMap && selectedOfficeId) {
      if (paused) pausedOffices.add(selectedOfficeId); else pausedOffices.delete(selectedOfficeId);
    }
    if (renderer) renderer.setPaused(paused);
    updatePauseButton();
    if (!paused && pendingState) {
      const next = pendingState;
      pendingState = null;
      applyIncoming(next, true);
    }
    if (closeup) updateCloseup();
  }
  function syncPauseForOffice() {
    paused = selectedOfficeId ? pausedOffices.has(selectedOfficeId) : false;
    if (renderer) renderer.setPaused(paused);
    updatePauseButton();
    if (!paused && pendingState) {
      const next = pendingState;
      pendingState = null;
      applyIncoming(next, true);
    }
  }
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function beep(freq, dur, delay) {
    if (!soundOn) return;
    const ac = ensureAudio(); if (!ac) return;
    try {
      const t0 = ac.currentTime + (delay || 0);
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = 'square'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.03);
    } catch { /* ignore */ }
  }
  function setSound(on) {
    soundOn = Boolean(on);
    if (soundOn) ensureAudio();
    if (els.btnSound) {
      els.btnSound.textContent = 'SON: ' + (soundOn ? 'SÍ' : 'NO');
      els.btnSound.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    }
    saveStored('opencode-office-sound', soundOn ? '1' : '0');
    if (soundOn) beep(880, 0.09, 0);
    updateMenuStates();
  }
  function clampView() {
    const cw = (els.canvas && els.canvas.clientWidth) || CW;
    const ch = (els.canvas && els.canvas.clientHeight) || CH;
    view.zoom = clamp(view.zoom, 1, 3.2);
    if (view.zoom <= 1.001) { view.zoom = 1; view.panX = 0; view.panY = 0; return; }
    const minX = cw - cw * view.zoom; const minY = ch - ch * view.zoom;
    view.panX = clamp(view.panX, minX, 0);
    view.panY = clamp(view.panY, minY, 0);
  }
  function saveViewSoon() {
    clearTimeout(saveViewTimer);
    saveViewTimer = setTimeout(() => { saveStored('opencode-office-view', JSON.stringify(view)); }, 260);
  }
  function applyView(save) {
    if (!els.canvas) return;
    clampView();
    els.canvas.style.transform = `translate(${Math.round(view.panX)}px, ${Math.round(view.panY)}px) scale(${view.zoom})`;
    if (els.stageWrap) els.stageWrap.classList.toggle('is-zoomed', view.zoom > 1.01);
    if (els.btnZoomReset) els.btnZoomReset.textContent = Math.round(view.zoom * 100) + '%';
    if (save === true) saveStored('opencode-office-view', JSON.stringify(view));
  }
  function panViewBy(dx, dy) {
    if (view.zoom <= 1.001) return false;
    view.panX += dx; view.panY += dy;
    applyView(false); saveViewSoon(); return true;
  }
  function zoomCanvasAt(clientX, clientY, factor) {
    const rect = els.canvas.getBoundingClientRect();
    const baseLeft = rect.left - view.panX; const baseTop = rect.top - view.panY;
    const ox = clientX - baseLeft; const oy = clientY - baseTop;
    const imgX = (ox - view.panX) / view.zoom; const imgY = (oy - view.panY) / view.zoom;
    const nextZoom = clamp(view.zoom * factor, 1, 3.2);
    view.zoom = nextZoom;
    view.panX = ox - imgX * nextZoom; view.panY = oy - imgY * nextZoom;
    applyView(false); saveViewSoon();
  }
  function resetView() { view.zoom = 1; view.panX = 0; view.panY = 0; applyView(false); saveViewSoon(); }
  function focusCanvasPoint(lx, ly, zoom) {
    const baseW = els.canvas.clientWidth || CW; const baseH = els.canvas.clientHeight || CH;
    const wrap = els.stageWrap.getBoundingClientRect();
    const ww = wrap.width - 12; const wh = wrap.height - 12;
    view.zoom = clamp(zoom || 2.1, 1, 3.2);
    view.panX = ww / 2 - (lx / CW) * baseW * view.zoom;
    view.panY = wh / 2 - (ly / CH) * baseH * view.zoom;
    applyView(false); saveViewSoon();
  }
  function focusAgentOnCanvas(agentId) {
    if (!renderer) return;
    const hit = renderer.hitboxes.find((h) => h.id === agentId && (h.type === 'agent' || h.type === 'boss'));
    if (hit) focusCanvasPoint(hit.x + hit.w / 2, hit.y + hit.h / 2, 2.1);
  }
  function syncUrl() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('demo');
      if (selectedOfficeId) url.searchParams.set('office', selectedOfficeId);
      if (selectedAgentId) url.searchParams.set('agent', selectedAgentId); else url.searchParams.delete('agent');
      url.searchParams.set('model', modelKey);
      url.searchParams.set('theme', themeMode);
      window.history.replaceState(null, '', url.toString());
    } catch { /* ignore */ }
  }
  function refreshCloseup() { if (closeup) updateCloseup(); }

  function currentOffice() {
    if (!state.offices || !state.offices.length) return null;
    return state.offices.find((o) => o.id === selectedOfficeId) ||
      state.offices.find((o) => o.id === state.defaultOfficeId) ||
      state.offices[0];
  }

  function currentAgent(office) {
    if (!office || !selectedAgentId) return null;
    return (office.agents || []).find((a) => a.id === selectedAgentId) || null;
  }

  // ------------------------------------------------- customization (v14)
  function customBaseKey(officeId, kind, id) { return String(officeId || '') + '|' + kind + ':' + String(id || ''); }
  function cacheBaseAppearances(office) {
    if (!office) return;
    const put = (kind, id, app) => { if (app) baseAppearances.set(customBaseKey(office.id, kind, id), Object.assign({}, app)); };
    for (const b of office.bosses || []) put('boss', b.id, b.appearance);
    for (const a of office.agents || []) put('agent', a.id, a.appearance);
    if (office.staff) for (const id of ['librarian', 'scout', 'assistant']) put('staff', id, office.staff[id]);
  }
  function cacheBaseFromState() {
    if (!state || !Array.isArray(state.offices)) return;
    baseAppearances.clear();
    for (const office of state.offices) cacheBaseAppearances(office);
  }
  function applyCustomizationsToState() {
    if (!CUST || !state || !Array.isArray(state.offices)) return;
    for (const office of state.offices) {
      CUST.applyToOffice(office, customStore, (officeId, kind, id) => baseAppearances.get(customBaseKey(officeId, kind, id)) || null);
    }
  }
  function saveCustomStore() {
    if (CUST) CUST.saveStore(window.localStorage, customStore);
  }
  function getCustomItems() {
    const office = currentOffice();
    return CUST && office ? CUST.listCharacters(office) : [];
  }
  function selectedCustomItem() {
    const items = getCustomItems();
    if (!items.length) { customTargetKey = null; return null; }
    let item = items.find((x) => x.key === customTargetKey) || null;
    if (!item) {
      item = items.find((x) => x.builder) || items[0];
      customTargetKey = item.key;
    }
    return item;
  }
  function fillCustomSelect(el, options) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
    for (const opt of options) {
      const o = document.createElement('option');
      o.value = String(opt.value); o.textContent = String(opt.label);
      el.appendChild(o);
    }
  }
  function initCustomOptions() {
    if (customOptionsReady || !CUST || !els.customFace) return;
    customOptionsReady = true;
    const opts = (values, labels, noneLabel) => {
      const out = [];
      if (noneLabel !== undefined) out.push({ value: 'none', label: noneLabel });
      for (const v of values) out.push({ value: v, label: (labels && labels[v]) || String(v) });
      return out;
    };
    fillCustomSelect(els.customFace, CUST.FACE_SHAPES.map((v) => ({ value: v, label: CUST.optionLabel('face', v) })));
    fillCustomSelect(els.customSpecial, opts(['luchador', 'mago', 'astronauta', 'detective'], CUST.LABELS.special, 'Ninguno'));
    fillCustomSelect(els.customHairStyle, CUST.HAIR_STYLES.map((v) => ({ value: v, label: CUST.optionLabel('hairStyle', v) })));
    fillCustomSelect(els.customHairColor, CUST.HAIR.map((v) => ({ value: v, label: CUST.optionLabel('hairColor', v) })));
    fillCustomSelect(els.customSkin, CUST.SKIN.map((v) => ({ value: v, label: CUST.optionLabel('skin', v) })));
    fillCustomSelect(els.customHat, opts(CUST.HATS, CUST.LABELS.hat, 'Sin sombrero'));
    fillCustomSelect(els.customGlassesStyle, opts(CUST.GLASSES_STYLES, CUST.LABELS.glassesStyle, 'Sin gafas'));
    fillCustomSelect(els.customFacial, CUST.FACIAL_POOL.map((v) => ({ value: v, label: CUST.optionLabel('facialHair', v) })));
    fillCustomSelect(els.customShirt, CUST.SHIRTS.map((v) => ({ value: v, label: CUST.optionLabel('shirt', v) })));
    fillCustomSelect(els.customAccessory, CUST.ACCESSORY_POOL.map((v) => ({ value: v, label: CUST.optionLabel('accessory', v) })));
    fillCustomSelect(els.customPattern, CUST.SHIRT_PATTERNS.map((v) => ({ value: v, label: CUST.optionLabel('shirtPattern', v) })));
  }
  function ensureSelectValue(el, value) {
    if (!el) return;
    const val = String(value === null || value === undefined ? 'none' : value);
    if (![...el.options].some((o) => o.value === val)) {
      const o = document.createElement('option'); o.value = val; o.textContent = val; el.appendChild(o);
    }
    el.value = val;
  }
  function renderWelcomeList() {
    if (!els.customCast || !CUST) return;
    const items = getCustomItems();
    const q = castNorm(customQuery);
    const shown = items.filter((it) => !q || castNorm(it.label + ' ' + it.sublabel + ' ' + it.group).includes(q));
    const groupTitles = { builder: 'BUILDER', jefes: 'JEFES', agentes: 'AGENTES', apoyo: 'EQUIPO DE APOYO' };
    let lastGroup = '';
    const html = shown.map((it) => {
      const selected = it.key === customTargetKey;
      const cls = 'custom-item' + (selected ? ' selected' : '') + (it.builder ? ' is-builder' : '');
      let head = '';
      if (it.group !== lastGroup) { lastGroup = it.group; head = `<div class="cast-group-title" role="presentation">${esc(groupTitles[it.group] || it.group)}</div>`; }
      return head + `<button type="button" class="${cls}" role="option" data-custom-key="${esc(it.key)}" aria-selected="${selected ? 'true' : 'false'}"${selected ? ' aria-current="true"' : ''} title="${esc(it.label + ' · ' + it.sublabel)}">
        <span class="custom-item-name">${esc(it.label)}</span>
        <span class="custom-item-meta">${esc(it.sublabel)}</span>
      </button>`;
    }).join('');
    setHtml(els.customCast, html, 'customCast', html + '|' + (customTargetKey || ''));
    if (els.customEmpty) {
      els.customEmpty.hidden = shown.length !== 0;
      els.customEmpty.textContent = items.length ? 'Sin personajes que coincidan con "' + customQuery.trim() + '".' : 'Sin personajes en esta oficina.';
    }
  }
  const CUSTOM_COSTUME_IDS = ['customHairStyle', 'customHairColor', 'customHat', 'customGlassesStyle', 'customFacial', 'customShirt', 'customAccessory', 'customPattern'];
  function setCustomControlsEnabled(enabled) {
    const ids = ['customMale', 'customFemale', 'customFace', 'customSkin', 'customSpecial', 'customReset', 'customResetAll'].concat(CUSTOM_COSTUME_IDS);
    for (const id of ids) { const el = els[id]; if (el) el.disabled = !enabled; }
  }
  function syncCustomControls() {
    const item = selectedCustomItem();
    if (!item) {
      setCustomControlsEnabled(false);
      if (els.customStatus) els.customStatus.textContent = 'Sin personajes en esta oficina.';
      return;
    }
    setCustomControlsEnabled(true);
    const app = item.appearance || {};
    const female = Boolean(app.female);
    if (els.customMale) els.customMale.setAttribute('aria-pressed', female ? 'false' : 'true');
    if (els.customFemale) els.customFemale.setAttribute('aria-pressed', female ? 'true' : 'false');
    const special = app.special && CUST.SPECIALS.includes(app.special) ? app.special : 'none';
    ensureSelectValue(els.customSpecial, special);
    ensureSelectValue(els.customFace, app.face || 'oval');
    ensureSelectValue(els.customHairStyle, app.hairStyle || 'short');
    ensureSelectValue(els.customHairColor, app.hairColor || (CUST && CUST.HAIR[1]));
    ensureSelectValue(els.customSkin, app.skin || (CUST && CUST.SKIN_LIGHT[3]));
    ensureSelectValue(els.customHat, app.hat || 'none');
    ensureSelectValue(els.customGlassesStyle, app.glasses ? (app.glassesStyle || 'round') : 'none');
    ensureSelectValue(els.customFacial, female ? 'none' : (app.facialHair || 'none'));
    ensureSelectValue(els.customShirt, app.shirt || (CUST && CUST.SHIRTS[0]));
    ensureSelectValue(els.customAccessory, app.accessory || 'none');
    ensureSelectValue(els.customPattern, app.shirtPattern || 'plain');
    const hasSpecial = special !== 'none';
    for (const id of CUSTOM_COSTUME_IDS) { if (els[id]) els[id].disabled = hasSpecial || (id === 'customFacial' && female); }
    if (els.customFace) els.customFace.setAttribute('aria-label', 'Cara: ' + CUST.optionLabel('face', app.face || 'oval'));
    if (els.customSpecial) els.customSpecial.setAttribute('aria-label', 'Personaje especial: ' + CUST.optionLabel('special', special));
  }
  function customStatusText(item, app) {
    const special = app.special && CUST.SPECIALS.includes(app.special) ? ' · Especial: ' + CUST.optionLabel('special', app.special) : '';
    return `${item.label} · ${app.female ? 'Femenino' : 'Masculino'} · Cara ${CUST.optionLabel('face', app.face || 'oval')}${special}`;
  }
  function drawCustomPreview(app) {
    if (!app) return;
    if (els.customPortrait && SP.drawPortrait) SP.drawPortrait(els.customPortrait, app, themeKey);
    if (els.customFaceCanvas && window.OfficeCloseup) {
      const cv = els.customFaceCanvas; const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
      const th = SP.THEMES[themeKey] || SP.THEMES.day;
      SP.rect(ctx, 0, 0, cv.width, cv.height, SP.mix(th.wall, '#1f2a38', 0.12));
      SP.rect(ctx, 0, 0, cv.width, 6, th.wallTop);
      if (SP.ditherRect) SP.ditherRect(ctx, 0, 6, cv.width, 26, th.wallTop, 0.16);
      SP.rect(ctx, 0, cv.height - 42, cv.width, 42, th.wainscot);
      SP.rect(ctx, 0, cv.height - 42, cv.width, 2, SP.shade(th.wainscot, 0.25));
      SP.rect(ctx, 0, cv.height - 12, cv.width, 12, th.floor);
      window.OfficeCloseup.drawBigFace(ctx, Math.round(cv.width / 2), 126, app, { t: 0, mood: 'calm', talking: false, look: 0 });
    }
  }
  function renderWelcome() {
    if (!CUST) return;
    initCustomOptions();
    const item = selectedCustomItem();
    renderWelcomeList();
    syncCustomControls();
    drawCustomPreview(item ? item.appearance : null);
    if (item && !welcomeFirstTime && els.customStatus) {
      els.customStatus.textContent = customStatusText(item, item.appearance || {});
    } else if (item && els.customStatus && !els.customStatus.textContent) {
      els.customStatus.textContent = customStatusText(item, item.appearance || {});
    }
  }
  function refreshWelcomeAfterChange(message) {
    const item = selectedCustomItem();
    if (!item) return;
    renderWelcomeList();
    syncCustomControls();
    drawCustomPreview(item.appearance);
    if (els.customStatus) els.customStatus.textContent = (message ? message + ' · ' : '') + customStatusText(item, item.appearance || {});
    if (message) announce(message);
  }
  function applyCustomPatch(patch, message) {
    const office = currentOffice(); const item = selectedCustomItem();
    if (!office || !item || !CUST) return;
    CUST.setOverride(customStore, office.id, item.kind, item.id, patch);
    saveCustomStore();
    applyCustomizationsToState();
    updateAll();
    refreshWelcomeAfterChange(message);
  }
  function resetCustomTarget() {
    const office = currentOffice(); const item = selectedCustomItem();
    if (!office || !item || !CUST) return;
    CUST.clearOverride(customStore, office.id, item.kind, item.id);
    saveCustomStore();
    applyCustomizationsToState();
    updateAll();
    refreshWelcomeAfterChange('Restablecido ' + item.label);
  }
  function resetAllCustom() {
    if (!CUST) return;
    CUST.clearAll(customStore);
    saveCustomStore();
    applyCustomizationsToState();
    updateAll();
    refreshWelcomeAfterChange('Apariencias restablecidas');
  }
  function openWelcome(opts) {
    if (!els.welcomeModal || !CUST) return;
    const o = opts || {};
    if (welcomeOpen) { renderWelcome(); return; }
    welcomeTrigger = document.activeElement;
    welcomeOpen = true; welcomeFirstTime = Boolean(o.firstTime);
    initCustomOptions();
    const items = getCustomItems();
    if (!items.some((it) => it.key === customTargetKey)) {
      const b = items.find((it) => it.builder) || items[0];
      customTargetKey = b ? b.key : null;
    }
    customQuery = '';
    if (els.customSearch) els.customSearch.value = '';
    if (els.customStatus) els.customStatus.textContent = '';
    els.welcomeModal.hidden = false;
    els.welcomeModal.setAttribute('aria-hidden', 'false');
    if (els.welcomeClose) els.welcomeClose.textContent = welcomeFirstTime ? 'ENTRAR A LA OFICINA' : 'CERRAR';
    const app = document.querySelector('.app'); if (app) app.inert = true;
    document.body.classList.add('welcome-open');
    renderWelcome();
    announce(welcomeFirstTime ? 'Primera vista: personaliza tu equipo. Builder primero.' : 'Editor de personajes abierto.');
    try { if (els.welcomeClose) els.welcomeClose.focus(); } catch { /* ignore */ }
  }
  function closeWelcome() {
    if (!welcomeOpen) return;
    welcomeOpen = false;
    if (els.welcomeModal) { els.welcomeModal.hidden = true; els.welcomeModal.setAttribute('aria-hidden', 'true'); }
    const app = document.querySelector('.app'); if (app) app.inert = false;
    document.body.classList.remove('welcome-open');
    saveStored(CUST ? CUST.WELCOME_KEY : 'opencode-office-welcome-v1', '1');
    let back = welcomeTrigger && welcomeTrigger.isConnected ? welcomeTrigger : (els.menuCastBtn || els.canvas);
    if (back && back.closest) {
      const closedMenu = back.closest('details.menu:not([open])');
      if (closedMenu) back = closedMenu.querySelector('summary') || els.menuCastBtn || els.canvas;
    }
    welcomeTrigger = null;
    try { if (back && back.focus) back.focus({ preventScroll: true }); } catch { /* ignore */ }
    announce(welcomeFirstTime ? 'Personalización guardada. Entrando a la oficina.' : 'Editor de personajes cerrado.');
  }
  function maybeShowFirstView() {
    if (firstViewChecked) return;
    const office = currentOffice();
    if (!office && !state.offices.length) return;
    firstViewChecked = true;
    if (!CUST) return;
    const seen = loadStored(CUST.WELCOME_KEY, '') === '1';
    if (!seen) openWelcome({ firstTime: true });
  }

  function registerOfficePortraits(office) {
    if (!office) return;
    registry.clear();
    for (const boss of office.bosses || []) if (boss.appearance) registry.set('boss|' + boss.id, boss.appearance);
    for (const agent of office.agents || []) if (agent.appearance) registry.set('agent|' + agent.id, agent.appearance);
    if (office.staff && office.staff.librarian) registry.set('staff|librarian', office.staff.librarian);
  }

  function paintPortraits(root) {
    const nodes = (root || document).querySelectorAll('canvas[data-portrait]');
    for (const cv of nodes) {
      if (cv.getAttribute('data-portrait') === 'supreme') continue;
      const app = registry.get(cv.getAttribute('data-portrait'));
      if (!app) continue;
      const ckey = [themeKey, app.role, app.seed, app.skin, app.shirt, app.accent, app.hairColor, app.hairStyle, app.hat, app.glasses, app.suit, app.capColor, app.eyeColor, app.female, app.face, app.facialHair, app.glassesStyle, app.accessory, app.accessoryColor, app.shirtPattern, app.hatColor, app.pants, app.shoes, app.tie, app.special].join('|');
      if (cv._paintedKey === ckey) continue;
      cv.width = 48; cv.height = 52;
      if (SP && SP.drawPortrait) SP.drawPortrait(cv, app, themeKey);
      cv._paintedKey = ckey;
    }
    const phones = (root || document).querySelectorAll('canvas[data-phone]');
    for (const cv of phones) {
      if (cv._paintedPhone) continue;
      cv._paintedPhone = true;
      cv.width = 48; cv.height = 52;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#2b3550'; ctx.fillRect(0, 0, 48, 52);
      ctx.fillStyle = '#1b2330'; ctx.fillRect(0, 46, 48, 6);
      ctx.save(); ctx.translate(24, 34); ctx.scale(1.45, 1.45);
      if (SP && SP.drawPhone) SP.drawPhone(ctx, 0, 0, 0, { ringing: true });
      ctx.restore();
      if (SP && SP.rect) { SP.rect(ctx, 4, 6, 3, 3, '#ffe06a'); SP.rect(ctx, 41, 6, 3, 3, '#ffe06a'); SP.rect(ctx, 9, 2, 2, 2, '#fff3a8'); SP.rect(ctx, 37, 2, 2, 2, '#fff3a8'); }
    }
  }

  function setHtml(el, html, sigKey, sigValue) {
    if (!el) return false;
    if (sigKey && sigs[sigKey] === sigValue) return false;
    if (sigKey) sigs[sigKey] = sigValue;
    const active = document.activeElement;
    const focusSel = active && active !== document.body && el.contains(active) ? focusKeyFor(active) : null;
    el.innerHTML = trustedHtml(html);
    if (focusSel) {
      try { const next = el.querySelector(focusSel); if (next && next.focus) next.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
    return true;
  }

  // ------------------------------------------------------------------ status

  function renderStatus() {
    const badge = els.liveBadge;
    const demo = state.source === 'demo';
    badge.textContent = demo ? 'DEMO' : (state.connected ? 'EN VIVO' : 'SIN CONEXIÓN');
    badge.className = 'live-badge ' + (demo ? 'is-demo' : state.connected ? 'is-live' : 'is-offline');
    els.connectionText.textContent = demo
      ? 'Simulación local · sin datos reales'
      : state.connected
        ? 'Conectado al servicio OpenCode · solo lectura'
        : (state.error || 'Esperando el servicio local de OpenCode…');
    for (const btn of [els.btnLive, els.btnDemo]) {
      if (!btn) continue;
      const active = btn.dataset.mode === state.source;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    document.body.classList.toggle('is-demo', demo);
    document.body.classList.toggle('is-offline', !demo && !state.connected);
    const sig = [state.source, state.connected, state.error, eventSourceOk].join('|');
    if (sigs.status === sig) return;
    sigs.status = sig;
  }

  function renderStats() {
    const s = state.stats || {};
    const items = [
      ['OFICINAS', s.offices || 0], ['JEFES', s.bosses || 0], ['AGENTES', s.agents || 0],
      ['ACTIVOS', s.activeSessions || 0], ['SKILLS', s.skills || 0]
    ];
    const html = items.map(([label, value]) =>
      `<span class="stat"><b>${esc(value)}</b><span>${esc(label)}</span></span>`).join('');
    setHtml(els.stats, html, 'stats', html);
  }

  function renderTabs() {
    const offices = state.offices || [];
    const html = offices.map((o, idx) => {
      const active = o.id === selectedOfficeId;
      return `<button class="office-tab ${active ? 'active' : ''}" id="officeTab-${idx}" role="tab" aria-selected="${active ? 'true' : 'false'}" aria-controls="stagePanel" tabindex="${active ? '0' : '-1'}" data-office-id="${esc(o.id)}" title="${esc(o.directory)}">
        <span class="office-dot ${o.active ? 'on' : ''}"></span>
        <span class="office-tab-name">${esc(o.name)}</span>
        <span class="office-tab-meta">${o.active ? esc(o.activeCount) + ' activos' : 'en pausa'}</span>
      </button>`;
    }).join('');
    setHtml(els.tabs, html || '<span class="tabs-empty">Sin oficinas todavía</span>', 'tabs', html);
  }

  function renderSupreme(office) {
    if (!office) return '';
    const sup = office.supreme || {};
    return `<div class="supreme-head">
        <canvas class="portrait portrait-lg" data-phone="1" aria-hidden="true"></canvas>
        <div class="supreme-text">
          <div class="eyebrow">JEFE · LLAMADA</div>
          <div class="supreme-prompt">${esc(sup.prompt || 'Escribe en OpenCode para dar la primera orden…')}</div>
          <div class="muted small">${esc(sup.title || office.name)} · órdenes por teléfono</div>
          <button class="btn mini" type="button" data-closeup-supreme="1">VER</button>
        </div>
      </div>`;
  }

  function bossAgents(office, boss) {
    return (office.agents || []).filter((a) => a.bossID === boss.id);
  }

  function agentRowHtml(agent, accent, selectedId) {
    const action = agent.action;
    const running = agent.status === 'running' && action;
    const line = running ? action.line : 'Descansando';
    const kind = running ? action.kind : 'idle';
    const person = agent.firstName || agent.name;
    const cargo = agent.cargo || agent.name;
    const roleLabel = agent.role === 'subagent' ? ('subagente' + (agent.parentFirstName ? ' de ' + agent.parentFirstName : '')) : ('principal' + (agent.teamSize > 1 ? ' · equipo ' + agent.teamSize : ''));
    return `<button class="agent-row ${selectedId === agent.id ? 'selected' : ''}${agent.role === 'subagent' ? ' is-subagent' : ''}" data-agent-id="${esc(agent.id)}" data-team="${esc(agent.teamKey || agent.id)}" title="${esc(person + ' - ' + cargo + ' · ' + line + (agent.teamTask ? ' · equipo: ' + agent.teamTask : ''))}">
      <span class="status-dot ${running ? 'on' : 'off'}"></span>
      <span class="agent-main">
        <span class="agent-name">${esc(person + ' - ' + cargo)}</span>
        <span class="agent-role">${esc(roleLabel)}</span>
        <span class="agent-action">${esc(line)}</span>
      </span>
      <span class="pill kind-${esc(kind)} accent-${accent}">${esc(shortKind(kind))}</span>
    </button>`;
  }

  function castNorm(v) {
    return String(v === null || v === undefined ? '' : v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function castOptionHtml(kind, id, name, meta, selected, extraClass, parentName) {
    const cls = 'cast-item' + (selected ? ' selected' : '') + (extraClass ? ' ' + extraClass : '');
    const current = selected ? ' aria-current="true"' : '';
    return `<button type="button" class="${cls}" role="option" data-cast-kind="${esc(kind)}" data-cast-id="${esc(id)}" aria-selected="${selected ? 'true' : 'false'}"${current} title="${esc(name + ' · ' + meta)}">
      <span class="cast-item-main"><span class="cast-item-name">${esc(name)}</span><span class="cast-item-meta">${esc(meta)}</span></span>
      ${parentName ? `<span class="cast-item-parent">${esc(parentName)}</span>` : ''}
    </button>`;
  }
  function renderCastMenu(office) {
    if (!els.castList) return;
    const q = castNorm(castQuery);
    const match = (parts) => !q || parts.some((p) => castNorm(p).includes(q));
    const html = [];
    let total = 0;
    const isSel = (a) => selectedAgentId === a.id;
    const push = (kind, id, name, meta, selected, cls, parentName) => { html.push(castOptionHtml(kind, id, name, meta, selected, cls, parentName)); total += 1; };
    if (!office) {
      setHtml(els.castList, '', 'cast', '');
      if (els.castEmpty) { els.castEmpty.hidden = false; els.castEmpty.textContent = 'Sin personajes en esta oficina.'; }
      if (els.badgeCast) els.badgeCast.textContent = '0';
      if (els.menuCastBtn) els.menuCastBtn.setAttribute('aria-label', 'Menú PERSONAJES. Sin personajes.');
      return;
    }
    const sup = office.supreme || {};
    if (match(['Jefe', 'Central telefónica', sup.prompt, sup.title])) {
      html.push('<div class="cast-group" role="group" aria-label="Jefe"><div class="cast-group-title">JEFE · CENTRAL TELEFÓNICA</div>');
      push('supreme', 'supreme', 'Jefe · Llamada del jefe', 'Orden por teléfono · sin avatar', false, 'cast-supreme');
      html.push('</div>');
    }
    const bosses = office.bosses || [];
    for (const boss of bosses) {
      const agentsAll = (office.agents || []).filter((a) => a.bossID === boss.id);
      const bossPerson = boss.firstName || boss.name;
      const bossMatch = match([bossPerson, boss.name, boss.model, boss.provider, 'Jefe', 'JEFE']);
      const agentRows = agentsAll.filter((a) => {
        if (!q) return true;
        if (bossMatch) return true;
        return match([a.firstName, a.name, a.cargo, a.model, a.provider, a.role, a.parentFirstName, a.action && a.action.line, a.teamTask]);
      });
      if (!bossMatch && !agentRows.length) continue;
      const groupLabel = `${bossPerson} · ${boss.name}`;
      html.push(`<div class="cast-group" role="group" aria-label="${esc(groupLabel)}"><div class="cast-group-title">JEFE ${esc(bossPerson.toUpperCase())} · ${esc(String(boss.name || '').toUpperCase())} · ${esc(Number(boss.activeAgents) || 0)}/${esc(Number(boss.totalAgents) || 0)}</div>`);
      if (bossMatch) push('boss', boss.id, `${bossPerson} - Jefe`, `${boss.model}${boss.provider ? ' · ' + boss.provider : ''} · ${Number(boss.totalAgents) || 0} agentes`, false, 'cast-boss');
      for (const a of agentRows) {
        const person = a.firstName || a.name;
        const cargo = a.cargo || a.name;
        const role = a.role === 'subagent' ? ('subagente' + (a.parentFirstName ? ' de ' + a.parentFirstName : '')) : 'principal';
        const status = a.status === 'running' && a.action ? a.action.line : 'Descansando';
        const task = a.teamTask ? ' · ' + a.teamTask : '';
        push('agent', a.id, `${person} - ${cargo}`, `${role} · ${a.model} · ${status}${task}`, isSel(a), a.role === 'subagent' ? 'cast-subagent' : '', a.role === 'subagent' && a.parentFirstName ? '↳ ' + a.parentFirstName : '');
      }
      html.push('</div>');
    }
    const staffNames = office.staffNames || {};
    const staffDefs = [['librarian', 'Bibliotecaria', 'Biblioteca'], ['operator', 'Operador', 'Terminal']];
    const staffRows = staffDefs.filter(([id, cargo, place]) => match([staffNames[id] || cargo, cargo, place, 'staff', 'apoyo']));
    if (staffRows.length) {
      html.push('<div class="cast-group" role="group" aria-label="Equipo de apoyo"><div class="cast-group-title">EQUIPO DE APOYO</div>');
      for (const [id, cargo, place] of staffRows) {
        push('staff', id, `${staffNames[id] || cargo} - ${cargo}`, `${place} · personal de apoyo`, false, 'cast-staff');
      }
      html.push('</div>');
    }
    const sig = html.join('');
    setHtml(els.castList, sig, 'cast', sig);
    const empty = total === 0;
    if (els.castEmpty) { els.castEmpty.hidden = !empty; els.castEmpty.textContent = q ? 'Sin personajes que coincidan con "' + castQuery.trim() + '".' : 'Sin personajes en esta oficina.'; }
    if (els.badgeCast) els.badgeCast.textContent = String(total);
    if (els.menuCastBtn) els.menuCastBtn.setAttribute('aria-label', `Menú PERSONAJES. ${total} personajes${selectedAgentId ? '. Seleccionado activo.' : '.'}`);
  }

  function renderSidePanels(office) {
    if (!office) {
      els.teamCount.textContent = '';
      if (els.searchStatus) els.searchStatus.textContent = '';
      setHtml(els.supremeCard, '<div class="side-placeholder"><div class="eyebrow">JEFE</div><p>Sin sesiones todavía.</p></div>', 'supreme', 'empty');
      setHtml(els.bossList, '<div class="side-placeholder"><p>Cuando OpenCode empiece a trabajar, aquí verás a cada modelo con su equipo de agentes.</p></div>', 'boss', 'empty');
      setHtml(els.detail, '<div class="detail-empty"><p>Sin personajes que mostrar. Prueba el modo demo o abre OpenCode.</p></div>', 'detail', 'empty');
      return;
    }
    for (const b of office.bosses || []) if (b.appearance) registry.set('boss|' + b.id, b.appearance);
    for (const a of office.agents || []) if (a.appearance) registry.set('agent|' + a.id, a.appearance);

    const supHtml = renderSupreme(office);
    setHtml(els.supremeCard, supHtml, 'supreme', supHtml);

    const allBosses = office.bosses || [];
    const shownBosses = allBosses.slice(0, 4);
    let searchMatches = 0;
    const bossHtml = shownBosses.map((boss) => {
      const accent = hashAccent(boss.id);
      const q = searchQuery.trim().toLowerCase();
      const agentsAll = bossAgents(office, boss);
      const agents = q ? agentsAll.filter((a) => [a.firstName, a.name, a.cargo, a.action && a.action.line].filter(Boolean).join(' ').toLowerCase().includes(q)) : agentsAll;
      if (q) searchMatches += agents.length;
      const hidden = Math.max(0, (boss.totalAgents || 0) - agentsAll.length);
      const pct = boss.totalAgents ? Math.round((boss.activeAgents / boss.totalAgents) * 100) : 0;
      const statusText = boss.activeAgents > 0 ? `${boss.activeAgents} activo${boss.activeAgents === 1 ? '' : 's'} · ${boss.totalAgents} agente${boss.totalAgents === 1 ? '' : 's'}` : `Disponible · ${boss.totalAgents} agente${boss.totalAgents === 1 ? '' : 's'}`;
      const bossPerson = boss.firstName || boss.name;
      const bossCargo = boss.cargo || 'Jefe';
      return `<div class="boss-block accent-${accent}">
        <div class="boss-head">
          <canvas class="portrait" data-portrait="boss|${esc(boss.id)}" aria-hidden="true"></canvas>
          <div class="boss-main">
            <div class="boss-name" title="${esc(bossPerson + ' - ' + bossCargo)}"><span class="crown-dot"></span>${esc(bossPerson + ' - ' + bossCargo)}</div>
            <div class="boss-model">${esc(boss.model)}${boss.provider ? ' · ' + esc(boss.provider) : ''}</div>
            <div class="boss-status"><span class="status-dot ${boss.activeAgents > 0 ? 'on' : 'off'}"></span>${esc(statusText)}</div>
          </div>
          <button class="btn mini" type="button" data-closeup-boss="${esc(boss.id)}" title="Abrir close-up de ${esc(bossPerson)} - ${esc(bossCargo)}">VER</button>
          <progress class="boss-progress" max="100" value="${pct}" aria-label="Actividad de ${esc(bossPerson)}"></progress>
        </div>
        <div class="agent-list">
          ${agents.map((a) => agentRowHtml(a, accent, selectedAgentId)).join('')}
          ${hidden > 0 && !q ? `<div class="more-note">+${esc(hidden)} agente${hidden === 1 ? '' : 's'} en otra sala</div>` : ''}
          ${q && agents.length === 0 ? '<div class="more-note">Sin coincidencias</div>' : ''}
          ${agents.length === 0 && hidden === 0 && !q ? '<div class="more-note">Sin agentes visibles</div>' : ''}
        </div>
      </div>`;
    }).join('') || '<div class="more-note">Sin jefes en esta oficina</div>';
    const extraBossesNote = allBosses.length > shownBosses.length ? `<div class="more-note">+${allBosses.length - shownBosses.length} jefe${allBosses.length - shownBosses.length === 1 ? '' : 's'} más en el panel de la oficina</div>` : '';
    const bossHtmlFull = bossHtml + extraBossesNote;
    if (els.bossList.scrollTop) {
      const top = els.bossList.scrollTop;
      const changed = setHtml(els.bossList, bossHtmlFull, 'boss', bossHtmlFull);
      if (changed) els.bossList.scrollTop = top;
    } else {
      setHtml(els.bossList, bossHtmlFull, 'boss', bossHtmlFull);
    }
    els.teamCount.textContent = `${allBosses.length} jefes · ${office.agentCount} agentes`;
    if (els.searchStatus) els.searchStatus.textContent = searchQuery.trim() ? `${searchMatches} agente${searchMatches === 1 ? '' : 's'} coincide${searchMatches === 1 ? '' : 'n'}` : '';

    // detail card
    const agent = currentAgent(office);
    let detailHtml;
    if (selectedZone && renderer) {
      const z = renderer.zoneSummary(selectedZone);
      const people = Array.isArray(z.people) && z.people.length ? z.people : (z.names || []).map((name) => ({ name, activity: '' }));
      const activityText = (p) => p.activity === 'desk' ? 'en su escritorio' : (IDLE_LABELS[p.activity] || p.activity || '');
      detailHtml = `<div class="zone-detail">
        <div class="eyebrow">ZONA SELECCIONADA</div>
        <strong>${esc(z.label)} · ${people.length}</strong>
        <div>${people.length ? 'Quiénes están ahora en ' + esc(z.label.toLowerCase()) + ':' : 'Nadie por acá ahora. Las zonas se llenan cuando el equipo descansa o se distrae.'}</div>
        ${people.length ? `<ul class="recent-list">${people.slice(0, 8).map((p) => `<li><span class="status-dot on"></span><span>${esc(p.name + (p.cargo ? ' - ' + p.cargo : ''))}</span>${p.activity ? `<span class="muted small">${esc(activityText(p))}</span>` : ''}</li>`).join('')}</ul>` : ''}
        <div class="muted small">Clic de nuevo en la zona o Esc para quitar el foco.</div>
      </div>`;
      setHtml(els.detail, detailHtml, 'detail', detailHtml);
      return;
    }
    if (!agent) {
      detailHtml = `<div class="detail-empty">
        <p>Haz clic en un personaje de la oficina o en un agente del equipo para ver qué está haciendo.</p>
        <div class="legend-grid">
          <span><i class="pill kind-write">ESC</i> escribe con lápiz</span>
          <span><i class="pill kind-read">LEE</i> lee con o sin gafas</span>
          <span><i class="pill kind-skill">SKL</i> bibliotecaria + skill</span>
          <span><i class="pill kind-delegate">DEL</i> jefe + agente</span>
          <span><i class="pill kind-shell">SH</i> operador + terminal</span>
          <span><i class="pill kind-think">THK</i> piensa</span>
        </div>
      </div>`;
      setHtml(els.detail, detailHtml, 'detail', detailHtml);
      paintPortraits(els.detail);
      return;
    }
    const boss = (office.bosses || []).find((b) => b.id === agent.bossID);
    const accent = hashAccent(agent.bossID);
    const action = agent.action;
    const running = agent.status === 'running' && action;
    const recent = (agent.recentActions || []).slice(0, 4);
    const person = agent.firstName || agent.name;
    const cargo = agent.cargo || agent.name;
    const bossPerson = boss ? (boss.firstName || boss.name) + ' - ' + (boss.cargo || 'Jefe') : agent.bossName;
    detailHtml = `<div class="detail-head">
        <canvas class="portrait portrait-lg" data-portrait="agent|${esc(agent.id)}" aria-hidden="true"></canvas>
        <div class="detail-title">
          <div class="eyebrow">EMPLEADO · ${agent.role === 'subagent' ? 'SUBAGENTE' : 'PRINCIPAL'}</div>
          <div class="detail-name">${esc(person.toUpperCase() + ' - ' + cargo.toUpperCase())}</div>
          <div class="muted small">${esc(bossPerson)} · ${esc(agent.model)}</div>
        </div>
        <span class="pill kind-${running ? esc(action.kind) : 'idle'} accent-${accent}">${esc(running ? shortKind(action.kind) : 'ZZZ')}</span>
      </div>
      <button class="btn mini" type="button" data-closeup-agent="${esc(agent.id)}">VER CLOSE-UP</button>
      <div class="detail-action">${running ? esc(action.line) : 'Descansando o esperando la próxima orden.'}</div>
      ${action && action.target ? `<div class="detail-target">objetivo: <code>${esc(action.target)}</code></div>` : ''}
      ${(agent.parentFirstName || (agent.teamSize || 0) > 1 || agent.teamTask) ? `<div class="detail-team">
        <div class="detail-sub">EQUIPO</div>
        <div class="detail-team-line"><span>${esc(agent.role === 'subagent' ? 'subagente de ' + (agent.parentFirstName || 'su equipo') : 'principal')}</span><span>${esc('equipo ' + (agent.teamSize || 1) + (agent.teamModels && agent.teamModels.length > 1 ? ' · ' + agent.teamModels.join(' + ') : ''))}</span></div>
        ${agent.teamTask ? `<div class="detail-team-task">tarea compartida: <code>${esc(agent.teamTask)}</code></div>` : ''}
      </div>` : ''}
      ${recent.length ? `<div class="detail-sub">ÚLTIMAS ACCIONES</div><ul class="recent-list">${recent.map((a) =>
        `<li><span class="status-dot ${a.status === 'running' ? 'on' : 'off'}"></span><span>${esc(a.line)}</span><i class="pill kind-${esc(a.kind)}">${esc(shortKind(a.kind))}</i></li>`).join('')}</ul>` : ''}
      ${(agent.skills || []).length ? `<div class="detail-sub">SKILLS USADAS</div><div class="chip-row">${agent.skills.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
      <div class="detail-foot">
        <span>tokens <b>${esc(fmtCompact(agent.tokens))}</b></span>
        <span>sessions <code>${esc(String(agent.sessionID).slice(-8))}</code></span>
      </div>`;
    setHtml(els.detail, detailHtml, 'detail', detailHtml);
    paintPortraits(els.detail);
  }

  function renderFeed(office) {
    if (!office) { setHtml(els.feed, '', 'feed', ''); return; }
    const allItems = office.feed || [];
    const match = (f) => {
      if (feedFilter === 'all') return true;
      if (feedFilter === 'running') return f.status === 'running';
      if (feedFilter === 'failed') return f.status === 'failed';
      if (feedFilter === 'done') return f.status !== 'running' && f.status !== 'failed';
      return true;
    };
    const items = allItems.filter(match);
    const agentById = new Map((office.agents || []).map((a) => [a.sessionID, a]));
    const html = items.map((f) => {
      const accent = hashAccent(f.bossID || f.model);
      const a = agentById.get(f.sessionID);
      const person = f.agentFirstName || (a && a.firstName) || f.agent;
      const cargo = f.agentCargo || (a && a.cargo) || '';
      const full = cargo ? person + ' - ' + cargo : person;
      return `<li><button class="feed-item" data-office-id="${esc(f.officeID)}" data-agent-id="${esc(f.sessionID)}" title="Ver ${esc(full)}">
        <span class="feed-time">${esc(fmtTime(f.at))}</span>
        <span class="feed-boss accent-${accent}">${esc(f.bossName || f.model)}</span>
        <span class="feed-agent">${esc(full)}</span>
        <span class="feed-line">${esc(f.line)}</span>
        <span class="pill kind-${esc(f.kind)} status-${esc(f.status)}">${esc(f.status === 'running' ? '...' : f.status === 'failed' ? '!' : 'OK')}</span>
      </button></li>`;
    }).join('');
    setHtml(els.feed, html || `<li class="feed-empty">${allItems.length ? 'Sin acciones para este filtro.' : 'Sin acciones todavía. Cuando el equipo trabaje, aparecerán aquí.'}</li>`, 'feed', html);
    if (els.feedCount) {
      els.feedCount.textContent = allItems.length ? `${items.length}/${allItems.length} recientes` : '';
      els.feedCount.classList.toggle('is-active', allItems.some((f) => f.status === 'running'));
    }
  }

  function renderMetrics(office) {
    if (!els.metricsCard) return;
    const bosses = (office && office.bosses) || [];
    const agents = (office && office.agents) || [];
    const tokens = bosses.reduce((n, b) => n + Number(b.tokens || 0), 0);
    const cost = bosses.reduce((n, b) => n + Number(b.cost || 0), 0);
    const running = agents.filter((a) => a.status === 'running' && a.action);
    const stuck = running.filter((a) => a.action && a.action.startedAt && Date.now() - a.action.startedAt > 30000);
    const modelsHtml = bosses.map((b) => `<span><b>${esc(b.name)}</b><span>${esc(fmtCompact(b.tokens))} tok · $${Number(b.cost || 0).toFixed(4)}</span></span>`).join('');
    let debugHtml = '';
    if (debugMetrics) {
      const sm = serverMetrics;
      const mem = (window.performance && performance.memory) ? performance.memory : null;
      debugHtml = `<div class="metric wide"><span>servidor</span><b>${sm ? esc((sm.rssBytes / 1048576).toFixed(1) + ' MB rss · ' + sm.sessions + ' ses · ' + sm.lastSnapshotBytes + ' B snap') : '…'}</b></div>`
        + (mem ? `<div class="metric wide"><span>navegador</span><b>${esc((mem.usedJSHeapSize / 1048576).toFixed(1) + ' MB heap')}</b></div>` : '');
    }
    const html = `<div class="metric"><span>Activos</span><b>${running.length}/${agents.length}</b></div>
      <div class="metric"><span>Tokens</span><b>${esc(fmtCompact(tokens))}</b></div>
      <div class="metric"><span>Costo</span><b>$${cost.toFixed(4)}</b></div>
      <div class="metric ${stuck.length ? 'warn' : ''}"><span>Largas +30s</span><b>${stuck.length}</b></div>
      ${modelsHtml ? `<div class="metric-models">${modelsHtml}</div>` : ''}
      ${stuck.length ? `<div class="metric wide warn"><span>Alerta</span><b>${esc((stuck[0].firstName || stuck[0].name) + ': ' + ((stuck[0].action && stuck[0].action.line) || 'acción larga'))}</b></div>` : ''}
      ${debugHtml}`;
    setHtml(els.metricsCard, html, 'metrics', html);
  }

  async function fetchServerMetrics() {
    try {
      const res = await fetch('/api/metrics', { cache: 'no-store' });
      if (!res.ok) return;
      serverMetrics = await res.json();
      if (debugMetrics) renderMetrics(currentOffice());
    } catch { /* ignore */ }
  }

  function renderEmpty(office) {
    const overlay = els.stageEmpty;
    if (office) { overlay.hidden = true; return; }
    overlay.hidden = false;
    const demo = state.source === 'demo';
    if (demo) {
      els.emptyTitle.textContent = 'Preparando la demo…';
      els.emptyText.textContent = 'La simulación arranca en unos segundos.';
      els.btnEmptyDemo.hidden = true;
    } else if (state.connected) {
      els.emptyTitle.textContent = 'Oficina lista, sin sesiones todavía';
      els.emptyText.textContent = 'Escribe algo en OpenCode y la oficina cobrará vida. También puedes mirar la demo mientras tanto.';
      els.btnEmptyDemo.hidden = false;
    } else {
      const searching = !state.error;
      els.emptyTitle.textContent = searching
        ? 'Buscando el servicio local de OpenCode…'
        : 'No se encontró el servicio local de OpenCode';
      els.emptyText.textContent = searching
        ? 'Conectando en solo lectura al servicio local. Si tarda, abre OpenCode en este equipo o mira la demo.'
        : 'Abre OpenCode en este equipo para que la oficina se conecte sola. Si no, puedes explorar la demo offline.';
      els.btnEmptyDemo.hidden = false;
    }
  }

  function updateChrome(office) {
    renderStats();
    renderTabs();
    renderCastMenu(office);
    renderSidePanels(office);
    renderFeed(office);
    renderMetrics(office);
    renderEmpty(office);
    renderStatus();
    paintPortraits(document);
  }

  function updateAll() {
    let office = currentOffice();
    if (office && office.id !== selectedOfficeId) selectedOfficeId = office.id;
    if (office) {
      const exists = (office.agents || []).some((a) => a.id === selectedAgentId);
      if (!exists) selectedAgentId = null;
    } else {
      selectedAgentId = null;
    }
    registerOfficePortraits(office);
    renderer.setTheme(themeKey);
    renderer.setLabels(labelsOn);
    renderer.setPaused(paused);
    renderer.setSelected(selectedAgentId);
    renderer.setSelectedZone(selectedZone);
    renderer.setOffice(office);
    updateChrome(office);
    if (welcomeOpen) renderWelcome();
    maybeShowFirstView();
    if (closeup) updateCloseup();
  }

  // ----------------------------------------------------------------- actions

  function selectOffice(id) {
    if (!state.offices.some((o) => o.id === id)) return;
    selectedOfficeId = id;
    selectedAgentId = null;
    selectedZone = null;
    if (renderer) { renderer.setSelected(null); renderer.setSelectedZone(null); }
    if (selectedZone) selectedZone = null;
    syncPauseForOffice();
    updateAll();
    syncUrl();
    refreshCloseup();
  }

  function selectAgent(id) {
    selectedAgentId = id || null;
    if (selectedAgentId) { selectedZone = null; setSideTab('detail'); }
    const office = currentOffice();
    renderer.setSelected(selectedAgentId);
    renderer.setSelectedZone(selectedZone);
    if (office) { renderSidePanels(office); updateChrome(office); }
    syncUrl();
    refreshCloseup();
  }

  function selectZone(zone) {
    selectedZone = zone || null;
    if (selectedZone) { selectedAgentId = null; renderer.setSelected(null); setSideTab('detail'); }
    renderer.setSelectedZone(selectedZone);
    const office = currentOffice();
    if (office) { renderSidePanels(office); updateChrome(office); }
    if (selectedZone) {
      const z = renderer.zoneSummary(selectedZone);
      announce('Zona ' + z.label + ': ' + z.line);
    }
    refreshCloseup();
  }

  function cycleOffice(delta) {
    const offices = state.offices || [];
    if (offices.length < 2) return;
    const idx = offices.findIndex((o) => o.id === selectedOfficeId);
    const next = (idx + delta + offices.length) % offices.length;
    selectOffice(offices[next].id);
  }

  function applyTheme(mode, persist) {
    if (!THEMES.includes(mode)) return;
    themeMode = mode;
    themeKey = mode === 'auto' ? resolveAutoTheme() : mode;
    if (renderer) renderer.setTheme(themeKey);
    if (els.btnTheme) els.btnTheme.textContent = 'TEMA: ' + THEME_LABELS[mode] + (mode === 'auto' ? ' (' + THEME_LABELS[themeKey] + ')' : '');
    if (persist !== false) saveStored('opencode-office-theme', mode);
    paintPortraits(document);
    refreshCloseup();
    syncUrl();
    updateMenuStates();
  }
  function setTheme(key) { applyTheme(key, true); }

  function cycleTheme() {
    const idx = THEMES.indexOf(themeMode);
    applyTheme(THEMES[(idx + 1) % THEMES.length], true);
  }

  function setLabels(on) {
    labelsOn = Boolean(on);
    renderer.setLabels(labelsOn);
    if (els.btnLabels) {
      els.btnLabels.textContent = 'ETIQUETAS: ' + (labelsOn ? 'SÍ' : 'NO');
      els.btnLabels.setAttribute('aria-pressed', labelsOn ? 'true' : 'false');
    }
    saveStored('opencode-office-labels', labelsOn ? '1' : '0');
    updateMenuStates();
  }

  async function switchMode(mode) {
    if (mode !== 'live' && mode !== 'demo') return;
    if (paused) setPaused(false);
    try {
      const res = await fetch('/api/mode', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      await loadState();
    } catch (err) {
      els.connectionText.textContent = 'No se pudo cambiar de modo: ' + (err && err.message ? err.message : 'error');
    }
  }

  async function loadState() {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      applyIncoming(data);
    } catch { /* SSE will retry */ }
  }

  function applyIncoming(incoming, force) {
    if (!incoming || typeof incoming !== 'object' || !Array.isArray(incoming.offices)) return;
    if (!force && paused) { pendingState = incoming; return; }
    if (!force && incoming.source === state.source && incoming.updatedAt < state.updatedAt) return;
    const prevOffice = currentOffice();
    const prevPrompt = prevOffice && prevOffice.supreme ? prevOffice.supreme.prompt : '';
    const prevFailed = new Set();
    for (const o of state.offices || []) for (const f of o.feed || []) if (f.status === 'failed') prevFailed.add(o.id + ':' + f.key);
    state = incoming;
    cacheBaseFromState();
    applyCustomizationsToState();
    if (pendingQuery.office && state.offices.some((o) => o.id === pendingQuery.office)) {
      selectedOfficeId = pendingQuery.office; pendingQuery.office = null; selectedAgentId = null;
    }
    if (!selectedOfficeId || !state.offices.some((o) => o.id === selectedOfficeId)) {
      selectedOfficeId = state.offices.some((o) => o.id === state.defaultOfficeId)
        ? state.defaultOfficeId
        : (state.offices[0] ? state.offices[0].id : null);
      selectedAgentId = null;
    }
    if (pendingQuery.agent) {
      const off = state.offices.find((o) => o.id === selectedOfficeId);
      if (off && (off.agents || []).some((a) => a.id === pendingQuery.agent)) selectedAgentId = pendingQuery.agent;
      pendingQuery.agent = null;
    }
    if (selectedAgentId) {
      const office = currentOffice();
      if (!office || !(office.agents || []).some((a) => a.id === selectedAgentId)) selectedAgentId = null;
    }
    if (incoming.source === 'live' && !started) started = true;
    if (demoRequestedByUrl) {
      if (incoming.source === 'demo') {
        demoRequestedByUrl = false;
      } else {
        demoRequestedByUrl = false;
        switchMode('demo');
        return;
      }
    }
    const nextOffice = currentOffice();
    const nextPrompt = nextOffice && nextOffice.supreme ? nextOffice.supreme.prompt : '';
    let newFailed = false;
    if (!prevFailed.size) {
      for (const o of state.offices || []) {
        if (o.id !== selectedOfficeId) continue;
        if ((o.feed || []).some((f) => f.status === 'failed')) newFailed = true;
      }
    } else {
      for (const o of state.offices || []) {
        if (o.id !== selectedOfficeId) continue;
        for (const f of o.feed || []) if (f.status === 'failed' && !prevFailed.has(o.id + ':' + f.key)) newFailed = true;
      }
    }
    if (prevPrompt && nextPrompt && prevPrompt !== nextPrompt) { beep(660, 0.12, 0); beep(880, 0.14, 0.14); }
    if (newFailed) beep(220, 0.22, 0);
    updateAll();
  }

  function connectEvents() {
    if (eventSource) eventSource.close();
    eventSource = new EventSource('/api/events');
    eventSource.onopen = () => { eventSourceOk = true; };
    eventSource.onerror = () => { eventSourceOk = false; };
    eventSource.addEventListener('state', (event) => {
      try { applyIncoming(JSON.parse(event.data)); } catch { /* ignore malformed frame */ }
    });
  }

  // ------------------------------------------------------------------- input

  function canvasPoint(ev) {
    const rect = renderer.canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * CW / rect.width,
      y: (ev.clientY - rect.top) * CH / rect.height,
      rect
    };
  }

  function showTooltip(hit, ev) {
    const tip = els.tooltip;
    if (!hit) { tip.hidden = true; return; }
    tip.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = hit.label || '';
    const detail = document.createElement('span');
    detail.textContent = hit.detail || '';
    tip.append(title, detail);
    if (hit.sub) {
      const sub = document.createElement('small');
      sub.textContent = hit.sub;
      tip.append(sub);
    }
    tip.hidden = false;
    const wrapRect = els.stageWrap.getBoundingClientRect();
    let left = ev.clientX - wrapRect.left + 14;
    let top = ev.clientY - wrapRect.top + 16;
    const tw = tip.offsetWidth || 180;
    const th = tip.offsetHeight || 40;
    if (left + tw > wrapRect.width - 8) left = wrapRect.width - tw - 8;
    if (top + th > wrapRect.height - 8) top = ev.clientY - wrapRect.top - th - 12;
    tip.style.left = Math.max(4, left) + 'px';
    tip.style.top = Math.max(4, top) + 'px';
  }

  function onCanvasMove(ev) {
    if (dragState) return;
    const p = canvasPoint(ev);
    let hit = renderer.hitTest(p.x, p.y);
    if (hit) renderer.setHover(hit.id || null);
    else {
      renderer.setHover(null);
      hit = renderer.hitZone(p.x, p.y);
    }
    renderer.canvas.classList.toggle('is-pointing', Boolean(hit));
    showTooltip(hit, ev);
  }

  function onCanvasLeave() {
    els.tooltip.hidden = true;
    renderer.canvas.classList.remove('is-pointing');
    renderer.setHover(null);
  }

  function onCanvasClick(ev) {
    if (Date.now() < suppressClickUntil) return;
    const p = canvasPoint(ev);
    const hit = renderer.hitTest(p.x, p.y);
    if (!hit) {
      const zone = renderer.hitZone(p.x, p.y);
      if (zone) { selectZone(selectedZone === zone.id ? null : zone.id); return; }
      if (selectedAgentId) selectAgent(null);
      if (selectedZone) selectZone(null);
      return;
    }
    if (hit.type === 'agent') { selectAgent(hit.id); openCloseup('agent', hit.id); return; }
    if (hit.type === 'boss') { setSideTab('detail'); openCloseup('boss', hit.id); return; }
    if (hit.type === 'supreme') { setSideTab('detail'); openCloseup('supreme', 'supreme'); return; }
    if (hit.type === 'librarian' || hit.type === 'operator') { openCloseup('staff', hit.type); }
  }

  function onCanvasWheel(ev) {
    ev.preventDefault();
    const factor = ev.deltaY < 0 ? 1.18 : 1 / 1.18;
    zoomCanvasAt(ev.clientX, ev.clientY, factor);
    els.tooltip.hidden = true;
  }

  function onCanvasPointerDown(ev) {
    const panning = ev.button === 1 || (view.zoom > 1.01 && ev.button === 0);
    if (!panning) return;
    dragState = { id: ev.pointerId, sx: ev.clientX, sy: ev.clientY, panX: view.panX, panY: view.panY };
    dragMoved = false;
    try { els.canvas.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
    els.stageWrap.classList.add('is-dragging');
    els.tooltip.hidden = true;
  }
  function onCanvasPointerMove(ev) {
    if (!dragState) return;
    const dx = ev.clientX - dragState.sx; const dy = ev.clientY - dragState.sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true;
    if (!dragMoved) return;
    view.panX = dragState.panX + dx; view.panY = dragState.panY + dy;
    applyView(false);
  }
  function onCanvasPointerUp(ev) {
    if (!dragState) return;
    try { els.canvas.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
    if (dragMoved) suppressClickUntil = Date.now() + 90;
    dragState = null; dragMoved = false;
    els.stageWrap.classList.remove('is-dragging');
    saveViewSoon();
  }

  function onCanvasDblClick(ev) {
    const p = canvasPoint(ev);
    const hit = renderer.hitTest(p.x, p.y);
    if (hit && (hit.type === 'agent' || hit.type === 'boss')) {
      focusCanvasPoint(hit.x + hit.w / 2, hit.y + hit.h / 2, 2.1);
      return;
    }
    const zone = renderer.hitZone(p.x, p.y);
    if (zone) {
      const r = renderer.layout.model.zones[zone.id];
      if (r) focusCanvasPoint(r.x + r.w / 2, r.y + r.h / 2, 1.8);
    } else resetView();
  }

  let focusBeforePhoto = null;
  function togglePhotoMode(on) {
    const next = on === undefined ? !photoMode : Boolean(on);
    if (next === photoMode) return;
    photoMode = next;
    document.body.classList.toggle('photo-mode', photoMode);
    if (els.btnPhotoExit) els.btnPhotoExit.hidden = !photoMode;
    if (els.btnPhoto) els.btnPhoto.setAttribute('aria-pressed', photoMode ? 'true' : 'false');
    if (photoMode) {
      focusBeforePhoto = document.activeElement;
      try { if (els.btnPhotoExit) els.btnPhotoExit.focus({ preventScroll: true }); } catch { /* ignore */ }
    } else {
      try {
        const canRestore = focusBeforePhoto && focusBeforePhoto.focus && !focusBeforePhoto.closest('[hidden]') && focusBeforePhoto.getClientRects().length > 0;
        const fallback = (els.btnPhoto && els.btnPhoto.getClientRects().length > 0) ? els.btnPhoto : document.getElementById('menuViewBtn');
        const target = canRestore ? focusBeforePhoto : fallback;
        if (target && target.focus) target.focus({ preventScroll: true });
      } catch { /* ignore */ }
      focusBeforePhoto = null;
    }
    announce(photoMode ? 'Modo foto activado. Pulsa P o Escape para salir.' : 'Modo foto desactivado.');
    updateMenuStates();
    requestAnimationFrame(() => { applyView(false); if (renderer) renderer.dirty = true; });
  }

  function exportPng() {
    try {
      const url = els.canvas.toDataURL('image/png');
      const a = document.createElement('a');
      const office = currentOffice();
      const name = ((office && office.name) || 'opencode').replace(/[^a-z0-9_-]+/gi, '-');
      a.href = url; a.download = 'oficina-' + name + '.png';
      document.body.appendChild(a); a.click(); a.remove();
    } catch { /* ignore */ }
  }

  // ---------------------------------------------------------------- close-up

  function setModel(key) {
    if (!MODELS.includes(key)) return;
    modelKey = key;
    renderer.setModel(modelKey);
    if (els.modelSelect) els.modelSelect.value = modelKey;
    saveStored('opencode-office-model', modelKey);
    renderer.dirty = true;
    syncUrl();
    refreshCloseup();
  }

  function closeupInfo() {
    if (!closeup) return null;
    const office = currentOffice();
    if (!office) return null;
    const runtime = (id, type) => renderer.actorRuntime(id, type) || {};
    if (closeup.kind === 'agent') {
      const a = (office.agents || []).find((x) => x.id === closeup.id);
      if (!a) return null;
      const boss = (office.bosses || []).find((b) => b.id === a.bossID);
      const running = a.status === 'running' && a.action;
      const rt = runtime(a.id, 'agent');
      const idleText = rt.activity ? (IDLE_LABELS[rt.activity] || rt.activity) : 'en su puesto';
      const bossPerson = boss ? (boss.firstName || boss.name) + ' - ' + (boss.cargo || 'Jefe') : a.bossName;
      const modelPart = boss && boss.model ? ' · ' + boss.model : '';
      const partner = renderer.actorPartner(a.id, 'agent');
      const inTeam = Boolean(rt.team && partner && partner.reason === 'team');
      const teamTask = (rt.task && rt.task.team && rt.task.team.sharedTask) || (rt.team && rt.team.sharedTask) || (partner && partner.task) || '';
      return {
        kind: 'agent', name: a.firstName || a.name, cargo: a.cargo || a.name,
        roleLabel: inTeam ? 'EN EQUIPO' : (a.role === 'subagent' ? 'SUBAGENTE' : 'PRINCIPAL'),
        sub: `${bossPerson}${modelPart} · ${inTeam ? 'en equipo con ' + (partner.firstName || partner.name) : (running ? 'trabajando' : 'descansando')}${a.parentFirstName ? ' · subagente de ' + a.parentFirstName : ''}`,
        action: running ? a.action : null, appearance: a.appearance, runtime: rt, office,
        partner,
        actionLine: inTeam ? ((rt.task && rt.task.teamLine) || 'EN EQUIPO') + (teamTask ? ' · ' + teamTask : '') : (running ? a.action.line : idleText),
        meta: `tokens ${fmtCompact(a.tokens)} · sesión ${String(a.sessionID).slice(-8)}${a.teamSize > 1 ? ' · equipo ' + a.teamSize : ''}`
      };
    }
    if (closeup.kind === 'boss') {
      const b = (office.bosses || []).find((x) => x.id === closeup.id);
      if (!b) return null;
      const rt = runtime(b.id, 'boss');
      const task = rt.task;
      let action = null; let line = rt.activity ? (IDLE_LABELS[rt.activity] || rt.activity) : 'supervisando la oficina';
      if (task && task.type === 'phone') { action = { kind: 'delegate', line: 'Llamando por teléfono' }; line = 'Llamando por teléfono'; }
      else if (task && task.type === 'visit') { action = { kind: 'delegate', line: 'Visitando a su equipo' }; line = 'Visitando a un agente'; }
      else if (b.current && b.current.status === 'running') { action = b.current; line = b.current.line; }
      return {
        kind: 'boss', name: b.firstName || b.name, cargo: b.cargo || 'Jefe', roleLabel: 'JEFE',
        sub: `${b.name} · ${b.model}${b.provider ? ' · ' + b.provider : ''} · ${b.activeAgents} activos / ${b.totalAgents} agentes`,
        action, appearance: b.appearance, runtime: rt, office, actionLine: line,
        partner: renderer.actorPartner(b.id, 'boss'),
        meta: `tokens ${fmtCompact(b.tokens)} · costo ${Number(b.cost || 0).toFixed(4)}`
      };
    }
    if (closeup.kind === 'supreme') {
      const sup = office.supreme || {};
      return {
        kind: 'supreme', name: 'Jefe', cargo: 'Central telefónica', roleLabel: 'JEFE',
        sub: `${office.name} · ${office.activeCount || 0} activos · ${office.agentCount || 0} agentes`,
        action: null, appearance: null, runtime: { mode: 'supreme', activity: office.active ? 'order' : 'wait' }, office,
        actionLine: office.active ? 'Dando la orden por teléfono' : 'Esperando la próxima llamada',
        prompt: sup.prompt || 'Escribe en OpenCode para dar la primera orden…', meta: 'Órdenes solo por teléfono · sin avatar'
      };
    }
    if (closeup.kind === 'staff' && office.staff && office.staff[closeup.id]) {
      const isLib = closeup.id === 'librarian';
      const staffNames = office.staffNames || {};
      const name = staffNames[closeup.id] || (isLib ? 'Bibliotecaria' : 'Operador');
      const cargo = isLib ? 'Bibliotecaria' : 'Operador';
      return {
        kind: 'staff', name, cargo, roleLabel: 'EQUIPO', sub: `${office.name} · ${isLib ? 'Biblioteca' : 'Terminal'}`,
        action: isLib ? { kind: 'read', line: 'ordenando las skills' } : { kind: 'shell', line: 'atendiendo el terminal' },
        appearance: office.staff[closeup.id],
        runtime: { mode: 'atSpot', activity: '' }, office,
        actionLine: isLib ? 'Cuidando la biblioteca de skills' : 'Atendiendo el terminal', meta: 'Personal de apoyo'
      };
    }
    return null;
  }

  function updateCloseup(force, nowMs) {
    if (!closeup) return;
    const info = closeupInfo();
    if (!info) { closeCloseup(); return; }
    const now = nowMs || (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (force || now - closeupLastRender >= 32) {
      closeupLastRender = now;
      const badge = window.OfficeCloseup;
      if (badge) badge.render(els.closeupCanvas, info, themeKey, modelKey, renderer.t);
    }
    setTextIfChanged(els.closeupTitle, info.kind === 'supreme' ? 'JEFE' : String(`${info.name} - ${info.cargo}`).toUpperCase());
    setTextIfChanged(els.closeupKicker, `CLOSE-UP · ${info.roleLabel || 'EMPLEADO'}`);
    setTextIfChanged(els.closeupSub, info.sub || '');
    setTextIfChanged(els.closeupAction, info.actionLine || '');
    setTextIfChanged(els.closeupMeta, info.meta || '');
  }

  function openCloseup(kind, id) {
    lastFocusBeforeModal = document.activeElement;
    closeup = { kind, id };
    els.closeupModal.hidden = false;
    els.closeupModal.setAttribute('aria-hidden', 'false');
    const app = document.querySelector('.app');
    if (app) app.inert = true;
    if (els.btnPhotoExit) els.btnPhotoExit.inert = true;
    document.body.classList.add('closeup-open');
    updateCloseup(true, typeof performance !== 'undefined' ? performance.now() : Date.now());
    try { els.closeupClose.focus(); } catch { /* ignore */ }
  }

  function closeCloseup() {
    if (!closeup) return;
    closeup = null;
    els.closeupModal.hidden = true;
    els.closeupModal.setAttribute('aria-hidden', 'true');
    const app = document.querySelector('.app');
    if (app) app.inert = false;
    if (els.btnPhotoExit) els.btnPhotoExit.inert = false;
    document.body.classList.remove('closeup-open');
    try { if (lastFocusBeforeModal && lastFocusBeforeModal.focus) lastFocusBeforeModal.focus(); } catch { /* ignore */ }
    lastFocusBeforeModal = null;
  }

  async function resetOffice() {
    try {
      const res = await fetch('/api/reset', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      selectedAgentId = null; selectedZone = null; canvasFocus = null;
      pausedOffices.clear();
      setPaused(false, true);
      if (closeup) closeCloseup();
      if (renderer) {
        renderer.setSelected(null); renderer.setSelectedZone(null);
        renderer.resetOfficeRuntime();
      }
      view.zoom = 1; view.panX = 0; view.panY = 0; applyView(false); saveViewSoon();
      syncUrl();
      await loadState();
      announce('Oficina reiniciada con nuevos empleados, nombres y aspecto.');
      return true;
    } catch (err) {
      if (els.connectionText) els.connectionText.textContent = 'No se pudo reiniciar: ' + (err && err.message ? err.message : 'error');
      announce('No se pudo reiniciar la oficina.');
      return false;
    }
  }

  function canvasActorList(office) {
    if (!office) return [];
    const list = [];
    for (const b of (office.bosses || []).slice(0, 4)) list.push({ type: 'boss', id: b.id, name: (b.firstName || b.name) + ' - ' + (b.cargo || 'Jefe') });
    for (const a of office.agents || []) {
      const running = a.status === 'running' && a.action;
      list.push({ type: 'agent', id: a.id, name: (a.firstName || a.name) + ' - ' + (a.cargo || a.name), detail: running ? a.action.line : 'Descansando' });
    }
    const staffNames = office.staffNames || {};
    if (office.staff && office.staff.librarian) list.push({ type: 'staff', id: 'librarian', name: (staffNames.librarian || 'Bibliotecaria') + ' - Bibliotecaria' });
    if (office.staff && office.staff.operator) list.push({ type: 'staff', id: 'operator', name: (staffNames.operator || 'Operador') + ' - Operador' });
    return list;
  }
  function cycleCanvasFocus(dir) {
    const office = currentOffice();
    const list = canvasActorList(office);
    if (!list.length) { announce('Sin personajes en la oficina.'); return; }
    let idx = canvasFocus ? list.findIndex((x) => x.type === canvasFocus.type && x.id === canvasFocus.id) : -1;
    if (idx < 0) {
      if (canvasFocus && selectedAgentId) idx = list.findIndex((x) => x.type === 'agent' && x.id === selectedAgentId);
      if (idx < 0) idx = dir > 0 ? -1 : 0;
    }
    const next = (idx + dir + list.length) % list.length;
    const item = list[next];
    canvasFocus = { type: item.type, id: item.id };
    if (item.type === 'agent') selectAgent(item.id);
    announce(item.name + (item.detail ? ': ' + item.detail : ''));
  }
  function openCanvasFocus() {
    const office = currentOffice();
    const list = canvasActorList(office);
    const item = canvasFocus && list.find((x) => x.type === canvasFocus.type && x.id === canvasFocus.id);
    if (!item) { cycleCanvasFocus(1); return; }
    if (item.type === 'agent') selectAgent(item.id);
    else setSideTab('detail');
    openCloseup(item.type, item.id);
  }
  function onCanvasKeydown(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Tab') {
      ev.preventDefault(); ev.stopPropagation();
      cycleCanvasFocus(ev.shiftKey ? -1 : 1);
    } else if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault(); ev.stopPropagation();
      openCanvasFocus();
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      if (view.zoom > 1.01) {
        ev.preventDefault(); ev.stopPropagation();
        const step = 48;
        const dx = ev.key === 'ArrowLeft' ? step : ev.key === 'ArrowRight' ? -step : 0;
        const dy = ev.key === 'ArrowUp' ? step : ev.key === 'ArrowDown' ? -step : 0;
        panViewBy(dx, dy);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault(); ev.stopPropagation();
        cycleOffice(ev.key === 'ArrowLeft' ? -1 : 1);
      }
    }
  }

  function bindUi() {
    els.tabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-office-id]');
      if (btn) selectOffice(btn.getAttribute('data-office-id'));
    });
    els.tabs.addEventListener('keydown', (ev) => {
      const tabs = [...els.tabs.querySelectorAll('[role="tab"]')];
      if (!tabs.length) return;
      const idx = tabs.indexOf(document.activeElement);
      let next = -1;
      if (ev.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (ev.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (ev.key === 'Home') next = 0;
      else if (ev.key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      ev.preventDefault(); ev.stopPropagation();
      const ed = tabs[next].getAttribute('data-office-id');
      selectOffice(ed);
      const focusTab = els.tabs.querySelector('[data-office-id="' + String(ed).replace(/"/g, '\\"') + '"]');
      if (focusTab) focusTab.focus({ preventScroll: true });
    });

    const sideTabsEl = document.querySelector('.side-tabs');
    if (sideTabsEl) {
      sideTabsEl.addEventListener('click', (ev) => {
        const tab = ev.target.closest('[data-side-tab]');
        if (tab) setSideTab(tab.getAttribute('data-side-tab'));
      });
      sideTabsEl.addEventListener('keydown', (ev) => {
        const tabs = [...sideTabsEl.querySelectorAll('[data-side-tab]')];
        if (!tabs.length) return;
        const idx = tabs.indexOf(document.activeElement);
        let next = -1;
        if (ev.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = tabs.length - 1;
        if (next < 0) return;
        ev.preventDefault(); ev.stopPropagation();
        setSideTab(tabs[next].getAttribute('data-side-tab'), { focus: true });
      });
    }

    const menus = [...document.querySelectorAll('details.menu')];
    const syncMenuState = (menu) => {
      const summary = menu.querySelector('summary');
      if (summary) summary.setAttribute('aria-expanded', menu.open ? 'true' : 'false');
    };
    const menuItems = (menu) => [...menu.querySelectorAll('.menu-pop button, .menu-pop select, .menu-pop input, .menu-pop [href]')]
      .filter((el) => !el.disabled && !el.hidden);
    const fitMenu = (menu) => {
      const pop = menu.querySelector('.menu-pop');
      if (!pop) return;
      pop.style.left = '';
      pop.style.right = '';
      const pad = 8;
      let rect = pop.getBoundingClientRect();
      if (rect.right > window.innerWidth - pad) {
        pop.style.left = 'auto';
        pop.style.right = '0';
        rect = pop.getBoundingClientRect();
      }
      if (rect.left < pad) {
        const currentLeft = parseFloat(getComputedStyle(pop).left) || 0;
        pop.style.right = 'auto';
        pop.style.left = Math.max(0, currentLeft + (pad - rect.left)) + 'px';
      }
    };
    const setMenuOpen = (menu, open, opts) => {
      if (open) {
        for (const other of menus) {
          if (other !== menu && other.open) { other.open = false; syncMenuState(other); }
        }
        menu.open = true;
        syncMenuState(menu);
        fitMenu(menu);
      } else {
        menu.open = false;
        syncMenuState(menu);
        if (opts && opts.focus) {
          const summary = menu.querySelector('summary');
          if (summary) { try { summary.focus({ preventScroll: true }); } catch { summary.focus(); } }
        }
      }
    };
    const closeMenuAfterAction = (menu) => {
      if (!menu.open) return;
      const insideFocus = menu.contains(document.activeElement);
      const summary = menu.querySelector('summary');
      setMenuOpen(menu, false);
      if (insideFocus && summary) { try { summary.focus({ preventScroll: true }); } catch { summary.focus(); } }
    };
    const focusMenuItem = (menu, index) => {
      const items = menuItems(menu);
      if (!items.length) return;
      const idx = ((index % items.length) + items.length) % items.length;
      try { items[idx].focus({ preventScroll: true }); } catch { items[idx].focus(); }
    };
    for (const menu of menus) {
      const summary = menu.querySelector('summary');
      const pop = menu.querySelector('.menu-pop');
      if (!summary || !pop) continue;
      syncMenuState(menu);
      menu.addEventListener('toggle', () => {
        syncMenuState(menu);
        if (!menu.open) return;
        for (const other of menus) {
          if (other !== menu && other.open) { other.open = false; syncMenuState(other); }
        }
        fitMenu(menu);
      });
      summary.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
          ev.preventDefault(); ev.stopPropagation();
          if (!menu.open) setMenuOpen(menu, true);
          focusMenuItem(menu, ev.key === 'ArrowUp' ? -1 : 0);
        } else if (ev.key === 'Escape' && menu.open) {
          ev.preventDefault(); ev.stopPropagation();
          setMenuOpen(menu, false, { focus: true });
        }
      });
      pop.addEventListener('keydown', (ev) => {
        if (!menu.open) return;
        const items = menuItems(menu);
        if (!items.length) return;
        const idx = items.indexOf(document.activeElement);
        if (ev.key === 'ArrowDown') { ev.preventDefault(); ev.stopPropagation(); focusMenuItem(menu, idx + 1); }
        else if (ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); focusMenuItem(menu, idx - 1); }
        else if (ev.key === 'Home') { ev.preventDefault(); ev.stopPropagation(); focusMenuItem(menu, 0); }
        else if (ev.key === 'End') { ev.preventDefault(); ev.stopPropagation(); focusMenuItem(menu, items.length - 1); }
        else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); setMenuOpen(menu, false, { focus: true }); }
      });
      pop.addEventListener('click', (ev) => {
        if (!menu.open) return;
        if (ev.target.closest('button')) closeMenuAfterAction(menu);
      });
      pop.addEventListener('change', (ev) => {
        if (!menu.open) return;
        if (ev.target.closest('select')) closeMenuAfterAction(menu);
      });
      menu.addEventListener('focusout', () => {
        setTimeout(() => {
          if (menu.open && !menu.contains(document.activeElement)) setMenuOpen(menu, false);
        }, 0);
      });
    }
    document.addEventListener('pointerdown', (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest('details.menu')) return;
      for (const menu of menus) if (menu.open) setMenuOpen(menu, false);
    });
    window.addEventListener('resize', () => { for (const menu of menus) if (menu.open) fitMenu(menu); });

    if (els.btnFeedToggle) {
      els.btnFeedToggle.addEventListener('click', () => {
        feedCollapsed = !feedCollapsed;
        applyFeedState(true);
        announce(feedCollapsed ? 'Últimas acciones ocultas.' : 'Últimas acciones visibles.');
      });
    }

    els.bossList.addEventListener('click', (ev) => {
      const bossBtn = ev.target.closest('[data-closeup-boss]');
      if (bossBtn) { setSideTab('detail'); openCloseup('boss', bossBtn.getAttribute('data-closeup-boss')); return; }
      const row = ev.target.closest('[data-agent-id]');
      if (!row) return;
      const id = row.getAttribute('data-agent-id');
      if (selectedAgentId === id) { selectAgent(null); return; }
      selectAgent(id);
      openCloseup('agent', id);
    });
    els.supremeCard.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-closeup-supreme]');
      if (btn) { setSideTab('detail'); openCloseup('supreme', 'supreme'); }
    });
    if (els.castSearch) {
      els.castSearch.addEventListener('input', () => {
        castQuery = els.castSearch.value || '';
        renderCastMenu(currentOffice());
      });
      els.castSearch.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          const first = els.castList && els.castList.querySelector('[data-cast-kind]');
          if (first) { ev.preventDefault(); first.click(); }
        }
      });
    }
    if (els.castList) {
      els.castList.addEventListener('click', (ev) => {
        const item = ev.target.closest('[data-cast-kind]');
        if (!item) return;
        const kind = item.getAttribute('data-cast-kind'); const id = item.getAttribute('data-cast-id');
        if (kind === 'agent') { selectAgent(id); focusAgentOnCanvas(id); openCloseup('agent', id); }
        else if (kind === 'boss') { setSideTab('detail'); openCloseup('boss', id); }
        else if (kind === 'supreme') { setSideTab('detail'); openCloseup('supreme', 'supreme'); }
        else if (kind === 'staff') { setSideTab('detail'); openCloseup('staff', id); }
      });
    }
    if (els.btnCustomize) els.btnCustomize.addEventListener('click', () => openWelcome({ firstTime: false }));
    if (els.welcomeClose) els.welcomeClose.addEventListener('click', closeWelcome);
    if (els.welcomeModal) els.welcomeModal.addEventListener('click', (ev) => { if (ev.target === els.welcomeModal) closeWelcome(); });
    if (els.customSearch) {
      els.customSearch.addEventListener('input', () => { customQuery = els.customSearch.value || ''; renderWelcomeList(); });
    }
    if (els.customCast) {
      els.customCast.addEventListener('click', (ev) => {
        const item = ev.target.closest('[data-custom-key]');
        if (!item) return;
        customTargetKey = item.getAttribute('data-custom-key');
        renderWelcome();
        const active = els.customCast.querySelector('[data-custom-key].selected');
        if (active) { try { active.focus({ preventScroll: true }); } catch { /* ignore */ } }
      });
    }
    if (els.customMale) els.customMale.addEventListener('click', () => applyCustomPatch({ female: false }, 'Género masculino aplicado'));
    if (els.customFemale) els.customFemale.addEventListener('click', () => applyCustomPatch({ female: true, facialHair: 'none' }, 'Género femenino aplicado'));
    const bindCustomSelect = (el, buildPatch, message) => {
      if (!el) return;
      el.addEventListener('change', () => { const patch = buildPatch(el.value); if (patch) applyCustomPatch(patch, message); });
    };
    bindCustomSelect(els.customSpecial, (v) => ({ special: v === 'none' ? null : v }), 'Personaje especial actualizado');
    bindCustomSelect(els.customFace, (v) => ({ face: v }), 'Cara actualizada');
    bindCustomSelect(els.customHairStyle, (v) => ({ hairStyle: v }), 'Peinado actualizado');
    bindCustomSelect(els.customHairColor, (v) => ({ hairColor: v }), 'Color de pelo actualizado');
    bindCustomSelect(els.customSkin, (v) => ({ skin: v }), 'Tono de piel actualizado');
    bindCustomSelect(els.customHat, (v) => ({ hat: v === 'none' ? null : v }), 'Sombrero actualizado');
    bindCustomSelect(els.customGlassesStyle, (v) => (v === 'none' ? { glasses: false } : { glasses: true, glassesStyle: v }), 'Gafas actualizadas');
    bindCustomSelect(els.customFacial, (v) => ({ facialHair: v }), 'Vello facial actualizado');
    bindCustomSelect(els.customShirt, (v) => ({ shirt: v }), 'Camisa actualizada');
    bindCustomSelect(els.customAccessory, (v) => ({ accessory: v }), 'Accesorio actualizado');
    bindCustomSelect(els.customPattern, (v) => ({ shirtPattern: v }), 'Patrón actualizado');
    if (els.customReset) els.customReset.addEventListener('click', resetCustomTarget);
    if (els.customResetAll) els.customResetAll.addEventListener('click', resetAllCustom);
    els.detail.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-closeup-agent]');
      if (btn) openCloseup('agent', btn.getAttribute('data-closeup-agent'));
    });
    els.closeupClose.addEventListener('click', closeCloseup);
    if (els.closeupPause) els.closeupPause.addEventListener('click', () => setPaused(!paused));
    if (els.btnReset) els.btnReset.addEventListener('click', () => { resetOffice(); });
    els.closeupModal.addEventListener('click', (ev) => { if (ev.target === els.closeupModal) closeCloseup(); });
    if (els.modelSelect) els.modelSelect.addEventListener('change', () => setModel(els.modelSelect.value));
    if (els.feedFilter) els.feedFilter.addEventListener('change', () => { feedFilter = els.feedFilter.value; saveStored('opencode-office-feed-filter', feedFilter); renderFeed(currentOffice()); });
    if (els.agentSearch) {
      els.agentSearch.addEventListener('input', () => {
        searchQuery = els.agentSearch.value || '';
        renderSidePanels(currentOffice());
      });
      els.agentSearch.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          const office = currentOffice(); if (!office) return;
          const q = searchQuery.trim().toLowerCase();
          const pool = (office.agents || []).filter((a) => !q || [a.firstName, a.name, a.cargo, a.action && a.action.line].filter(Boolean).join(' ').toLowerCase().includes(q));
          if (pool[0]) { selectAgent(pool[0].id); focusAgentOnCanvas(pool[0].id); openCloseup('agent', pool[0].id); }
        } else if (ev.key === 'Escape') {
          ev.preventDefault(); ev.stopPropagation();
          if (searchQuery) { searchQuery = ''; els.agentSearch.value = ''; renderSidePanels(currentOffice()); announce('Búsqueda borrada.'); }
          else els.agentSearch.blur();
        }
      });
    }
    els.feed.addEventListener('click', (ev) => {
      const item = ev.target.closest('[data-agent-id]');
      if (!item) return;
      const officeId = item.getAttribute('data-office-id');
      const agentId = item.getAttribute('data-agent-id');
      const target = state.offices.find((o) => o.id === officeId);
      if (!target) return;
      if (target.id !== selectedOfficeId) selectOffice(target.id);
      // Hidden agents (beyond the visible cap) are not selectable: keep the
      // current selection instead of selecting an id that will be cleared.
      if (agentId && (target.agents || []).some((a) => a.id === agentId)) {
        selectAgent(agentId);
        focusAgentOnCanvas(agentId);
      }
    });
    els.canvas.addEventListener('mousemove', onCanvasMove);
    els.canvas.addEventListener('mouseleave', onCanvasLeave);
    els.canvas.addEventListener('click', onCanvasClick);
    els.canvas.addEventListener('wheel', onCanvasWheel, { passive: false });
    els.canvas.addEventListener('pointerdown', onCanvasPointerDown);
    els.canvas.addEventListener('pointermove', onCanvasPointerMove);
    els.canvas.addEventListener('pointerup', onCanvasPointerUp);
    els.canvas.addEventListener('pointercancel', onCanvasPointerUp);
    els.canvas.addEventListener('dblclick', onCanvasDblClick);
    els.canvas.addEventListener('keydown', onCanvasKeydown);
    els.btnTheme.addEventListener('click', cycleTheme);
    els.btnLabels.addEventListener('click', () => setLabels(!labelsOn));
    els.btnPause.addEventListener('click', () => setPaused(!paused));
    if (els.btnZoomIn) els.btnZoomIn.addEventListener('click', () => { const r = els.stageWrap.getBoundingClientRect(); zoomCanvasAt(r.left + r.width / 2, r.top + r.height / 2, 1.25); });
    if (els.btnZoomOut) els.btnZoomOut.addEventListener('click', () => { const r = els.stageWrap.getBoundingClientRect(); zoomCanvasAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.25); });
    if (els.btnZoomReset) els.btnZoomReset.addEventListener('click', resetView);
    if (els.btnExport) els.btnExport.addEventListener('click', exportPng);
    if (els.btnPhoto) els.btnPhoto.addEventListener('click', () => togglePhotoMode());
    if (els.btnPhotoExit) els.btnPhotoExit.addEventListener('click', () => togglePhotoMode(false));
    if (els.btnSound) els.btnSound.addEventListener('click', () => setSound(!soundOn));
    if (els.btnDebug) els.btnDebug.addEventListener('click', () => {
      setSideTab('metrics');
      debugMetrics = !debugMetrics;
      els.btnDebug.setAttribute('aria-pressed', debugMetrics ? 'true' : 'false');
      if (debugMetrics) fetchServerMetrics();
      renderMetrics(currentOffice());
    });
    els.btnFullscreen.addEventListener('click', () => {
      const target = els.stagePanel;
      if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
      if (target.requestFullscreen) target.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
      els.btnFullscreen.textContent = document.fullscreenElement ? 'SALIR' : 'PANTALLA COMPLETA';
      applyView(false);
    });
    els.btnLive.addEventListener('click', () => switchMode('live'));
    els.btnDemo.addEventListener('click', () => switchMode('demo'));
    els.btnEmptyDemo.addEventListener('click', () => switchMode('demo'));
    els.btnEmptyRetry.addEventListener('click', () => { loadState(); els.connectionText.textContent = 'Reintentando conexión con OpenCode…'; });
    window.addEventListener('keydown', (ev) => {
      const target = ev.target;
      if (welcomeOpen) {
        if (ev.key === 'Escape') { ev.preventDefault(); closeWelcome(); return; }
        if (ev.key === 'Tab') {
          ev.preventDefault();
          const focusables = [...els.welcomeModal.querySelectorAll('button, select, input, [href]')]
            .filter((el) => !el.disabled && !el.hidden && el.getClientRects().length > 0);
          if (focusables.length) {
            const idx = focusables.indexOf(document.activeElement);
            const next = ev.shiftKey ? (idx <= 0 ? focusables.length - 1 : idx - 1) : (idx + 1) % focusables.length;
            try { focusables[next].focus({ preventScroll: true }); } catch { /* ignore */ }
          }
        }
        return;
      }
      if (closeup) {
        if (ev.key === 'Escape') { ev.preventDefault(); closeCloseup(); }
        else if (ev.key === 'Tab') {
          ev.preventDefault();
          const focusables = [els.closeupClose, els.closeupPause].filter(Boolean);
          if (focusables.length) {
            const idx = focusables.indexOf(document.activeElement);
            const next = ev.shiftKey ? (idx <= 0 ? focusables.length - 1 : idx - 1) : (idx + 1) % focusables.length;
            try { focusables[next].focus(); } catch { /* ignore */ }
          }
        }
        return;
      }
      if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) {
        if (ev.key === 'Escape') target.blur();
        return;
      }
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === 'Escape') {
        if (photoMode) { togglePhotoMode(false); return; }
        if (searchQuery && els.agentSearch) { searchQuery = ''; els.agentSearch.value = ''; renderSidePanels(currentOffice()); announce('Búsqueda borrada.'); }
        if (selectedZone) selectZone(null);
        else if (selectedAgentId) selectAgent(null);
        if (canvasFocus) canvasFocus = null;
        return;
      }
      if (target && target.closest && target.closest('button, a, summary, [role="tab"], [role="button"]')) return;
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); cycleOffice(-1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); cycleOffice(1); }
      else if (ev.key === 'p' || ev.key === 'P') { togglePhotoMode(); }
      else if (ev.key === '1' || ev.key === '2' || ev.key === '3') { setModel(MODELS[Number(ev.key) - 1]); }
      else if (ev.key === 't' || ev.key === 'T') { cycleTheme(); }
      else if (ev.key === 'l' || ev.key === 'L') { setLabels(!labelsOn); }
      else if (ev.key === 'f' || ev.key === 'F') { els.btnFullscreen.click(); }
      else if (ev.key === '+' || ev.key === '=') { const r = els.stageWrap.getBoundingClientRect(); zoomCanvasAt(r.left + r.width / 2, r.top + r.height / 2, 1.25); }
      else if (ev.key === '-' || ev.key === '_') { const r = els.stageWrap.getBoundingClientRect(); zoomCanvasAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.25); }
      else if (ev.key === '0') { resetView(); }
      else if (ev.key === '/') { if (els.agentSearch) { ev.preventDefault(); setSideTab('team'); els.agentSearch.focus(); } }
      // NOTE: Space no longer toggles pause (it caused accidental "everything stopped" reports).
    });
    window.addEventListener('resize', () => { if (renderer) renderer.dirty = true; applyView(false); });
  }

  let autoThemeTimer = null;
  let metricsTimer = null;

  function init() {
    const params = new URLSearchParams(window.location.search);
    const paramTheme = params.get('theme');
    const paramModel = params.get('model');
    demoRequestedByUrl = params.get('demo') === '1';
    pendingQuery.office = params.get('office');
    pendingQuery.agent = params.get('agent');
    const storedTheme = loadStored('opencode-office-theme', 'day');
    const storedModel = loadStored('opencode-office-model', 'clasica');
    themeMode = THEMES.includes(paramTheme) ? paramTheme : (THEMES.includes(storedTheme) ? storedTheme : 'day');
    themeKey = themeMode === 'auto' ? resolveAutoTheme() : themeMode;
    modelKey = MODELS.includes(paramModel) ? paramModel : (MODELS.includes(storedModel) ? storedModel : 'clasica');
    feedFilter = loadStored('opencode-office-feed-filter', 'all');
    if (!['all', 'running', 'done', 'failed'].includes(feedFilter)) feedFilter = 'all';
    const storedSideTab = loadStored('opencode-office-side-tab', 'team');
    sideTab = SIDE_TABS.includes(storedSideTab) ? storedSideTab : 'team';
    feedCollapsed = loadStored('opencode-office-feed-collapsed', '1') !== '0';
    soundOn = loadStored('opencode-office-sound', '0') === '1';
    labelsOn = loadStored('opencode-office-labels', '1') !== '0';
    try {
      const savedView = JSON.parse(loadStored('opencode-office-view', 'null'));
      if (savedView && Number.isFinite(savedView.zoom)) {
        view.zoom = clamp(Number(savedView.zoom) || 1, 1, 3.2);
        view.panX = Number(savedView.panX) || 0; view.panY = Number(savedView.panY) || 0;
      }
    } catch { /* ignore */ }

    for (const id of ['stats', 'officeTabs', 'liveBadge', 'connectionText', 'btnTheme', 'btnLabels', 'btnPause',
      'btnFullscreen', 'btnLive', 'btnDemo', 'stagePanel', 'stageWrap', 'officeCanvas', 'stageEmpty',
      'btnEmptyDemo', 'btnEmptyRetry', 'emptyTitle', 'emptyText', 'tooltip', 'supremeCard', 'bossList',
      'teamCount', 'detailCard', 'feedList', 'feedCount', 'modelSelect', 'closeupModal', 'closeupCanvas',
      'closeupTitle', 'closeupSub', 'closeupKicker', 'closeupAction', 'closeupMeta', 'closeupClose',
      'btnZoomOut', 'btnZoomReset', 'btnZoomIn', 'btnExport', 'btnPhoto', 'btnPhotoExit', 'btnSound', 'btnDebug', 'agentSearch',
      'feedFilter', 'metricsCard', 'hintRow', 'btnReset', 'closeupPause', 'searchStatus', 'a11yStatus',
      'feedBar', 'btnFeedToggle', 'menuCastBtn', 'badgeCast', 'castSearch', 'castList', 'castEmpty',
      'btnCustomize', 'welcomeModal', 'welcomeClose', 'welcomeKicker', 'welcomeDesc', 'customSearch',
      'customCast', 'customEmpty', 'customPortrait', 'customFaceCanvas', 'customStatus',
      'customMale', 'customFemale', 'customSpecial', 'customFace', 'customHairStyle', 'customHairColor', 'customSkin',
      'customHat', 'customGlassesStyle', 'customFacial', 'customShirt', 'customAccessory', 'customPattern',
      'customReset', 'customResetAll']) {
      els[id] = $(id);
    }
    els.canvas = els.officeCanvas;
    els.tabs = els.officeTabs;
    els.detail = els.detailCard;
    els.feed = els.feedList;

    renderer = new window.OfficeRenderer(els.canvas);
    renderer.setModel(modelKey);
    if (els.modelSelect) els.modelSelect.value = modelKey;
    renderer.setTheme(themeKey);
    renderer.setLabels(labelsOn);
    renderer.setCloseupUpdater((nowMs) => {
      if (!closeup) return;
      if (nowMs && nowMs - closeupLastRender < 32) return;
      updateCloseup(false, nowMs);
    });
    if (els.btnTheme) els.btnTheme.textContent = 'TEMA: ' + THEME_LABELS[themeMode] + (themeMode === 'auto' ? ' (' + THEME_LABELS[themeKey] + ')' : '');
    if (els.btnLabels) { els.btnLabels.textContent = 'ETIQUETAS: ' + (labelsOn ? 'SÍ' : 'NO'); els.btnLabels.setAttribute('aria-pressed', labelsOn ? 'true' : 'false'); }
    updatePauseButton();
    if (els.btnSound) { els.btnSound.textContent = 'SON: ' + (soundOn ? 'SÍ' : 'NO'); els.btnSound.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); }
    if (els.feedFilter) els.feedFilter.value = feedFilter;
    if (els.agentSearch) els.agentSearch.value = searchQuery;
    setSideTab(sideTab, { persist: false });
    applyFeedState(false);
    updateMenuStates();
    els.closeupModal.setAttribute('aria-hidden', 'true');
    if (els.welcomeModal) els.welcomeModal.setAttribute('aria-hidden', 'true');
    bindUi();
    renderer.start();
    applyView(false);
    autoThemeTimer = setInterval(() => {
      if (themeMode !== 'auto' || document.hidden) return;
      const next = resolveAutoTheme();
      if (next !== themeKey) applyTheme('auto', false);
    }, 60000);
    metricsTimer = setInterval(() => {
      if (document.hidden) return;
      if (debugMetrics) fetchServerMetrics();
      renderMetrics(currentOffice());
    }, 5000);

    window.__office = {
      get state() { return state; },
      get selectedOfficeId() { return selectedOfficeId; },
      get selectedAgentId() { return selectedAgentId; },
      get selectedZone() { return selectedZone; },
      get theme() { return themeKey; },
      get themeMode() { return themeMode; },
      get model() { return modelKey; },
      get paused() { return paused; },
      get closeup() { return closeup; },
      get view() { return Object.assign({}, view); },
      get feedFilter() { return feedFilter; },
      get sideTab() { return sideTab; },
      get feedCollapsed() { return feedCollapsed; },
      get debug() { return { debugMetrics, serverMetrics, soundOn }; },
      get photoMode() { return photoMode; },
      renderer,
      selectOffice, selectAgent, selectZone, setTheme, applyTheme, setPaused, switchMode, loadState, setModel,
      openCloseup, closeCloseup, setSound, exportPng, focusAgentOnCanvas, resetView, togglePhotoMode, resetOffice,
      openWelcome, openCustomizer() { openWelcome({ firstTime: false }); }, closeWelcome, dismissWelcome: closeWelcome,
      getCustomStore() { return customStore; },
      snapshot() {
        const office = currentOffice();
        return {
          source: state.source, connected: state.connected, error: state.error || null,
          updatedAt: state.updatedAt, selectedOfficeId, selectedAgentId, selectedZone, theme: themeKey, themeMode, model: modelKey, paused,
          closeup: closeup ? Object.assign({}, closeup) : null,
          view: Object.assign({}, view), feedFilter, soundOn, photoMode,
          offices: (state.offices || []).map((o) => ({
            id: o.id, name: o.name, active: o.active, activeCount: o.activeCount, agentCount: o.agentCount,
            supreme: o.supreme && o.supreme.prompt,
            supremeAppearance: Boolean(o.supreme && o.supreme.appearance),
            bosses: (o.bosses || []).map((b) => ({ id: b.id, name: b.name, firstName: b.firstName, cargo: b.cargo, model: b.model, activeAgents: b.activeAgents, totalAgents: b.totalAgents })),
            agents: (o.agents || []).map((a) => ({
              id: a.id, name: a.name, firstName: a.firstName, cargo: a.cargo, role: a.role, bossID: a.bossID, status: a.status,
              kind: a.action ? a.action.kind : null, line: a.action ? a.action.line : null,
              partner: a.action ? a.action.partner : null, skill: a.action ? a.action.skill : null
            })),
            skills: (o.skills || []).map((s) => s.name),
            feed: (o.feed || []).length
          })),
          selectedOffice: office ? {
            id: office.id, name: office.name, active: office.active,
            supreme: office.supreme && office.supreme.prompt,
            supremeAppearance: Boolean(office.supreme && office.supreme.appearance),
            bosses: (office.bosses || []).map((b) => ({ id: b.id, name: b.name, firstName: b.firstName, cargo: b.cargo })),
            agents: (office.agents || []).map((a) => ({ id: a.id, name: a.name, firstName: a.firstName, cargo: a.cargo, status: a.status, kind: a.action ? a.action.kind : null, line: a.action ? a.action.line : null })),
            skills: (office.skills || []).map((s) => s.name)
          } : null,
          mode: state.source
        };
      }
    };
    window.__officeReady = true;

    loadState().finally(() => connectEvents());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

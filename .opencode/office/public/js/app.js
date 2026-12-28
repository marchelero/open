/* OpenCode Office frontend controller. */
(function () {
  'use strict';

  const PF = window.PixelFont;
  const SP = window.PixelSprites;
  const CW = 1200;
  const CH = 675;
  const THEMES = ['day', 'dusk', 'night'];
  const THEME_LABELS = { day: 'DÍA', dusk: 'ATARDECER', night: 'NOCHE' };
  const MODELS = ['clasica', 'moderna', 'loft'];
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
  let themeKey = 'day';
  let labelsOn = true;
  let paused = false;
  let pendingState = null;
  let modelKey = 'clasica';
  let closeup = null;
  let renderer = null;
  let eventSource = null;
  let eventSourceOk = false;
  let started = false;
  let demoRequestedByUrl = false;
  const sigs = {};
  const registry = new Map();

  const $ = (id) => document.getElementById(id);
  const els = {};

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

  function registerOfficePortraits(office) {
    if (!office) return;
    registry.clear();
    for (const boss of office.bosses || []) if (boss.appearance) registry.set('boss|' + boss.id, boss.appearance);
    for (const agent of office.agents || []) if (agent.appearance) registry.set('agent|' + agent.id, agent.appearance);
  }

  function paintPortraits(root) {
    const nodes = (root || document).querySelectorAll('canvas[data-portrait]');
    for (const cv of nodes) {
      if (cv.getAttribute('data-portrait') === 'supreme') continue;
      const app = registry.get(cv.getAttribute('data-portrait'));
      if (!app) continue;
      cv.width = 48; cv.height = 52;
      if (SP && SP.drawPortrait) SP.drawPortrait(cv, app, themeKey);
    }
    const phones = (root || document).querySelectorAll('canvas[data-phone]');
    for (const cv of phones) {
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
    el.innerHTML = html;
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
    const html = offices.map((o) => {
      const active = o.id === selectedOfficeId;
      return `<button class="office-tab ${active ? 'active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-office-id="${esc(o.id)}" title="${esc(o.directory)}">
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
    return `<button class="agent-row ${selectedId === agent.id ? 'selected' : ''}" data-agent-id="${esc(agent.id)}" title="${esc(person + ' - ' + cargo + ' · ' + line)}">
      <span class="status-dot ${running ? 'on' : 'off'}"></span>
      <span class="agent-main">
        <span class="agent-name">${esc(person + ' - ' + cargo)}</span>
        <span class="agent-role">${agent.role === 'subagent' ? 'subagente' : 'principal'}</span>
        <span class="agent-action">${esc(line)}</span>
      </span>
      <span class="pill kind-${esc(kind)} accent-${accent}">${esc(shortKind(kind))}</span>
    </button>`;
  }

  function renderSidePanels(office) {
    if (!office) {
      els.teamCount.textContent = '';
      setHtml(els.supremeCard, '<div class="side-placeholder"><div class="eyebrow">JEFE</div><p>Sin sesiones todavía.</p></div>', 'supreme', 'empty');
      setHtml(els.bossList, '<div class="side-placeholder"><p>Cuando OpenCode empiece a trabajar, aquí verás a cada modelo con su equipo de agentes.</p></div>', 'boss', 'empty');
      setHtml(els.detail, '<div class="detail-empty"><div class="eyebrow">DETALLE</div><p>Sin personajes que mostrar. Prueba el modo demo o abre OpenCode.</p></div>', 'detail', 'empty');
      return;
    }
    for (const b of office.bosses || []) if (b.appearance) registry.set('boss|' + b.id, b.appearance);
    for (const a of office.agents || []) if (a.appearance) registry.set('agent|' + a.id, a.appearance);

    const supHtml = renderSupreme(office);
    setHtml(els.supremeCard, supHtml, 'supreme', supHtml);

    const bossHtml = (office.bosses || []).map((boss) => {
      const accent = hashAccent(boss.id);
      const agents = bossAgents(office, boss);
      const hidden = Math.max(0, (boss.totalAgents || 0) - agents.length);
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
          ${hidden > 0 ? `<div class="more-note">+${esc(hidden)} agente${hidden === 1 ? '' : 's'} en otra sala</div>` : ''}
          ${agents.length === 0 && hidden === 0 ? '<div class="more-note">Sin agentes visibles</div>' : ''}
        </div>
      </div>`;
    }).join('') || '<div class="more-note">Sin jefes en esta oficina</div>';
    if (els.bossList.scrollTop) {
      const top = els.bossList.scrollTop;
      const changed = setHtml(els.bossList, bossHtml, 'boss', bossHtml);
      if (changed) els.bossList.scrollTop = top;
    } else {
      setHtml(els.bossList, bossHtml, 'boss', bossHtml);
    }
    els.teamCount.textContent = `${office.bosses.length} jefes · ${office.agentCount} agentes`;

    // detail card
    const agent = currentAgent(office);
    let detailHtml;
    if (!agent) {
      detailHtml = `<div class="detail-empty">
        <div class="eyebrow">DETALLE</div>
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
    const items = office.feed || [];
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
    setHtml(els.feed, html || '<li class="feed-empty">Sin acciones todavía. Cuando el equipo trabaje, aparecerán aquí.</li>', 'feed', html);
    els.feedCount.textContent = items.length ? `${items.length} recientes` : '';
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
    renderSidePanels(office);
    renderFeed(office);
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
    renderer.setOffice(office);
    updateChrome(office);
  }

  // ----------------------------------------------------------------- actions

  function selectOffice(id) {
    if (!state.offices.some((o) => o.id === id)) return;
    selectedOfficeId = id;
    selectedAgentId = null;
    updateAll();
  }

  function selectAgent(id) {
    selectedAgentId = id || null;
    const office = currentOffice();
    renderer.setSelected(selectedAgentId);
    if (office) { renderSidePanels(office); updateChrome(office); }
  }

  function cycleOffice(delta) {
    const offices = state.offices || [];
    if (offices.length < 2) return;
    const idx = offices.findIndex((o) => o.id === selectedOfficeId);
    const next = (idx + delta + offices.length) % offices.length;
    selectOffice(offices[next].id);
  }

  function setTheme(key) {
    if (!THEMES.includes(key)) return;
    themeKey = key;
    renderer.setTheme(themeKey);
    if (els.btnTheme) els.btnTheme.textContent = 'TEMA: ' + THEME_LABELS[themeKey];
    try { localStorage.setItem('opencode-office-theme', themeKey); } catch { /* ignore */ }
    paintPortraits(document);
  }

  function cycleTheme() {
    const idx = THEMES.indexOf(themeKey);
    setTheme(THEMES[(idx + 1) % THEMES.length]);
  }

  function setLabels(on) {
    labelsOn = Boolean(on);
    renderer.setLabels(labelsOn);
    if (els.btnLabels) {
      els.btnLabels.textContent = 'ETIQUETAS: ' + (labelsOn ? 'SÍ' : 'NO');
      els.btnLabels.setAttribute('aria-pressed', labelsOn ? 'true' : 'false');
    }
  }

  function setPaused(on) {
    paused = Boolean(on);
    renderer.setPaused(paused);
    if (els.btnPause) {
      els.btnPause.textContent = paused ? 'REANUDAR' : 'PAUSA';
      els.btnPause.setAttribute('aria-pressed', paused ? 'true' : 'false');
    }
    if (!paused && pendingState) {
      const next = pendingState;
      pendingState = null;
      applyIncoming(next, true);
    }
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
    state = incoming;
    if (!selectedOfficeId || !state.offices.some((o) => o.id === selectedOfficeId)) {
      selectedOfficeId = state.offices.some((o) => o.id === state.defaultOfficeId)
        ? state.defaultOfficeId
        : (state.offices[0] ? state.offices[0].id : null);
      selectedAgentId = null;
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
    const p = canvasPoint(ev);
    const hit = renderer.hitTest(p.x, p.y);
    renderer.canvas.classList.toggle('is-pointing', Boolean(hit));
    showTooltip(hit, ev);
  }

  function onCanvasLeave() {
    els.tooltip.hidden = true;
    renderer.canvas.classList.remove('is-pointing');
  }

  function onCanvasClick(ev) {
    const p = canvasPoint(ev);
    const hit = renderer.hitTest(p.x, p.y);
    if (!hit) { if (selectedAgentId) selectAgent(null); return; }
    if (hit.type === 'agent') { selectAgent(hit.id); openCloseup('agent', hit.id); return; }
    if (hit.type === 'boss') { openCloseup('boss', hit.id); return; }
    if (hit.type === 'supreme') { openCloseup('supreme', 'supreme'); return; }
    if (hit.type === 'librarian' || hit.type === 'operator') { openCloseup('staff', hit.type); }
  }

  // ---------------------------------------------------------------- close-up

  function setModel(key) {
    if (!MODELS.includes(key)) return;
    modelKey = key;
    renderer.setModel(modelKey);
    if (els.modelSelect) els.modelSelect.value = modelKey;
    try { localStorage.setItem('opencode-office-model', modelKey); } catch { /* ignore */ }
    renderer.dirty = true;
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
      return {
        kind: 'agent', name: a.firstName || a.name, cargo: a.cargo || a.name, roleLabel: a.role === 'subagent' ? 'SUBAGENTE' : 'PRINCIPAL',
        sub: `${bossPerson}${modelPart} · ${running ? 'trabajando' : 'descansando'}`,
        action: running ? a.action : null, appearance: a.appearance, runtime: rt, office,
        partner: renderer.actorPartner(a.id, 'agent'),
        actionLine: running ? a.action.line : idleText,
        meta: `tokens ${fmtCompact(a.tokens)} · sesión ${String(a.sessionID).slice(-8)}`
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

  function updateCloseup() {
    if (!closeup) return;
    const info = closeupInfo();
    if (!info) { closeCloseup(); return; }
    const badge = window.OfficeCloseup;
    if (badge) badge.render(els.closeupCanvas, info, themeKey, modelKey, renderer.t);
    els.closeupTitle.textContent = info.kind === 'supreme' ? 'JEFE' : String(`${info.name} - ${info.cargo}`).toUpperCase();
    els.closeupKicker.textContent = `CLOSE-UP · ${info.roleLabel || 'EMPLEADO'}`;
    els.closeupSub.textContent = info.sub || '';
    els.closeupAction.textContent = info.actionLine || '';
    els.closeupMeta.textContent = info.meta || '';
  }

  function openCloseup(kind, id) {
    closeup = { kind, id };
    els.closeupModal.hidden = false;
    document.body.classList.add('closeup-open');
    updateCloseup();
    try { els.closeupClose.focus(); } catch { /* ignore */ }
  }

  function closeCloseup() {
    if (!closeup) return;
    closeup = null;
    els.closeupModal.hidden = true;
    document.body.classList.remove('closeup-open');
  }

  function bindUi() {
    els.tabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-office-id]');
      if (btn) selectOffice(btn.getAttribute('data-office-id'));
    });
    els.bossList.addEventListener('click', (ev) => {
      const bossBtn = ev.target.closest('[data-closeup-boss]');
      if (bossBtn) { openCloseup('boss', bossBtn.getAttribute('data-closeup-boss')); return; }
      const row = ev.target.closest('[data-agent-id]');
      if (!row) return;
      const id = row.getAttribute('data-agent-id');
      if (selectedAgentId === id) { selectAgent(null); return; }
      selectAgent(id);
      openCloseup('agent', id);
    });
    els.supremeCard.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-closeup-supreme]');
      if (btn) openCloseup('supreme', 'supreme');
    });
    els.detail.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-closeup-agent]');
      if (btn) openCloseup('agent', btn.getAttribute('data-closeup-agent'));
    });
    els.closeupClose.addEventListener('click', closeCloseup);
    els.closeupModal.addEventListener('click', (ev) => { if (ev.target === els.closeupModal) closeCloseup(); });
    if (els.modelSelect) els.modelSelect.addEventListener('change', () => setModel(els.modelSelect.value));
    els.feed.addEventListener('click', (ev) => {
      const item = ev.target.closest('[data-agent-id]');
      if (!item) return;
      const officeId = item.getAttribute('data-office-id');
      const agentId = item.getAttribute('data-agent-id');
      const target = state.offices.find((o) => o.id === officeId);
      if (!target) return;
      selectedOfficeId = target.id;
      // Hidden agents (beyond the visible cap) are not selectable: keep the
      // current selection instead of selecting an id that will be cleared.
      if (agentId && (target.agents || []).some((a) => a.id === agentId)) selectedAgentId = agentId;
      updateAll();
    });
    els.canvas.addEventListener('mousemove', onCanvasMove);
    els.canvas.addEventListener('mouseleave', onCanvasLeave);
    els.canvas.addEventListener('click', onCanvasClick);
    els.btnTheme.addEventListener('click', cycleTheme);
    els.btnLabels.addEventListener('click', () => setLabels(!labelsOn));
    els.btnPause.addEventListener('click', () => setPaused(!paused));
    els.btnFullscreen.addEventListener('click', () => {
      const target = els.stagePanel;
      if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
      if (target.requestFullscreen) target.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
      els.btnFullscreen.textContent = document.fullscreenElement ? 'SALIR' : 'PANTALLA COMPLETA';
    });
    els.btnLive.addEventListener('click', () => switchMode('live'));
    els.btnDemo.addEventListener('click', () => switchMode('demo'));
    els.btnEmptyDemo.addEventListener('click', () => switchMode('demo'));
    els.btnEmptyRetry.addEventListener('click', () => { loadState(); els.connectionText.textContent = 'Reintentando conexión con OpenCode…'; });
    window.addEventListener('keydown', (ev) => {
      const target = ev.target;
      if (closeup) {
        if (ev.key === 'Escape') { ev.preventDefault(); closeCloseup(); }
        return;
      }
      if (target && target.closest && target.closest('button, input, textarea, select, a')) {
        if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight' && ev.key !== 'Escape') return;
      }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); cycleOffice(-1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); cycleOffice(1); }
      else if (ev.key === 'Escape') { if (selectedAgentId) selectAgent(null); }
      // NOTE: Space no longer toggles pause (it caused accidental "everything stopped" reports).
    });
    window.addEventListener('resize', () => { renderer.dirty = true; });
  }

  function init() {
    const params = new URLSearchParams(window.location.search);
    const paramTheme = params.get('theme');
    const paramModel = params.get('model');
    demoRequestedByUrl = params.get('demo') === '1';
    let stored = null; let storedModel = null;
    try {
      stored = localStorage.getItem('opencode-office-theme');
      storedModel = localStorage.getItem('opencode-office-model');
    } catch { /* ignore */ }
    themeKey = THEMES.includes(paramTheme) ? paramTheme : (THEMES.includes(stored) ? stored : 'day');
    modelKey = MODELS.includes(paramModel) ? paramModel : (MODELS.includes(storedModel) ? storedModel : 'clasica');

    for (const id of ['stats', 'officeTabs', 'liveBadge', 'connectionText', 'btnTheme', 'btnLabels', 'btnPause',
      'btnFullscreen', 'btnLive', 'btnDemo', 'stagePanel', 'stageWrap', 'officeCanvas', 'stageEmpty',
      'btnEmptyDemo', 'btnEmptyRetry', 'emptyTitle', 'emptyText', 'tooltip', 'supremeCard', 'bossList',
      'teamCount', 'detailCard', 'feedList', 'feedCount', 'modelSelect', 'closeupModal', 'closeupCanvas',
      'closeupTitle', 'closeupSub', 'closeupKicker', 'closeupAction', 'closeupMeta', 'closeupClose']) {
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
    els.btnTheme.textContent = 'TEMA: ' + THEME_LABELS[themeKey];
    els.btnLabels.textContent = 'ETIQUETAS: SÍ';
    els.btnLabels.setAttribute('aria-pressed', 'true');
    els.btnPause.setAttribute('aria-pressed', 'false');
    bindUi();
    renderer.start();
    (function closeupLoop() {
      if (closeup) updateCloseup();
      requestAnimationFrame(closeupLoop);
    })();

    window.__office = {
      get state() { return state; },
      get selectedOfficeId() { return selectedOfficeId; },
      get selectedAgentId() { return selectedAgentId; },
      get theme() { return themeKey; },
      get model() { return modelKey; },
      get paused() { return paused; },
      get closeup() { return closeup; },
      renderer,
      selectOffice, selectAgent, setTheme, setPaused, switchMode, loadState, setModel, openCloseup, closeCloseup,
      snapshot() {
        const office = currentOffice();
        return {
          source: state.source, connected: state.connected, error: state.error || null,
          updatedAt: state.updatedAt, selectedOfficeId, selectedAgentId, theme: themeKey, model: modelKey, paused,
          closeup: closeup ? Object.assign({}, closeup) : null,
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

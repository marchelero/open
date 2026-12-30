/* Canvas 2D pixel-art office renderer v3: selectable office models, zones, director. */
(function (global) {
  'use strict';

  const PF = global.PixelFont;
  const SP = global.PixelSprites;
  const OM = global.OfficeModels;
  const W = 1200;
  const H = 675;
  const FLOOR_Y = 120;
  const ROUTE_BOTTOM = 640;
  const MAX_INTERNS = 3;
  const INTERN_BATCH_MAX = 5;
  const CART_FLUSH_AT = 5;
  const CART_MAX = 24;
  const INTERN_NAMES = ['Paco', 'Luz', 'Teo', 'Mia', 'Bruno', 'Sol', 'Nora', 'Dani', 'Rita', 'Gael', 'Hugo', 'Alba', 'Val', 'Ines'];
  const FEMALE_INTERN_NAMES = new Set(['Ana', 'Mia', 'Zoe', 'Eva', 'Lia', 'Noa', 'Ivy', 'Luz', 'Uma', 'Sol', 'Vera', 'Alba', 'Emma', 'Lola', 'Sara', 'Nora', 'Julia', 'Clara', 'Val', 'Rita', 'Maya', 'Celia', 'Ines']);
  const CHAT_LINES = [
    'JAJA', '¿CAFE?', 'DALE', '¿Y AHORA?', 'QUE LIO', 'OK', 'DESCANSO',
    'BUEN TRABAJO', '¿LO VISTE?', 'OTRA VEZ EL BUG', 'VOY AL BAÑO', '¿JUGAMOS?',
    '¿REUNION?', 'TRAIGO CAFE', 'LO ARREGLE', '¿TERMINASTE?', 'EN EL ARCHIVO',
    'VOY POR UN LIBRO', 'EL JEFE LLAMO', 'SIN PRISA', 'MIRA ESTO', 'GENIAL',
    'SI, DALE', 'DESPUES', 'AHORA VUELVO', '¿VISTE EL PR?', 'ME TOMO UN CAFE',
    '¿COMEMOS?', '¿SKILL NUEVA?', 'QUE DORMIR', 'TE AYUDO', 'LISTO', '¿EN SERIO?',
    'JAJAJA', 'BUENISIMO', '¿OTRA VEZ?', 'CALMA', 'VAMOS'
  ];
  const SKILL_SHORT = {
    'architecture-decision-records': 'ADR', 'task-decomposition': 'TASKS', 'docs-writing': 'DOCS',
    'code-review': 'CODE-REV', 'accessibility': 'A11Y', 'code-explorer': 'EXPLORER',
    'tdd-workflow': 'TDD', 'api-design': 'API', 'caveman': 'CAVEMAN', 'docs-lookup': 'DOCS-LK',
    'frontend-patterns': 'FRONTEND', 'security-review': 'SECURITY'
  };

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function hashStr(value) {
    const s = String(value || '');
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rand01(x) { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function bossAccent(boss) { return (boss && boss.appearance && (boss.appearance.accent || boss.appearance.shirt)) || '#3f7cac'; }
  function shortSkillName(name, maxChars) {
    const max = maxChars || 11;
    const raw = String(name || '').toLowerCase();
    let s = SKILL_SHORT[raw];
    if (!s) {
      s = raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (s.length > max) s = s.slice(0, max - 2) + '..';
    }
    return PF.truncate(s, max);
  }
  function fmtTok(n) {
    const v = Number(n) || 0;
    if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
    if (v >= 1000) return (v / 1000).toFixed(1) + 'k';
    return String(v);
  }

  function computeLayout(office, model) {
    const bosses = (office && Array.isArray(office.bosses) ? office.bosses : []).slice(0, 4);
    const n = bosses.length;
    const work = model.work;
    const gap = n >= 4 ? 6 : 8;
    const podW = n > 0 ? Math.floor((work.x1 - work.x0 - gap * (n - 1)) / n) : 0;
    const byBoss = new Map();
    for (const agent of (office && office.agents) || []) {
      if (!byBoss.has(agent.bossID)) byBoss.set(agent.bossID, []);
      byBoss.get(agent.bossID).push(agent);
    }
    const pods = []; const bossPos = new Map(); const agentPos = new Map();
    let visibleCount = 0;
    const bossY = n === 4 ? 176 : 196;
    const firstRowY = n === 4 ? 288 : 300;
    const lastRowY = 588;
    const maxRows = 4;
    const rowGap = maxRows > 1 ? (lastRowY - firstRowY) / (maxRows - 1) : 0;
    const midRowY = (firstRowY + lastRowY) / 2;
    const crossY = n === 4 ? 218 : 240;
    const laneSet = new Set([bossY + 28]);
    bosses.forEach((boss, i) => {
      const x0 = work.x0 + i * (podW + gap);
      const x1 = x0 + podW;
      const cx = Math.round((x0 + x1) / 2);
      let baseCols; let maxSlots;
      if (n === 1) baseCols = 4; else if (n === 2) baseCols = 3; else if (n === 3) baseCols = 2; else baseCols = 2;
      maxSlots = maxRows * baseCols;
      const bp = { x: cx, y: bossY, laneY: bossY + 28 };
      bossPos.set(boss.id, bp);
      const all = byBoss.get(boss.id) || [];
      const visible = all.slice(0, maxSlots);
      let cols = baseCols;
      if (n === 1) cols = visible.length <= 2 ? 2 : (visible.length <= 6 ? 3 : 4);
      else if (n === 2) cols = visible.length <= 2 ? 2 : 3;
      else if (n === 4) cols = visible.length <= 2 ? 1 : 2;
      const spacingX = cols <= 1 ? 0 : Math.min(n === 1 ? 150 : (n === 2 ? 118 : 92), Math.floor((podW - 10) / cols));
      const usedRows = Math.min(maxRows, Math.max(1, Math.ceil(visible.length / cols)));
      const podRows = [];
      for (let r = 0; r < usedRows; r++) {
        const ry = Math.round(midRowY + (r - (usedRows - 1) / 2) * rowGap);
        podRows.push(ry); laneSet.add(ry + 30);
      }
      const positions = visible.map((agent, j) => {
        const col = j % cols; const row = Math.floor(j / cols);
        const dx = cols === 1 ? cx : cx + Math.round((col - (cols - 1) / 2) * spacingX);
        const dy = podRows[Math.min(row, podRows.length - 1)];
        const pos = { x: dx, y: dy, agent, boss, podIndex: i, index: j, col, row, laneY: dy + 30 };
        agentPos.set(agent.id, pos); visibleCount += 1; return pos;
      });
      const lastDeskY = positions.length ? Math.max(...positions.map((p) => p.y)) : bp.y;
      const rugBottom = Math.min(work.y1, Math.max(bp.y + 84, lastDeskY + 58));
      const contentW = Math.max(214, (cols > 1 ? (cols - 1) * spacingX : 0) + 120);
      const maxHalf = Math.floor((x1 - x0) / 2) - 8;
      const rugHalf = Math.min(maxHalf, Math.max(152, Math.ceil(contentW / 2)));
      const rugX0 = Math.round(cx - rugHalf); const rugX1 = Math.round(cx + rugHalf);
      pods.push({ index: i, x0, x1, cx, y0: work.y0, y1: work.y1, rugBottom, rugX0, rugX1, maxSlots, boss, agents: positions, hidden: Math.max(0, all.length - maxSlots), bossPos: bp });
    });
    const lanes = [...laneSet].sort((a, b) => a - b);
    const zoneData = OM.buildZoneData(model);
    return {
      model, bosses, pods, bossPos, agentPos, lanes, zoneData, crossY,
      cart: model.cart || { x: 600, y: 620 },
      hiddenAgents: Math.max(0, ((office && office.agents) || []).length - visibleCount),
      nameChars: 8,
      routeCtx: { leftCorr: model.corridorL, rightCorr: model.corridorR, crossY, bottom: crossY, edgeL: 14, edgeR: W - 14 },
      work
    };
  }

  function routeWaypoints(start, end, ctx) {
    const CL = ctx.leftCorr; const CR = ctx.rightCorr;
    const BL = ctx.crossY !== undefined ? ctx.crossY : ctx.bottom;
    const zone = (p) => {
      if (CL !== null && CL !== undefined && p.x < CL - 4) return 'L';
      if (CR !== null && CR !== undefined && p.x > CR + 4) return 'R';
      return 'C';
    };
    const sx = Math.round(start.x); const sy = Math.round(start.y);
    const ex = Math.round(end.x); const ey = Math.round(end.y);
    const pts = []; const lastRef = { x: sx, y: sy };
    const add = (x, y) => {
      x = Math.round(x); y = Math.round(y);
      if (Math.abs(x - lastRef.x) < 2 && Math.abs(y - lastRef.y) < 2) return;
      pts.push({ x, y }); lastRef.x = x; lastRef.y = y;
    };
    if (Math.abs(sx - ex) < 2 && Math.abs(sy - ey) < 2) return [{ x: ex, y: ey }];
    const zs = zone(start); const ze = zone(end);
    const corOf = (z) => z === 'L' ? CL : CR;
    if (zs === 'C' && ze === 'C') {
      if (Math.abs(sy - ey) < 3) { add(ex, ey); return pts; }
      const candidates = [];
      if (CL !== null && CL !== undefined) candidates.push({ x: CL, cost: (sx - CL) + (ex - CL) });
      if (CR !== null && CR !== undefined) candidates.push({ x: CR, cost: (CR - sx) + (CR - ex) });
      candidates.sort((a, b) => a.cost - b.cost);
      const cor = candidates.length ? candidates[0].x : Math.round((sx + ex) / 2);
      add(cor, sy); add(cor, ey); add(ex, ey); return pts;
    }
    if (zs === 'C') { const cor = corOf(ze); add(cor, sy); add(cor, ey); add(ex, ey); return pts; }
    if (ze === 'C') { const cor = corOf(zs); add(cor, sy); add(cor, ey); add(ex, ey); return pts; }
    if (zs === ze) { const cor = corOf(zs); add(cor, sy); add(cor, ey); add(ex, ey); return pts; }
    const c1 = corOf(zs); const c2 = corOf(ze);
    add(c1, sy); add(c1, BL); add(c2, BL); add(c2, ey); add(ex, ey); return pts;
  }

  class OfficeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.office = null; this._rawOffice = null;
      this.modelKey = 'clasica';
      this.layout = computeLayout(null, OM.getModel('clasica'));
      this.themeKey = 'day'; this.labels = true; this.selectedId = null; this.paused = false;
      this.t = 0; this.wallClock = Date.now(); this.last = 0; this.lastDraw = 0; this.dirty = true; this.raf = null;
      this._fallbackTimer = null; this._lastStep = Date.now();
      this.hitboxes = []; this.reducedMotion = false;
      try { this.reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* ignore */ }
      if (SP.setReducedMotion) SP.setReducedMotion(this.reducedMotion);
      this._originalOfficeId = null; this._bossRank = new Map(); this._agentRank = new Map(); this._displayOffice = null;
      this._lastPrompt = undefined; this._orderCallAt = null; this._orderCallPrompt = '';
      this._staticLayer = null; this._staticKey = ''; this._cartModelKey = ''; this._gradCache = new Map();
      this._closeupFn = null; this._started = false; this._labelBusy = []; this._hoverKey = null; this.selectedZone = null; this._lastRafAt = 0;
      this._labelQueue = []; this._labelSprites = []; this._labelDefer = false; this._labelOrder = 0; this.lastLabelDebug = { labels: [], rejected: 0 };
      this.enterSeq = 0; this.collabSeq = 0; this.collabTurn = 0; this.nextCollabAt = 1.0; this.lastCollab = null; this.collabHistory = [];
      this._onVis = this._onVis.bind(this);
      this._resetDirector(null);
      this.loop = this.loop.bind(this);
    }

    _rankOf(map, id) { if (!map.has(id)) map.set(id, map.size); return map.get(id); }

    _cartAttendant() {
      const name = INTERN_NAMES[hashStr('cart:attendant') % INTERN_NAMES.length] || 'Nora';
      const appearance = SP.staffFallbackAppearance('intern');
      appearance.role = 'intern';
      appearance.female = FEMALE_INTERN_NAMES.has(name);
      if (appearance.female) appearance.facialHair = 'none';
      appearance.hat = 'cap';
      appearance.capColor = '#2f8f8a';
      appearance.shirt = '#2f8f8a';
      appearance.accent = '#3f7cac';
      appearance.hairColor = '#3b2416';
      appearance.hairStyle = appearance.female ? 'long' : 'short';
      appearance.seed = 5;
      return { name, appearance };
    }

    _initCartState() {
      const spot = (this.layout && this.layout.model && this.layout.model.cart) || { x: 600, y: 590 };
      const pos = { x: spot.x, y: spot.y };
      const state = {
        pos, x: pos.x, y: pos.y, papers: 0, path: [], waypoints: [], wpIndex: 0,
        phase: 'roam', timer: 0, wait: 0.6, facing: 1, dest: null, mustArchive: false,
        filing: false, speed: 56, pulseUntil: 0, _routeKey: '',
        attendant: this._cartAttendant(), pusherPos: null
      };
      this._syncCartAttendantPose(state);
      return state;
    }

    _syncCartAttendantPose(c) {
      if (!c) return;
      const x = Math.round(c.pos ? c.pos.x : (c.x || 0));
      const y = Math.round(c.pos ? c.pos.y : (c.y || 0));
      const dir = c.facing === -1 ? -1 : 1;
      c.pusherPos = { x: x - dir * 39, y: y + 1 };
    }

    _resetDirector(officeId) {
      this._officeId = officeId;
      this.actors = new Map();
      this.interns = [];
      this.pendingInternTasks = [];
      this.internSeq = 0;
      const keepPapers = this.paperCart ? (this.paperCart.papers || 0) : 0;
      this.paperCart = this._initCartState();
      this.paperCart.papers = keepPapers;
      this._cartCollected = 0; this._cartArchived = 0;
      this.spotsOcc = new Map(); this.libSlots = [null, null];
      this.handledDispatch = new Set(); this.spawnedInterns = new Set(); this._pairMap = new Map();
      this._lastCloseup = 0; this._robotAckUntil = 0; this._librarianAckUntil = 0;
      this.enterSeq = 0; this.collabSeq = 0; this.collabTurn = 0; this.nextCollabAt = 1.0; this.lastCollab = null; this.collabHistory = [];
      this._labelQueue = []; this._labelSprites = []; this._labelDefer = false;
    }

    resetOfficeRuntime() {
      this.actors = new Map(); this.interns = []; this.pendingInternTasks = [];
      this.paperCart = { x: 0, y: 0, papers: 0 }; this._cartModelKey = '';
      this._originalOfficeId = null; this._bossRank = new Map(); this._agentRank = new Map();
      this._lastPrompt = undefined; this._orderCallAt = null; this._orderCallPrompt = '';
      this._lastStep = Date.now(); this.t = 0; this.dirty = true; this.office = null; this._rawOffice = null; this._displayOffice = null;
      this._resetDirector(null);
    }

    setModel(key) {
      const model = OM.getModel(key);
      if (model.key === this.modelKey) return;
      this.modelKey = model.key;
      this._originalOfficeId = null;
      this._bossRank = new Map(); this._agentRank = new Map();
      this._cancelCollabs();
      this.nextCollabAt = Math.max(this.nextCollabAt, this.t / 1000 + 0.8);
      if (this._rawOffice) this.setOffice(this._rawOffice); else this.layout = computeLayout(null, model);
      this.dirty = true;
    }

    setOffice(office) {
      const raw = office || null;
      this._rawOffice = raw;
      if (!raw) {
        this.office = null; this._displayOffice = null;
        this.layout = computeLayout(null, OM.getModel(this.modelKey));
        this.dirty = true; return;
      }
      if (raw.id !== this._originalOfficeId) {
        this._originalOfficeId = raw.id;
        this._bossRank = new Map(); this._agentRank = new Map();
        this._lastPrompt = undefined; this._orderCallAt = null; this._orderCallPrompt = '';
        this._resetDirector(raw.id);
      }
      const rawPrompt = raw.supreme && raw.supreme.prompt ? String(raw.supreme.prompt) : '';
      if (this._lastPrompt === undefined) {
        this._lastPrompt = rawPrompt; this._orderCallAt = this.t; this._orderCallPrompt = rawPrompt;
      } else if (rawPrompt !== this._lastPrompt) {
        this._lastPrompt = rawPrompt; this._orderCallAt = this.t; this._orderCallPrompt = rawPrompt;
      }
      const rawBosses = Array.isArray(raw.bosses) ? raw.bosses : [];
      for (const b of rawBosses) this._rankOf(this._bossRank, b.id);
      const bosses = rawBosses.slice().sort((a, b) => this._bossRank.get(a.id) - this._bossRank.get(b.id));
      const rawAgents = Array.isArray(raw.agents) ? raw.agents : [];
      for (const a of rawAgents) this._rankOf(this._agentRank, a.id);
      const agents = rawAgents.slice().sort((a, b) => {
        const ba = this._bossRank.has(a.bossID) ? this._bossRank.get(a.bossID) : 999;
        const bb = this._bossRank.has(b.bossID) ? this._bossRank.get(b.bossID) : 999;
        if (ba !== bb) return ba - bb;
        return this._agentRank.get(a.id) - this._agentRank.get(b.id);
      });
      this._displayOffice = Object.assign({}, raw, { bosses, agents });
      this.office = this._displayOffice;
      this.layout = computeLayout(this._displayOffice, OM.getModel(this.modelKey));
      if (this._cartModelKey !== this.layout.model.key) {
        const keepPapers = this.paperCart ? (this.paperCart.papers || 0) : 0;
        this._cartModelKey = this.layout.model.key;
        this.paperCart = this._initCartState();
        this.paperCart.papers = keepPapers;
      } else if (!this.paperCart) this.paperCart = this._initCartState();
      if (this.selectedId && !this.layout.agentPos.has(this.selectedId)) this.selectedId = null;
      this.dirty = true;
    }

    setTheme(key) { if (SP.THEMES[key]) { this.themeKey = key; this.dirty = true; } }
    setLabels(on) { this.labels = Boolean(on); this.dirty = true; }
    setSelected(id) { this.selectedId = id || null; this.dirty = true; }
    setHover(key) { if (this._hoverKey !== key) { this._hoverKey = key || null; this.dirty = true; } }
    setSelectedZone(zone) { this.selectedZone = zone || null; this.dirty = true; }
    setCloseupUpdater(fn) { this._closeupFn = typeof fn === 'function' ? fn : null; }
    setPaused(on) {
      this.paused = Boolean(on);
      if (!this.paused) this._lastStep = Date.now();
      this.dirty = true;
    }
    setReducedMotion(on) {
      this.reducedMotion = Boolean(on);
      if (SP.setReducedMotion) SP.setReducedMotion(this.reducedMotion);
      this.dirty = true;
    }

    _startTimers() {
      if (document.hidden) return;
      if (!this.raf) this.raf = requestAnimationFrame(this.loop);
      if (!this._fallbackTimer) this._fallbackTimer = setInterval(() => this._fallbackTick(), 400);
    }
    _onVis() {
      if (document.hidden) {
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = null;
        if (this._fallbackTimer) clearInterval(this._fallbackTimer);
        this._fallbackTimer = null;
      } else {
        this.last = performance.now(); this._lastStep = Date.now(); this.lastDraw = 0; this.dirty = true; this._lastRafAt = 0;
        this._startTimers();
      }
    }
    start() {
      if (this.raf) cancelAnimationFrame(this.raf);
      if (this._fallbackTimer) clearInterval(this._fallbackTimer);
      if (!this._started) { document.addEventListener('visibilitychange', this._onVis); this._started = true; }
      this.last = performance.now(); this.wallClock = Date.now(); this._lastStep = Date.now();
      this._startTimers();
    }
    stop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      if (this._fallbackTimer) clearInterval(this._fallbackTimer);
      if (this._started) { document.removeEventListener('visibilitychange', this._onVis); this._started = false; }
      this.raf = null; this._fallbackTimer = null;
    }
    _fallbackTick() {
      if (this.paused || !this.office || document.hidden) return;
      const mono = performance.now();
      // Only act as a safety net when requestAnimationFrame is actually stalled.
      if (mono - this._lastRafAt < 650) return;
      const now = Date.now();
      if (now - this._lastStep >= 340) {
        this._step(now);
        if (this._closeupFn) this._closeupFn(mono);
        this.render();
        this.dirty = false;
      }
    }
    _step(nowMs) {
      if (this.paused || !this.office) return;
      const dt = Math.min(4000, Math.max(0, nowMs - this._lastStep));
      this._lastStep = nowMs;
      if (dt <= 0) return;
      this.t += dt; this.wallClock = Date.now();
      this._syncActors(this.office, this.layout);
      this._updateDirector(dt / 1000, this.t / 1000, this.t, this.layout);
    }
    loop(now) {
      if (document.hidden) { this.raf = null; return; }
      this._lastRafAt = typeof performance !== 'undefined' ? performance.now() : now;
      this.raf = requestAnimationFrame(this.loop);
      if (!this.paused) this._step(Date.now());
      if (this._closeupFn && !this.paused) this._closeupFn(now);
      if (!this.office) return;
      if (this.paused && !this.dirty) return;
      if (now - this.lastDraw < 30) return;
      this.lastDraw = now; this.dirty = false;
      this.render();
    }

    hitTest(x, y) {
      for (let i = this.hitboxes.length - 1; i >= 0; i--) {
        const h = this.hitboxes[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
      }
      return null;
    }

    /** Runtime state for the close-up view. */
    actorRuntime(id, type) {
      const actor = this.actors.get((type === 'boss' ? 'boss:' : 'agent:') + id);
      if (!actor) return null;
      const task = actor.task;
      const taskWalk = task && (task.type === 'archive' || task.type === 'library') && (task.phase === 'go' || task.phase === 'back');
      const visitWalk = task && task.type === 'visit' && (task.phase === 'go' || task.phase === 'back');
      const walkMode = actor.mode === 'toSpot' || actor.mode === 'toDesk' || (actor.mode === 'bossVisit' && !(task && task.phase === 'talk'));
      const walking = Boolean((actor.path && actor.path.length > 0) || taskWalk || visitWalk || walkMode);
      return {
        mode: actor.mode, spot: actor.spot ? { id: actor.spot.id, pose: actor.spot.pose, tagDy: actor.spot.tagDy, zone: actor.spot.zone || '' } : null,
        activity: actor.activity,
        task: task ? {
          type: task.type, phase: task.phase, target: task.target, skill: task.skill,
          label: task.label || '', targetShort: task.targetShort || '', dispatch: Boolean(task.dispatch),
          team: task.type === 'collab' ? { kind: task.kind, pairKey: task.pairKey, partnerKey: task.partnerKey, sharedTask: task.sharedTask || '' } : undefined
        } : null,
        team: task && task.type === 'collab' ? { kind: task.kind, partnerKey: task.partnerKey, sharedTask: task.sharedTask || '' } : null,
        pos: { x: Math.round(actor.pos.x), y: Math.round(actor.pos.y) }, walking,
        facing: actor.facing, activeKey: actor.activeKey
      };
    }

    _partnerInfo(other, reason, extra) {
      return Object.assign({
        id: other.id, name: other.name, firstName: other.firstName || other.name, cargo: other.cargo || '',
        appearance: other.appearance, seed: other.seed, activity: other.activity, mode: other.mode,
        line: (this._pairMap && this._pairMap.get(other.key)) || '', reason
      }, extra || {});
    }

    /** Companion for the close-up: the person this character is talking to (chat/meet/visit). */
    actorPartner(id, type) {
      const actor = this.actors.get((type === 'boss' ? 'boss:' : 'agent:') + id);
      if (!actor) return null;
      if (actor.task && actor.task.type === 'collab' && actor.task.partnerKey) {
        const partner = this.actors.get(actor.task.partnerKey);
        if (partner) {
          const sharedTask = actor.task.sharedTask || (partner.def && partner.def.agent && partner.def.agent.teamTask) || '';
          return this._partnerInfo(partner, 'team', {
            line: actor.task.teamLine || 'EN EQUIPO', task: sharedTask, teamKind: actor.task.kind || 'sync', team: true
          });
        }
      }
      if (actor.type === 'boss' && actor.task && actor.task.type === 'visit') {
        const tgt = this.actors.get(actor.task.targetKey);
        if (tgt && (actor.task.phase === 'talk' || actor.task.phase === 'go' || actor.mode === 'bossVisit')) return this._partnerInfo(tgt, 'visit');
      }
      if (actor.type === 'agent') {
        for (const b of this.actors.values()) {
          if (b.type === 'boss' && b.task && b.task.type === 'visit' && b.task.targetKey === actor.key && b.task.phase === 'talk') return this._partnerInfo(b, 'visit');
        }
      }
      if (actor.mode === 'atSpot' && !actor.task) {
        let best = null; let bestD = Infinity;
        const reason = actor.activity === 'meet' ? 'meet' : (actor.activity === 'chat' ? 'chat' : '');
        if (!reason) return null;
        for (const other of this.actors.values()) {
          if (other === actor || other.mode !== 'atSpot' || other.task) continue;
          if (other.type !== 'agent' && other.type !== 'boss') continue;
          const dx = Math.abs(other.pos.x - actor.pos.x); const dy = Math.abs(other.pos.y - actor.pos.y);
          if (dx > 110 || dy > 54) continue;
          const d = dx + dy * 1.5;
          if (d < bestD) { bestD = d; best = other; }
        }
        if (best) return this._partnerInfo(best, reason);
      }
      return null;
    }

    // ------------------------------------------------------------- simulation

    _rand(key, salt) { return rand01((hashStr(key) % 9973) * 0.137 + (salt || 0) * 1.618); }

    _newActor(key, type, id, name, shortName, appearance, desk, maxChars, firstName, cargo) {
      const r = this._rand(key, 1);
      return {
        key, type, id, name, firstName: firstName || name, cargo: cargo || '', shortName, appearance, maxChars: maxChars || 9, seed: this._rand(key, 2) * 9,
        desk: { seat: { x: desk.x, y: desk.y - 6 }, front: { x: desk.x, y: desk.laneY } },
        pos: { x: desk.x, y: desk.y - 6 }, path: [], speed: 76, mode: 'desk', facing: 0,
        spot: null, activity: null, activityStart: 0, activityTimer: 0,
        idleTimer: 1.4 + r * 3.2, activeKey: null, task: null, def: null, seenActionKey: null,
        nextTaskAt: type === 'boss' ? 4.0 + (desk.x / W) * 4.2 + r * 2.2 : 2.4 + r * 3.0,
        lastSpot: null, ackUntil: 0, order: 0, parentKey: null, teamKey: '', teamTask: '', teamKind: '',
        enterAt: 0, enterDur: 320,
        deskPapers: 0, archiveQueued: false, paperActionKey: null, paperMeta: null, archivedKey: null
      };
    }

    _markEnter(actor) {
      if (!actor || actor.enterAt) return;
      const seq = this.enterSeq++;
      actor.enterAt = this.t + (seq % 8) * 55;
      actor.enterDur = 320;
    }
    _actorAppear(actor) {
      if (!actor || this.reducedMotion || !actor.enterAt) return 1;
      const p = (this.t - actor.enterAt) / (actor.enterDur || 320);
      return p <= 0 ? 0 : p >= 1 ? 1 : p;
    }

    _isOrderCall() {
      return this._orderCallAt !== null && (this.t - this._orderCallAt) < 5600;
    }

    _syncActors(office, layout) {
      const present = new Set();
      for (const pod of layout.pods) {
        const boss = pod.boss; const bkey = 'boss:' + boss.id;
        const bossFirst = boss.firstName || boss.name || 'Jefe';
        const bossCargo = boss.cargo || 'Jefe';
        const bossShort = PF.truncate(String(bossFirst).toUpperCase(), 8);
        let bossActor = this.actors.get(bkey);
        if (!bossActor) {
          bossActor = this._newActor(bkey, 'boss', boss.id, boss.name, bossShort, boss.appearance, { x: pod.bossPos.x, y: pod.bossPos.y, laneY: pod.bossPos.laneY }, 8, bossFirst, bossCargo);
          bossActor.order = pod.index * 1000;
          this._markEnter(bossActor);
          this.actors.set(bkey, bossActor);
        }
        bossActor.appearance = boss.appearance; bossActor.name = boss.name;
        bossActor.firstName = bossFirst; bossActor.cargo = bossCargo; bossActor.shortName = bossShort;
        bossActor.desk = { seat: { x: pod.bossPos.x, y: pod.bossPos.y - 6 }, front: { x: pod.bossPos.x, y: pod.bossPos.laneY } };
        bossActor.def = { type: 'boss', key: bkey, id: boss.id, boss, pod, activeAgents: boss.activeAgents || 0, totalAgents: boss.totalAgents || 0, firstName: bossFirst, cargo: bossCargo, shortName: bossShort };
        present.add(bkey);
        for (const pos of pod.agents) {
          const a = pos.agent; const akey = 'agent:' + a.id;
          const first = a.firstName || a.name; const cargo = a.cargo || a.name;
          const shortName = PF.truncate(String(first).toUpperCase(), layout.nameChars);
          let actor = this.actors.get(akey);
          if (!actor) {
            actor = this._newActor(akey, 'agent', a.id, a.name, shortName, a.appearance, { x: pos.x, y: pos.y, laneY: pos.laneY }, layout.nameChars, first, cargo);
            actor.order = pod.index * 1000 + 10 + pos.index;
            this._markEnter(actor);
            this.actors.set(akey, actor);
          }
          actor.order = pod.index * 1000 + 10 + pos.index;
          actor.appearance = a.appearance; actor.name = a.name; actor.firstName = first; actor.cargo = cargo; actor.shortName = shortName; actor.maxChars = layout.nameChars;
          actor.desk = { seat: { x: pos.x, y: pos.y - 6 }, front: { x: pos.x, y: pos.laneY } };
          actor.parentKey = a.parentID ? 'agent:' + a.parentID : null;
          actor.teamKey = a.teamKey || a.rootID || a.id;
          actor.teamTask = a.teamTask || '';
          actor.teamKind = a.role === 'subagent' ? 'delegate' : 'team';
          actor.def = { type: 'agent', key: akey, id: a.id, agent: a, boss: pod.boss, pod, pos, firstName: first, cargo, shortName, action: a.action && a.action.status === 'running' ? a.action : null, status: a.status, team: { key: actor.teamKey, task: actor.teamTask, kind: actor.teamKind } };
          present.add(akey);
        }
      }
      for (const it of this.interns) {
        for (const item of it.items || []) {
          if (item.targetActorKey && !present.has(item.targetActorKey)) item.targetActorKey = null;
        }
      }
      for (const [key, actor] of [...this.actors]) {
        if (present.has(key)) continue;
        this._releaseSpot(actor); this._releaseLibSlot(actor);
        this.actors.delete(key);
      }
    }

    _releaseSpot(actor) {
      if (actor.spot && !actor.spot.virtual && this.spotsOcc.get(actor.spot.id) === actor.key) this.spotsOcc.delete(actor.spot.id);
      actor.spot = null; actor.activity = null;
    }
    _releaseLibSlot(actor) {
      const slot = actor.task && actor.task.type === 'library' ? actor.task.slot : actor.libSlot;
      if (slot && typeof slot.slot === 'number' && this.libSlots[slot.slot] === actor.key) this.libSlots[slot.slot] = null;
      actor.libSlot = null;
    }
    _nextLibrarySlot(actor) {
      for (let i = 0; i < this.layout.zoneData.lib.read.length; i++) {
        if (!this.libSlots[i] || this.libSlots[i] === actor.key) {
          this.libSlots[i] = actor.key; actor.libSlot = i;
          const s = this.layout.zoneData.lib.read[i];
          return { x: s.x, y: s.y, slot: i, visitX: s.visitX, visitFacing: s.visitFacing };
        }
      }
      return null;
    }

    _advanceWalk(actor, dt) {
      let remaining = dt * (actor.speed || 76);
      while (remaining > 0 && actor.path.length) {
        const tgt = actor.path[0]; const dx = tgt.x - actor.pos.x; const dy = tgt.y - actor.pos.y;
        const d = Math.hypot(dx, dy);
        if (d <= remaining || d < 0.6) {
          actor.pos.x = tgt.x; actor.pos.y = tgt.y; actor.path.shift(); remaining -= d;
          if (Math.abs(dx) > 1) actor.facing = dx > 0 ? 1 : -1;
        } else {
          actor.pos.x += (dx / d) * remaining; actor.pos.y += (dy / d) * remaining;
          if (Math.abs(dx) > 0.4) actor.facing = dx > 0 ? 1 : -1;
          remaining = 0;
        }
      }
      if (!actor.path.length) { actor.pos.x = Math.round(actor.pos.x); actor.pos.y = Math.round(actor.pos.y); return true; }
      return false;
    }

    _walkTo(actor, dest, layout, speed, fromCurrent) {
      if (fromCurrent === undefined) fromCurrent = false;
      const atDesk = actor.mode === 'desk' && !fromCurrent;
      const start = atDesk ? { x: actor.desk.front.x, y: actor.desk.front.y } : { x: actor.pos.x, y: actor.pos.y };
      const route = routeWaypoints(start, dest, layout.routeCtx);
      actor.path = (atDesk ? [{ x: start.x, y: start.y }] : []).concat(route);
      actor.speed = speed;
    }

    _syncActorToDesk(actor) {
      actor.mode = 'desk'; actor.pos = { x: actor.desk.seat.x, y: actor.desk.seat.y }; actor.path = []; actor.facing = 0;
    }
    _sendToDeskWalk(actor, layout, speed) {
      if (actor.mode === 'desk') { this._syncActorToDesk(actor); return false; }
      actor.task = { type: 'summon' }; actor.mode = 'toDesk';
      this._walkTo(actor, actor.desk.front, layout, speed || 165, true);
      actor.idleTimer = 0;
      return true;
    }

    _pickSpot(actor, nowSec, excludeId) {
      const all = this.layout.zoneData.spots;
      const free = all.filter((s) => !this.spotsOcc.has(s.id) && s.id !== excludeId && s.id !== actor.lastSpot);
      const pool = free.length ? free : all.filter((s) => !this.spotsOcc.has(s.id) && s.id !== excludeId);
      if (!pool.length) return null;
      return pool[Math.floor(this._rand(actor.key, Math.floor(nowSec * 3.1) + actor.seed) * pool.length) % pool.length];
    }
    _pickActivity(spot, actor, nowSec) {
      let list = spot.activities || ['stretch'];
      if (list.length > 1) {
        const h = new Date().getHours();
        const pref = h >= 12 && h < 15 ? ['eat', 'coffee', 'chat']
          : (h >= 9 && h < 12 ? ['coffee', 'read', 'meet', 'phone']
            : (h >= 15 && h < 19 ? ['game', 'coffee', 'chat', 'meet']
              : ['read', 'nap', 'gaze', 'chat']));
        const weighted = [];
        for (const a of list) { weighted.push(a); if (pref.includes(a)) weighted.push(a, a); }
        if (weighted.length) list = weighted;
      }
      return list[Math.floor(this._rand(actor.key, Math.floor(nowSec * 5.3) + 13.7) * list.length) % list.length];
    }
    _startIdleOuting(actor, layout, nowSec) {
      const spot = this._pickSpot(actor, nowSec, null);
      if (spot) {
        this.spotsOcc.set(spot.id, actor.key);
        actor.spot = spot; actor.lastSpot = spot.id; actor.activity = this._pickActivity(spot, actor, nowSec);
        this._walkTo(actor, { x: spot.x, y: spot.y }, layout, 72 + Math.floor(this._rand(actor.key, nowSec) * 14));
        actor.mode = 'toSpot';
      } else {
        const lane = layout.lanes[Math.floor(this._rand(actor.key, Math.floor(nowSec * 2.3)) * layout.lanes.length) % layout.lanes.length];
        const x = layout.work.x0 + 50 + Math.floor(this._rand(actor.key, Math.floor(nowSec * 1.7) + 4) * (layout.work.x1 - layout.work.x0 - 100));
        const stroll = { id: 'stroll', virtual: true, x, y: lane, pose: 'stand', activities: ['stretch', 'phone', 'chat'], duration: [8, 13], face: 0, tagDy: 0 };
        actor.spot = stroll; actor.activity = this._pickActivity(stroll, actor, nowSec);
        this._walkTo(actor, { x, y: lane }, layout, 80); actor.mode = 'toSpot';
      }
    }

    _updateIdleActor(actor, dt, nowSec, layout) {
      if (actor.mode === 'desk') {
        actor.pos = { x: actor.desk.seat.x, y: actor.desk.seat.y };
        actor.idleTimer -= dt;
        if (actor.idleTimer <= 0) this._startIdleOuting(actor, layout, nowSec);
      } else if (actor.mode === 'toSpot') {
        if (this._advanceWalk(actor, dt)) {
          const sp = actor.spot; const d = (sp && sp.duration) || [8, 15];
          actor.mode = 'atSpot'; actor.pos = { x: sp.x, y: sp.y };
          actor.activityStart = nowSec; actor.activityTimer = d[0] + this._rand(actor.key, nowSec) * (d[1] - d[0]);
          actor.facing = sp.face || 0;
        }
      } else if (actor.mode === 'atSpot') {
        actor.activityTimer -= dt;
        if (actor.activityTimer <= 0) {
          const old = actor.spot; this._releaseSpot(actor);
          const r = this._rand(actor.key, nowSec + 9.1);
          const next = r < 0.18 ? null : this._pickSpot(actor, nowSec, old && old.id);
          if (next) {
            this.spotsOcc.set(next.id, actor.key);
            actor.spot = next; actor.lastSpot = next.id; actor.activity = this._pickActivity(next, actor, nowSec);
            this._walkTo(actor, { x: next.x, y: next.y }, layout, 76, true); actor.mode = 'toSpot';
          } else {
            this._walkTo(actor, actor.desk.front, layout, 82, true); actor.mode = 'toDesk';
          }
        }
      } else if (actor.mode === 'toDesk') {
        if (this._advanceWalk(actor, dt)) {
          this._syncActorToDesk(actor);
          actor.idleTimer = 1.5 + this._rand(actor.key, nowSec + 3.3) * 2.6;
          if (actor.type === 'boss') actor.nextTaskAt = nowSec + 1.2 + this._rand(actor.key, nowSec + 7) * 1.5;
        }
      }
    }

    _makeInternTask(agentDef, action, layout) {
      const agentActor = agentDef ? (this.actors.get('agent:' + agentDef.agent.id) || null) : null;
      const agentKey = agentActor ? agentActor.key : null;
      const meta = SP.actionMeta(action.kind);
      let targetShort = agentDef ? agentDef.shortName : 'AGENTE';
      if (action.kind === 'write' || action.kind === 'read') {
        const base = String(action.target || '').replace(/\.[a-z0-9]+$/i, '');
        if (base) targetShort = PF.truncate(base.toUpperCase().replace(/[^A-Z0-9_-]/g, ''), 9) || targetShort;
      }
      const stops = [];
      let label = PF.truncate(meta.label + ' → ' + targetShort, 16);
      if (action.kind === 'write' || action.kind === 'compact') {
        label = PF.truncate((action.kind === 'compact' ? 'COMPACTAR' : 'GUARDAR') + ' → ' + targetShort, 16);
        if (agentKey) stops.push({ kind: 'actor', key: agentKey, action: 'pickup' });
        stops.push({ kind: 'archive', action: 'file' });
      } else if (action.kind === 'read') {
        label = PF.truncate('LIBRO → ' + targetShort, 16);
        const lib = layout.zoneData.lib;
        const home = lib && lib.home ? lib.home : { x: layout.work.x0 + 60, y: layout.crossY };
        stops.push({ kind: 'point', x: Math.max(20, home.x - 18), y: home.y + 2, role: 'librarian', action: 'pickup', label: 'BIBLIOTECA' });
        if (agentKey) stops.push({ kind: 'actor', key: agentKey, action: 'drop' });
      } else if (action.kind === 'shell') {
        label = PF.truncate('SHELL → ' + targetShort, 16);
        const op = layout.zoneData.operator || { x: layout.work.x0 + 80, y: 626 };
        stops.push({ kind: 'point', x: Math.max(20, op.x - 38), y: op.y - 2, role: 'robot', action: 'pickup', label: 'ROBOT' });
        if (agentKey) stops.push({ kind: 'actor', key: agentKey, action: 'drop' });
      } else if (agentKey) {
        stops.push({ kind: 'actor', key: agentKey, action: 'drop' });
      } else {
        stops.push({ kind: 'point', x: layout.work.x0 + 60, y: layout.crossY, action: 'drop' });
      }
      const fallbackName = INTERN_NAMES[hashStr(action.key) % INTERN_NAMES.length];
      const internName = action.internName || fallbackName;
      const appearance = action.internAppearance || SP.staffFallbackAppearance('intern');
      if (appearance.female === undefined) appearance.female = FEMALE_INTERN_NAMES.has(internName);
      return {
        key: action.key, kind: action.kind, label, color: meta.color,
        stops, stopIdx: 0, dispatchTargetKey: null,
        agentKey: agentKey || '',
        targetActorKey: agentKey,
        name: internName,
        appearance
      };
    }

    _maybeSpawnIntern(agentDef, action, layout, nowSec) {
      if (!action || !action.key) return;
      if (['think', 'speak', 'idle', 'skill', 'delegate', 'error'].includes(action.kind)) return;
      if (this.spawnedInterns.has(action.key)) return;
      this.spawnedInterns.add(action.key);
      if (this.spawnedInterns.size > 800) this.spawnedInterns = new Set([...this.spawnedInterns].slice(-400));
      this.pendingInternTasks.push(this._makeInternTask(agentDef, action, layout));
      if (this.pendingInternTasks.length > 60) this.pendingInternTasks = this.pendingInternTasks.slice(-30);
    }

    _internEntry(layout) {
      return (layout && layout.model && layout.model.exit) || { x: 1222, y: 592 };
    }
    _internTaskPoint(task, layout) {
      if (task && task.targetActorKey) {
        const tgt = this.actors.get(task.targetActorKey);
        if (tgt) return this._internTargetPoint(tgt);
      }
      return (task && task.destPos) || { x: layout.work.x0 + 60, y: layout.crossY };
    }
    _internStop(item, layout) {
      const stop = item.stops && item.stops[item.stopIdx];
      if (!stop) return null;
      if (stop.kind === 'actor') {
        const actor = this.actors.get(stop.key);
        if (!actor) return { stop, missing: true };
        return { stop, actor, point: this._internTargetPoint(actor) };
      }
      if (stop.kind === 'archive') {
        const a = layout.zoneData.archive;
        return { stop, point: { x: Math.round(a.x + 22), y: Math.round(a.y + 2) } };
      }
      return { stop, point: { x: stop.x, y: stop.y } };
    }
    _internNextStop(it, layout) {
      while (it.index < it.items.length) {
        const item = it.items[it.index];
        while (item.stopIdx < item.stops.length) {
          const info = this._internStop(item, layout);
          if (info && !info.missing) {
            it.dest = info.point;
            it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, info.point, layout.routeCtx);
            it.facing = info.point.x >= it.pos.x ? 1 : -1;
            it.phase = 'to';
            return true;
          }
          item.stopIdx += 1;
        }
        it.index += 1;
      }
      this._sendInternToExit(it, layout);
      return false;
    }
    _dispatchInternTasks(layout) {
      while (this.pendingInternTasks.length) {
        const nextTask = this.pendingInternTasks[0];
        let target = this.interns.find((it) => it.phase !== 'leave' && it.items && it.items.length < INTERN_BATCH_MAX &&
          it.items[0] && it.items[0].kind === nextTask.kind);
        if (target) {
          target.items.push(this.pendingInternTasks.shift());
          continue;
        }
        if (this.interns.length >= MAX_INTERNS) break;
        const first = this.pendingInternTasks.shift();
        const batch = [first];
        for (let i = 0; i < this.pendingInternTasks.length && batch.length < INTERN_BATCH_MAX;) {
          const cand = this.pendingInternTasks[i];
          if (cand.kind === first.kind) {
            batch.push(cand); this.pendingInternTasks.splice(i, 1);
          } else i++;
        }
        const entry = this._internEntry(layout);
        const seq = this.internSeq++;
        target = {
          key: first.key + ':batch' + seq, kind: first.kind, label: first.label, color: first.color,
          items: batch, index: 0, phase: 'to', timer: 0, wave: false,
          name: first.name, appearance: first.appearance, hasCart: seq % 3 === 1 || first.kind === 'write' || first.kind === 'read',
          labelLayer: hashStr(first.key) % 5,
          pos: { x: entry.x, y: entry.y }, path: [], speed: 86, facing: -1, seed: this._rand(first.key, 1) * 9, origin: entry, dest: null
        };
        this.interns.push(target);
        this._internNextStop(target, layout);
      }
    }

    _spawnDispatchIntern(bossActor, agentActor, action, targetActor, targetShort, layout) {
      const destActor = targetActor || agentActor;
      const dest = this._internPointForActor(destActor);
      const label = PF.truncate('DELEGATE → ' + targetShort, 16);
      const fallbackName = INTERN_NAMES[hashStr(action.key) % INTERN_NAMES.length];
      const internName = action.internName || fallbackName;
      const internApp = action.internAppearance || SP.staffFallbackAppearance('intern');
      if (internApp.female === undefined) internApp.female = FEMALE_INTERN_NAMES.has(internName);
      const task = {
        key: action.key + ':dispatch', kind: 'delegate', color: SP.actionMeta('delegate').color,
        label, stops: [{ kind: 'actor', key: destActor.key, action: 'drop' }], stopIdx: 0,
        agentKey: agentActor ? agentActor.key : '', targetActorKey: destActor.key, destPos: dest,
        name: internName,
        appearance: internApp,
        dispatchTargetKey: targetActor && agentActor && targetActor.key !== agentActor.key ? targetActor.key : null
      };
      this.pendingInternTasks.push(task);
      this._dispatchInternTasks(layout);
    }

    _internPointForActor(actor) {
      return this._internTargetPoint(actor || { mode: 'desk', desk: { front: { x: this.layout.work.x0 + 60, y: this.layout.crossY } }, pos: { x: this.layout.work.x0 + 60, y: this.layout.crossY } });
    }
    _internTargetPoint(actor) {
      if (actor.mode === 'desk') return { x: actor.desk.front.x + 34, y: actor.desk.front.y };
      return { x: actor.pos.x + 26, y: actor.pos.y + 1 };
    }
    _visitPoint(targetActor) {
      if (targetActor.mode === 'desk') return { x: targetActor.desk.front.x + 36, y: targetActor.desk.front.y };
      return { x: Math.min(W - 26, targetActor.pos.x + 30), y: targetActor.pos.y + 2 };
    }
    _findAgentActorByName(rawName) {
      const needle = String(rawName || '').trim().toLowerCase(); if (!needle) return null;
      for (const actor of this.actors.values()) {
        if (actor.type !== 'agent') continue;
        const name = String(actor.name || '').toLowerCase();
        if (name === needle || SP.shortAgentName(name, 14).toLowerCase() === needle) return actor;
      }
      return null;
    }
    _summonActor(targetActor, layout) {
      if (!targetActor || targetActor.type !== 'agent') return;
      if (targetActor.task && (targetActor.task.type === 'library' || targetActor.task.type === 'archive')) return;
      if (targetActor.mode === 'desk' || (targetActor.task && targetActor.task.type === 'summon')) return;
      this._releaseSpot(targetActor);
      this._sendToDeskWalk(targetActor, layout, 150);
    }

    _detectDelegations(nowSec, layout) {
      for (const actor of [...this.actors.values()]) {
        if (actor.type !== 'agent' || !actor.def || !actor.def.action) continue;
        const action = actor.def.action;
        if (action.kind !== 'delegate' || this.handledDispatch.has(action.key)) continue;
        this.handledDispatch.add(action.key);
        if (this.handledDispatch.size > 300) this.handledDispatch = new Set([...this.handledDispatch].slice(-150));
        const bossActor = this.actors.get('boss:' + actor.def.boss.id);
        if (bossActor) this._startDispatch(bossActor, actor, action, nowSec, layout);
      }
    }

    _startDispatch(bossActor, agentActor, action, nowSec, layout) {
      const raw = String(action.target || '').split(/[·•]/)[0].trim();
      const targetName = raw || 'subagente';
      const targetShort = SP.shortAgentName(targetName, 9);
      const targetActor = this._findAgentActorByName(targetName);
      const anotherPhone = [...this.actors.values()].some((a) => a !== bossActor && a.task && a.task.type === 'phone');
      let usePhone = (this._rand(action.key, 3) < 0.52) || !targetActor;
      if (anotherPhone && targetActor) usePhone = false;
      if (usePhone) {
        const atDesk = bossActor.mode === 'desk';
        if (!atDesk) { this._releaseSpot(bossActor); bossActor.mode = 'toDesk'; this._walkTo(bossActor, bossActor.desk.front, layout, 122, true); }
        bossActor.task = { type: 'phone', phase: atDesk ? 'talk' : 'toDesk', timer: 2.2, dispatch: true, targetKey: targetActor ? targetActor.key : null, agentKey: agentActor.key, label: PF.truncate('LLAMO A ' + targetShort, 16) };
        bossActor.nextTaskAt = nowSec + 4;
        this._spawnDispatchIntern(bossActor, agentActor, action, targetActor, targetShort, layout);
      } else {
        const visitTarget = targetActor && targetActor.key !== agentActor.key ? targetActor : agentActor;
        const point = this._visitPoint(visitTarget);
        const wasDesk = bossActor.mode === 'desk';
        this._releaseSpot(bossActor);
        if (wasDesk) this._walkTo(bossActor, point, layout, 112); else this._walkTo(bossActor, point, layout, 112, true);
        bossActor.mode = 'bossVisit';
        bossActor.task = { type: 'visit', phase: 'go', timer: 0, dispatch: true, isDispatch: true, targetKey: visitTarget.key, agentKey: agentActor.key, targetShort, targetPos: point, chases: 0, label: PF.truncate('ORDEN: ' + targetShort, 16), faceDir: point.x >= bossActor.pos.x ? 1 : -1 };
      }
    }

    _startBossRound(bossActor, nowSec, layout) {
      const def = bossActor.def;
      if (!def || def.activeAgents <= 0) { bossActor.nextTaskAt = nowSec + 1.5; return; }
      const agents = [];
      for (const actor of this.actors.values()) {
        if (actor.type === 'agent' && actor.def && actor.def.boss.id === def.boss.id && actor.def.action) agents.push(actor);
      }
      if (!agents.length) { bossActor.nextTaskAt = nowSec + 2; return; }
      const target = agents[Math.floor(this._rand(bossActor.key, nowSec * 1.3) * agents.length) % agents.length];
      const roll = this._rand(bossActor.key, Math.floor(nowSec * 2.7) + 5.1);
      const anotherPhone = [...this.actors.values()].some((a) => a !== bossActor && a.task && a.task.type === 'phone');
      if (roll < 0.46 && !anotherPhone) {
        bossActor.task = { type: 'phone', phase: 'talk', timer: 2.1, dispatch: false, targetKey: target.key, label: PF.truncate('LLAMO A ' + target.shortName, 16) };
        bossActor.nextTaskAt = nowSec + 4.5;
      } else {
        const point = this._visitPoint(target);
        this._walkTo(bossActor, point, layout, 106);
        bossActor.mode = 'bossVisit';
        bossActor.task = { type: 'visit', phase: 'go', timer: 0, dispatch: false, isDispatch: false, targetKey: target.key, targetPos: point, chases: 0, label: PF.truncate(target.shortName + ' ' + SP.actionMeta(target.def.action.kind).label, 16), faceDir: point.x >= bossActor.pos.x ? 1 : -1 };
      }
    }

    _updateBossTask(actor, dt, nowSec, layout) {
      const task = actor.task; if (!task) return;
      if (task.type === 'returnDesk') {
        if (this._advanceWalk(actor, dt)) {
          this._syncActorToDesk(actor); actor.task = null; actor.nextTaskAt = nowSec + 1.0 + this._rand(actor.key, nowSec) * 1.5;
        }
        return;
      }
      if (task.type === 'phone') {
        if (task.phase === 'toDesk') {
          if (this._advanceWalk(actor, dt)) {
            this._syncActorToDesk(actor); task.phase = 'talk'; task.timer = 2.2;
          }
          return;
        }
        task.timer -= dt;
        if (task.timer <= 0) { actor.task = null; actor.nextTaskAt = nowSec + 2.2 + this._rand(actor.key, nowSec + 4.2) * 2.4; }
        return;
      }
      if (task.type === 'visit') {
        const tgt = task.targetKey ? this.actors.get(task.targetKey) : null;
        if (task.phase === 'go') {
          if (tgt && (task.chases || 0) < 3) {
            const livePoint = this._visitPoint(tgt);
            if (!task.targetPos || dist(livePoint, task.targetPos) > 52) {
              task.chases = (task.chases || 0) + 1; task.targetPos = livePoint;
              actor.mode = 'bossVisit'; this._walkTo(actor, livePoint, layout, 118, true);
            }
          }
          if (this._advanceWalk(actor, dt)) {
            if (tgt && dist(tgt.pos, actor.pos) > 115 && (task.chases || 0) < 3) {
              task.chases = (task.chases || 0) + 1; task.targetPos = this._visitPoint(tgt);
              actor.mode = 'bossVisit'; this._walkTo(actor, task.targetPos, layout, 118, true); return;
            }
            task.phase = 'talk'; task.timer = 1.8; actor.mode = 'bossVisit';
            actor.facing = tgt ? (tgt.pos.x >= actor.pos.x ? 1 : -1) : (task.faceDir || 1);
            if (tgt) tgt.ackUntil = nowSec + 1.8;
          }
        } else if (task.phase === 'talk') {
          if (tgt && dist(tgt.pos, actor.pos) > 135 && (task.chases || 0) < 3) {
            task.chases = (task.chases || 0) + 1; task.phase = 'go'; task.targetPos = this._visitPoint(tgt);
            actor.mode = 'bossVisit'; this._walkTo(actor, task.targetPos, layout, 118, true); return;
          }
          task.timer -= dt;
          if (task.timer <= 0) {
            if (task.dispatch && task.targetKey && tgt && tgt.key !== task.agentKey) this._summonActor(tgt, layout);
            task.phase = 'back'; actor.mode = 'toDesk';
            this._walkTo(actor, actor.desk.front, layout, 108, true);
          }
        } else if (task.phase === 'back') {
          if (this._advanceWalk(actor, dt)) {
            this._syncActorToDesk(actor); actor.task = null;
            actor.nextTaskAt = nowSec + 2.2 + this._rand(actor.key, nowSec + 8.4) * 2.4;
          }
        }
      }
    }

    _updateBoss(actor, dt, nowSec, layout) {
      const def = actor.def; if (!def) return;
      if (actor.task) { this._updateBossTask(actor, dt, nowSec, layout); return; }
      if (def.activeAgents > 0) {
        if (actor.mode !== 'desk') {
          this._releaseSpot(actor); actor.task = { type: 'returnDesk' }; actor.mode = 'toDesk';
          this._walkTo(actor, actor.desk.front, layout, 122, true); return;
        }
        actor.pos = { x: actor.desk.seat.x, y: actor.desk.seat.y };
        if (nowSec >= actor.nextTaskAt) this._startBossRound(actor, nowSec, layout);
        return;
      }
      this._updateIdleActor(actor, dt, nowSec, layout);
    }

    _updateLibraryTask(actor, action, running, dt, nowSec, layout) {
      const task = actor.task; if (!task || task.type !== 'library') return;
      if (task.phase === 'go') {
        if (this._advanceWalk(actor, dt)) { task.phase = 'handoff'; task.timer = 1.25; actor.facing = 1; }
      } else if (task.phase === 'handoff') {
        task.timer -= dt;
        if (task.timer <= 0) {
          if (task.cancelAfterHandoff) {
            this._releaseLibSlot(actor); actor.task = null;
            if (!this._sendToDeskWalk(actor, layout, 170)) this._syncActorToDesk(actor);
            actor.idleTimer = 0.2; return;
          }
          task.phase = 'read'; task.dwellUntil = nowSec + 1.1; actor.facing = 0;
        }
      } else if (task.phase === 'read') {
        const stillSkill = running && action && action.kind === 'skill' && action.key === task.actionKey;
        if (stillSkill) { task.dwellUntil = nowSec + 1.0; return; }
        if (nowSec >= task.dwellUntil) { task.phase = 'back'; this._walkTo(actor, actor.desk.front, layout, 130, true); }
      } else if (task.phase === 'back') {
        if (this._advanceWalk(actor, dt)) {
          this._releaseLibSlot(actor); actor.task = null; this._syncActorToDesk(actor);
          actor.idleTimer = 0.7 + this._rand(actor.key, nowSec + 3.1) * 1.4;
        }
      }
    }

    _queueDeskArchive(actor) {
      if (!actor || !actor.deskPapers) return;
      actor.archiveQueued = true;
    }
    _queueCartArchive() {
      if (!this.paperCart) return;
      this.paperCart.mustArchive = true;
    }
    _completeActionPaper(actor, meta, layout) {
      if (!meta || meta.kind === 'think' || meta.kind === 'error') return;
      if (actor) actor.archiveQueued = (actor.deskPapers || 0) > 0;
      if (meta.kind === 'compact') this._queueCartArchive();
    }
    _cartWaypoints(layout) {
      const pts = [];
      const add = (x, y) => {
        x = Math.round(x); y = Math.round(y);
        if (x < 18 || x > W - 18 || y < 140 || y > 606) return;
        const last = pts[pts.length - 1];
        if (last && Math.abs(last.x - x) < 6 && Math.abs(last.y - y) < 6) return;
        pts.push({ x, y });
      };
      const pods = (layout.pods || []).filter((p) => p.agents && p.agents.length);
      const rows = [...new Set(pods.flatMap((p) => p.agents.map((a) => a.laneY)))].sort((a, b) => a - b);
      if (rows.length && pods.length) {
        rows.forEach((y, rIdx) => {
          const ordered = rIdx % 2 === 0 ? pods : pods.slice().reverse();
          for (const p of ordered) add(p.cx, y);
        });
      } else {
        const w = layout.work;
        add(w.x0 + 70, 520); add(w.x1 - 70, 520); add(w.x1 - 70, 590); add(w.x0 + 70, 590);
      }
      if (!pts.length) { const w = layout.work; add(w.x0 + 70, 540); add(w.x1 - 70, 540); }
      return pts;
    }
    _collectNearCart(layout) {
      const c = this.paperCart; if (!c) return 0;
      let picked = 0;
      const room = Math.max(0, CART_MAX - (c.papers || 0));
      if (room <= 0) return 0;
      for (const actor of this.actors.values()) {
        if (!actor.desk) continue;
        if (actor.deskPapers <= 0) continue;
        const f = actor.desk.front;
        if (Math.hypot(f.x - c.pos.x, f.y - c.pos.y) > 178) continue;
        if (actor.archiveQueued) actor.archiveQueued = false;
        const take = Math.min(actor.deskPapers, room - picked);
        if (take <= 0) break;
        actor.deskPapers -= take;
        if (actor.deskPapers > 0) actor.archiveQueued = true;
        picked += take;
      }
      if (picked > 0) {
        c.papers = Math.min(CART_MAX, (c.papers || 0) + picked);
        c.pulseUntil = this.t + 700;
        this._cartCollected = (this._cartCollected || 0) + picked;
      }
      return picked;
    }
    _updateCart(dt, nowSec, layout) {
      const c = this.paperCart; if (!c) return;
      this._updateCartStep(c, dt, nowSec, layout);
      this._syncCartAttendantPose(c);
    }
    _updateCartStep(c, dt, nowSec, layout) {
      if (!c.waypoints || !c.waypoints.length || c._routeKey !== layout.model.key) {
        c.waypoints = this._cartWaypoints(layout);
        c.wpIndex = 0; c._routeKey = layout.model.key;
      }
      if (c.phase === 'toArchive') {
        const arch = layout.zoneData.archive;
        if (!c.path || !c.path.length) {
          c.dest = { x: Math.round(arch.x + 22), y: Math.round(arch.y + 2) };
          c.path = routeWaypoints({ x: c.pos.x, y: c.pos.y }, c.dest, layout.routeCtx);
          c.facing = c.dest.x >= c.pos.x ? 1 : -1;
        }
        if (this._advanceWalk(c, dt)) { c.phase = 'unload'; c.timer = 1.5; c.filing = true; c.path = []; }
        return;
      }
      if (c.phase === 'unload') {
        c.timer -= dt;
        if (c.timer <= 0) {
          this._cartArchived = (this._cartArchived || 0) + (c.papers || 0);
          c.papers = 0; c.mustArchive = false; c.filing = false; c.phase = 'roam';
          c.wait = 0.7; c.path = []; c.wpIndex = (c.wpIndex + 1) % c.waypoints.length;
        }
        return;
      }
      if (c.mustArchive && (c.papers > 0)) { c.phase = 'toArchive'; c.path = []; return; }
      if (c.wait > 0) { c.wait -= dt; return; }
      if (!c.path || !c.path.length) {
        const wp = c.waypoints[c.wpIndex % c.waypoints.length];
        if (!wp) return;
        c.dest = wp;
        c.path = routeWaypoints({ x: c.pos.x, y: c.pos.y }, wp, layout.routeCtx);
        c.facing = wp.x >= c.pos.x ? 1 : -1;
      }
      if (this._advanceWalk(c, dt)) {
        const picked = this._collectNearCart(layout);
        if (picked > 0 || c.mustArchive || (c.papers || 0) >= CART_FLUSH_AT) {
          c.phase = 'toArchive'; c.path = []; c.wait = 0; c.filing = false;
          return;
        }
        c.wait = 0.7 + this._rand('cart:' + c.wpIndex, nowSec) * 0.8;
        c.wpIndex = (c.wpIndex + 1) % c.waypoints.length;
        c.path = [];
      }
    }

    _updateAgent(actor, dt, nowSec, tMs, layout) {
      const def = actor.def; if (!def) return;
      const action = def.action; const running = Boolean(action); const actionKey = action ? action.key : null;
      if (actionKey && actionKey !== actor.seenActionKey) {
        actor.seenActionKey = actionKey;
        if (!['think', 'speak', 'error'].includes(action.kind)) actor.deskPapers = Math.min(30, (actor.deskPapers || 0) + 1);
        this._maybeSpawnIntern(def, action, layout, nowSec);
      } else if (!actionKey && actor.seenActionKey) actor.seenActionKey = null;
      if (actionKey && actionKey !== actor.paperActionKey) {
        if (actor.paperActionKey && actor.paperMeta) this._completeActionPaper(actor, actor.paperMeta, layout);
        actor.paperActionKey = actionKey;
        actor.paperMeta = { kind: action.kind, label: action.label, target: action.target, line: action.line };
      } else if (!actionKey && actor.paperActionKey) {
        if (actor.paperMeta) this._completeActionPaper(actor, actor.paperMeta, layout);
        actor.paperActionKey = null; actor.paperMeta = null;
      }
      if (!running && actor.deskPapers > 0) this._queueDeskArchive(actor);

      if (actor.task && actor.task.type === 'collab') { this._updateCollabTask(actor, dt, nowSec, layout); return; }
      if (actor.task && actor.task.type === 'archive') { actor.task = null; }

      if (actor.task && actor.task.type === 'summon' && !(running && action.kind === 'skill')) {
        if (!this._advanceWalk(actor, dt)) return;
        actor.task = null; this._syncActorToDesk(actor); actor.idleTimer = 0.2;
        if (!running) return;
      }

      if (running && action.kind === 'skill') {
        if (!actor.task || actor.task.type !== 'library') {
          this._releaseSpot(actor); this._releaseLibSlot(actor);
          const slot = this._nextLibrarySlot(actor);
          if (slot) {
            const atDesk = actor.mode === 'desk';
            if (atDesk) this._walkTo(actor, { x: slot.x, y: slot.y }, layout, 210); else this._walkTo(actor, { x: slot.x, y: slot.y }, layout, 210, true);
            actor.mode = 'library';
            actor.task = { type: 'library', actionKey, skill: action.skill || action.target || '', phase: 'go', slot, timer: 0, dwellUntil: 0 };
            actor.activeKey = actionKey;
            this._updateLibraryTask(actor, action, running, dt, nowSec, layout); return;
          }
        } else {
          if (actor.task.actionKey !== actionKey) { actor.task.actionKey = actionKey; actor.task.skill = action.skill || action.target || ''; }
          if (actor.task.phase === 'back') {
            this._releaseLibSlot(actor); const slot = this._nextLibrarySlot(actor);
            if (slot) { this._walkTo(actor, { x: slot.x, y: slot.y }, layout, 210, true); actor.task.phase = 'go'; actor.task.slot = slot; }
            else { actor.task = null; this._releaseLibSlot(actor); if (!this._sendToDeskWalk(actor, layout, 170)) this._syncActorToDesk(actor); }
          }
          actor.activeKey = actionKey;
          if (actor.task) { this._updateLibraryTask(actor, action, running, dt, nowSec, layout); return; }
        }
      }

      if (actor.task && actor.task.type === 'library') {
        if (running) {
          if (actor.task.phase === 'handoff') {
            actor.task.cancelAfterHandoff = true;
            this._updateLibraryTask(actor, null, false, dt, nowSec, layout); return;
          }
          this._releaseLibSlot(actor); actor.task = null;
          if (!this._sendToDeskWalk(actor, layout, 170)) this._syncActorToDesk(actor);
          return;
        }
        this._updateLibraryTask(actor, null, false, dt, nowSec, layout); return;
      }

      if (running) {
        if (actor.mode !== 'desk') {
          this._releaseSpot(actor);
          this._sendToDeskWalk(actor, layout, 155);
          actor.activeKey = actionKey; return;
        }
        actor.activeKey = actionKey; actor.idleTimer = 0; return;
      }
      actor.activeKey = null;
      this._updateIdleActor(actor, dt, nowSec, layout);
    }

    _sendInternToExit(it, layout) {
      const exit = this._internEntry(layout);
      it.phase = 'leave'; it.wave = false;
      it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, exit, layout.routeCtx);
      it.facing = exit.x >= it.pos.x ? 1 : -1;
    }

    _updateInterns(dt, nowSec, layout) {
      this._dispatchInternTasks(layout);
      for (let i = this.interns.length - 1; i >= 0; i--) {
        const it = this.interns[i];
        if (!it.items || !it.items.length) { this.interns.splice(i, 1); continue; }
        if (it.phase === 'to') {
          const item = it.items[Math.min(it.index, it.items.length - 1)];
          if (!item) { this._sendInternToExit(it, layout); continue; }
          const info = this._internStop(item, layout);
          if (!info || info.missing) {
            if (info) item.stopIdx += 1;
            this._internNextStop(it, layout);
            continue;
          }
          if (info.actor) {
            if (!it.dest || dist(info.point, it.dest) > 38) {
              it.dest = info.point;
              it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, info.point, layout.routeCtx);
              it.facing = info.point.x >= it.pos.x ? 1 : -1;
            }
          } else if (!it.path || !it.path.length) {
            it.dest = info.point;
            it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, info.point, layout.routeCtx);
            it.facing = info.point.x >= it.pos.x ? 1 : -1;
          }
          if (this._advanceWalk(it, dt)) {
            it.phase = 'handoff'; it.timer = 0.55; it.wave = true;
            if (info.actor) {
              info.actor.ackUntil = nowSec + 1.15;
              it.facing = info.actor.pos.x >= it.pos.x ? 1 : -1;
            }
          }
        } else if (it.phase === 'handoff') {
          it.timer -= dt;
          if (it.timer <= 0) {
            const item = it.items[Math.min(it.index, it.items.length - 1)];
            const stop = item && item.stops[item.stopIdx];
            it.wave = false; it.dest = null;
            if (stop && stop.kind === 'archive') {
              it.phase = 'file'; it.timer = 1.25; it.facing = 0;
              continue;
            }
            if (stop && stop.kind === 'actor' && stop.action === 'pickup') {
              const a = this.actors.get(stop.key);
              if (a) { a.deskPapers = Math.max(0, (a.deskPapers || 0) - 1); if (!a.deskPapers) a.archiveQueued = false; }
            }
            if (stop && stop.kind === 'point') {
              if (stop.role === 'robot') this._robotAckUntil = nowSec + 1.6;
              if (stop.role === 'librarian') this._librarianAckUntil = nowSec + 1.6;
            }
            if (item && item.dispatchTargetKey) {
              const tgt = this.actors.get(item.dispatchTargetKey); if (tgt) this._summonActor(tgt, layout);
            }
            if (item) item.stopIdx += 1;
            this._internNextStop(it, layout);
          }
        } else if (it.phase === 'file') {
          it.timer -= dt;
          if (it.timer <= 0) {
            const item = it.items[Math.min(it.index, it.items.length - 1)];
            if (item) item.stopIdx = item.stops.length;
            this._internNextStop(it, layout);
          }
        } else if (it.phase === 'leave') {
          if (this._advanceWalk(it, dt)) this.interns.splice(i, 1);
        } else {
          this._sendInternToExit(it, layout);
        }
      }
    }

    _cancelCollabs() {
      for (const actor of this.actors.values()) {
        if (actor.task && actor.task.type === 'collab') {
          if (actor.spot) { if (this.spotsOcc.get(actor.spot.id) === actor.key) this.spotsOcc.delete(actor.spot.id); actor.spot = null; }
          actor.task = null; actor.activity = null; actor.activityTimer = 0;
          if (actor.desk) this._syncActorToDesk(actor);
        }
      }
    }

    _collabBusy(actor) {
      if (!actor || actor.type !== 'agent' || !actor.def || !actor.desk) return true;
      if (actor.task) return true;
      if (actor.mode === 'library' || actor.mode === 'bossVisit') return true;
      return false;
    }

    _collabCandidates() {
      const agents = [...this.actors.values()].filter((a) => a.type === 'agent' && a.def && !this._collabBusy(a));
      const pairs = []; const seen = new Set();
      const running = (a) => a.def && a.def.action ? 1 : 0;
      const add = (kind, a, b) => {
        if (!a || !b || a === b) return;
        // v13: collaboration needs at least one session actively working (keeps idle offices calm).
        if (!running(a) && !running(b)) return;
        const key = a.key < b.key ? a.key + '|' + b.key : b.key + '|' + a.key;
        if (seen.has(key)) return;
        seen.add(key);
        pairs.push({ kind, a, b, key, score: (running(a) + running(b)) * 10 + (kind === 'delegate' ? 4 : 2) });
      };
      for (const child of agents) {
        if (!child.parentKey) continue;
        const parent = this.actors.get(child.parentKey);
        if (parent && parent.type === 'agent' && !this._collabBusy(parent)) add('delegate', parent, child);
      }
      for (let i = 0; i < agents.length; i++) {
        for (let j = i + 1; j < agents.length; j++) {
          const a = agents[i]; const b = agents[j];
          const aa = a.def.agent || {}; const bb = b.def.agent || {};
          const differentModel = (aa.model || '') !== (bb.model || '') || (aa.provider || '') !== (bb.provider || '') || (aa.bossID || '') !== (bb.bossID || '');
          if (!differentModel) continue;
          const sameRoot = (aa.rootID && bb.rootID && aa.rootID === bb.rootID);
          if (sameRoot && a.parentKey === b.key || sameRoot && b.parentKey === a.key) continue;
          add('sync', a, b);
        }
      }
      pairs.sort((x, y) => (y.score - x.score) || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
      return pairs;
    }

    _startCollabPair(pair, nowSec, layout) {
      const spots = (layout.zoneData && layout.zoneData.spots ? layout.zoneData.spots : [])
        .filter((s) => s.zone === 'meeting' && s.pose === 'sit').slice(0, 2);
      if (spots.length < 2) return false;
      for (const spot of spots) {
        const occKey = this.spotsOcc.get(spot.id);
        if (!occKey) continue;
        const occ = this.actors.get(occKey);
        if (occ && occ.task && occ.task.type === 'collab') return false;
        if (occ) {
          if (occ.task) return false;
          this._releaseSpot(occ);
          if (occ.type === 'agent') { if (!this._sendToDeskWalk(occ, layout, 140)) this._syncActorToDesk(occ); }
          else { occ.mode = 'toDesk'; this._walkTo(occ, occ.desk.front, layout, 118, true); }
        }
      }
      const a = pair.a; const b = pair.b;
      const sharedTask = (a.teamTask || b.teamTask || '').slice(0, 56);
      const task = { type: 'collab', pairKey: pair.key, kind: pair.kind, teamLine: 'EN EQUIPO', label: 'EN EQUIPO', sharedTask, phase: 'go', timer: 0, endAt: nowSec + 5.4 };
      this._setupCollabActor(a, spots[0], b, task, nowSec, layout);
      this._setupCollabActor(b, spots[1], a, task, nowSec, layout);
      this.lastCollab = { key: pair.key, kind: pair.kind, ids: [a.id, b.id], names: [a.firstName, b.firstName], at: nowSec, task: sharedTask };
      this.collabHistory.push(this.lastCollab);
      if (this.collabHistory.length > 12) this.collabHistory.shift();
      return true;
    }

    _setupCollabActor(actor, spot, partner, baseTask, nowSec, layout) {
      if (actor.spot) this._releaseSpot(actor);
      actor.path = [];
      actor.spot = spot; this.spotsOcc.set(spot.id, actor.key);
      actor.activity = 'meet'; actor.activityStart = nowSec; actor.activityTimer = 9;
      actor.facing = 0;
      actor.task = Object.assign({}, baseTask, { partnerKey: partner.key });
      const wasDesk = actor.mode === 'desk';
      actor.mode = 'toSpot';
      this._walkTo(actor, { x: spot.x, y: spot.y }, layout, 118, wasDesk ? undefined : true);
    }

    _updateCollabTask(actor, dt, nowSec, layout) {
      const task = actor.task; if (!task || task.type !== 'collab') return;
      const partner = this.actors.get(task.partnerKey);
      if (task.phase === 'go') {
        if (this._advanceWalk(actor, dt)) {
          actor.mode = 'atSpot'; actor.pos = { x: actor.spot.x, y: actor.spot.y };
          actor.facing = partner ? (partner.pos.x >= actor.pos.x ? 1 : -1) : 0;
          task.phase = 'talk'; task.timer = Math.max(0.6, task.endAt - nowSec);
          actor.activity = 'meet'; actor.activityStart = nowSec;
        }
        return;
      }
      if (task.phase === 'talk') {
        actor.mode = 'atSpot'; actor.activity = 'meet';
        if (partner && partner.mode === 'atSpot') actor.facing = partner.pos.x >= actor.pos.x ? 1 : -1;
        if (nowSec >= task.endAt) {
          if (actor.spot) { if (this.spotsOcc.get(actor.spot.id) === actor.key) this.spotsOcc.delete(actor.spot.id); }
          actor.spot = null; actor.activity = null;
          task.phase = 'back';
          actor.mode = 'toDesk';
          this._walkTo(actor, actor.desk.front, layout, 112, true);
        }
        return;
      }
      if (task.phase === 'back') {
        actor.mode = 'toDesk';
        if (this._advanceWalk(actor, dt)) {
          actor.task = null; actor.activity = null; actor.idleTimer = 0.7 + this._rand(actor.key, nowSec + 2.7) * 1.5;
          this._syncActorToDesk(actor);
          actor.activeKey = actor.def && actor.def.action ? actor.def.action.key : null;
        }
      }
    }

    _updateCollaboration(dt, nowSec, layout) {
      if (!this.office) return;
      if (nowSec < this.nextCollabAt) return;
      const candidates = this._collabCandidates();
      if (!candidates.length) { this.nextCollabAt = nowSec + 1.4; return; }
      const prefer = this.collabTurn % 2 === 0 ? 'delegate' : 'sync';
      const preferred = candidates.filter((p) => p.kind === prefer);
      const pool = preferred.length ? preferred : candidates;
      // top score with deterministic rotation among equals
      const topScore = pool[0].score;
      const top = pool.filter((p) => p.score === topScore);
      const pick = top[Math.floor(this._rand('collab:' + this.collabSeq, this.collabSeq * 1.37) * top.length) % top.length];
      if (this._startCollabPair(pick, nowSec, layout)) {
        this.collabSeq += 1; this.collabTurn += 1;
        this.nextCollabAt = nowSec + 5.4;
      } else {
        this.nextCollabAt = nowSec + 1.4;
      }
    }

    _updateDirector(dt, nowSec, tMs, layout) {
      this._detectDelegations(nowSec, layout);
      this._updateCollaboration(dt, nowSec, layout);
      for (const actor of [...this.actors.values()]) {
        if (!actor.def) continue;
        if (actor.type === 'agent') this._updateAgent(actor, dt, nowSec, tMs, layout);
        else this._updateBoss(actor, dt, nowSec, layout);
      }
      this._updateInterns(dt, nowSec, layout);
      this._updateCart(dt, nowSec, layout);
    }

    // --------------------------------------------------------------- rendering

    _staticFor(model, th) {
      const key = model.key + '|' + this.themeKey;
      if (this._staticLayer && this._staticKey === key) return this._staticLayer;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const c = cv.getContext('2d');
      c.imageSmoothingEnabled = false;
      this._drawShell(c, th, model);
      this._drawWallStatic(c, th, model);
      const zd = (this.layout && this.layout.model && this.layout.model.key === model.key) ? this.layout.zoneData : OM.buildZoneData(model);
      OM.drawZones(c, model, zd, th, this.themeKey, 0);
      this._staticLayer = cv; this._staticKey = key;
      return cv;
    }

    render() {
      const ctx = this.ctx;
      const model = OM.getModel(this.modelKey);
      const base = SP.THEMES[this.themeKey] || SP.THEMES.day;
      const th = OM.mergeTheme(base, model.key, this.themeKey);
      const t = this.t;
      const office = this.office; const layout = this.layout;
      this.hitboxes = [];
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, H);
      if (!office) { SP.rect(ctx, 0, 0, W, H, th.frame); ctx.restore(); return; }
      ctx.drawImage(this._staticFor(model, th), 0, 0);
      this._drawSunbeams(ctx, th, model, t);
      this._drawWallDynamic(ctx, th, t, office, model);
      this._drawZoneDynamics(ctx, th, t, office, layout);
      this._drawAmbient(ctx, th, t, office, layout);
      this._drawSkillOverlay(ctx, th, t, office, layout);
      this._resetLabels(model, layout);
      this._labelDefer = true;
      this._drawPods(ctx, th, t, office, layout, model);
      this._drawOverlayLayer(ctx, th, t, office, layout, office.id ? this.t / 1000 : 0);
      this._flushLabels(ctx);
      this._labelDefer = false;
      this._drawTint(ctx, th, office, layout, model);
      ctx.restore();
    }

    _drawShell(ctx, th, model) {
      SP.rect(ctx, 0, 0, W, H, th.frame);
      SP.rect(ctx, 7, 6, W - 14, H - 12, th.frameInner);
      SP.rect(ctx, 10, 8, W - 20, 114, th.wall);
      // crown moulding + hue-shifted dither light/shadow (static, once per model+theme)
      SP.rect(ctx, 10, 8, W - 20, 6, th.wallTop);
      SP.rect(ctx, 10, 14, W - 20, 2, SP.shade(th.wallTop, 0.25));
      SP.rect(ctx, 10, 16, W - 20, 1, SP.rgba(th.wallShade, 0.75));
      if (SP.ditherRect) {
        SP.ditherRect(ctx, 12, 17, W - 24, 30, th.wallTop, 0.18);
        SP.ditherRect(ctx, 12, 62, W - 24, 28, th.wallShade, 0.16);
      }
      if (model.key === 'loft') {
        for (let y = 20; y < 90; y += 14) {
          for (let x = 14 + ((y / 14) % 2 ? 22 : 0); x < W - 16; x += 44) {
            SP.rect(ctx, x, y, 40, 1, SP.rgba(th.wallShade, 0.5));
            SP.rect(ctx, x, y + 1, 40, 1, SP.rgba(th.wallTop, 0.12));
          }
        }
      } else {
        // subtle panel seams (built structure, not random noise)
        for (let x = 60; x < W - 20; x += 120) {
          SP.rect(ctx, x, 20, 1, 70, SP.rgba(th.wallShade, 0.35));
          SP.rect(ctx, x + 1, 20, 1, 70, SP.rgba(th.wallTop, 0.2));
        }
      }
      // wainscot rail + beveled panels
      SP.rect(ctx, 10, 92, W - 20, 22, th.wainscot);
      SP.rect(ctx, 10, 92, W - 20, 2, SP.shade(th.wainscot, 0.25));
      if (SP.ditherRect) SP.ditherRect(ctx, 12, 95, W - 24, 8, SP.shade(th.wainscot, -0.12), 0.16);
      for (let x = 12; x < W - 14; x += 30) {
        SP.rect(ctx, x, 94, 1, 19, SP.rgba(th.wallShade, 0.7));
        SP.rect(ctx, x + 2, 94, 12, 1, SP.rgba(th.wallTop, 0.25));
        SP.rect(ctx, x + 3, 103, 11, 8, SP.rgba(th.wainscot, 0.9));
        SP.rect(ctx, x + 3, 103, 11, 1, SP.rgba(th.wallShade, 0.5));
        SP.rect(ctx, x + 4, 104, 1, 6, SP.rgba(th.wallTop, 0.18));
      }
      SP.rect(ctx, 10, 113, W - 20, 2, th.wallShade);
      SP.rect(ctx, 10, 114, W - 20, 1, SP.shade(th.wallShade, 0.25));
      SP.rect(ctx, 10, 115, W - 20, 6, th.baseboard);
      SP.rect(ctx, 10, 115, W - 20, 1, SP.shade(th.baseboard, 0.28));
      SP.rect(ctx, 10, 119, W - 20, 2, SP.shade(th.baseboard, -0.25));
      // floor base + warm top-light dither
      SP.rect(ctx, 10, 121, W - 20, H - 132, th.floor);
      if (SP.ditherRect) SP.ditherRect(ctx, 12, 121, W - 24, 26, th.floorLight, 0.2);
      const rowGap = model.key === 'moderna' ? 22 : 17;
      let row = 0;
      for (let y = 121; y < H - 14; y += rowGap) {
        const rowH = Math.min(rowGap, H - 14 - y);
        if (row % 2 === 1) SP.rect(ctx, 12, y, W - 24, rowH, SP.rgba(th.floorDark, 0.12));
        SP.rect(ctx, 12, y, W - 24, 1, SP.rgba(th.floorLight, 0.28));
        SP.rect(ctx, 12, y + rowH - 1, W - 24, 1, SP.rgba(th.floorLine, 0.55));
        const offset = row % 2 ? 26 : 0;
        for (let x = 36 + offset; x < W - 20; x += 72) {
          const gx = x + ((row * 13) % 17);
          SP.rect(ctx, gx, y + 2, 1, rowH - 4, SP.rgba(th.floorLine, 0.38));
          SP.rect(ctx, gx + 2, y + 3, 1, 1, SP.rgba(th.floorLight, 0.42));
          SP.rect(ctx, gx - 2, y + rowH - 4, 1, 1, SP.rgba(th.floorLine, 0.5));
          if (((row * 7 + Math.round(x)) % 9) === 0) {
            SP.rect(ctx, gx + 14, y + Math.floor(rowH / 2), 3, 2, SP.rgba(th.floorLine, 0.32));
            SP.rect(ctx, gx + 15, y + Math.floor(rowH / 2) - 1, 1, 4, SP.rgba(th.floorLine, 0.22));
          }
        }
        row += 1;
      }
      // wall contact shadows / frame bevels
      SP.rect(ctx, 10, 121, W - 20, 3, 'rgba(24,14,8,0.18)');
      SP.rect(ctx, 12, 124, W - 24, 4, 'rgba(24,14,8,0.10)');
      SP.rect(ctx, 10, 121, 3, H - 134, 'rgba(24,14,8,0.16)');
      SP.rect(ctx, W - 13, 121, 3, H - 134, 'rgba(24,14,8,0.16)');
      SP.rect(ctx, 10, 121, 2, H - 132, th.frameWood);
      SP.rect(ctx, 11, 121, 1, H - 132, SP.shade(th.frameWood, 0.22));
      SP.rect(ctx, W - 12, 121, 2, H - 132, th.frameWood);
      SP.rect(ctx, 12, H - 11, W - 24, 2, th.frameWood);
      SP.rect(ctx, 12, H - 12, W - 24, 1, SP.shade(th.frameWood, 0.25));
      SP.rect(ctx, 12, 9, 4, 4, 'rgba(0,0,0,0.12)');
      SP.rect(ctx, W - 16, 9, 4, 4, 'rgba(0,0,0,0.12)');
    }

    _wallClockLabel() {
      return this.themeKey === 'night' ? 'NOCHE' : this.themeKey === 'dusk' ? 'ATARDECER' : 'DÍA';
    }

    _drawWallStatic(ctx, th, model) {
      const w = model.wall;
      SP.drawWindow(ctx, w.winL.x, w.winL.y, w.winL.w, w.winL.h, th, 0, 0);
      SP.drawWindow(ctx, w.winR.x, w.winR.y, w.winR.w, w.winR.h, th, 0, 1);
      SP.drawBoard(ctx, w.mission.x, w.mission.y, w.mission.w, w.mission.h, th, { bg: th.board });
      SP.drawBoard(ctx, w.order.x, w.order.y, w.order.w, w.order.h, th, { bg: th.board });
      if (w.shelf) SP.drawBookshelf(ctx, w.shelf.x, w.shelf.y, w.shelf.w, w.shelf.h, th, { rows: 2, lamp: false, seed: 11 });
      SP.drawWallClock(ctx, w.clock.x, w.clock.y, th, new Date());
      SP.drawBadge(ctx, this._wallClockLabel(), w.clock.x, w.clock.y + 20, {
        align: 'center', bg: '#1b2330', border: th.goldDark, color: '#ffe9b0', scale: 1, maxChars: 9, padX: 3, padY: 1, shadow: false
      });
    }

    _drawWallDynamic(ctx, th, t, office, model) {
      const w = model.wall;
      this._drawOrderBoard(ctx, th, office, w.order);
      this._drawMissionBoard(ctx, th, office, w.mission);
    }

    _cachedGradient(key, build) {
      let map = this._gradCache;
      if (!map) { map = this._gradCache = new Map(); }
      let g = map.get(key);
      if (!g) {
        g = build(this.ctx);
        map.set(key, g);
        if (map.size > 96) map.delete(map.keys().next().value);
      }
      return g;
    }

    _drawSunbeams(ctx, th, model, t) {
      const time = this.reducedMotion ? 0 : t;
      const w = model.wall;
      const beam = (win, dir) => {
        const x0 = win.x + 6; const x1 = win.x + win.w - 6; const y0 = win.y + win.h;
        const sway = Math.sin(time / 2600 + dir) * 6;
        const off = dir * (58 + sway); const len = 180;
        const col = this.themeKey === 'night' ? 'rgba(190,215,255,0.055)' : (this.themeKey === 'dusk' ? 'rgba(255,190,120,0.10)' : 'rgba(255,240,190,0.085)');
        const g = this._cachedGradient('beam|' + this.themeKey + '|' + win.x + '|' + win.y + '|' + dir + '|' + Math.round(off / 16), (c) => {
          const grad = c.createLinearGradient(0, y0, off, y0 + len);
          grad.addColorStop(0, col); grad.addColorStop(1, 'rgba(0,0,0,0)');
          return grad;
        });
        ctx.save(); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0);
        ctx.lineTo(x1 + off + 34, y0 + len + 34); ctx.lineTo(x0 + off, y0 + len); ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      beam(w.winL, 1);
      if (w.winR) beam(w.winR, -1);
    }

    _drawAmbient(ctx, th, t, office, layout) {
      if (this.reducedMotion) return;
      ctx.save();
      for (let i = 0; i < 12; i++) {
        const px = 24 + ((i * 173 + Math.floor(t / 42 + i * 19)) % (W - 48));
        const py = 140 + ((i * 97 + Math.floor(t / 64 + i * 31)) % (H - 180));
        const a = 0.12 + 0.12 * Math.max(0, Math.sin(t / 760 + i * 1.3));
        SP.rect(ctx, px, py, 2, 2, `rgba(255,244,214,${a.toFixed(2)})`);
      }
      const kz = layout.model.zones.kitchen;
      if (kz) {
        const sx = kz.x + Math.round(kz.w * 0.23); const sy = kz.y + 32;
        for (let i = 0; i < 3; i++) {
          const rise = ((Math.floor(t / 260) + i * 6) % 18);
          SP.rect(ctx, sx - 4 + Math.round(Math.sin(t / 420 + i) * 3), sy - rise, 3, 7, 'rgba(255,255,255,0.16)');
        }
      }
      const lz = layout.model.zones.lounge;
      if (lz) {
        const lx = lz.x + lz.w - 14; const ly = lz.y + lz.h - 44;
        const a = 0.10 + 0.06 * Math.sin(t / 500);
        const g = this._cachedGradient('lounge|' + lx + '|' + ly + '|' + (th.lamp || '#ffe6a8'), (c) => {
          const grad = c.createRadialGradient(lx, ly, 2, lx, ly, 44);
          grad.addColorStop(0, SP.rgba(th.lamp || '#ffe6a8', 0.16)); grad.addColorStop(1, 'rgba(0,0,0,0)');
          return grad;
        });
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a / 0.16)); ctx.fillStyle = g; ctx.fillRect(lx - 48, ly - 48, 96, 96); ctx.restore();
      }
      ctx.restore();
    }

    _drawRing(ctx, x, y, t, color) {
      const pulse = 0.55 + 0.35 * Math.sin(t / 170 + x * 0.01);
      ctx.save();
      ctx.strokeStyle = SP.rgba(color || '#ffe06a', Math.max(0.25, pulse));
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 20, 7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    _drawZoneDynamics(ctx, th, t, office, layout) {
      const zones = layout.model.zones;
      const meet = zones.meeting;
      if (meet) {
        const bx = meet.x + Math.round(meet.w * 0.2); const bw = Math.round(meet.w * 0.6);
        const by = meet.y + 26;
        let meeting = 0;
        for (const a of this.actors.values()) {
          if (a.mode === 'atSpot' && a.spot && a.spot.zone === 'meeting' && a.activity === 'meet') meeting += 1;
        }
        const pulse = 0.35 + 0.25 * Math.sin(t / 380);
        const fill = Math.min(bw - 10, Math.round((meeting ? (((t / 4200) % 1)) : 0.25) * (bw - 10)));
        SP.rect(ctx, bx + 4, by + 12, bw - 8, 3, SP.rgba(th.boardInk, 0.18));
        if (meeting) SP.rect(ctx, bx + 4, by + 12, fill, 3, SP.rgba('#67d17a', 0.85));
        SP.rect(ctx, bx + 4, by + 4, Math.max(6, Math.round((bw - 8) * (0.3 + 0.12 * Math.sin(t / 700 + 1)))), 2, SP.rgba('#3f6272', pulse));
        SP.rect(ctx, bx + 4, by + 8, Math.max(6, Math.round((bw - 8) * (0.5 + 0.1 * Math.sin(t / 900)))), 2, SP.rgba('#e07a5f', pulse));
      }
      const lib = zones.library;
      if (lib) {
        const px = lib.x + lib.w - 20; const py = lib.y + lib.h - 34;
        const bob = this.reducedMotion ? 0 : Math.round(Math.sin(t / 520) * 2);
        SP.rect(ctx, px, py + bob, 4, 12, SP.rgba(th.frameWood, 0.7));
        SP.rect(ctx, px - 3, py - 3 + bob, 10, 6, SP.rgba('#ffe06a', 0.35 + 0.2 * Math.sin(t / 300)));
      }
      // light ambient animations per zone (disabled under reduced motion)
      if (!this.reducedMotion) {
        const games = zones.games;
        if (games) {
          const ax = games.x + 18; const ay = games.y + 34;
          const scan = Math.floor(t / 180) % 20;
          SP.rect(ctx, ax + 6, ay + 11 + scan, 28, 1, SP.rgba('#5fe3ff', 0.25));
          const flick = 0.35 + 0.25 * Math.sin(t / 260);
          SP.rect(ctx, games.x + games.w - 30, games.y + 32, 14, 14, SP.rgba('#ff6ec7', flick * 0.35));
        }
        const bath = zones.bathroom;
        if (bath && Math.floor(t / 620) % 5 === 0) {
          const sx = bath.x + Math.round(bath.w * 0.5); const sy = bath.y + 58;
          SP.rect(ctx, sx - 2, sy, 4, 4, SP.rgba('#bfe7fb', 0.65));
        }
        if (lib) {
          const pulse = 0.25 + 0.15 * Math.sin(t / 380);
          for (const s of layout.zoneData.lib ? layout.zoneData.lib.read : []) {
            SP.rect(ctx, s.x + 18, s.y - 26, 8, 4, SP.rgba('#ffe6a8', pulse));
            SP.rect(ctx, s.x + 20, s.y - 22, 4, 2, SP.rgba('#ffe6a8', pulse + 0.15));
          }
        }
        const kitchen = zones.kitchen;
        if (kitchen) {
          const kx = kitchen.x + Math.round(kitchen.w * 0.23); const ky = kitchen.y + 32;
          const steam = Math.floor(t / 320) % 14;
          SP.rect(ctx, kx + 2, ky - steam, 2, 5, SP.rgba('#ffffff', 0.22));
        }
        const pet = layout.zoneData.pet;
        if (pet) {
          const px = pet.x; const py = pet.y - 2;
          if (pet.kind === 'cat') {
            const sw = Math.floor(t / 520 + (pet.phase || 0)) % 2 ? 1 : 0;
            SP.rect(ctx, px + 10 + sw, py - 16, 4, 4, SP.OUTLINE);
            SP.rect(ctx, px + 11 + sw, py - 15, 2, 2, pet.furHi);
            if (Math.floor(t / 1500 + (pet.phase || 0)) % 5 === 0) {
              SP.rect(ctx, px - 4, py - 20, 2, 2, pet.fur); SP.rect(ctx, px + 3, py - 20, 2, 2, pet.fur);
            }
          } else {
            const wag = Math.floor(t / 150 + (pet.phase || 0)) % 2 ? 1 : -1;
            SP.rect(ctx, px + 8, py - 12 + wag, 5, 4, SP.OUTLINE);
            SP.rect(ctx, px + 9, py - 11 + wag, 3, 2, pet.fur);
            if (Math.floor(t / 700) % 3 === 0) SP.rect(ctx, px, py - 14, 2, 3, '#e0645a');
            if (Math.floor(t / 1700 + (pet.phase || 0)) % 6 === 0) {
              SP.rect(ctx, px - 6, py - 22, 3, 3, pet.fur); SP.rect(ctx, px + 3, py - 22, 3, 3, pet.fur);
            }
          }
        }
      }
      if (this.selectedZone && zones[this.selectedZone]) {
        const r = zones[this.selectedZone];
        const thick = 4; const arm = 18;
        ctx.save();
        SP.rect(ctx, r.x, r.y, r.w, r.h, SP.rgba(th.gold, 0.12));
        ctx.strokeStyle = SP.rgba('#ffe06a', 0.9); ctx.lineWidth = 3; ctx.setLineDash([12, 6]);
        ctx.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
        ctx.restore();
        const brackets = [
          [r.x - 3, r.y - 3, arm, thick], [r.x - 3, r.y - 3, thick, arm],
          [r.x + r.w + 3 - arm, r.y - 3, arm, thick], [r.x + r.w + 3 - thick, r.y - 3, thick, arm],
          [r.x - 3, r.y + r.h + 3 - thick, arm, thick], [r.x - 3, r.y + r.h + 3 - arm, thick, arm],
          [r.x + r.w + 3 - arm, r.y + r.h + 3 - thick, arm, thick], [r.x + r.w + 3 - thick, r.y + r.h + 3 - arm, thick, arm]
        ];
        for (const [bx, by, bw, bh] of brackets) SP.rect(ctx, bx, by, bw, bh, '#ffe06a');
      }
    }

    _drawOrderBoard(ctx, th, office, r) {
      const ringing = this._isOrderCall();
      SP.rect(ctx, r.x + 5, r.y + 4, r.w - 10, 19, ringing ? '#8a2f38' : th.bubbleBorder);
      PF.draw(ctx, 'LLAMADA DEL JEFE', r.x + r.w / 2, r.y + 6, { color: ringing ? '#fff3d6' : '#ffe9b0', align: 'center', scale: 2 });
      const prompt = (office.supreme && office.supreme.prompt) || 'Escribe en OpenCode para dar una orden...';
      const maxChars = Math.max(12, Math.floor((r.w - 26) / 12));
      const lines = PF.wrap(prompt, maxChars, 2);
      for (let i = 0; i < lines.length; i++) PF.draw(ctx, lines[i], r.x + 13, r.y + 26 + i * 17, { color: th.boardInk, scale: 2 });
      if (lines.length < 2) PF.draw(ctx, 'ORDEN POR TELEFONO', r.x + 13, r.y + 43, { color: SP.rgba(th.boardInk, 0.45), scale: 2 });
      if (ringing) {
        const px = r.x + r.w - 22; const py = r.y + 54;
        SP.drawPhone(ctx, px, py, this.t, { ringing: true });
        SP.drawRingWaves(ctx, px, py - 7, this.t);
      }
    }

    _drawMissionBoard(ctx, th, office, r) {
      SP.rect(ctx, r.x + 5, r.y + 4, r.w - 10, 19, th.bubbleBorder);
      PF.draw(ctx, 'EN CURSO', r.x + 10, r.y + 6, { color: '#ffe9b0', scale: 2 });
      const running = (office.agents || []).filter((a) => a.action && a.action.status === 'running');
      if (running.length) PF.draw(ctx, String(running.length), r.x + r.w - 12, r.y + 6, { color: '#ffe06a', align: 'right', scale: 2 });
      if (!running.length) {
        PF.draw(ctx, 'SIN TAREAS', r.x + 10, r.y + 29, { color: SP.rgba(th.boardInk, 0.55), scale: 2 });
        PF.draw(ctx, 'EQUIPO EN CALMA', r.x + 10, r.y + 47, { color: SP.rgba(th.boardInk, 0.38), scale: 1 });
        return;
      }
      const SHORT = {
        write: 'ESCR', read: 'LEE', shell: 'SHELL', skill: 'SKILL', delegate: 'DEL', plan: 'PLAN',
        review: 'REV', research: 'INV', browse: 'WEB', compact: 'CMP', speak: 'HAB', think: 'THK',
        work: 'TRB', error: 'ERR', idle: 'IDLE'
      };
      const shown = running.slice(0, 3);
      for (let i = 0; i < shown.length; i++) {
        const a = shown[i];
        const kind = a.action.kind || 'work';
        const meta = SP.actionMeta ? SP.actionMeta(kind) : { color: '#f2c14e' };
        const ry = r.y + 26 + i * 14;
        SP.rect(ctx, r.x + 9, ry + 3, 9, 9, '#2a201a'); SP.rect(ctx, r.x + 10, ry + 4, 7, 7, meta.color || '#f2c14e');
        const who = PF.truncate(String(a.firstName || a.name || 'AGENTE').toUpperCase(), 7);
        const what = SHORT[kind] || PF.truncate(String(kind).toUpperCase(), 5);
        PF.draw(ctx, PF.truncate(who + ' ' + what, 15), r.x + 22, ry, { color: th.boardInk, scale: 2 });
      }
    }

    _librarySkills(office) {
      return (office && office.skills ? office.skills : []).filter((sk) => {
        const n = String(sk && sk.name || '').trim().toLowerCase();
        return Boolean(n) && n !== 'opencode' && !n.startsWith('opencode-') && n !== 'opencode-cli';
      });
    }

    _drawSkillOverlay(ctx, th, t, office, layout) {
      const lib = layout.zoneData.lib; if (!lib) return;
      SP.drawBadge(ctx, 'BIBLIOTECA', lib.signX, lib.signY, {
        align: 'center', bg: '#2b3550', border: '#f2c14e', color: '#ffe9b0', scale: 2, maxChars: 10, padX: 4, padY: 2, shadow: false
      });
      const maxRows = Math.min(3, Math.max(1, Math.floor((lib.shelf.h - 8) / 15)));
      const skills = this._librarySkills(office).slice(0, maxRows);
      const active = this._activeSkill(office);
      if (!skills.length) {
        SP.drawBadge(ctx, 'SIN SKILLS', lib.signX, lib.shelf.y + 12, { align: 'center', bg: '#2b3550', border: '#2a201a', color: '#b7c4d6', scale: 2, maxChars: 10, padX: 4, padY: 2 });
        return;
      }
      for (let i = 0; i < skills.length; i++) {
        const sk = skills[i]; const isActive = active === sk.name;
        const col = SP.BOOK_COLORS[(i + 2) % SP.BOOK_COLORS.length];
        const raw = String(sk.name || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim();
        const short = raw.length > 23 ? (SKILL_SHORT[String(sk.name || '').toLowerCase()] || (raw.slice(0, 21) + '..')) : raw;
        const label = PF.truncate('SKILL: ' + short, 30);
        SP.drawBadge(ctx, label, lib.shelf.x + 5, lib.shelf.y + 8 + i * 15, {
          align: 'left', bg: isActive ? '#fff3c4' : SP.shade(col, -0.35), border: isActive ? '#ffe06a' : '#2a201a',
          color: isActive ? '#2b1c14' : '#fff7e6', accent: col, scale: 1, maxChars: 30, padX: 3, padY: 1, shadow: false
        });
      }
    }

    _activeSkill(office) {
      for (const a of office.agents || []) {
        if (a.action && a.action.status === 'running' && a.action.kind === 'skill') return a.action.skill || a.action.target || '';
      }
      return '';
    }

    _resetLabels(model, layout) {
      this._labelBusy = [];
      this._labelQueue = []; this._labelSprites = []; this._labelDefer = false; this._labelOrder = 0;
      const signs = [];
      if (model && model.zones && OM.ZONE_LABELS) {
        for (const [key, r] of Object.entries(model.zones)) {
          const label = OM.ZONE_LABELS[key]; if (!label) continue;
          const w = PF.measure(label, 2) + 16; const h = 20;
          signs.push({ x: r.x + 7, y: r.y + 4, w, h });
        }
      }
      const lib = layout && layout.zoneData && layout.zoneData.lib;
      if (lib) {
        const t = 'BIBLIOTECA'; const w = PF.measure(t, 2) + 16;
        signs.push({ x: Math.round(lib.signX - w / 2), y: lib.signY, w, h: 20 });
      }
      this._labelBusy = signs;
    }
    _labelFits(x, y, w, h) {
      for (const b of this._labelBusy) {
        if (x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y) return false;
      }
      return true;
    }
    _rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
    _trackSprite(owner, x, baseline) {
      if (!this._labelDefer || !owner) return;
      const bx = Math.round(x); const by = Math.round(baseline);
      this._labelSprites.push({ x: bx - 17, y: by - 60, w: 34, h: 68, key: owner });
    }
    _labelPriority(o, fallback) { return o && o.priority !== undefined ? o.priority : (o && o.force ? Math.max(4, fallback) : fallback); }
    _flushLabels(ctx) {
      const queue = this._labelQueue.slice(); this._labelQueue = [];
      const placed = this._labelBusy; const debug = []; let rejected = 0;
      queue.sort((a, b) => (b.priority - a.priority) || (a.order - b.order));
      const fits = (r, req) => {
        const allowOverlap = req.force && req.kind === 'badge';
        if (allowOverlap) return true;
        for (const b of placed) { if (this._rectsOverlap(r, b)) return false; }
        for (const sp of this._labelSprites) {
          if (sp.key && sp.key === req.owner) continue;
          if (this._rectsOverlap(r, sp)) return false;
        }
        return true;
      };
      for (const req of queue) {
        let chosen = req;
        if (req.kind === 'bubble' && req.tries && req.tries.length) {
          chosen = null;
          for (const tr of req.tries) {
            if (fits(tr.rect, req)) { chosen = Object.assign({}, req, { rect: tr.rect, bx: tr.bx, bottomY: tr.bottomY }); break; }
          }
          if (!chosen) { rejected += 1; continue; }
        } else if (!fits(req.rect, req)) { rejected += 1; continue; }
        const r = chosen.rect;
        if (chosen.kind === 'name') SP.drawNameTagClamped(ctx, chosen.x, chosen.y, chosen.str, chosen.drawOpts);
        else if (chosen.kind === 'bubble') SP.drawBubble(ctx, chosen.lines, chosen.bx + chosen.w / 2, chosen.bottomY, chosen.drawOpts);
        else SP.drawBadge(ctx, chosen.str, chosen.bx, chosen.by, Object.assign({}, chosen.drawOpts, { align: 'left', width: chosen.w, height: chosen.h }));
        placed.push(r);
        debug.push({ text: chosen.text, x: r.x, y: r.y, w: r.w, h: r.h, priority: chosen.priority, owner: chosen.owner || '', kind: chosen.kind, forced: Boolean(chosen.force) });
      }
      this.lastLabelDebug = { labels: debug, rejected, sprites: this._labelSprites.slice() };
    }
    _drawNameSmart(ctx, x, y, text, opts) {
      const o = opts || {}; const scale = o.scale || 2; const maxChars = o.maxChars || 9;
      const str = PF.truncate(text, maxChars);
      const w = PF.measure(str, scale) + 6 * scale + (o.accent ? 2 * scale : 0);
      const h = 7 * scale + 4 * scale;
      const minX = o.minX === undefined ? 14 : o.minX; const maxX = o.maxX === undefined ? W - 14 : o.maxX;
      const bx = Math.max(minX, Math.min(maxX - w, Math.round(x - w / 2))); const by = Math.round(y);
      const rect = { x: bx, y: by, w, h };
      const priority = this._labelPriority(o, 1); const force = Boolean(o.force); const owner = o.owner || '';
      if (this._labelDefer) {
        const drawOpts = Object.assign({}, o); delete drawOpts.force; delete drawOpts.priority; delete drawOpts.owner;
        this._labelQueue.push({ kind: 'name', text: str, x, y, str, drawOpts, rect, priority, force, owner, order: this._labelOrder++ });
        return true;
      }
      if (!force && !this._labelFits(rect.x, rect.y, rect.w, rect.h)) return false;
      this._labelBusy.push(rect);
      SP.drawNameTagClamped(ctx, x, y, str, o);
      return true;
    }
    _drawBubbleSmart(ctx, text, cx, bottomY, opts) {
      const o = opts || {}; const scale = o.scale || 2; const maxChars = o.maxChars || 14;
      const lines = (Array.isArray(text) ? text : [String(text || '')]).map((l) => PF.truncate(l, maxChars));
      let maxW = 0; for (const l of lines) maxW = Math.max(maxW, PF.measure(l, scale));
      const padX = o.padX === undefined ? 4 * scale : o.padX; const padY = o.padY === undefined ? 3 * scale : o.padY;
      const w = Math.max(maxW + padX * 2 + (o.accent ? 2 * scale : 0), o.minWidth || 18 * scale);
      const h = lines.length * 9 * scale + padY * 2 - scale;
      const makeTry = (tr) => {
        let bx;
        if (tr.right !== undefined) bx = Math.round(tr.right - w);
        else if (tr.x !== undefined) bx = Math.round(tr.x);
        else bx = Math.round((tr.cx !== undefined ? tr.cx : cx) - w / 2);
        bx = Math.max(10, Math.min(W - 10 - w, bx));
        const by = Math.round(tr.bottomY !== undefined ? tr.bottomY : bottomY) - h;
        return { bx, bottomY: by + h, rect: { x: bx, y: by, w, h } };
      };
      const tries = (Array.isArray(o.tries) && o.tries.length ? o.tries : [{ cx, bottomY }]).map(makeTry);
      const first = tries[0];
      const rect = first.rect;
      const force = Boolean(o.force); const priority = this._labelPriority(o, 2); const owner = o.owner || '';
      const drawOpts = Object.assign({}, o); delete drawOpts.force; delete drawOpts.priority; delete drawOpts.owner; delete drawOpts.tries;
      if (this._labelDefer) {
        this._labelQueue.push({ kind: 'bubble', text: lines.join(' '), lines, bx: first.bx, bottomY: first.bottomY, w, drawOpts, rect, tries, priority, force, owner, order: this._labelOrder++ });
        return true;
      }
      if (!force && !this._labelFits(rect.x, rect.y, rect.w, rect.h)) return false;
      this._labelBusy.push(rect);
      SP.drawBubble(ctx, lines, first.bx + w / 2, first.bottomY, drawOpts);
      return true;
    }
    _drawBadgeSmart(ctx, text, x, y, opts) {
      const o = opts || {}; const scale = o.scale || 2; const maxChars = o.maxChars || 19;
      const str = PF.truncate(text, maxChars);
      const padX = o.padX === undefined ? 3 * scale : o.padX; const padY = o.padY === undefined ? 2 * scale : o.padY;
      const w = o.width || (PF.measure(str, scale) + padX * 2 + (o.accent ? 2 * scale : 0));
      const h = o.height || (7 * scale + padY * 2);
      let bx = Math.round(x);
      if (o.align === 'center') bx = Math.round(x - w / 2); else if (o.align === 'right') bx = Math.round(x - w);
      bx = Math.max(10, Math.min(W - 10 - w, bx)); const by = Math.max(10, Math.round(y));
      const rect = { x: bx, y: by, w, h };
      const force = Boolean(o.force); const priority = this._labelPriority(o, 2); const owner = o.owner || '';
      const drawOpts = Object.assign({}, o); delete drawOpts.force; delete drawOpts.priority; delete drawOpts.owner;
      if (this._labelDefer) {
        this._labelQueue.push({ kind: 'badge', text: str, str, bx, by, w, h, drawOpts, rect, priority, force, owner, order: this._labelOrder++ });
        return true;
      }
      if (!force && !this._labelFits(rect.x, rect.y, rect.w, rect.h)) return false;
      this._labelBusy.push(rect);
      SP.drawBadge(ctx, str, bx, by, Object.assign(drawOpts, { align: 'left', width: w, height: h }));
      return true;
    }
    hitZone(x, y) {
      if (!this.layout || !this.layout.model || !this.layout.model.zones) return null;
      for (const [key, r] of Object.entries(this.layout.model.zones)) {
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return { type: 'zone', id: key, label: OM.ZONE_LABELS[key] || key, detail: this.zoneSummary(key).line };
        }
      }
      return null;
    }
    zoneSummary(zone) {
      const r = this.layout && this.layout.model && this.layout.model.zones ? this.layout.model.zones[zone] : null;
      const label = (OM.ZONE_LABELS && OM.ZONE_LABELS[zone]) || String(zone || '').toUpperCase();
      if (!r) return { zone, label, count: 0, names: [], people: [], line: 'Zona de la oficina' };
      const people = [];
      for (const a of this.actors.values()) {
        if (a.pos.x >= r.x && a.pos.x <= r.x + r.w && a.pos.y >= r.y && a.pos.y <= r.y + r.h) {
          const who = a.firstName || a.name || 'Persona';
          const act = a.mode === 'desk' ? 'desk' : (a.activity || a.mode || '');
          people.push({ name: who, cargo: a.cargo || '', activity: act });
        }
      }
      const names = people.map((p) => p.name + (p.activity ? ' (' + p.activity + ')' : ''));
      return {
        zone, label, count: people.length, names, people,
        line: people.length ? `${people.length} en ${label.toLowerCase()}: ${names.slice(0, 4).join(', ')}` : `Nadie por acá ahora en ${label.toLowerCase()}`
      };
    }

    _drawPodDecor(ctx, th, t, pod) {
      const bp = pod.bossPos;
      const backW = Math.min(190, Math.max(120, (pod.rugX1 - pod.rugX0) - 70));
      const bx = bp.x - Math.round(backW / 2); const by = pod.y0 + 3;
      // private office glass/wood backdrop behind the model boss
      SP.rect(ctx, bx - 2, by - 2, backW + 4, 32, SP.OUTLINE);
      SP.rect(ctx, bx, by, backW, 28, SP.mix(th.wall, th.frameWood, 0.16));
      SP.rect(ctx, bx + 3, by + 3, backW - 6, 10, SP.rgba('#bfe7fb', 0.24));
      SP.rect(ctx, bx + 3, by + 18, backW - 6, 6, th.wainscot);
      SP.rect(ctx, Math.round(bx + backW / 2) - 1, by, 2, 28, th.frameWood);
      SP.rect(ctx, bx + 8, by + 13, 24, 5, th.frameWoodLight || th.frameWood);
      SP.rect(ctx, bx + 8, by + 13, 24, 1, SP.rgba(th.gold, 0.65));
      // diploma / plaque on the office wall
      SP.rect(ctx, bx + backW - 34, by + 4, 22, 14, SP.OUTLINE);
      SP.rect(ctx, bx + backW - 32, by + 6, 18, 10, '#fff7e0');
      SP.rect(ctx, bx + backW - 28, by + 9, 10, 2, th.gold);
      SP.rect(ctx, bx + backW - 28, by + 12, 7, 1, th.muted || '#6f5c4b');
      // glass reflection
      SP.rect(ctx, bx + 6, by + 4, 2, 8, 'rgba(255,255,255,0.35)');
      SP.drawPlant(ctx, bx + backW - 14, by + 30, th, { size: 0.6, flowers: true, seed: 2 + pod.index, t });
      if (!this.reducedMotion && Math.floor(t / 900 + pod.index) % 4 === 0) SP.drawSparkle(ctx, bp.x + 54, bp.y - 6, t, pod.index + 1, ['#ffe06a', '#fff3c4']);
      // side decor fills space outside compact rug
      const leftGap = pod.rugX0 - pod.x0; const rightGap = pod.x1 - pod.rugX1;
      if (leftGap >= 34) {
        SP.drawPlant(ctx, pod.x0 + 22, pod.y0 + 86, th, { size: 0.85, flowers: true, seed: 4, t });
        SP.drawWaterCooler(ctx, pod.x0 + 24, pod.y0 + 138, th, t);
        SP.drawFloorMat(ctx, pod.x0 + Math.round(leftGap / 2), pod.y0 + 154, SP.mix(th.rugDark, th.floor, 0.35), 30);
      }
      if (rightGap >= 34) {
        SP.drawBookshelf(ctx, pod.x1 - 46, pod.y0 + 44, 34, 58, th, { rows: 3, seed: 7 + pod.index, lamp: false });
        SP.drawFloorLamp(ctx, pod.x1 - 20, pod.y0 + 148, th, t, false);
      }
    }

    _drawPaperCartEntity(ctx, th, t, layout) {
      const c = this.paperCart; if (!c) return;
      if (!c.pos) c.pos = { x: c.x || 0, y: c.y || 0 };
      c.x = c.pos.x; c.y = c.pos.y;
      const x = Math.round(c.pos.x); const y = Math.round(c.pos.y);
      const count = c.papers || 0;
      const dir = c.facing === -1 ? -1 : 1;
      const moving = Boolean(c.path && c.path.length) && c.phase !== 'unload';
      const attendant = c.attendant || (c.attendant = this._cartAttendant());
      const pushX = Math.round(x - dir * 39);
      const pushY = Math.round(y + 1);
      c.pusherPos = { x: pushX, y: pushY };
      SP.drawPaperCart(ctx, x, y, th, count, { t, flip: dir > 0 });
      this._trackSprite('cart', x, y);
      SP.drawCharacter(ctx, pushX, pushY, attendant.appearance, {
        t, seed: 2.3, walking: moving, facing: dir,
        pose: 'point', talking: c.phase === 'unload'
      });
      this._trackSprite('cart-attendant', pushX, pushY);
      const filing = c.phase === 'unload';
      if (filing) {
        const a = layout.zoneData.archive;
        SP.rect(ctx, a.x - 20, a.y - 34, 40, 6, SP.rgba('#ffe06a', 0.55));
        SP.drawSparkle(ctx, a.x + 14, a.y - 26 + Math.round(Math.sin(t / 180) * 2), t, 1, ['#ffe06a', '#fff7c2']);
        SP.drawSparkle(ctx, x + 12, y - 30 + Math.round(Math.sin(t / 170) * 2), t, 2, ['#ffe06a', '#fff3c4']);
      }
      if ((c.pulseUntil && this.t < c.pulseUntil) && !this.reducedMotion) {
        SP.drawSparkle(ctx, x + 12, y - 34, t, 1, ['#ffe06a', '#fff3c4']);
      }
      if (this.labels) {
        this._drawNameSmart(ctx, pushX, pushY + 2, PF.truncate(String(attendant.name || 'PASANTE').toUpperCase(), 8), {
          accent: '#3f8fb0', bg: '#e9f2ff', maxChars: 8, minX: 14, maxX: W - 14, priority: 2, owner: 'cart-attendant'
        });
        // Only show payload / filing state (cart itself is a visual pasante resource).
        if (filing) {
          this._drawBadgeSmart(ctx, 'ARCHIVANDO', x, y - 58, {
            align: 'center', bg: '#2a3444', border: '#5f7590', color: '#e6f0fa', accent: '#e0b25c', scale: 2, maxChars: 12, padX: 3, padY: 1, priority: 3, owner: 'cart'
          });
        } else if (count > 0) {
          this._drawBadgeSmart(ctx, 'PAPELES ' + count, x, y - 58, {
            align: 'center', bg: '#fff7e0', border: '#6b5b4a', color: '#2b1c14', accent: '#e0b25c', scale: 2, maxChars: 12, padX: 3, padY: 1, priority: 3, owner: 'cart'
          });
        }
      }
      const cartState = filing ? 'Descargando papeles en el archivo' : (count ? `${count} papeles para archivar` : 'Recorre la oficina recogiendo papeles');
      this.hitboxes.push({
        type: 'cart', id: 'cart', x: x - 22, y: y - 46, w: 44, h: 50,
        label: 'Carrito de archivo',
        detail: cartState + ' · lo lleva ' + attendant.name,
        sub: 'Recurso visual de pasantes · ' + attendant.name + ' lo empuja'
      });
      this.hitboxes.push({
        type: 'cart', id: 'cart-attendant', x: pushX - 20, y: pushY - 62, w: 40, h: 78,
        label: attendant.name + ' - Pasante',
        detail: 'Lleva el carrito de archivo',
        sub: cartState
      });
    }

    _drawPods(ctx, th, t, office, layout, model) {
      const orderCall = this._isOrderCall();
      for (const pod of layout.pods) {
        const accent = bossAccent(pod.boss);
        const bossFirst = pod.boss.firstName || pod.boss.name || 'Jefe';
        const bossCargo = pod.boss.cargo || 'Jefe';
        const bossHover = this._hoverKey === pod.boss.id;
        SP.drawPodRug(ctx, pod.rugX0 !== undefined ? pod.rugX0 : pod.x0 + 2, pod.y0, pod.rugX1 !== undefined ? pod.rugX1 : pod.x1 - 2, pod.rugBottom || pod.y1, accent, th);
        this._drawPodDecor(ctx, th, t, pod);
        const bp = pod.bossPos;
        const bkey = 'boss:' + pod.boss.id;
        const bossActor = this.actors.get(bkey);
        const bossAtDesk = bossActor && bossActor.mode === 'desk';
        const bossHalf = (pod.x1 - pod.x0) >= 190 ? 68 : 62;
        SP.drawChairBack(ctx, bp.x, bp.y - 6, accent, true);
        if (bossAtDesk && bossHover) this._drawRing(ctx, bp.x, bp.y + 2, t, accent);
        const bossAp = bossActor ? this._actorAppear(bossActor) : 1;
        if (bossAtDesk && pod.boss.appearance && bossAp > 0) {
          const phoneTask = bossActor.task && bossActor.task.type === 'phone' && bossActor.task.phase === 'talk';
          ctx.save();
          if (bossAp < 1) ctx.globalAlpha = 0.25 + 0.75 * bossAp;
          SP.drawCharacter(ctx, bp.x, bp.y - 6 + Math.round((1 - bossAp) * 6), pod.boss.appearance, { t, seed: pod.index * 0.3 + 0.2, pose: phoneTask ? 'phone' : '', talking: Boolean(phoneTask), selected: bossHover });
          ctx.restore();
          this._trackSprite(bkey, bp.x, bp.y - 6);
          if (!phoneTask && pod.boss.activeAgents > 0 && !this.reducedMotion) SP.drawSparkle(ctx, bp.x + 16, bp.y - 48, t, pod.index, ['#ffe06a', '#fff3c4']);
        }
        SP.drawBossDesk(ctx, bp.x, bp.y, th, accent, { model: pod.boss.name, t, seed: pod.index + 2, half: bossHalf });
        const phoneTask = bossAtDesk && bossActor && bossActor.task && bossActor.task.type === 'phone' && bossActor.task.phase === 'talk';
        if (phoneTask) {
          SP.drawPhone(ctx, bp.x + 34, bp.y - 8, t, { ringing: true });
          SP.drawRingWaves(ctx, bp.x + 34, bp.y - 15, t);
          if (this.labels) this._drawBubbleSmart(ctx, [bossActor.task.label], bp.x, bp.y - 52, { border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, accent, priority: 5, owner: bkey });
        } else if (bossAtDesk && orderCall) {
          SP.drawPhone(ctx, bp.x + 34, bp.y - 8, t, { ringing: true });
          SP.drawRingWaves(ctx, bp.x + 34, bp.y - 15, t);
        }
        if (this.labels && bossAtDesk && bossAp >= 0.6) this._drawNameSmart(ctx, bp.x, bp.y + 20, PF.truncate(String(bossFirst).toUpperCase(), 8), { accent, bg: '#fff3d6', maxChars: 8, force: bossHover, priority: 5, owner: bkey });
        if (bossAtDesk && pod.boss.totalAgents > 0) {
          const bw = 60; const bx = bp.x - bw / 2; const by = bp.y + (this.labels ? 40 : 20);
          SP.rect(ctx, bx - 1, by - 1, bw + 2, 6, '#2a201a'); SP.rect(ctx, bx, by, bw, 4, '#4b3a30');
          SP.rect(ctx, bx, by, Math.round(bw * (pod.boss.activeAgents / pod.boss.totalAgents)), 4, pod.boss.activeAgents > 0 ? '#67d17a' : accent);
        }
        const bossSub = `${pod.boss.model}${pod.boss.provider ? ' · ' + pod.boss.provider : ''} · tokens ${fmtTok(pod.boss.tokens)} · costo ${Number(pod.boss.cost || 0).toFixed(4)}`;
        this.hitboxes.push({ type: 'boss', id: pod.boss.id, x: bp.x - 64, y: bp.y - 62, w: 128, h: 104, label: bossFirst + ' - ' + bossCargo, detail: `${pod.boss.activeAgents}/${pod.boss.totalAgents} agentes activos`, sub: bossSub });

        for (const pos of pod.agents) {
          const a = pos.agent; const actor = this.actors.get('agent:' + a.id);
          const hovered = this._hoverKey === a.id;
          const selected = this.selectedId === a.id || hovered;
          const atDesk = !actor || actor.mode === 'desk';
          const first = a.firstName || a.name;
          const cargo = a.cargo || a.name;
          const shortName = PF.truncate(String(first).toUpperCase(), layout.nameChars);
          SP.drawChairBack(ctx, pos.x, pos.y - 6, accent, false);
          if (atDesk && selected) this._drawRing(ctx, pos.x, pos.y + 2, t, accent);
          const ap = actor ? this._actorAppear(actor) : 1;
          const akey = 'agent:' + a.id;
          if (atDesk && a.appearance && ap > 0) {
            const kind = a.action && a.action.status === 'running' ? a.action.kind : null;
            ctx.save();
            if (ap < 1) ctx.globalAlpha = 0.25 + 0.75 * ap;
            SP.drawCharacter(ctx, pos.x, pos.y - 6 + Math.round((1 - ap) * 6), a.appearance, {
              t, seed: (pos.index + 1) * 0.37 + pod.index * 0.11, selected,
              talking: kind === 'speak', handUp: kind === 'write' && actor && actor.task && actor.task.type === 'archive' ? 'right' : null
            });
            ctx.restore();
            this._trackSprite(akey, pos.x, pos.y - 6);
          }
          SP.drawDesk(ctx, pos.x, pos.y, th, { type: 'agent', accent, seed: (a.appearance && a.appearance.seed) || pos.index, t });
          const paperCount = actor ? (actor.deskPapers || 0) : 0;
          if (paperCount > 0) {
            const sx = pos.x + 38; const sy = pos.y + 2;
            SP.drawPaperStack(ctx, sx, sy, th, paperCount, { t });
            if (this.labels) this._drawBadgeSmart(ctx, 'x' + paperCount, sx, sy - 8, { align: 'center', bg: '#fff7e0', border: '#6b5b4a', color: '#2b1c14', scale: 1, maxChars: 4, padX: 2, padY: 1, priority: 2, owner: akey });
          }
          if (this.labels && atDesk && ap >= 0.6) {
            const isSel = this.selectedId === a.id;
            const running = a.action && a.action.status === 'running';
            this._drawNameSmart(ctx, pos.x, pos.y + 13, shortName, { accent, maxChars: layout.nameChars, bg: isSel ? '#ffe9a8' : '#f8ead0', force: isSel || hovered, priority: isSel || hovered ? 4 : (running ? 3 : 1), owner: akey });
          }
          if (atDesk && a.action && a.action.status === 'running') {
            const action = a.action;
            if (['write', 'read', 'plan', 'review', 'shell', 'research', 'browse', 'delegate', 'skill', 'compact'].includes(action.kind)) {
              SP.drawSeatedProp(ctx, action, pos.x, pos.y, th, { t, active: true, progress: this._actionProgress(action), pencilColor: (a.appearance && a.appearance.accent) || '#e3b23c' });
            }
            if (action.kind === 'think') {
              const dots = '.'.repeat(1 + (Math.floor(t / 420) % 3));
              if (this.labels) this._drawBubbleSmart(ctx, [dots], pos.x, pos.y - 52, { border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, minWidth: 60, priority: 2, owner: akey });
            } else if (action.kind === 'speak' && this.labels) {
              this._drawBubbleSmart(ctx, [PF.truncate(action.line || 'RESPONDE', 12)], pos.x, pos.y - 52, { border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, accent, priority: 3, owner: akey });
            } else if (action.kind === 'error') {
              this._drawBadgeSmart(ctx, 'ERROR', pos.x, pos.y - 50, { align: 'center', bg: '#e0645a', border: '#3a1b18', color: '#fff7e6', scale: 2, maxChars: 5, priority: 3, owner: akey });
            }
          }
          const sub = `${a.model}${a.provider ? ' · ' + a.provider : ''} · tokens ${fmtTok(a.tokens)} · sesión ${String(a.sessionID).slice(-8)}`;
          this.hitboxes.push({ type: 'agent', id: a.id, x: pos.x - 36, y: pos.y - 58, w: 72, h: 90, label: first + ' - ' + cargo, detail: a.action && a.action.status === 'running' ? a.action.line : 'Descansando', sub });
        }
        if (pod.hidden > 0) this._drawBadgeSmart(ctx, '+' + pod.hidden + ' AGENTES', pod.cx, (pod.rugBottom || pod.y1) - 22, { align: 'center', bg: th.rugDark, border: '#2a201a', color: '#ffe9b0', accent, scale: 2, maxChars: 11, padX: 4, padY: 2, priority: 3, owner: 'pod:' + pod.index });
      }
      // operator robot at its own terminal desk (outside the archive)
      const op = layout.zoneData.operator;
      if (op) {
        const opName = (office.staffNames && office.staffNames.operator) || 'Robot';
        const opHover = this._hoverKey === 'operator';
        SP.drawChairBack(ctx, op.x, op.y - 6, '#3f7fa6', false);
        if (opHover) this._drawRing(ctx, op.x, op.y + 2, t, '#5fe3ff');
        SP.drawCharacter(ctx, op.x, op.y - 6, (office.staff && office.staff.operator) || { role: 'operator', accent: '#3fa7d6' }, { t, seed: 0.9, selected: opHover, talking: this.t / 1000 < (this._robotAckUntil || 0) });
        SP.drawDesk(ctx, op.x, op.y, th, { type: 'operator', accent: '#3fa7d6', seed: 9, t });
        this._trackSprite('operator', op.x, op.y - 6);
        if (this.labels) this._drawNameSmart(ctx, op.x, op.y + 13, PF.truncate(String(opName).toUpperCase(), 7), { accent: '#5fe3ff', bg: '#dff5ff', maxChars: 7, priority: 2, owner: 'operator' });
        this.hitboxes.push({ type: 'operator', id: 'operator', x: op.x - 38, y: op.y - 62, w: 76, h: 92, label: opName + ' - Operador', detail: 'Atiende el terminal en su escritorio', sub: 'Operador robot · escritorio terminal' });
      }
      if (layout.hiddenAgents > 0) this._drawBadgeSmart(ctx, '+' + layout.hiddenAgents + ' EN OTRA SALA', 600, H - 16, { align: 'center', bg: '#2b211c', border: '#f2c14e', color: '#ffe9b0', scale: 2, maxChars: 17, padX: 5, padY: 2, force: true, priority: 5, owner: 'layout' });
    }

    _actionProgress(action) {
      if (!action) return 0.5;
      if (action.endedAt && action.startedAt) return SP.clamp((action.endedAt - action.startedAt) / 1200, 0, 1);
      const elapsed = Date.now() - (action.startedAt || Date.now());
      return SP.clamp(0.25 + (elapsed % 2400) / 2400 * 0.75, 0, 1);
    }

    _librarianView(layout) {
      const lib = layout.zoneData.lib;
      let reader = null;
      for (const actor of this.actors.values()) {
        if (actor.task && actor.task.type === 'library' && (actor.task.phase === 'handoff' || actor.task.phase === 'read')) { reader = actor; break; }
      }
      if (reader) {
        const slot = reader.task.slot;
        return { x: slot.visitX, y: slot.y + 2, facing: slot.visitFacing || -1, reader, handoff: reader.task.phase === 'handoff' };
      }
      return { x: lib.home.x, y: lib.home.y, facing: -1, reader: null, handoff: false };
    }

    _pairDialogues(nowSec) {
      const map = new Map();
      const idle = [];
      for (const a of this.actors.values()) {
        if (a.mode === 'atSpot' && a.spot && !a.task && a.activity !== 'nap' && a.activity !== 'wash') idle.push(a);
      }
      for (let i = 0; i < idle.length; i++) {
        for (let j = i + 1; j < idle.length; j++) {
          const a = idle[i]; const b = idle[j];
          if (Math.abs(a.pos.x - b.pos.x) > 84 || Math.abs(a.pos.y - b.pos.y) > 40) continue;
          const key = a.key < b.key ? a.key + '|' + b.key : b.key + '|' + a.key;
          const slot = Math.floor(nowSec / 3.2 + (hashStr(key) % 17) / 17);
          if (this._rand(key, slot) > 0.7) continue;
          const turn = Math.floor((nowSec + (hashStr(key) % 997) / 997 * 3.2) / 1.6) % 2;
          const speaker = turn === 0 ? a : b;
          if (map.has(speaker.key)) continue;
          const line = CHAT_LINES[Math.floor(this._rand(key + ':' + slot + ':' + turn, slot) * CHAT_LINES.length) % CHAT_LINES.length];
          map.set(speaker.key, line);
        }
      }
      return map;
    }

    _drawTeamLinks(ctx, th, t) {
      const drawn = new Set();
      for (const actor of this.actors.values()) {
        const task = actor.task;
        if (!task || task.type !== 'collab') continue;
        if (drawn.has(task.pairKey)) continue;
        const partner = this.actors.get(task.partnerKey);
        if (!partner || partner.mode === 'desk') continue;
        drawn.add(task.pairKey);
        const x1 = Math.round(actor.pos.x); const y1 = Math.round(actor.pos.y) - 30;
        const x2 = Math.round(partner.pos.x); const y2 = Math.round(partner.pos.y) - 30;
        const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy);
        if (len < 8) continue;
        const steps = Math.max(1, Math.floor(len / 8));
        const shift = this.reducedMotion ? 0 : Math.floor(t / 110) % 2;
        for (let i = 1; i < steps; i++) {
          const k = i / steps;
          const px = Math.round(x1 + dx * k); const py = Math.round(y1 + dy * k);
          const col = (i + shift) % 2 === 0 ? '#63b3ed' : '#ffe06a';
          SP.rect(ctx, px - 1, py - 1, 3, 3, SP.rgba(col, 0.85));
          SP.rect(ctx, px, py, 1, 1, '#fff7e2');
        }
        const mx = Math.round((x1 + x2) / 2); const my = Math.round((y1 + y2) / 2) - 2;
        SP.rect(ctx, mx - 5, my - 4, 10, 8, SP.OUTLINE);
        SP.rect(ctx, mx - 4, my - 3, 8, 6, task.kind === 'delegate' ? '#f2c14e' : '#63b3ed');
        SP.rect(ctx, mx - 2, my - 1, 4, 2, '#fff7e2');
      }
    }

    _drawTeamBubbles(ctx, th, t) {
      const done = new Set();
      for (const actor of this.actors.values()) {
        const task = actor.task;
        if (!task || task.type !== 'collab' || task.phase !== 'talk' || done.has(task.pairKey)) continue;
        const partner = this.actors.get(task.partnerKey);
        if (!partner || partner.mode !== 'atSpot') continue;
        done.add(task.pairKey);
        const mx = Math.round((actor.pos.x + partner.pos.x) / 2);
        const baseY = Math.min(actor.pos.y, partner.pos.y);
        const zone = this.layout && this.layout.model && this.layout.model.zones ? this.layout.model.zones.meeting : null;
        const tries = [
          { cx: mx, bottomY: baseY - 66 },
          zone ? { right: zone.x + zone.w - 12, bottomY: baseY - 66 } : { cx: mx + 64, bottomY: baseY - 66 },
          zone ? { cx: mx + 48, bottomY: baseY - 66 } : { cx: mx, bottomY: baseY - 92 },
          { cx: mx, bottomY: baseY + 54 }
        ];
        if (zone && zone.y > 132) tries.push({ cx: zone.x + zone.w / 2, bottomY: zone.y - 4 });
        this._drawBubbleSmart(ctx, [task.teamLine || 'EN EQUIPO'], mx, baseY - 66, {
          border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, maxChars: 14,
          accent: '#63b3ed', priority: 4, owner: 'team:' + task.pairKey, minWidth: 0, tries
        });
      }
    }

    _drawOverlayLayer(ctx, th, t, office, layout, nowSec) {
      const entries = [];
      for (const actor of this.actors.values()) if (actor.mode !== 'desk') entries.push({ y: actor.pos.y, order: actor.order || 0, kind: 'actor', key: actor.key, actor });
      const lib = this._librarianView(layout);
      if (lib) entries.push({ y: lib.y + 2, order: 500000, kind: 'librarian', key: 'librarian', lib });
      for (let i = 0; i < this.interns.length; i++) entries.push({ y: this.interns[i].pos.y, order: 600000 + i, kind: 'intern', key: 'intern:' + i, intern: this.interns[i] });
      if (this.paperCart) entries.push({ y: this.paperCart.pos ? this.paperCart.pos.y : this.paperCart.y, order: 590000, kind: 'cart', key: 'cart', cart: this.paperCart });
      entries.sort((a, b) => (a.y - b.y) || (a.order - b.order) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      const pairLines = this._pairDialogues(nowSec);
      this._pairMap = pairLines;
      this._drawTeamLinks(ctx, th, t);
      this._drawTeamBubbles(ctx, th, t);
      for (const e of entries) {
        if (e.kind === 'actor') this._drawWanderActor(ctx, th, t, e.actor, nowSec, layout, lib, pairLines.get(e.actor.key) || null);
        else if (e.kind === 'librarian') this._drawLibrarian(ctx, th, t, office, lib);
        else if (e.kind === 'cart') this._drawPaperCartEntity(ctx, th, t, layout);
        else this._drawIntern(ctx, th, t, e.intern);
      }
      // archive drawer highlight while a passant or the cart files documents
      const filing = this.interns.some((it) => it.phase === 'file') || (this.paperCart && this.paperCart.phase === 'unload');
      if (filing) {
        const a = layout.zoneData.archive;
        SP.rect(ctx, a.x - 20, a.y - 34, 40, 6, SP.rgba('#ffe06a', 0.55));
        SP.drawSparkle(ctx, a.x + 14, a.y - 26 + Math.round(Math.sin(t / 180) * 2), t, 1, ['#ffe06a', '#fff7c2']);
      }
    }

    _drawLibrarian(ctx, th, t, office, lib) {
      const app = office.staff && office.staff.librarian; if (!app) return;
      const libName = (office.staffNames && office.staffNames.librarian) || 'Biblio';
      if (lib.reader) {
        const reader = lib.reader; const task = reader.task;
        SP.drawCharacter(ctx, lib.x, lib.y, app, { t, seed: 0.6, pose: 'hold', talking: lib.handoff, facing: lib.facing || -1 });
        this._trackSprite('librarian', lib.x, lib.y);
        if (lib.handoff) {
          const mx = (reader.pos.x + lib.x) / 2;
          SP.drawSkillBook(ctx, mx, reader.pos.y - 24, t, ['#3f7cac', '#c2911f', '#4f9d69'][(task.slot ? task.slot.slot : 0) % 3]);
          SP.drawSparkle(ctx, reader.pos.x + 16, reader.pos.y - 44 + Math.round(Math.sin(t / 180) * 2), t, 1, ['#ffe06a', '#fff3c4']);
        } else SP.drawOpenBook(ctx, lib.x - 12, lib.y - 22, t, '#c2911f');
      } else {
        const bob = Math.sin(t / 800 + 0.6) > 0.86 ? -1 : 0;
        SP.drawCharacter(ctx, lib.x, lib.y + bob, app, { t, seed: 0.6, selected: this._hoverKey === 'librarian' });
        this._trackSprite('librarian', lib.x, lib.y + bob);
        if (this.labels) this._drawNameSmart(ctx, lib.x, lib.y + 2, PF.truncate(String(libName).toUpperCase(), 8), { accent: '#f2c14e', bg: '#fff3d6', maxChars: 8, priority: 2, owner: 'librarian' });
      }
      this.hitboxes.push({ type: 'librarian', id: 'librarian', x: lib.x - 20, y: lib.y - 54, w: 40, h: 66, label: libName + ' - Bibliotecaria', detail: 'Guarda las skills que usa el equipo', sub: 'Biblioteca · skills recientes' });
    }

    _drawWanderActor(ctx, th, t, actor, nowSec, layout, lib, pairLine) {
      const def = actor.def || {};
      const x = actor.pos.x; const y = actor.pos.y;
      const hovered = Boolean(actor.id && this._hoverKey === actor.id);
      const selected = actor.type === 'agent' && (this.selectedId === actor.id || hovered);
      const opts = { t, seed: actor.seed, selected, facing: actor.facing || 0, walking: false, sitting: false, talking: false, pose: '' };
      let drawX = x; let bubbleText = null; let bubbleAccent = null;
      let showPhone = false; let showMug = false; let showCan = false; let showBook = false; let showZzz = false; let showPaper = false; let showGame = false;
      const task = actor.task;
      const baseY = y + 2 + ((actor.spot && actor.spot.tagDy) || 0);

      const collab = actor.task && actor.task.type === 'collab' ? actor.task : null;
      if (collab) {
        if (collab.phase === 'go' || collab.phase === 'back') opts.walking = true;
        else {
          opts.sitting = Boolean(actor.spot && actor.spot.pose === 'sit');
          opts.talking = true; opts.pose = '';
        }
        if (collab.phase === 'talk') { opts.walking = false; }
      } else if (actor.task && actor.task.type === 'archive') {
        if (task.phase === 'go' || task.phase === 'back') opts.walking = true;
        else if (task.phase === 'file') { opts.pose = 'hold'; opts.facing = 0; showPaper = true; bubbleText = 'GUARDANDO'; bubbleAccent = '#7d5fd6'; }
        else opts.walking = true;
        if (task.phase === 'go' || task.phase === 'back') { showPaper = true; bubbleText = PF.truncate('GUARDAR ' + String(task.target || 'DOC'), 13); bubbleAccent = '#7d5fd6'; }
      } else if (actor.mode === 'toSpot') opts.walking = true;
      else if (actor.mode === 'toDesk') opts.walking = true;
      else if (actor.mode === 'bossVisit') {
        if (task && task.phase === 'go') opts.walking = true;
        else if (task && task.phase === 'talk') { opts.talking = true; opts.pose = task.isDispatch ? 'point' : 'wave'; bubbleText = task.label; bubbleAccent = bossAccent(def.boss); }
        else opts.walking = true;
      } else if (actor.mode === 'library' && task) {
        if (task.phase === 'go' || task.phase === 'back') opts.walking = true;
        else {
          opts.pose = 'hold'; opts.facing = task.phase === 'handoff' ? 1 : 0;
          if (task.phase === 'read') { opts.sitting = true; showBook = true; bubbleText = PF.truncate('SKILL: ' + (task.skill || '').toUpperCase(), 14); bubbleAccent = '#c2911f'; }
          else { bubbleText = 'PIDO SKILL'; bubbleAccent = '#c2911f'; }
        }
      } else if (actor.mode === 'atSpot') {
        const act = actor.activity; const spot = actor.spot;
        opts.sitting = Boolean(spot && spot.pose === 'sit');
        if (act === 'nap') { opts.blink = true; showZzz = true; }
        else if (act === 'read') { opts.pose = 'hold'; showBook = true; }
        else if (act === 'chat') { opts.talking = Boolean(pairLine); bubbleText = pairLine || null; }
        else if (act === 'coffee' || act === 'drink') { opts.pose = 'hold'; showMug = true; }
        else if (act === 'eat') { opts.pose = 'hold'; showMug = true; bubbleText = 'ÑAM'; }
        else if (act === 'water' || act === 'wash') { opts.pose = 'hold'; showCan = act === 'water'; bubbleText = act === 'wash' ? 'AGUA' : null; }
        else if (act === 'stretch') { const el = nowSec - actor.activityStart; opts.pose = el < 1.3 ? 'stretch' : ''; if (el < 1.3) opts.talking = true; if (el < 1.6) bubbleText = 'AAAH'; }
        else if (act === 'phone') { opts.pose = 'phone'; showPhone = true; drawX = x + Math.sin(t / 480 + actor.seed) * 5; }
        else if (act === 'game') { opts.pose = Math.floor(t / 280 + actor.seed) % 2 === 0 ? 'wave' : 'point'; opts.talking = true; showGame = true; bubbleText = Math.floor(t / 1400 + actor.seed) % 3 === 0 ? 'GOL!' : 'GG'; }
        else if (act === 'meet' && !collab) { opts.talking = true; opts.pose = 'point'; bubbleText = pairLine || CHAT_LINES[Math.floor(this._rand(actor.key, Math.floor(nowSec / 2.5) + 5) * CHAT_LINES.length) % CHAT_LINES.length]; bubbleAccent = '#4a6fc2'; }
        else if (act === 'gaze') { opts.pose = 'gaze'; bubbleText = '.'.repeat(1 + (Math.floor(t / 500) % 3)); }
        if (!bubbleText && pairLine && !showZzz) { opts.talking = true; bubbleText = pairLine; }
      }
      if (actor.ackUntil && nowSec < actor.ackUntil) bubbleText = 'OK!';

      if (selected || (actor.type === 'boss' && hovered)) this._drawRing(ctx, Math.round(drawX), Math.round(y) + 2, t, actor.type === 'boss' ? bossAccent(def.boss) : (actor.appearance && (actor.appearance.accent || actor.appearance.shirt)) || '#ffe06a');
      SP.drawCharacter(ctx, Math.round(drawX), Math.round(y), actor.appearance, opts);
      this._trackSprite(actor.key, Math.round(drawX), Math.round(y));
      if (showBook) SP.drawOpenBook(ctx, Math.round(drawX), y - 23, t, bubbleAccent || '#c0504d');
      if (showMug) SP.drawMug(ctx, Math.round(drawX) + 10, y - 18, '#e8e1d1', t);
      if (showCan) { const dir = (actor.facing || 0) < 0 ? -1 : 1; SP.drawWateringCan(ctx, Math.round(drawX) + dir * 22, y - 14, t); }
      if (showPhone) SP.drawRingWaves(ctx, Math.round(drawX) + 1, y - 52, t);
      if (showZzz) SP.drawSleepZ(ctx, Math.round(drawX) + 14, y - 46, t, actor.seed);
      if (showPaper) SP.drawMemo(ctx, Math.round(drawX) + (actor.facing || 0) * 12, y - 25, 'write', t, { wave: task && task.phase === 'file' });
      if (showGame) {
        SP.rect(ctx, Math.round(drawX) + 10, y - 24, 10, 5, '#2b2f3d'); SP.rect(ctx, Math.round(drawX) + 12, y - 23, 3, 3, '#e0645a'); SP.rect(ctx, Math.round(drawX) + 16, y - 22, 2, 2, '#5fe3ff');
      }
      if (actor.mode === 'atSpot' && actor.activity === 'game' && !this.reducedMotion) SP.drawSparkle(ctx, Math.round(drawX) + 16, y - 36 + Math.round(Math.sin(t / 180) * 2), t, 1, ['#ffe06a', '#5fe3ff']);
      if (actor.mode === 'atSpot' && actor.activity === 'wash') {
        SP.drawSparkle(ctx, Math.round(drawX) + 14, y - 30 + Math.round(Math.sin(t / 160) * 2), t, 2, ['#bfe7fb', '#ffffff']);
        SP.drawSparkle(ctx, Math.round(drawX) + 20, y - 24, t, 3, ['#bfe7fb']);
      }

      if (this.labels) {
        const bossTalk = actor.mode === 'bossVisit' && task && task.phase === 'talk';
        if (bubbleText) {
          const lift = (actor.spot && actor.spot.pose === 'sit') ? 2 : 0;
          const force = selected || bossTalk || Boolean(actor.ackUntil && nowSec < actor.ackUntil);
          const bubblePriority = (bossTalk || actor.type === 'boss') ? 5 : (selected ? 4 : (collab ? 4 : (actor.def && actor.def.action ? 3 : 2)));
          this._drawBubbleSmart(ctx, PF.truncate(bubbleText, 14), Math.round(drawX), y - (bossTalk ? 46 : (actor.ackUntil && nowSec < actor.ackUntil ? 46 : 44)) - lift, {
            border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, maxChars: 14, force,
            accent: bubbleAccent || (actor.type === 'boss' ? bossAccent(def.boss) : null),
            priority: bubblePriority, owner: actor.key
          });
        }
        const tagY = bossTalk ? y - 86 : baseY;
        const namePriority = actor.type === 'boss' ? 5 : (selected ? 4 : (collab ? 4 : (actor.def && actor.def.action ? 3 : 1)));
        this._drawNameSmart(ctx, Math.round(drawX), tagY, actor.shortName, {
          accent: actor.type === 'boss' ? bossAccent(def.boss) : (actor.appearance && (actor.appearance.accent || actor.appearance.shirt)),
          bg: selected ? '#ffe9a8' : '#fff3d6', maxChars: Math.max(actor.maxChars || 8, 6), minX: 14, maxX: W - 14, force: selected || actor.type === 'boss',
          priority: namePriority, owner: actor.key
        });
      }
      if (actor.type === 'agent' || actor.type === 'boss') {
        const fullLabel = (actor.firstName || actor.name) + ' - ' + (actor.cargo || (actor.type === 'boss' ? 'Jefe' : actor.name));
        const agent = def.agent || null;
        const sub = actor.type === 'agent' && agent
          ? `${agent.model}${agent.provider ? ' · ' + agent.provider : ''} · tokens ${fmtTok(agent.tokens)} · ${agent.role === 'subagent' ? 'subagente' : 'principal'}`
          : `${def.boss ? def.boss.model + ' · ' : ''}${def.activeAgents || 0}/${def.totalAgents || 0} activos`;
        this.hitboxes.push({
          type: actor.type === 'boss' ? 'boss' : 'agent', id: actor.id, x: Math.round(drawX) - 18, y: y - 58, w: 36, h: 72,
          label: fullLabel, detail: task && task.type === 'library' ? 'yendo a la biblioteca por una skill'
            : task && task.type === 'archive' ? 'guardando documento en el archivo'
            : (def.action ? def.action.line : (task && task.label) || (actor.activity ? (actor.activity === 'phone' ? 'hablando por celular' : actor.activity) : 'Descansando')),
          sub
        });
      }
    }

    _drawIntern(ctx, th, t, it) {
      const walking = it.phase === 'to' || it.phase === 'leave';
      const handoff = it.phase === 'handoff';
      const filing = it.phase === 'file';
      const item = it.items && it.items[Math.min(it.index, it.items.length - 1)];
      const stop = item && item.stops && item.stops[item.stopIdx];
      const remaining = it.items ? Math.max(0, it.items.length - it.index) : 0;
      SP.drawCharacter(ctx, Math.round(it.pos.x), Math.round(it.pos.y), it.appearance, {
        t, seed: it.seed, walking, facing: it.facing || 1,
        pose: walking ? 'carry' : (filing ? 'hold' : 'point'), talking: handoff
      });
      this._trackSprite('intern:' + it.key, Math.round(it.pos.x), Math.round(it.pos.y));
      if (it.hasCart) {
        SP.drawPaperCart(ctx, Math.round(it.pos.x - (it.facing || 1) * 16), Math.round(it.pos.y), th, Math.max(0, remaining), { t, flip: (it.facing || 1) < 0 });
      }
      if (it.phase !== 'leave' && item) {
        const mx = it.pos.x + (it.facing || 1) * (handoff || filing ? 16 : 11);
        const my = it.pos.y - 24 + (walking ? Math.round(Math.sin(t / 130 + it.seed) * 1) : 0);
        const stack = Math.min(3, remaining);
        const memoKind = stop && stop.kind === 'archive' ? 'write' : item.kind;
        for (let k = 0; k < stack; k++) {
          SP.drawMemo(ctx, mx + k * 2, my - k * 4, memoKind, t, { wave: (handoff || filing) && k === 0 });
        }
        if (handoff || filing) {
          SP.drawSparkle(ctx, mx + 8, my - 12 + Math.round(Math.sin(t / 170) * 2), t, 1, ['#ffe06a', '#fff3c4']);
          SP.drawSparkle(ctx, mx - 8, my + 4 + Math.round(Math.cos(t / 190) * 2), t, 2, ['#ffe06a', '#9be7ff']);
        }
      }
      if (this.labels && it.phase !== 'leave') {
        const iowner = 'intern:' + it.key;
        this._drawNameSmart(ctx, Math.round(it.pos.x), Math.round(it.pos.y) + 2, PF.truncate(String(it.name || 'PASANTE').toUpperCase(), 8), { accent: item ? item.color : '#63b3ed', bg: '#e9f2ff', maxChars: 8, minX: 14, maxX: W - 14, priority: 2, owner: iowner });
        if ((it.phase === 'to' || handoff || filing) && item) {
          const atArchive = stop && stop.kind === 'archive';
          const badge = filing || (atArchive && handoff) ? 'ARCHIVANDO' : (item.label + (remaining > 1 ? ' +' + (remaining - 1) : ''));
          this._drawBadgeSmart(ctx, badge, it.pos.x, it.pos.y - 66 - (it.labelLayer || 0) * 18, {
            align: 'center', bg: '#1b2330', border: item.color, color: '#fff7e6', accent: item.color, scale: 2, maxChars: 16, padX: 4, padY: 2,
            priority: 3, owner: iowner
          });
        }
      }
      this.hitboxes.push({
        type: 'intern', id: it.key, x: it.pos.x - 18, y: it.pos.y - 92, w: 36, h: 94,
        label: (it.name || 'Pasante') + ' - Pasante',
        detail: filing ? 'Archivando documento' : (stop && stop.kind === 'archive' ? 'Lleva un documento al archivo' : (item ? item.label : 'Sin tareas')),
        sub: remaining > 1 ? `Lleva ${remaining} tareas en lote` : (it.hasCart ? 'Pasante con carrito' : 'Pasante · instrucciones del jefe')
      });
    }

    _drawTint(ctx, th, office, layout, model) {
      if (th.overlay) SP.rect(ctx, 0, 0, W, H, th.overlay);
      // ambient warm lighting for dusk/night: lamps, monitors and zone lights
      if (this.themeKey !== 'day' && layout && model) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const lamp = th.lamp || '#ffe6a8';
        const addGlow = (gx, gy, r, alpha) => {
          const g = this._cachedGradient('glow|' + gx + '|' + gy + '|' + r + '|' + lamp, (c) => {
            const grad = c.createRadialGradient(gx, gy, 2, gx, gy, r);
            grad.addColorStop(0, SP.rgba(lamp, 0.16));
            grad.addColorStop(0.45, SP.rgba(lamp, 0.16 * 0.45));
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            return grad;
          });
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha / 0.16));
          ctx.fillStyle = g;
          ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
          ctx.globalAlpha = 1;
        };
        const strength = this.themeKey === 'night' ? 1.15 : 0.85;
        for (const pod of layout.pods) {
          addGlow(pod.bossPos.x, pod.bossPos.y - 8, 92, 0.16 * strength);
          for (const pos of pod.agents) {
            if (pos.agent.action && pos.agent.action.status === 'running') addGlow(pos.x, pos.y - 10, 58, 0.12 * strength);
          }
        }
        for (const key of Object.keys(model.zones)) {
          const r = model.zones[key];
          addGlow(r.x + r.w / 2, r.y + r.h * 0.42, Math.max(r.w, r.h) * 0.58, 0.10 * strength);
        }
        const win = model.wall;
        addGlow(win.winL.x + win.winL.w / 2, win.winL.y + win.winL.h / 2, 110, 0.10 * strength);
        if (win.winR) addGlow(win.winR.x + win.winR.w / 2, win.winR.y + win.winR.h / 2, 110, 0.10 * strength);
        ctx.restore();
      }
      ctx.save();
      const g = this._cachedGradient('bottom|' + this.themeKey, (c) => {
        const grad = c.createLinearGradient(0, H - 70, 0, H);
        grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.25)');
        return grad;
      });
      ctx.fillStyle = g; ctx.fillRect(0, H - 70, W, 70);
      if (this.themeKey === 'night') {
        const v = this._cachedGradient('nightVignette', (c) => {
          const grad = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7);
          grad.addColorStop(0, 'rgba(4,8,22,0)'); grad.addColorStop(1, 'rgba(4,8,22,0.32)');
          return grad;
        });
        ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
      if (this.paused) {
        SP.drawBadge(ctx, 'PAUSA ACTIVA', 600, 12, { align: 'center', bg: 'rgba(60,40,16,0.95)', border: '#ffe06a', color: '#ffe9b0', scale: 2, maxChars: 12, padX: 5, padY: 2, shadow: false });
      } else if (office && office.active === false && !(office.agents || []).some((a) => a.action)) {
        SP.drawBadge(ctx, 'SIN TAREAS ACTIVAS', 164, H - 26, { align: 'center', bg: 'rgba(27,20,16,0.85)', border: '#88653a', color: '#e6d6b8', scale: 2, maxChars: 18, padX: 5, padY: 2, shadow: false });
      }
    }
  }

  SP.staffFallbackAppearance = SP.staffFallbackAppearance || function (role) {
    return { role: role || 'intern', skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: 'cap', capColor: '#2f6f9f', shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#3f7cac', glasses: false, glassesStyle: 'square', suit: false, tie: null, badge: true, eyeColor: '#2b1d14', seed: 7 };
  };

  global.OfficeRenderer = OfficeRenderer;
  global.OfficeLayout = { computeLayout, routeWaypoints, W, H };
})(typeof window !== 'undefined' ? window : globalThis);

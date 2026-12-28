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
  const MAX_INTERNS = 12;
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
    const firstRowY = n === 4 ? 286 : 320;
    const lastRowY = n === 4 ? 590 : 568;
    const maxRows = n === 4 ? 4 : 3;
    const rowGap = maxRows > 1 ? (lastRowY - firstRowY) / (maxRows - 1) : 0;
    const midRowY = (firstRowY + lastRowY) / 2;
    const crossY = n === 4 ? 218 : 240;
    const laneSet = new Set([bossY + 28]);
    bosses.forEach((boss, i) => {
      const x0 = work.x0 + i * (podW + gap);
      const x1 = x0 + podW;
      const cx = Math.round((x0 + x1) / 2);
      let cols; let maxSlots; let spacingX;
      if (n === 1) { cols = 4; maxSlots = maxRows * 4; spacingX = Math.min(132, Math.floor((podW - 54) / 4)); }
      else if (n === 2) { cols = 3; maxSlots = maxRows * 3; spacingX = Math.min(104, Math.floor((podW - 34) / 3)); }
      else if (n === 3) { cols = 2; maxSlots = maxRows * 2; spacingX = Math.min(92, Math.floor((podW - 24) / 2)); }
      else { cols = 1; maxSlots = maxRows; spacingX = 0; }
      const bp = { x: cx, y: bossY, laneY: bossY + 28 };
      bossPos.set(boss.id, bp);
      const all = byBoss.get(boss.id) || [];
      const visible = all.slice(0, maxSlots);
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
      pods.push({ index: i, x0, x1, cx, y0: work.y0, y1: work.y1, rugBottom, maxSlots, boss, agents: positions, hidden: Math.max(0, all.length - maxSlots), bossPos: bp });
    });
    const lanes = [...laneSet].sort((a, b) => a - b);
    const zoneData = OM.buildZoneData(model);
    return {
      model, bosses, pods, bossPos, agentPos, lanes, zoneData, crossY,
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
      this._originalOfficeId = null; this._bossRank = new Map(); this._agentRank = new Map(); this._displayOffice = null;
      this._lastPrompt = undefined; this._orderCallAt = null; this._orderCallPrompt = '';
      this._resetDirector(null);
      this.loop = this.loop.bind(this);
    }

    _rankOf(map, id) { if (!map.has(id)) map.set(id, map.size); return map.get(id); }

    _resetDirector(officeId) {
      this._officeId = officeId;
      this.actors = new Map(); this.interns = []; this.spotsOcc = new Map(); this.libSlots = [null, null];
      this.handledDispatch = new Set(); this.spawnedInterns = new Set(); this._pairMap = new Map();
    }

    setModel(key) {
      const model = OM.getModel(key);
      if (model.key === this.modelKey) return;
      this.modelKey = model.key;
      this._originalOfficeId = null;
      this._bossRank = new Map(); this._agentRank = new Map();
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
      if (this.selectedId && !this.layout.agentPos.has(this.selectedId)) this.selectedId = null;
      this.dirty = true;
    }

    setTheme(key) { if (SP.THEMES[key]) { this.themeKey = key; this.dirty = true; } }
    setLabels(on) { this.labels = Boolean(on); this.dirty = true; }
    setSelected(id) { this.selectedId = id || null; this.dirty = true; }
    setPaused(on) {
      this.paused = Boolean(on);
      if (!this.paused) this._lastStep = Date.now();
      this.dirty = true;
    }

    start() {
      if (this.raf) cancelAnimationFrame(this.raf);
      if (this._fallbackTimer) clearInterval(this._fallbackTimer);
      this.last = performance.now(); this.wallClock = Date.now(); this._lastStep = Date.now();
      this.raf = requestAnimationFrame(this.loop);
      // Safety net: rAF is throttled/paused by Chrome when the window is occluded or minimized.
      this._fallbackTimer = setInterval(() => this._fallbackTick(), 400);
    }
    stop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      if (this._fallbackTimer) clearInterval(this._fallbackTimer);
      this.raf = null; this._fallbackTimer = null;
    }
    _fallbackTick() {
      if (this.paused || !this.office) return;
      const now = Date.now();
      if (now - this._lastStep >= 340) {
        this._step(now);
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
      this.raf = requestAnimationFrame(this.loop);
      if (!this.paused) this._step(Date.now());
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
        mode: actor.mode, spot: actor.spot ? { id: actor.spot.id, pose: actor.spot.pose, tagDy: actor.spot.tagDy } : null,
        activity: actor.activity,
        task: task ? {
          type: task.type, phase: task.phase, target: task.target, skill: task.skill,
          label: task.label || '', targetShort: task.targetShort || '', dispatch: Boolean(task.dispatch)
        } : null,
        pos: { x: Math.round(actor.pos.x), y: Math.round(actor.pos.y) }, walking,
        facing: actor.facing, activeKey: actor.activeKey
      };
    }

    _partnerInfo(other, reason) {
      return {
        id: other.id, name: other.name, firstName: other.firstName || other.name, cargo: other.cargo || '',
        appearance: other.appearance, seed: other.seed, activity: other.activity, mode: other.mode,
        line: (this._pairMap && this._pairMap.get(other.key)) || '', reason
      };
    }

    /** Companion for the close-up: the person this character is talking to (chat/meet/visit). */
    actorPartner(id, type) {
      const actor = this.actors.get((type === 'boss' ? 'boss:' : 'agent:') + id);
      if (!actor) return null;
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
        idleTimer: 0.6 + r * 2.2, activeKey: null, task: null, def: null, seenActionKey: null,
        nextTaskAt: type === 'boss' ? 3.0 + (desk.x / W) * 4.2 + r * 2.2 : 2.0 + r * 2.5,
        lastSpot: null, ackUntil: 0
      };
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
            this.actors.set(akey, actor);
          }
          actor.appearance = a.appearance; actor.name = a.name; actor.firstName = first; actor.cargo = cargo; actor.shortName = shortName; actor.maxChars = layout.nameChars;
          actor.desk = { seat: { x: pos.x, y: pos.y - 6 }, front: { x: pos.x, y: pos.laneY } };
          actor.def = { type: 'agent', key: akey, id: a.id, agent: a, boss: pod.boss, pod, pos, firstName: first, cargo, shortName, action: a.action && a.action.status === 'running' ? a.action : null, status: a.status };
          present.add(akey);
        }
      }
      const exit = (layout.model && layout.model.exit) || { x: 600, y: H + 40 };
      for (const it of this.interns) {
        if (it.phase === 'leave') continue;
        const lostTarget = it.phase === 'to' && it.targetActorKey && !present.has(it.targetActorKey);
        const lostOrigin = it.originActorKey && !present.has(it.originActorKey);
        if (lostTarget || lostOrigin) {
          it.phase = 'leave'; it.wave = false;
          it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, exit, layout.routeCtx);
          it.facing = exit.x >= it.pos.x ? 1 : -1;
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
      const list = spot.activities || ['stretch'];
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
        const stroll = { id: 'stroll', virtual: true, x, y: lane, pose: 'stand', activities: ['stretch', 'phone', 'chat'], duration: [2.6, 4.5], face: 0, tagDy: 0 };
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
          const sp = actor.spot; const d = (sp && sp.duration) || [3, 5];
          actor.mode = 'atSpot'; actor.pos = { x: sp.x, y: sp.y };
          actor.activityStart = nowSec; actor.activityTimer = d[0] + this._rand(actor.key, nowSec) * (d[1] - d[0]);
          actor.facing = sp.face || 0;
        }
      } else if (actor.mode === 'atSpot') {
        actor.activityTimer -= dt;
        if (actor.activityTimer <= 0) {
          const old = actor.spot; this._releaseSpot(actor);
          const r = this._rand(actor.key, nowSec + 9.1);
          const next = r < 0.28 ? null : this._pickSpot(actor, nowSec, old && old.id);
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
          actor.idleTimer = 0.9 + this._rand(actor.key, nowSec + 3.3) * 1.9;
          if (actor.type === 'boss') actor.nextTaskAt = nowSec + 1.2 + this._rand(actor.key, nowSec + 7) * 1.5;
        }
      }
    }

    _maybeSpawnIntern(agentDef, action, layout, nowSec) {
      if (!action || !action.key) return;
      if (['think', 'speak', 'idle', 'skill', 'delegate', 'error'].includes(action.kind)) return;
      if (this.spawnedInterns.has(action.key)) return;
      this.spawnedInterns.add(action.key);
      if (this.spawnedInterns.size > 800) this.spawnedInterns = new Set([...this.spawnedInterns].slice(-400));
      const bossActor0 = this.actors.get('boss:' + agentDef.bossID);
      const agentFront = { x: agentDef.pos.x, y: agentDef.pos.laneY };
      const targetBase = bossActor0 ? { x: bossActor0.desk.front.x, y: bossActor0.desk.front.y } : agentFront;
      const targetActor0 = this.actors.get('agent:' + agentDef.agent.id) || null;
      const targetPos0 = targetActor0 ? this._internTargetPoint(targetActor0) : { x: agentFront.x + 34, y: agentFront.y };
      const meta = SP.actionMeta(action.kind);
      let targetShort = agentDef.shortName;
      if (action.kind === 'write' || action.kind === 'read') {
        const base = String(action.target || '').replace(/\.[a-z0-9]+$/i, '');
        if (base) targetShort = PF.truncate(base.toUpperCase().replace(/[^A-Z0-9_-]/g, ''), 9) || agentDef.shortName;
      }
      const label = PF.truncate(meta.label + ' → ' + targetShort, 16);
      const agentKey = 'agent:' + agentDef.agent.id;
      const internName = action.internName || 'Pasante';
      const existing = this.interns.find((it) => it.kind !== 'delegate' && it.targetActorKey === agentKey && it.phase !== 'back' && it.phase !== 'leave');
      if (existing) { existing.key = action.key; existing.kind = action.kind; existing.label = label; existing.color = meta.color; existing.name = internName; return; }
      if (this.interns.length >= MAX_INTERNS) return;
      const appearance = action.internAppearance || SP.staffFallbackAppearance('intern');
      let origin = targetBase;
      if (bossActor0) {
        const siblings = this.interns.filter((it) => it.originActorKey === bossActor0.key).length;
        origin = { x: origin.x + ((siblings % 5) - 2) * 15, y: origin.y };
      }
      this.interns.push({
        key: action.key, kind: action.kind, appearance, label, color: meta.color, labelLayer: hashStr(action.key) % 5,
        name: internName, cargo: 'Pasante',
        origin, dest: targetPos0, pos: { x: origin.x, y: origin.y }, path: routeWaypoints(origin, targetPos0, layout.routeCtx),
        speed: 86, phase: 'to', timer: 0, targetActorKey: targetActor0 ? targetActor0.key : null, dispatchTargetKey: null,
        seed: this._rand(action.key, 1) * 9, facing: targetPos0.x >= origin.x ? 1 : -1, wave: false, originActorKey: bossActor0 ? bossActor0.key : null
      });
    }

    _spawnDispatchIntern(bossActor, agentActor, action, targetActor, targetShort, layout) {
      const origin = { x: bossActor.desk.front.x, y: bossActor.desk.front.y };
      const destActor = targetActor || agentActor;
      const dest = this._internTargetPoint(destActor);
      const label = PF.truncate('DELEGATE → ' + targetShort, 16);
      this.interns.push({
        key: action.key + ':dispatch', kind: 'delegate', appearance: action.internAppearance || SP.staffFallbackAppearance('intern'),
        label, color: SP.actionMeta('delegate').color, labelLayer: hashStr(action.key) % 5,
        name: action.internName || 'Pasante', cargo: 'Pasante',
        origin, dest, pos: { x: origin.x, y: origin.y }, path: routeWaypoints(origin, dest, layout.routeCtx), speed: 88,
        phase: 'to', timer: 0, targetActorKey: destActor ? destActor.key : null,
        dispatchTargetKey: targetActor && targetActor.key !== agentActor.key ? targetActor.key : null,
        seed: this._rand(action.key, 4) * 9, facing: dest.x >= origin.x ? 1 : -1, wave: false, originActorKey: bossActor.key
      });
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

    _updateArchiveTask(actor, action, running, dt, nowSec, layout) {
      const task = actor.task; if (!task || task.type !== 'archive') return;
      const stillWrite = running && action && action.kind === 'write' && action.key === task.actionKey;
      if (task.phase === 'write') {
        if (!stillWrite && running) { actor.task = null; return; }
        task.timer -= dt;
        if (task.timer <= 0) {
          task.phase = 'go';
          this._walkTo(actor, { x: layout.zoneData.archive.x, y: layout.zoneData.archive.y }, layout, 235);
          actor.mode = 'archive'; actor.facing = 1;
        }
        return;
      }
      if (task.phase === 'go') {
        if (!stillWrite && running) {
          actor.task = { type: 'summon' }; actor.mode = 'toDesk';
          this._walkTo(actor, actor.desk.front, layout, 175, true); return;
        }
        if (this._advanceWalk(actor, dt)) { task.phase = 'file'; task.timer = 1.15; actor.facing = 0; }
        return;
      }
      if (task.phase === 'file') {
        task.timer -= dt;
        if (task.timer <= 0) {
          task.phase = 'back'; actor.mode = 'toDesk';
          this._walkTo(actor, actor.desk.front, layout, 205, true);
        }
        return;
      }
      if (task.phase === 'back') {
        if (this._advanceWalk(actor, dt)) {
          actor.task = null; this._syncActorToDesk(actor);
          actor.idleTimer = 0.25;
        }
      }
    }

    _updateAgent(actor, dt, nowSec, tMs, layout) {
      const def = actor.def; if (!def) return;
      const action = def.action; const running = Boolean(action); const actionKey = action ? action.key : null;
      if (actionKey && actionKey !== actor.seenActionKey) {
        actor.seenActionKey = actionKey; this._maybeSpawnIntern(def, action, layout, nowSec);
      } else if (!actionKey && actor.seenActionKey) actor.seenActionKey = null;

      if (actor.task && actor.task.type === 'archive') {
        this._updateArchiveTask(actor, action, running, dt, nowSec, layout);
        if (actor.task && actor.task.type === 'archive') return;
        if (!running) return;
      }

      if (running && action.kind === 'write' && actor.mode === 'desk') {
        if (!actor.task || actor.task.type !== 'archive') {
          actor.task = { type: 'archive', actionKey, target: action.target || 'DOC', phase: 'write', timer: 0.75 };
          actor.activeKey = actionKey; actor.idleTimer = 0; return;
        }
      }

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
      const exit = (layout.model && layout.model.exit) || { x: 600, y: H + 40 };
      it.phase = 'leave'; it.wave = false;
      it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, exit, layout.routeCtx);
      it.facing = exit.x >= it.pos.x ? 1 : -1;
    }

    _updateInterns(dt, nowSec, layout) {
      for (let i = this.interns.length - 1; i >= 0; i--) {
        const it = this.interns[i];
        if (it.phase === 'to') {
          if (it.targetActorKey) {
            const tgt = this.actors.get(it.targetActorKey);
            if (tgt) {
              const desired = this._internTargetPoint(tgt);
              if (dist(desired, it.dest) > 38) {
                it.dest = desired;
                it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, desired, layout.routeCtx);
                it.facing = desired.x >= it.pos.x ? 1 : -1;
              }
            }
          }
          if (this._advanceWalk(it, dt)) {
            it.phase = 'handoff'; it.timer = 0.8; it.wave = true;
            if (it.targetActorKey) {
              const tgt = this.actors.get(it.targetActorKey);
              if (tgt) { tgt.ackUntil = nowSec + 1.15; it.facing = tgt.pos.x >= it.pos.x ? 1 : -1; }
            }
          }
        } else if (it.phase === 'handoff') {
          it.timer -= dt;
          if (it.timer <= 0) {
            if (it.dispatchTargetKey) {
              const tgt = this.actors.get(it.dispatchTargetKey); if (tgt) this._summonActor(tgt, layout);
            }
            it.phase = 'back'; it.wave = false;
            it.path = routeWaypoints({ x: it.pos.x, y: it.pos.y }, it.origin, layout.routeCtx);
            it.facing = it.origin.x >= it.pos.x ? 1 : -1;
          }
        } else if (it.phase === 'back') {
          if (this._advanceWalk(it, dt)) this._sendInternToExit(it, layout);
        } else if (it.phase === 'leave') {
          if (this._advanceWalk(it, dt)) this.interns.splice(i, 1);
        }
      }
    }

    _updateDirector(dt, nowSec, tMs, layout) {
      this._detectDelegations(nowSec, layout);
      for (const actor of [...this.actors.values()]) {
        if (!actor.def) continue;
        if (actor.type === 'agent') this._updateAgent(actor, dt, nowSec, tMs, layout);
        else this._updateBoss(actor, dt, nowSec, layout);
      }
      this._updateInterns(dt, nowSec, layout);
    }

    // --------------------------------------------------------------- rendering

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
      this._drawShell(ctx, th, model);
      this._drawWall(ctx, th, t, office, model);
      OM.drawZones(ctx, model, layout.zoneData, th, this.themeKey, t);
      this._drawSkillOverlay(ctx, th, t, office, layout);
      this._drawPods(ctx, th, t, office, layout, model);
      this._drawOverlayLayer(ctx, th, t, office, layout, office.id ? this.t / 1000 : 0);
      this._drawTint(ctx, th, office);
      ctx.restore();
    }

    _drawShell(ctx, th, model) {
      SP.rect(ctx, 0, 0, W, H, th.frame);
      SP.rect(ctx, 7, 6, W - 14, H - 12, th.frameInner);
      SP.rect(ctx, 10, 8, W - 20, 114, th.wall);
      SP.rect(ctx, 10, 8, W - 20, 6, th.wallTop);
      if (model.key === 'loft') {
        for (let y = 20; y < 90; y += 14) {
          for (let x = 14 + ((y / 14) % 2 ? 22 : 0); x < W - 16; x += 44) SP.rect(ctx, x, y, 40, 1, SP.rgba(th.wallShade, 0.5));
        }
      }
      SP.rect(ctx, 10, 92, W - 20, 22, th.wainscot);
      for (let x = 12; x < W - 14; x += 30) {
        SP.rect(ctx, x, 94, 1, 19, SP.rgba(th.wallShade, 0.7));
        SP.rect(ctx, x + 2, 94, 12, 1, SP.rgba(th.wallTop, 0.25));
      }
      SP.rect(ctx, 10, 113, W - 20, 2, th.wallShade);
      SP.rect(ctx, 10, 115, W - 20, 6, th.baseboard);
      SP.rect(ctx, 10, 121, W - 20, H - 132, th.floor);
      let row = 0;
      const plankH = model.key === 'moderna' ? 22 : 17;
      for (let y = 121 + plankH; y < H - 14; y += plankH) {
        SP.rect(ctx, 12, y, W - 24, 1, SP.rgba(th.floorLine, 0.5));
        const offset = row % 2 ? 26 : 0;
        for (let x = 36 + offset; x < W - 20; x += 72) SP.rect(ctx, x + ((row * 13) % 17), y - (plankH - 1), 1, plankH - 2, SP.rgba(th.floorLine, 0.3));
        row += 1;
      }
      SP.rect(ctx, 10, 121, 2, H - 132, th.frameWood);
      SP.rect(ctx, W - 12, 121, 2, H - 132, th.frameWood);
      SP.rect(ctx, 12, H - 11, W - 24, 2, th.frameWood);
    }

    _drawWall(ctx, th, t, office, model) {
      const w = model.wall;
      SP.drawWindow(ctx, w.winL.x, w.winL.y, w.winL.w, w.winL.h, th, t, 0);
      SP.drawWindow(ctx, w.winR.x, w.winR.y, w.winR.w, w.winR.h, th, t, 1);
      SP.drawBoard(ctx, w.mission.x, w.mission.y, w.mission.w, w.mission.h, th, { bg: th.board });
      SP.drawBoard(ctx, w.order.x, w.order.y, w.order.w, w.order.h, th, { bg: th.board });
      SP.drawBookshelf(ctx, w.shelf.x, w.shelf.y, w.shelf.w, w.shelf.h, th, { rows: 2, lamp: false, seed: 11 });
      SP.drawWallClock(ctx, w.clock.x, w.clock.y, th, new Date());
      this._drawOrderBoard(ctx, th, office, w.order);
      this._drawMissionBoard(ctx, th, office, w.mission);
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
      PF.draw(ctx, 'RESUMEN', r.x + 10, r.y + 6, { color: '#ffe9b0', scale: 2 });
      const agents = (office.agents || []).length + (office.hiddenAgents || 0);
      const skills = (office.skills || []).length;
      const rows = [
        { color: '#67d17a', text: 'ACTIVOS ' + (office.activeCount || 0) + '/' + agents },
        { color: '#f2c14e', text: 'AGENTES ' + agents },
        { color: '#63b3ed', text: 'SKILLS ' + skills }
      ];
      for (let i = 0; i < rows.length; i++) {
        const ry = r.y + 26 + i * 14;
        SP.rect(ctx, r.x + 9, ry + 3, 9, 9, '#2a201a'); SP.rect(ctx, r.x + 10, ry + 4, 7, 7, rows[i].color);
        PF.draw(ctx, rows[i].text, r.x + 22, ry, { color: th.boardInk, scale: 2 });
      }
    }

    _drawSkillOverlay(ctx, th, t, office, layout) {
      const lib = layout.zoneData.lib; if (!lib) return;
      SP.drawBadge(ctx, 'BIBLIOTECA', lib.signX, lib.signY, {
        align: 'center', bg: '#2b3550', border: '#f2c14e', color: '#ffe9b0', scale: 2, maxChars: 10, padX: 4, padY: 2, shadow: false
      });
      const maxRows = Math.max(1, Math.floor((lib.shelf.h - 12) / 24));
      const skills = (office.skills || []).slice(0, maxRows);
      const active = this._activeSkill(office);
      if (!skills.length) {
        SP.drawBadge(ctx, 'VACIO', lib.signX, lib.shelf.y + 12, { align: 'center', bg: '#2b3550', border: '#2a201a', color: '#8b9ab0', scale: 2, maxChars: 6, padX: 4, padY: 2 });
        return;
      }
      for (let i = 0; i < skills.length; i++) {
        const sk = skills[i]; const isActive = active === sk.name;
        const col = SP.BOOK_COLORS[(i + 2) % SP.BOOK_COLORS.length];
        SP.drawBadge(ctx, shortSkillName(sk.name, 11), lib.signX, lib.shelf.y + 8 + i * 24, {
          align: 'center', bg: isActive ? '#fff3c4' : SP.shade(col, -0.25), border: isActive ? '#ffe06a' : '#2a201a',
          color: isActive ? '#2b1c14' : '#fff7e6', accent: col, scale: 2, maxChars: 11, padX: 3, padY: 1
        });
      }
    }

    _activeSkill(office) {
      for (const a of office.agents || []) {
        if (a.action && a.action.status === 'running' && a.action.kind === 'skill') return a.action.skill || a.action.target || '';
      }
      return '';
    }

    _drawPods(ctx, th, t, office, layout, model) {
      const orderCall = this._isOrderCall();
      for (const pod of layout.pods) {
        const accent = bossAccent(pod.boss);
        const bossFirst = pod.boss.firstName || pod.boss.name || 'Jefe';
        const bossCargo = pod.boss.cargo || 'Jefe';
        SP.drawPodRug(ctx, pod.x0 + 2, pod.y0, pod.x1 - 2, pod.rugBottom || pod.y1, accent, th);
        const bp = pod.bossPos;
        const bossActor = this.actors.get('boss:' + pod.boss.id);
        const bossAtDesk = bossActor && bossActor.mode === 'desk';
        const bossHalf = (pod.x1 - pod.x0) >= 190 ? 68 : 62;
        SP.drawChairBack(ctx, bp.x, bp.y - 6, accent, true);
        if (bossAtDesk && pod.boss.appearance) {
          const phoneTask = bossActor.task && bossActor.task.type === 'phone' && bossActor.task.phase === 'talk';
          SP.drawCharacter(ctx, bp.x, bp.y - 6, pod.boss.appearance, { t, seed: pod.index * 0.3 + 0.2, pose: phoneTask ? 'phone' : '', talking: Boolean(phoneTask) });
          if (!phoneTask && pod.boss.activeAgents > 0 && !this.reducedMotion) SP.drawSparkle(ctx, bp.x + 16, bp.y - 48, t, pod.index, ['#ffe06a', '#fff3c4']);
        }
        SP.drawBossDesk(ctx, bp.x, bp.y, th, accent, { model: pod.boss.name, t, seed: pod.index + 2, half: bossHalf });
        const phoneTask = bossAtDesk && bossActor && bossActor.task && bossActor.task.type === 'phone' && bossActor.task.phase === 'talk';
        if (phoneTask) {
          SP.drawPhone(ctx, bp.x + 34, bp.y - 8, t, { ringing: true });
          SP.drawRingWaves(ctx, bp.x + 34, bp.y - 15, t);
          if (this.labels) SP.drawBubble(ctx, [bossActor.task.label], bp.x, bp.y - 52, { border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, accent });
        } else if (bossAtDesk && orderCall) {
          SP.drawPhone(ctx, bp.x + 34, bp.y - 8, t, { ringing: true });
          SP.drawRingWaves(ctx, bp.x + 34, bp.y - 15, t);
        }
        if (this.labels && bossAtDesk) SP.drawNameTag(ctx, bp.x, bp.y + 20, PF.truncate(String(bossFirst).toUpperCase(), 8), { accent, bg: '#fff3d6', maxChars: 8 });
        if (bossAtDesk && pod.boss.totalAgents > 0) {
          const bw = 60; const bx = bp.x - bw / 2; const by = bp.y + (this.labels ? 40 : 20);
          SP.rect(ctx, bx - 1, by - 1, bw + 2, 6, '#2a201a'); SP.rect(ctx, bx, by, bw, 4, '#4b3a30');
          SP.rect(ctx, bx, by, Math.round(bw * (pod.boss.activeAgents / pod.boss.totalAgents)), 4, pod.boss.activeAgents > 0 ? '#67d17a' : accent);
        }
        this.hitboxes.push({ type: 'boss', id: pod.boss.id, x: bp.x - 64, y: bp.y - 62, w: 128, h: 104, label: bossFirst + ' - ' + bossCargo, detail: `${pod.boss.model} · ${pod.boss.activeAgents}/${pod.boss.totalAgents} agentes activos` });

        for (const pos of pod.agents) {
          const a = pos.agent; const actor = this.actors.get('agent:' + a.id);
          const selected = this.selectedId === a.id;
          const atDesk = !actor || actor.mode === 'desk';
          const first = a.firstName || a.name;
          const cargo = a.cargo || a.name;
          const shortName = PF.truncate(String(first).toUpperCase(), layout.nameChars);
          SP.drawChairBack(ctx, pos.x, pos.y - 6, accent, false);
          if (atDesk && a.appearance) {
            const kind = a.action && a.action.status === 'running' ? a.action.kind : null;
            SP.drawCharacter(ctx, pos.x, pos.y - 6, a.appearance, {
              t, seed: (pos.index + 1) * 0.37 + pod.index * 0.11, selected,
              talking: kind === 'speak', handUp: kind === 'write' && actor && actor.task && actor.task.type === 'archive' ? 'right' : null
            });
          }
          SP.drawDesk(ctx, pos.x, pos.y, th, { type: 'agent', accent, seed: (a.appearance && a.appearance.seed) || pos.index, t });
          if (this.labels && atDesk) {
            SP.drawNameTag(ctx, pos.x, pos.y + 13, shortName, { accent, maxChars: layout.nameChars, bg: selected ? '#ffe9a8' : '#f8ead0' });
          }
          if (atDesk && a.action && a.action.status === 'running') {
            const action = a.action;
            if (['write', 'read', 'plan', 'review', 'shell', 'research', 'browse', 'delegate', 'skill', 'compact'].includes(action.kind)) {
              SP.drawSeatedProp(ctx, action, pos.x, pos.y, th, { t, active: true, progress: this._actionProgress(action), pencilColor: (a.appearance && a.appearance.accent) || '#e3b23c' });
            }
            if (action.kind === 'think') {
              const dots = '.'.repeat(1 + (Math.floor(t / 420) % 3));
              SP.drawBubble(ctx, [dots], pos.x, pos.y - 52, { border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, minWidth: 60 });
            } else if (action.kind === 'speak' && this.labels) {
              SP.drawBubble(ctx, [PF.truncate(action.line || 'RESPONDE', 12)], pos.x, pos.y - 52, { border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, accent });
            } else if (action.kind === 'error') {
              SP.drawBadge(ctx, 'ERROR', pos.x, pos.y - 50, { align: 'center', bg: '#e0645a', border: '#3a1b18', color: '#fff7e6', scale: 2, maxChars: 5 });
            }
          }
          this.hitboxes.push({ type: 'agent', id: a.id, x: pos.x - 36, y: pos.y - 58, w: 72, h: 90, label: first + ' - ' + cargo, detail: a.action && a.action.status === 'running' ? a.action.line : 'Descansando' });
        }
        if (pod.hidden > 0) SP.drawBadge(ctx, '+' + pod.hidden + ' AGENTES', pod.cx, (pod.rugBottom || pod.y1) - 22, { align: 'center', bg: th.rugDark, border: '#2a201a', color: '#ffe9b0', accent, scale: 2, maxChars: 11, padX: 4, padY: 2 });
      }
      // operator robot in its zone corner
      const op = layout.zoneData.operator;
      if (op) {
        const opName = (office.staffNames && office.staffNames.operator) || 'Robot';
        SP.drawTerminalCart(ctx, op.cartX, op.cartY, th, t);
        SP.drawCharacter(ctx, op.x, op.y, (office.staff && office.staff.operator) || { role: 'operator', accent: '#3fa7d6' }, { t, seed: 0.9 });
        if (this.labels) SP.drawNameTag(ctx, op.x, op.y + 2, PF.truncate(String(opName).toUpperCase(), 7), { accent: '#5fe3ff', bg: '#dff5ff', maxChars: 7 });
        this.hitboxes.push({ type: 'operator', id: 'operator', x: op.x - 22, y: op.y - 56, w: 74, h: 70, label: opName + ' - Operador', detail: 'Ejecuta comandos en terminal' });
      }
      if (layout.hiddenAgents > 0) SP.drawBadge(ctx, '+' + layout.hiddenAgents + ' EN OTRA SALA', 600, H - 16, { align: 'center', bg: '#2b211c', border: '#f2c14e', color: '#ffe9b0', scale: 2, maxChars: 17, padX: 5, padY: 2 });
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

    _drawOverlayLayer(ctx, th, t, office, layout, nowSec) {
      const entries = [];
      for (const actor of this.actors.values()) if (actor.mode !== 'desk') entries.push({ y: actor.pos.y, kind: 'actor', actor });
      const lib = this._librarianView(layout);
      if (lib) entries.push({ y: lib.y + 2, kind: 'librarian', lib });
      for (const it of this.interns) entries.push({ y: it.pos.y, kind: 'intern', intern: it });
      entries.sort((a, b) => a.y - b.y);
      const pairLines = this._pairDialogues(nowSec);
      this._pairMap = pairLines;
      for (const e of entries) {
        if (e.kind === 'actor') this._drawWanderActor(ctx, th, t, e.actor, nowSec, layout, lib, pairLines.get(e.actor.key) || null);
        else if (e.kind === 'librarian') this._drawLibrarian(ctx, th, t, office, lib);
        else this._drawIntern(ctx, th, t, e.intern);
      }
      // archive drawer highlight while someone files a document
      for (const actor of this.actors.values()) {
        if (actor.task && actor.task.type === 'archive' && actor.task.phase === 'file') {
          const a = layout.zoneData.archive;
          SP.rect(ctx, a.x - 20, a.y - 34, 40, 6, SP.rgba('#ffe06a', 0.55));
          SP.drawSparkle(ctx, a.x + 14, a.y - 26 + Math.round(Math.sin(t / 180) * 2), t, 1, ['#ffe06a', '#fff7c2']);
        }
      }
    }

    _drawLibrarian(ctx, th, t, office, lib) {
      const app = office.staff && office.staff.librarian; if (!app) return;
      const libName = (office.staffNames && office.staffNames.librarian) || 'Biblio';
      if (lib.reader) {
        const reader = lib.reader; const task = reader.task;
        SP.drawCharacter(ctx, lib.x, lib.y, app, { t, seed: 0.6, pose: 'hold', talking: lib.handoff, facing: lib.facing || -1 });
        if (lib.handoff) {
          const mx = (reader.pos.x + lib.x) / 2;
          SP.drawSkillBook(ctx, mx, reader.pos.y - 24, t, ['#3f7cac', '#c2911f', '#4f9d69'][(task.slot ? task.slot.slot : 0) % 3]);
          SP.drawSparkle(ctx, reader.pos.x + 16, reader.pos.y - 44 + Math.round(Math.sin(t / 180) * 2), t, 1, ['#ffe06a', '#fff3c4']);
        } else SP.drawOpenBook(ctx, lib.x - 12, lib.y - 22, t, '#c2911f');
      } else {
        const bob = Math.sin(t / 800 + 0.6) > 0.86 ? -1 : 0;
        SP.drawCharacter(ctx, lib.x, lib.y + bob, app, { t, seed: 0.6 });
        if (this.labels) SP.drawNameTagClamped(ctx, lib.x, lib.y + 2, PF.truncate(String(libName).toUpperCase(), 8), { accent: '#f2c14e', bg: '#fff3d6', maxChars: 8 });
      }
      this.hitboxes.push({ type: 'librarian', id: 'librarian', x: lib.x - 20, y: lib.y - 54, w: 40, h: 66, label: libName + ' - Bibliotecaria', detail: 'Guarda las skills que usa el equipo' });
    }

    _drawWanderActor(ctx, th, t, actor, nowSec, layout, lib, pairLine) {
      const def = actor.def || {};
      const x = actor.pos.x; const y = actor.pos.y;
      const selected = actor.type === 'agent' && this.selectedId === actor.id;
      const opts = { t, seed: actor.seed, selected, facing: actor.facing || 0, walking: false, sitting: false, talking: false, pose: '' };
      let drawX = x; let bubbleText = null; let bubbleAccent = null;
      let showPhone = false; let showMug = false; let showCan = false; let showBook = false; let showZzz = false; let showPaper = false; let showGame = false;
      const task = actor.task;
      const baseY = y + 2 + ((actor.spot && actor.spot.tagDy) || 0);

      if (actor.task && actor.task.type === 'archive') {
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
        else if (act === 'chat') { opts.talking = true; bubbleText = pairLine || CHAT_LINES[Math.floor(this._rand(actor.key, Math.floor(nowSec / 2.2) + 2) * CHAT_LINES.length) % CHAT_LINES.length]; }
        else if (act === 'coffee' || act === 'drink') { opts.pose = 'hold'; showMug = true; }
        else if (act === 'eat') { opts.pose = 'hold'; showMug = true; bubbleText = 'ÑAM'; }
        else if (act === 'water' || act === 'wash') { opts.pose = 'hold'; showCan = act === 'water'; bubbleText = act === 'wash' ? 'AGUA' : null; }
        else if (act === 'stretch') { const el = nowSec - actor.activityStart; opts.pose = el < 1.3 ? 'stretch' : ''; if (el < 1.3) opts.talking = true; if (el < 1.6) bubbleText = 'AAAH'; }
        else if (act === 'phone') { opts.pose = 'phone'; showPhone = true; drawX = x + Math.sin(t / 480 + actor.seed) * 5; }
        else if (act === 'game') { opts.pose = Math.floor(t / 280 + actor.seed) % 2 === 0 ? 'wave' : 'point'; opts.talking = true; showGame = true; bubbleText = Math.floor(t / 1400 + actor.seed) % 3 === 0 ? 'GOL!' : 'GG'; }
        else if (act === 'meet') { opts.talking = true; opts.pose = 'point'; bubbleText = pairLine || CHAT_LINES[Math.floor(this._rand(actor.key, Math.floor(nowSec / 2.5) + 5) * CHAT_LINES.length) % CHAT_LINES.length]; bubbleAccent = '#4a6fc2'; }
        else if (act === 'gaze') { opts.pose = 'gaze'; bubbleText = '.'.repeat(1 + (Math.floor(t / 500) % 3)); }
        if (!bubbleText && pairLine && !showZzz) { opts.talking = true; bubbleText = pairLine; }
      }
      if (actor.ackUntil && nowSec < actor.ackUntil) bubbleText = 'OK!';

      SP.drawCharacter(ctx, Math.round(drawX), Math.round(y), actor.appearance, opts);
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
          SP.drawBubble(ctx, [PF.truncate(bubbleText, 14)], Math.round(drawX), y - (bossTalk ? 46 : (actor.ackUntil && nowSec < actor.ackUntil ? 46 : 44)) - lift, {
            border: th.bubbleBorder, bg: th.bubbleBg, ink: th.bubbleInk, scale: 2, accent: bubbleAccent || (actor.type === 'boss' ? bossAccent(def.boss) : null)
          });
        }
        const tagY = bossTalk ? y - 86 : baseY;
        SP.drawNameTagClamped(ctx, Math.round(drawX), tagY, actor.shortName, {
          accent: actor.type === 'boss' ? bossAccent(def.boss) : (actor.appearance && (actor.appearance.accent || actor.appearance.shirt)),
          bg: selected ? '#ffe9a8' : '#fff3d6', maxChars: Math.max(actor.maxChars || 8, 6), minX: 14, maxX: W - 14
        });
      }
      if (actor.type === 'agent' || actor.type === 'boss') {
        const fullLabel = (actor.firstName || actor.name) + ' - ' + (actor.cargo || (actor.type === 'boss' ? 'Jefe' : actor.name));
        this.hitboxes.push({
          type: actor.type === 'boss' ? 'boss' : 'agent', id: actor.id, x: Math.round(drawX) - 18, y: y - 58, w: 36, h: 72,
          label: fullLabel, detail: task && task.type === 'library' ? 'yendo a la biblioteca por una skill'
            : task && task.type === 'archive' ? 'guardando documento en el archivo'
            : (def.action ? def.action.line : (task && task.label) || 'Descansando')
        });
      }
    }

    _drawIntern(ctx, th, t, it) {
      const walking = it.phase === 'to' || it.phase === 'back' || it.phase === 'leave';
      const handoff = it.phase === 'handoff';
      SP.drawCharacter(ctx, Math.round(it.pos.x), Math.round(it.pos.y), it.appearance, { t, seed: it.seed, walking, facing: it.facing || 1, pose: walking ? 'carry' : 'point', talking: handoff });
      if (it.phase !== 'leave') {
        const mx = it.pos.x + (it.facing || 1) * (handoff ? 16 : 11);
        const my = it.pos.y - 24 + (walking ? Math.round(Math.sin(t / 130 + it.seed) * 1) : 0);
        SP.drawMemo(ctx, mx, my, it.kind, t, { wave: handoff });
        if (handoff) {
          SP.drawSparkle(ctx, mx + 8, my - 12 + Math.round(Math.sin(t / 170) * 2), t, 1, ['#ffe06a', '#fff3c4']);
          SP.drawSparkle(ctx, mx - 8, my + 4 + Math.round(Math.cos(t / 190) * 2), t, 2, ['#ffe06a', '#9be7ff']);
        }
      }
      if (this.labels && it.phase !== 'leave') {
        SP.drawNameTagClamped(ctx, Math.round(it.pos.x), Math.round(it.pos.y) + 2, PF.truncate(String(it.name || 'PASANTE').toUpperCase(), 8), { accent: it.color, bg: '#e9f2ff', maxChars: 8, minX: 14, maxX: W - 14 });
        if (it.phase === 'to') {
          SP.drawBadge(ctx, it.label, it.pos.x, it.pos.y - 66 - (it.labelLayer || 0) * 18, {
            align: 'center', bg: '#1b2330', border: it.color, color: '#fff7e6', accent: it.color, scale: 2, maxChars: 16, padX: 4, padY: 2
          });
        }
      }
      this.hitboxes.push({ type: 'intern', id: it.key, x: it.pos.x - 16, y: it.pos.y - 92, w: 32, h: 94, label: (it.name || 'Pasante') + ' - Pasante', detail: it.label });
    }

    _drawTint(ctx, th, office) {
      if (th.overlay) SP.rect(ctx, 0, 0, W, H, th.overlay);
      ctx.save();
      const g = ctx.createLinearGradient(0, H - 70, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = g; ctx.fillRect(0, H - 70, W, 70);
      ctx.restore();
      if (this.paused) {
        SP.drawBadge(ctx, 'PAUSA ACTIVA', 600, 12, { align: 'center', bg: 'rgba(60,40,16,0.95)', border: '#ffe06a', color: '#ffe9b0', scale: 2, maxChars: 12, padX: 5, padY: 2, shadow: false });
      } else if (office && office.active === false && !(office.agents || []).some((a) => a.action)) {
        SP.drawBadge(ctx, 'SIN TAREAS ACTIVAS', 600, H - 30, { align: 'center', bg: 'rgba(27,20,16,0.85)', border: '#88653a', color: '#e6d6b8', scale: 2, maxChars: 18, padX: 5, padY: 2, shadow: false });
      }
    }
  }

  SP.staffFallbackAppearance = SP.staffFallbackAppearance || function (role) {
    return { role: role || 'intern', skin: '#eab88f', hairColor: '#3b2416', hairStyle: 'short', hat: 'cap', capColor: '#2f6f9f', shirt: '#3f7cac', pants: '#2f3542', shoes: '#1d1d22', accent: '#3f7cac', glasses: false, glassesStyle: 'square', suit: false, tie: null, badge: true, eyeColor: '#2b1d14', seed: 7 };
  };

  global.OfficeRenderer = OfficeRenderer;
  global.OfficeLayout = { computeLayout, routeWaypoints, W, H };
})(typeof window !== 'undefined' ? window : globalThis);

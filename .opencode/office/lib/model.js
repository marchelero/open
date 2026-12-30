'use strict';

const {
  describeTool, actionLine, kindInfo, modelKey, modelIdOf, providerOf,
  modelFamily, prettyModelId, modelColorSeed
} = require('./actions');
const { cleanText, baseName, isSafeId, redactSecrets } = require('./sanitize');
const { appearanceFor, hashString } = require('./appearance');

const PERSON_NAMES = ['Joe', 'Ana', 'Mia', 'Leo', 'Sam', 'Zoe', 'Max', 'Eva', 'Tom', 'Lia', 'Ben', 'Noa', 'Ivy', 'Kai', 'Luz', 'Ari', 'Dani', 'Rex', 'Uma', 'Ian', 'Sol', 'Teo', 'Vera', 'Nico', 'Alba', 'Hugo', 'Emma', 'Lola', 'Paco', 'Sara', 'Bruno', 'Nora', 'Omar', 'Julia', 'Iker', 'Clara', 'Dylan', 'Val', 'Rita', 'Gael', 'Maya', 'Aitor', 'Celia', 'Rafa', 'Ines'];
const CARGO_MAP = {
  build: 'Builder', explore: 'Explorer', general: 'General', planner: 'Planner', architect: 'Architect',
  researcher: 'Researcher', 'code-reviewer': 'Code Reviewer', 'frontend-reviewer': 'Frontend Reviewer',
  'security-reviewer': 'Security Reviewer', 'backend-reviewer': 'Backend Reviewer', 'docs-writer': 'Docs Writer',
  'tdd-guide': 'TDD Guide', 'code-explorer': 'Code Explorer', 'a11y-architect': 'A11y Architect',
  'test-writer': 'Test Writer', 'api-designer': 'API Designer', 'docs-lookup': 'Docs Lookup',
  'manual-writer': 'Manual Writer', 'refactor-cleaner': 'Refactor Cleaner'
};
function pickPersonName(key, used) {
  let idx = hashString(String(key)) % PERSON_NAMES.length;
  for (let i = 0; i < PERSON_NAMES.length; i++) {
    const candidate = PERSON_NAMES[(idx + i) % PERSON_NAMES.length];
    if (!used || !used.has(candidate)) { if (used) used.add(candidate); return candidate; }
  }
  return PERSON_NAMES[idx];
}
function cargoFor(agent) {
  const key = String(agent || '').toLowerCase();
  return CARGO_MAP[key] || String(agent || 'Agente').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function internNameFor(key) { return PERSON_NAMES[hashString('intern:' + String(key)) % PERSON_NAMES.length]; }
// v14: normalized, unambiguous female names; unisex/male-leaning names (Kai/Sam/Dani/Ari) render male.
const FEMALE_NAMES = new Set([
  'ana', 'mia', 'zoe', 'eva', 'lia', 'noa', 'ivy', 'luz', 'uma', 'sol', 'vera', 'alba', 'emma', 'lola',
  'sara', 'nora', 'julia', 'clara', 'val', 'rita', 'maya', 'celia', 'ines', 'maria', 'carmen', 'laura',
  'elena', 'sofia', 'lucia', 'marta', 'paula', 'rosa', 'isabel', 'andrea', 'beatriz', 'cristina',
  'patricia', 'raquel', 'silvia', 'teresa', 'irene', 'natalia', 'claudia', 'alicia', 'amparo', 'pilar',
  'lorena', 'susana', 'yolanda', 'mercedes', 'dolores', 'concepcion', 'angeles', 'rocio', 'miriam',
  'esther', 'olga', 'violeta', 'adriana', 'daniela', 'gabriela', 'lidia', 'manuela', 'josefa'
]);
function normalizePersonName(name) {
  return String(name === null || name === undefined ? '' : name).trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function isFemaleName(name) { return FEMALE_NAMES.has(normalizePersonName(name)); }

// v15: demo showcase includes guaranteed rare special characters (live uses deterministic 5.5% roll).
const DEMO_SPECIALS = {
  'demo-explore-1': 'luchador',
  'demo-arch-1': 'mago',
  'demo-api-security': 'astronauta',
  'demo-idle-docs': 'detective'
};

const ACTIVE_TTL_MS = 4000;
const TRANSIENT_TTL_MS = 4500;
const MAX_ACTIONS_PER_SESSION = 40;
const MAX_FEED = 240;

function asNumber(value, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function normalizeTokens(tokens) {
  const t = tokens && typeof tokens === 'object' ? tokens : {};
  const cache = t.cache && typeof t.cache === 'object' ? t.cache : {};
  return {
    input: asNumber(t.input),
    output: asNumber(t.output),
    reasoning: asNumber(t.reasoning),
    cacheRead: asNumber(cache.read !== undefined ? cache.read : t.cacheRead),
    cacheWrite: asNumber(cache.write !== undefined ? cache.write : t.cacheWrite)
  };
}

function normalizeModel(model) {
  if (!model) return { id: 'desconocido', providerID: '', variant: '' };
  if (typeof model === 'string') return { id: cleanText(model, 100) || 'desconocido', providerID: '', variant: '' };
  return {
    id: cleanText(model.id || model.modelID || '', 100) || 'desconocido',
    providerID: cleanText(model.providerID || model.provider || '', 60),
    variant: cleanText(model.variant || '', 40)
  };
}

function isTextPart(part) {
  return part && (part.type === 'text' || part.type === 'output_text') && typeof part.text === 'string';
}

function extractUserText(message) {
  if (!message || typeof message !== 'object') return '';
  if (message.type === 'user' || !message.type) {
    const display = message.metadata && typeof message.metadata.displayText === 'string' ? message.metadata.displayText : '';
    if (display.trim()) return display;
    if (typeof message.text === 'string' && message.text.trim()) return message.text;
  } else if (typeof message.text === 'string' && message.type !== 'assistant') {
    return message.text;
  }
  const content = message.content || message.parts;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.filter((part) => isTextPart(part) && !part.attachment && !part.file && !part.filename)
      .map((part) => part.text).join(' ').trim();
  }
  return '';
}

function inferToolFromInput(input) {
  const obj = input && typeof input === 'object' ? input : {};
  if (typeof obj.command === 'string') return 'shell';
  if (typeof obj.url === 'string') return 'webfetch';
  if (typeof obj.query === 'string') return 'websearch';
  if (typeof obj.filePath === 'string') {
    if ('oldString' in obj || 'newString' in obj || 'content' in obj) return 'edit';
    return 'read';
  }
  if (obj.id && Object.keys(obj).length === 1) return 'skill';
  if (obj.agent || obj.subagent_type || obj.subagent) return 'subagent';
  if (Array.isArray(obj.todos)) return 'todo';
  return 'tool';
}

function cleanAction(action) {
  return {
    key: action.key,
    id: action.id || action.key,
    kind: action.kind,
    tool: action.tool || '',
    label: action.label || kindInfo(action.kind).label,
    target: action.target || '',
    line: action.line || actionLine(action.kind, action.target || ''),
    status: action.status,
    partner: action.partner || kindInfo(action.kind).partner,
    prop: action.prop || kindInfo(action.kind).prop,
    skill: action.skill || (action.kind === 'skill' ? action.target : ''),
    startedAt: action.startedAt,
    endedAt: action.endedAt || null,
    synthetic: Boolean(action.synthetic)
  };
}

class OfficeModel {
  constructor(options = {}) {
    this.now = typeof options.now === 'function' ? options.now : () => Date.now();
    this.preferredDirectory = options.preferredDirectory || null;
    this.maxOffices = options.maxOffices || 8;
    this.maxAgents = options.maxAgents || 18;
    this.feedLimit = options.feedLimit || 14;
    this.sessionTtlMs = options.sessionTtlMs || 24 * 60 * 60 * 1000;
    this.maxSessions = options.maxSessions || 300;
    this.generation = 0;
    this.reset({ source: options.source || 'live' });
  }

  bumpGeneration() {
    this.generation = (this.generation || 0) + 1;
    this.lastUpdated = this.now();
  }

  reset({ source = 'live' } = {}) {
    this.source = source;
    this.connected = false;
    this.connectionError = null;
    this.sessions = new Map();
    this.feed = new Map();
    this.pendingTools = new Map();
    this.lastUpdated = this.now();
  }

  // ---------------------------------------------------------------- sessions

  _ensureSession(id, hints = {}) {
    if (!id || typeof id !== 'string' || !isSafeId(id, 80)) return null;
    let s = this.sessions.get(id);
    const at = asNumber(hints.at, this.now());
    const cleanDirectory = cleanText(hints.directory || 'Sin proyecto', 240) || 'Sin proyecto';
    const parentID = hints.parentID && isSafeId(String(hints.parentID), 80) ? String(hints.parentID) : null;
    if (!s) {
      s = {
        id,
        parentID,
        directory: cleanDirectory,
        projectID: cleanText(hints.projectID || '', 80),
        title: '',
        agent: cleanText(hints.agent || 'agente', 40) || 'agente',
        model: normalizeModel(hints.model),
        status: 'unknown',
        outcome: null,
        archived: false,
        userPrompt: { text: '', at: 0 },
        lastReply: '',
        tokens: normalizeTokens(null),
        cost: 0,
        createdAt: at,
        updatedAt: at,
        remoteUpdatedAt: 0,
        actions: new Map(),
        currentKey: null,
        skills: new Map(),
        skillKeys: new Set()
      };
      this.sessions.set(id, s);
    } else {
      if (parentID && !s.parentID) s.parentID = parentID;
      if (cleanDirectory !== 'Sin proyecto' && s.directory === 'Sin proyecto') s.directory = cleanDirectory;
      if (hints.projectID && !s.projectID) s.projectID = cleanText(hints.projectID, 80);
      if (hints.agent && s.agent === 'agente') s.agent = cleanText(hints.agent, 40) || 'agente';
      if (hints.model && s.model.id === 'desconocido') s.model = normalizeModel(hints.model);
    }
    return s;
  }

  _touch(s, at) {
    const t = asNumber(at, this.now());
    if (t > s.updatedAt) s.updatedAt = t;
    if (t > this.lastUpdated) this.lastUpdated = t;
  }

  upsertSession(raw) {
    if (!raw || typeof raw !== 'object' || !raw.id) return null;
    const id = String(raw.id);
    if (!isSafeId(id, 80)) return null;
    const location = raw.location && typeof raw.location === 'object' ? raw.location : {};
    const hints = {
      parentID: raw.parentID || raw.parentId || null,
      directory: location.directory || raw.directory || '',
      projectID: raw.projectID || '',
      agent: raw.agent,
      model: raw.model,
      at: asNumber(raw.time && raw.time.created, this.now())
    };
    const s = this._ensureSession(id, hints);
    if (!s) return null;
    if (raw.parentID || raw.parentId) {
      const parentID = String(raw.parentID || raw.parentId);
      if (isSafeId(parentID, 80)) s.parentID = parentID;
    }
    if (raw.title) s.title = cleanText(raw.title, 120);
    if (raw.agent) s.agent = cleanText(raw.agent, 40) || s.agent;
    if (raw.model) s.model = normalizeModel(raw.model);
    if (raw.projectID) s.projectID = cleanText(raw.projectID, 80);
    if (raw.cost !== undefined) s.cost = asNumber(raw.cost, s.cost);
    if (raw.tokens) s.tokens = normalizeTokens(raw.tokens);
    if (raw.outcome) s.outcome = cleanText(raw.outcome, 30);
    const times = raw.time && typeof raw.time === 'object' ? raw.time : {};
    if (times.created) s.createdAt = asNumber(times.created, s.createdAt);
    if (times.updated) {
      s.remoteUpdatedAt = asNumber(times.updated, s.remoteUpdatedAt);
      s.updatedAt = Math.max(s.updatedAt, s.remoteUpdatedAt);
    }
    if (s.status === 'unknown') s.status = 'idle';
    return s;
  }

  removeSession(id) {
    this.sessions.delete(id);
    for (const [key, item] of this.feed) if (item.sessionID === id) this.feed.delete(key);
    for (const key of this.pendingTools.keys()) {
      if (key.startsWith(id + ':')) this.pendingTools.delete(key);
    }
  }

  setActive(activeMap) {
    const active = activeMap && typeof activeMap === 'object' ? activeMap : {};
    const now = this.now();
    for (const [id, info] of Object.entries(active)) {
      const state = info && typeof info === 'object' ? info.type || info.status : info;
      const s = this.sessions.get(id) || this._ensureSession(id, { at: now });
      if (!s) continue;
      if (state === 'running' || state === 'busy') {
        s.status = 'running';
        this._touch(s, now);
      } else if (state === 'idle') {
        this._setIdle(s, now, 'done');
      }
    }
    for (const s of this.sessions.values()) {
      if (!(s.id in active) && s.status === 'running') {
        // Polling is the safety net: if the session vanished from /active,
        // close whatever was left running. SSE usually gets there first.
        this._setIdle(s, now, 'done');
      }
    }
  }

  setConnection({ connected, error = null, source } = {}) {
    if (source) this.source = source;
    this.connected = Boolean(connected);
    this.connectionError = error ? cleanText(error, 160) : null;
  }

  // ----------------------------------------------------------------- actions

  _pushAction(s, action) {
    s.actions.set(action.key, action);
    if (s.actions.size > MAX_ACTIONS_PER_SESSION) {
      const removable = [...s.actions.values()]
        .filter((a) => a.status !== 'running' && a.key !== action.key)
        .sort((a, b) => a.startedAt - b.startedAt);
      while (s.actions.size > MAX_ACTIONS_PER_SESSION && removable.length) {
        s.actions.delete(removable.shift().key);
      }
    }
    return action;
  }

  _feedUpsert(s, action, bossNameLookup) {
    if (!action || action.kind === 'think' || action.kind === 'speak') return;
    const item = {
      key: action.key,
      officeID: s.directory,
      sessionID: s.id,
      agent: s.agent,
      bossID: modelKey(s.model),
      bossName: bossNameLookup ? bossNameLookup(s.model) : prettyModelId(modelIdOf(s.model)),
      model: modelIdOf(s.model),
      kind: action.kind,
      label: action.label,
      target: action.target,
      line: action.line,
      status: action.status,
      at: action.startedAt,
      endedAt: action.endedAt || null
    };
    this.feed.set(action.key, item);
    if (this.feed.size > MAX_FEED) {
      const oldest = [...this.feed.values()].sort((a, b) => a.at - b.at).slice(0, this.feed.size - MAX_FEED);
      for (const entry of oldest) this.feed.delete(entry.key);
    }
  }

  _closeThinkAndSpeak(s, at, status = 'done') {
    for (const action of s.actions.values()) {
      if (action.status === 'running' && (action.kind === 'think' || action.kind === 'speak')) {
        action.status = status;
        action.endedAt = at;
      }
    }
  }

  _closeRunning(s, at, status = 'done') {
    for (const action of s.actions.values()) {
      if (action.status === 'running') {
        action.status = status;
        action.endedAt = at;
        this._feedUpsert(s, action);
      }
    }
    s.currentKey = null;
  }

  _setIdle(s, at, status = 'done') {
    this._closeRunning(s, at, status);
    s.currentKey = null;
    s.status = 'idle';
    this._touch(s, at);
  }

  _currentRunningTool(s) {
    let best = null;
    for (const action of s.actions.values()) {
      if (action.status === 'running' && action.key.startsWith('tool:')) {
        if (!best || action.startedAt > best.startedAt) best = action;
      }
    }
    return best;
  }

  _startTool(s, { callID, name, input }, at) {
    const pendingKey = callID ? `${s.id}:${callID}` : '';
    const pending = pendingKey ? this.pendingTools.get(pendingKey) : null;
    const toolName = name || (pending && pending.name) || inferToolFromInput(input);
    const effectiveInput = (input && Object.keys(input).length ? input : null) || (pending && pending.input) || {};
    const key = 'tool:' + (callID || `${toolName}:${at}`);
    const existing = s.actions.get(key);
    const desc = describeTool(toolName, effectiveInput);
    const hasTarget = Boolean(desc.target);
    const action = existing || {
      key,
      id: callID || key,
      kind: desc.kind,
      tool: desc.tool,
      label: desc.label,
      target: '',
      line: '',
      status: 'running',
      partner: desc.partner,
      prop: desc.prop,
      skill: desc.kind === 'skill' ? desc.target : '',
      startedAt: at,
      endedAt: null
    };
    // Never downgrade an action the API already reported as completed.
    if (action.status === 'done' || action.status === 'failed') {
      if (hasTarget && !action.target) {
        action.target = desc.target;
        action.line = actionLine(action.kind, action.target);
      }
      return action;
    }
    action.kind = desc.kind;
    action.tool = desc.tool;
    action.label = desc.label;
    action.partner = desc.partner;
    action.prop = desc.prop;
    action.status = 'running';
    action.endedAt = null;
    action.startedAt = Math.min(action.startedAt, at);
    if (hasTarget || !action.target) {
      action.target = desc.target;
      action.line = actionLine(action.kind, action.target);
    }
    if (desc.kind === 'skill' && desc.target) {
      action.skill = desc.target;
      this._addSkill(s, desc.target, { key: 'tool:' + (callID || key), at, callID });
    }
    // Starting a real tool finishes any open thought bubble.
    for (const other of s.actions.values()) {
      if (other !== action && other.status === 'running' && other.kind === 'think') {
        other.status = 'done';
        other.endedAt = at;
      }
      if (other !== action && other.status === 'running' && other.kind === 'skill' && other.transient) {
        other.status = 'done';
        other.endedAt = at;
      }
    }
    s.currentKey = key;
    s.status = 'running';
    this._pushAction(s, action);
    this._feedUpsert(s, action);
    this._touch(s, at);
    return action;
  }

  _finishTool(s, callID, status, at) {
    if (!callID) return null;
    const key = 'tool:' + callID;
    const action = s.actions.get(key);
    if (!action) return null;
    if (action.status === 'running') {
      action.status = status;
      action.endedAt = at;
    }
    this._feedUpsert(s, action);
    if (s.currentKey === key) {
      const next = this._currentRunningTool(s);
      s.currentKey = next ? next.key : null;
    }
    this._touch(s, at);
    return action;
  }

  _startTransient(s, { key, kind, label, target = '', partner = null, prop = null, at, transient = false }) {
    let action = s.actions.get(key);
    if (!action) {
      action = {
        key,
        id: key,
        kind,
        tool: kind,
        label,
        target,
        line: actionLine(kind, target),
        status: 'running',
        partner: partner || kindInfo(kind).partner,
        prop: prop || kindInfo(kind).prop,
        skill: kind === 'skill' ? target : '',
        startedAt: at,
        endedAt: null,
        transient
      };
      this._pushAction(s, action);
    } else if (action.status !== 'done' && action.status !== 'failed') {
      action.status = 'running';
      action.endedAt = null;
      action.startedAt = Math.min(action.startedAt, at);
    }
    if (transient) action.transient = true;
    if (kind !== 'speak') {
      const runningTool = this._currentRunningTool(s);
      if (!runningTool) s.currentKey = key;
    }
    this._touch(s, at);
    return action;
  }

  _finishTransient(s, key, status, at) {
    const action = s.actions.get(key);
    if (!action) return null;
    if (action.status === 'running') {
      action.status = status;
      action.endedAt = at;
    }
    if (s.currentKey === key) s.currentKey = null;
    this._touch(s, at);
    return action;
  }

  _addSkill(s, rawName, { key, at, callID = '' }) {
    const name = cleanText(rawName, 48).toLowerCase();
    if (!name) return;
    const dedupeKey = key || (callID ? 'tool:' + callID : '');
    if (dedupeKey && s.skillKeys.has(dedupeKey)) return;
    const existing = s.skills.get(name);
    const recentDuplicate = existing && Math.abs(at - existing.lastAt) < 1500;
    if (dedupeKey) {
      s.skillKeys.add(dedupeKey);
      if (s.skillKeys.size > 80) s.skillKeys = new Set([...s.skillKeys].slice(-40));
    }
    s.skills.set(name, {
      name,
      count: existing ? existing.count + (recentDuplicate ? 0 : 1) : 1,
      firstAt: existing ? existing.firstAt : at,
      lastAt: Math.max(existing ? existing.lastAt : 0, at),
      agent: s.agent,
      model: modelIdOf(s.model),
      sessionID: s.id
    });
  }

  /** Close synthetic/transient actions if an event never arrived. */
  expire(now = this.now()) {
    let changed = false;
    // Pending tool names whose call never completed must not accumulate forever.
    for (const [key, pending] of this.pendingTools) {
      if (!pending || now - (pending.startedAt || 0) > 5 * 60 * 1000) this.pendingTools.delete(key);
    }
    for (const s of this.sessions.values()) {
      for (const action of s.actions.values()) {
        if (action.status !== 'running') continue;
        const transientTtl = action.transient ? TRANSIENT_TTL_MS : (action.kind === 'think' || action.kind === 'speak') ? ACTIVE_TTL_MS * 4 : 0;
        const hardTtl = 10 * 60 * 1000;
        if ((transientTtl && now - action.startedAt > transientTtl) || (action.startedAt && now - action.startedAt > hardTtl)) {
          action.status = 'done';
          action.endedAt = now;
          if (s.currentKey === action.key) s.currentKey = null;
          this._feedUpsert(s, action);
          changed = true;
        }
      }
      if (s.status === 'running' && s.updatedAt && now - s.updatedAt > ACTIVE_TTL_MS * 15) {
        // The session went silent (missed idle event / SSE drop): close any
        // running action too, never leave an idle agent with a live action.
        this._setIdle(s, now, 'done');
        changed = true;
      }
    }
    return changed;
  }

  // ---------------------------------------------------------------- messages

  ingestMessages(sessionID, messages) {
    const s = this.sessions.get(sessionID);
    if (!s || !Array.isArray(messages)) return;
    const wasRunning = s.status === 'running';
    const sorted = messages.slice().sort((a, b) => {
      const ta = asNumber(a && a.time && a.time.created, 0);
      const tb = asNumber(b && b.time && b.time.created, 0);
      return ta - tb;
    });
    for (const message of sorted) {
      if (!message || typeof message !== 'object') continue;
      const type = message.type || (message.role === 'assistant' ? 'assistant' : 'user');
      const createdAt = asNumber(message.time && message.time.created, 0);
      if (type === 'user') {
        const text = cleanText(extractUserText(message), 200);
        if (text && createdAt >= s.userPrompt.at) {
          s.userPrompt = { text, at: createdAt || this.now() };
        }
        continue;
      }
      if (type !== 'assistant') continue;
      if (message.agent) s.agent = cleanText(message.agent, 40) || s.agent;
      if (message.model) s.model = normalizeModel(message.model);
      const parts = Array.isArray(message.content) ? message.content : [];
      for (const part of parts) {
        if (!part || typeof part !== 'object') continue;
        if (part.type === 'tool' && part.name) {
          const state = part.state && typeof part.state === 'object' ? part.state : {};
          const callID = part.id || '';
          const startedAt = asNumber(part.time && part.time.created, createdAt) || this.now();
          const endedAt = asNumber(part.time && part.time.completed, this.now());
          const action = this._startTool(s, { callID, name: part.name, input: state.input || {} }, startedAt);
          if (state.status === 'completed' || state.status === 'error' || state.status === 'failed') {
            this._finishTool(s, callID, state.status === 'completed' ? 'done' : 'failed', endedAt);
          } else if (state.status && state.status !== 'running' && state.status !== 'pending') {
            this._finishTool(s, callID, 'done', endedAt);
          } else if (!wasRunning) {
            // Historical snapshot of an idle session: never leave stale running tools.
            this._finishTool(s, callID, 'done', endedAt);
          }
        } else if (part.type === 'text' && typeof part.text === 'string') {
          const reply = cleanText(part.text, 160);
          if (reply) s.lastReply = reply;
        }
      }
    }
    if (wasRunning) {
      s.status = 'running';
      if (!s.currentKey || !s.actions.get(s.currentKey) || s.actions.get(s.currentKey).status !== 'running') {
        const tool = this._currentRunningTool(s);
        s.currentKey = tool ? tool.key : null;
      }
    } else {
      s.status = 'idle';
      s.currentKey = null;
    }
  }

  // ------------------------------------------------------------------ events

  applyEvent(evt) {
    if (!evt || typeof evt !== 'object' || typeof evt.type !== 'string') return;
    const type = evt.type;
    const data = evt.data && typeof evt.data === 'object' ? evt.data : {};
    const at = asNumber(evt.created, this.now());
    const sessionID = data.sessionID || (evt.durable && evt.durable.aggregateID) || evt.aggregateID;
    if (!sessionID || typeof sessionID !== 'string' || !isSafeId(sessionID, 80)) return;

    if (type === 'session.deleted') {
      this.removeSession(sessionID);
      return;
    }

    const location = evt.location && typeof evt.location === 'object' ? evt.location : {};
    const hints = {
      parentID: data.parentID || null,
      directory: (data.location && data.location.directory) || data.directory || location.directory || '',
      projectID: data.projectID || '',
      agent: data.agent,
      model: data.model,
      at
    };
    const s = this._ensureSession(sessionID, hints);
    if (!s) return;

    switch (type) {
      case 'session.created': {
        if (data.title) s.title = cleanText(data.title, 120);
        if (data.agent) s.agent = cleanText(data.agent, 40) || s.agent;
        if (data.model) s.model = normalizeModel(data.model);
        this._touch(s, at);
        break;
      }
      case 'session.renamed':
        if (data.title) s.title = cleanText(data.title, 120);
        this._touch(s, at);
        break;
      case 'session.archived':
        s.archived = true;
        this._touch(s, at);
        break;
      case 'session.unarchived':
        s.archived = false;
        this._touch(s, at);
        break;
      case 'session.moved':
      case 'session.forked': {
        const rawDir = data.directory || (data.location && data.location.directory);
        if (typeof rawDir === 'string' && rawDir) {
          const clean = cleanText(rawDir, 240);
          if (clean) s.directory = clean;
        }
        this._touch(s, at);
        break;
      }
      case 'session.agent.selected':
        if (data.agent) s.agent = cleanText(data.agent, 40) || s.agent;
        this._touch(s, at);
        break;
      case 'session.model.selected':
        if (data.model) s.model = normalizeModel(data.model);
        this._touch(s, at);
        break;
      case 'session.execution.started':
        s.status = 'running';
        this._touch(s, at);
        break;
      case 'session.execution.succeeded':
        s.outcome = 'succeeded';
        this._setIdle(s, at, 'done');
        break;
      case 'session.execution.failed':
        s.outcome = 'failed';
        this._setIdle(s, at, 'failed');
        break;
      case 'session.execution.interrupted':
        s.outcome = 'interrupted';
        this._setIdle(s, at, 'done');
        break;
      case 'session.idle':
        this._setIdle(s, at, 'done');
        break;
      case 'session.status': {
        const state = data.status && typeof data.status === 'object' ? data.status.type : data.status;
        if (state === 'idle') this._setIdle(s, at, 'done');
        else if (state === 'running' || state === 'busy') s.status = 'running';
        this._touch(s, at);
        break;
      }
      case 'session.step.started':
        s.status = 'running';
        if (data.agent) s.agent = cleanText(data.agent, 40) || s.agent;
        if (data.model) s.model = normalizeModel(data.model);
        this._touch(s, at);
        break;
      case 'session.step.first-token':
        this._touch(s, at);
        break;
      case 'session.step.ended': {
        if (data.finish === 'stop' || data.finish === 'length' || data.finish === 'error') {
          this._closeThinkAndSpeak(s, at, data.finish === 'error' ? 'failed' : 'done');
        }
        this._touch(s, at);
        break;
      }
      case 'session.step.failed':
        this._closeRunning(s, at, 'failed');
        s.status = 'idle';
        this._touch(s, at);
        break;
      case 'session.reasoning.started': {
        const key = `think:${data.assistantMessageID || 'm'}:${data.ordinal || 0}`;
        this._startTransient(s, { key, kind: 'think', label: kindInfo('think').label, at });
        break;
      }
      case 'session.reasoning.ended': {
        const key = `think:${data.assistantMessageID || 'm'}:${data.ordinal || 0}`;
        this._finishTransient(s, key, 'done', at);
        break;
      }
      case 'session.text.started': {
        const key = `speak:${data.assistantMessageID || 'm'}:${data.ordinal || 0}`;
        this._startTransient(s, { key, kind: 'speak', label: kindInfo('speak').label, at });
        s.status = 'running';
        break;
      }
      case 'session.text.delta':
        break;
      case 'session.text.ended': {
        const key = `speak:${data.assistantMessageID || 'm'}:${data.ordinal || 0}`;
        this._finishTransient(s, key, 'done', at);
        const reply = cleanText(data.text, 160);
        if (reply) s.lastReply = reply;
        break;
      }
      case 'session.tool.input.started': {
        const callID = data.id;
        if (callID) {
          this.pendingTools.set(`${s.id}:${callID}`, { name: data.name || 'tool', startedAt: at });
          this._startTool(s, { callID, name: data.name || 'tool' }, at);
        }
        break;
      }
      case 'session.tool.input.ended': {
        const callID = data.id;
        if (!callID) break;
        const pending = this.pendingTools.get(`${s.id}:${callID}`) || {};
        let parsed = null;
        if (typeof data.text === 'string' && data.text.length <= 20000) {
          try { parsed = JSON.parse(data.text); } catch { parsed = null; }
        }
        if (parsed && typeof parsed === 'object') pending.input = parsed;
        this.pendingTools.set(`${s.id}:${callID}`, pending);
        break;
      }
      case 'session.tool.called': {
        const callID = data.id;
        if (callID) {
          const pending = this.pendingTools.get(`${s.id}:${callID}`);
          this._startTool(s, { callID, name: pending && pending.name, input: data.input || (pending && pending.input) || {} }, at);
        }
        break;
      }
      case 'session.tool.progress':
        this._touch(s, at);
        break;
      case 'session.tool.success': {
        const callID = data.id;
        if (callID) {
          this._finishTool(s, callID, 'done', at);
          this.pendingTools.delete(`${s.id}:${callID}`);
        }
        break;
      }
      case 'session.tool.failed': {
        const callID = data.id;
        if (callID) {
          this._finishTool(s, callID, 'failed', at);
          this.pendingTools.delete(`${s.id}:${callID}`);
        }
        break;
      }
      case 'session.skill.activated': {
        const skillName = cleanText(data.id || data.name || '', 48).toLowerCase();
        if (!skillName) break;
        this._addSkill(s, skillName, { key: `skill:${evt.id || at}:${data.id || skillName}`, at });
        let hasRunningSkill = false;
        for (const action of s.actions.values()) {
          if (action.status === 'running' && action.kind === 'skill') { hasRunningSkill = true; break; }
        }
        if (!hasRunningSkill) {
          const key = `skill:${evt.id || at}`;
          this._startTransient(s, {
            key, kind: 'skill', label: kindInfo('skill').label, target: skillName, at, transient: true
          });
          s.currentKey = key;
          s.status = 'running';
        }
        this._touch(s, at);
        break;
      }
      case 'session.compaction.started': {
        const key = `compact:${data.inputID || at}`;
        this._startTransient(s, { key, kind: 'compact', label: kindInfo('compact').label, at, transient: true });
        break;
      }
      case 'session.compaction.ended': {
        const key = `compact:${data.inputID || at}`;
        if (!this._finishTransient(s, key, 'done', at)) {
          for (const a of s.actions.values()) if (a.kind === 'compact' && a.status === 'running') { a.status = 'done'; a.endedAt = at; }
        }
        break;
      }
      case 'session.compaction.failed': {
        const key = `compact:${data.inputID || at}`;
        if (!this._finishTransient(s, key, 'failed', at)) {
          for (const a of s.actions.values()) if (a.kind === 'compact' && a.status === 'running') { a.status = 'failed'; a.endedAt = at; }
        }
        break;
      }
      case 'session.usage.updated':
        s.cost = asNumber(data.cost, s.cost);
        if (data.tokens) s.tokens = normalizeTokens(data.tokens);
        this._touch(s, at);
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------- snapshot

  _bossNames(sessions) {
    const keys = [...new Set(sessions.map((s) => modelKey(s.model)))];
    const familyCount = new Map();
    const raw = new Map();
    for (const key of keys) {
      const id = key.slice(6);
      const modelId = id.includes('/') ? id.slice(id.indexOf('/') + 1) : id;
      const family = modelFamily(modelId);
      const base = family || prettyModelId(modelId, 17);
      raw.set(key, { modelId, family, base });
      if (family) familyCount.set(family, (familyCount.get(family) || 0) + 1);
    }
    const names = new Map();
    const used = new Set();
    for (const key of keys) {
      const info = raw.get(key);
      let base = info.base;
      if (info.family && familyCount.get(info.family) > 1) {
        const rest = info.modelId.replace(new RegExp(info.family, 'ig'), '').replace(/^[-_.\s]+/, '');
        const tokens = rest.split(/[-_.\s]+/).filter(Boolean);
        const version = tokens.find((t) => /\d/.test(t)) || tokens[0] || '2';
        base = cleanText(`${info.family} ${version.replace(/^v(?=\d)/i, '')}`, 17);
      }
      let name = base;
      let suffix = 2;
      while (used.has(name)) {
        name = cleanText(`${base} ${suffix}`, 17);
        suffix += 1;
      }
      used.add(name);
      names.set(key, { name, ...info });
    }
    return names;
  }

  _officeSnapshot(directory, sessions, now) {
    const usedNames = new Set();
    const gen = this.generation ? ':' + this.generation : '';
    const bossNames = this._bossNames(sessions);
    const bossName = (model) => {
      const entry = bossNames.get(modelKey(model));
      return entry ? entry.name : prettyModelId(modelIdOf(model), 17);
    };
    const sessionEntries = sessions.map((s) => {
      const actions = [...s.actions.values()].sort((a, b) => b.startedAt - a.startedAt);
      let current = null;
      if (s.currentKey) {
        const a = s.actions.get(s.currentKey);
        if (a && a.status === 'running') current = a;
      }
      if (!current && s.status === 'running') {
        const running = actions.find((a) => a.status === 'running');
        if (running) current = running;
      }
      const thinking = s.status === 'running' && !current;
      if (thinking) {
        current = {
          key: `auto-think:${s.id}`,
          kind: 'think',
          tool: 'thinking',
          label: kindInfo('think').label,
          target: '',
          line: 'pensando…',
          status: 'running',
          partner: null,
          prop: 'thought',
          startedAt: s.updatedAt || now,
          endedAt: null,
          synthetic: true
        };
      }
      const recent = actions
        .filter((a) => a.key !== (current && current.key))
        .slice(0, 6)
        .map(cleanAction);
      return {
        session: s,
        status: s.status === 'running' ? 'running' : s.status === 'idle' ? 'idle' : 'unknown',
        current: current ? cleanAction(current) : null,
        recent,
        modelID: modelIdOf(s.model),
        bossID: modelKey(s.model),
        bossName: bossName(s.model)
      };
    });

    // v13: stable identity order (root team -> parent -> subagents), never status/updatedAt/feed order.
    const sessionById = new Map(sessions.map((s) => [s.id, s]));
    const rootOf = (s) => {
      let cur = s; let guard = 0;
      while (cur && cur.parentID && sessionById.has(cur.parentID) && guard < 12) { cur = sessionById.get(cur.parentID); guard += 1; }
      return cur || s;
    };
    const orderInfo = new Map();
    for (const s of sessions) {
      const root = rootOf(s);
      const rootId = String(root.id || '');
      orderInfo.set(s.id, {
        root, rootId,
        rootCreated: asNumber(root.createdAt, 0),
        roleRank: rootId === String(s.id || '') ? 0 : 1,
        created: asNumber(s.createdAt, 0)
      });
    }
    const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    sessionEntries.sort((a, b) => {
      const oa = orderInfo.get(a.session.id) || {}; const ob = orderInfo.get(b.session.id) || {};
      return (oa.rootCreated - ob.rootCreated) || cmpStr(oa.rootId, ob.rootId) ||
        (oa.roleRank - ob.roleRank) || (oa.created - ob.created) || cmpStr(a.session.id, b.session.id);
    });

    // Bosses are computed from ALL sessions in the office, including hidden ones.
    const bossMap = new Map();
    for (const entry of sessionEntries) {
      const s = entry.session;
      const key = entry.bossID;
      let boss = bossMap.get(key);
      if (!boss) {
        const names = bossNames.get(key) || { name: entry.bossName, modelId: entry.modelID };
        const bossFirstName = pickPersonName('boss:' + key + ':' + directory + gen, usedNames);
        const bossAppearance = appearanceFor('boss:' + key + gen, 'boss');
        bossAppearance.female = isFemaleName(bossFirstName);
        if (bossAppearance.female) bossAppearance.facialHair = 'none';
        boss = {
          id: key,
          name: names.name,
          model: names.modelId || entry.modelID,
          provider: providerOf(s.model),
          colorSeed: modelColorSeed(names.modelId || entry.modelID),
          appearance: bossAppearance,
          firstName: bossFirstName,
          cargo: 'Jefe',
          status: 'idle',
          activeAgents: 0,
          totalAgents: 0,
          tokens: 0,
          cost: 0,
          current: null
        };
        bossMap.set(key, boss);
      }
      boss.totalAgents += 1;
      boss.tokens += s.tokens.input + s.tokens.output + s.tokens.reasoning;
      boss.cost += s.cost;
      if (entry.status === 'running') {
        boss.activeAgents += 1;
        if (!boss.current) boss.current = entry.current;
      }
    }
    const bosses = [...bossMap.values()].map((boss) => ({
      ...boss,
      status: boss.activeAgents > 0 ? 'active' : 'idle',
      cost: Math.round(boss.cost * 10000) / 10000
    })).sort((a, b) => a.name.localeCompare(b.name) || cmpStr(a.model || '', b.model || ''));

    // Group metadata per root team (stable across status/updatedAt changes).
    const teamInfo = new Map();
    for (const entry of sessionEntries) {
      const info = orderInfo.get(entry.session.id) || {};
      const rootId = info.rootId || entry.session.id;
      let team = teamInfo.get(rootId);
      if (!team) { team = { size: 0, models: new Set(), running: 0, task: '' }; teamInfo.set(rootId, team); }
      team.size += 1;
      team.models.add(entry.modelID);
      if (entry.status === 'running') team.running += 1;
      if (entry.session.id === rootId || !team.task) {
        const line = (entry.current && (entry.current.line || entry.current.label)) || entry.session.title || '';
        if (line) team.task = cleanText(entry.session.id === rootId ? line : (team.task || line), 56);
      }
    }

    const visible = sessionEntries.slice(0, this.maxAgents);
    const agents = visible.map((entry) => {
      const s = entry.session;
      const firstName = pickPersonName('agent:' + s.id + ':' + directory + gen, usedNames);
      const appearance = appearanceFor('agent:' + s.id + gen, 'employee');
      appearance.female = isFemaleName(firstName);
      if (appearance.female) appearance.facialHair = 'none';
      if (this.source === 'demo' && DEMO_SPECIALS[s.id]) appearance.special = DEMO_SPECIALS[s.id];
      const action = entry.current ? (() => {
        const internName = internNameFor(entry.current.key + gen);
        const internAppearance = appearanceFor('intern:' + entry.current.key + gen, 'intern');
        internAppearance.female = isFemaleName(internName);
        if (internAppearance.female) internAppearance.facialHair = 'none';
        return Object.assign(cleanAction(entry.current), { internAppearance, internName });
      })() : null;
      const oi = orderInfo.get(s.id) || {};
      const team = teamInfo.get(oi.rootId || s.id) || { size: 1, models: new Set([entry.modelID]), running: entry.status === 'running' ? 1 : 0, task: '' };
      return {
        id: s.id,
        sessionID: s.id,
        name: cleanText(s.agent, 36) || 'agente',
        firstName,
        cargo: cargoFor(s.agent),
        role: s.parentID ? 'subagent' : 'primary',
        parentID: s.parentID || null,
        parentFirstName: '',
        rootID: oi.rootId || s.id,
        teamKey: oi.rootId || s.id,
        teamSize: team.size,
        teamModels: [...team.models].slice(0, 4),
        teamRunning: team.running,
        teamTask: cleanText(team.task || s.title || '', 56),
        createdAt: s.createdAt || 0,
        bossID: entry.bossID,
        bossName: entry.bossName,
        model: entry.modelID,
        provider: providerOf(s.model),
        appearance,
        status: entry.status,
        action,
        recentActions: entry.recent,
        skills: [...s.skills.keys()].slice(0, 8),
        title: s.title,
        tokens: s.tokens.input + s.tokens.output + s.tokens.reasoning,
        cost: Math.round(s.cost * 10000) / 10000,
        updatedAt: s.updatedAt
      };
    });

    const agentNames = new Map(agents.map((a) => [a.sessionID, a]));
    for (const a of agents) {
      if (!a.parentID) continue;
      const parent = agentNames.get(a.parentID);
      a.parentFirstName = parent ? parent.firstName : '';
    }
    const staffNames = {
      librarian: pickPersonName('librarian:' + directory + gen, usedNames),
      operator: pickPersonName('operator:' + directory + gen, usedNames)
    };

    const skillsMap = new Map();
    for (const s of sessions) {
      for (const sk of s.skills.values()) {
        const prev = skillsMap.get(sk.name);
        if (!prev) {
          skillsMap.set(sk.name, { ...sk, count: sk.count, agent: cleanText(sk.agent, 36) });
        } else {
          prev.count += sk.count;
          if (sk.lastAt >= prev.lastAt) {
            prev.lastAt = sk.lastAt;
            prev.agent = cleanText(sk.agent, 36);
            prev.model = sk.model;
            prev.sessionID = sk.sessionID;
          }
        }
      }
    }
    const skills = [...skillsMap.values()]
      .sort((a, b) => (b.lastAt - a.lastAt) || b.count - a.count)
      .slice(0, 12)
      .map((sk) => ({
        name: sk.name,
        count: sk.count,
        lastAt: sk.lastAt,
        agent: sk.agent,
        model: sk.model
      }));

    const sessionIDs = new Set(sessions.map((s) => s.id));
    const feed = [...this.feed.values()]
      .filter((item) => sessionIDs.has(item.sessionID))
      .sort((a, b) => b.at - a.at)
      .slice(0, this.feedLimit)
      .map((item) => {
        const boss = bossNames.get(modelKey({ id: item.model, providerID: String(item.bossID || '').replace(/^model:/, '').split('/')[0] }));
        const direct = bossNames.get(item.bossID);
        const feedAgent = agentNames.get(item.sessionID);
        return {
          ...item,
          agentFirstName: feedAgent ? feedAgent.firstName : '',
          agentCargo: feedAgent ? feedAgent.cargo : '',
          bossName: (direct && direct.name) || (boss && boss.name) || prettyModelId(item.model, 17),
          line: cleanText(item.line, 72),
          target: cleanText(item.target, 56)
        };
      });

    // Supreme boss: the latest human prompt in the office, preferring root sessions.
    let supremeSession = null;
    for (const s of sessions) {
      if (!s.userPrompt.text) continue;
      const isRoot = !s.parentID;
      if (!supremeSession) { supremeSession = s; continue; }
      const prevRoot = !supremeSession.parentID;
      if (isRoot !== prevRoot) { if (isRoot) supremeSession = s; continue; }
      if (s.userPrompt.at > supremeSession.userPrompt.at) supremeSession = s;
    }

    let lastActivity = 0;
    for (const e of sessionEntries) lastActivity = Math.max(lastActivity, e.session.updatedAt || 0, e.current ? e.current.startedAt || 0 : 0);
    const activeCount = sessionEntries.filter((e) => e.status === 'running').length;

    return {
      id: directory,
      name: baseName(directory, 28) || 'Sin proyecto',
      directory: cleanText(directory, 240),
      active: activeCount > 0,
      activeCount,
      agentCount: sessionEntries.length,
      hiddenAgents: Math.max(0, sessionEntries.length - visible.length),
      lastActivity,
      supreme: {
        label: 'Jefe',
        prompt: supremeSession ? redactSecrets(supremeSession.userPrompt.text, 200) : 'Escribe en OpenCode para dar la primera orden…',
        title: supremeSession ? redactSecrets(supremeSession.title || '', 100) : '',
        at: supremeSession ? supremeSession.userPrompt.at : 0
      },
      staffNames,
      staff: (() => {
        const librarian = appearanceFor('Librarian:' + directory + gen, 'librarian');
        librarian.female = isFemaleName(staffNames.librarian);
        if (librarian.female) librarian.facialHair = 'none';
        return {
          librarian,
          operator: appearanceFor('Operator:' + directory + gen, 'operator'),
          scout: appearanceFor('Scout:' + directory + gen, 'scout'),
          assistant: appearanceFor('Assistant:' + directory + gen, 'assistant')
        };
      })(),
      bosses,
      agents,
      skills,
      feed
    };
  }

  /** Drop old idle sessions and cap retained sessions so long-running bridges stay bounded. */
  _prune(now) {
    const removed = [];
    const lastOf = (s) => Math.max(s.updatedAt || 0, (s.userPrompt && s.userPrompt.at) || 0);
    if (this.source !== 'demo') {
      for (const [id, s] of this.sessions) {
        if (now - lastOf(s) > this.sessionTtlMs) { this.sessions.delete(id); removed.push(id); }
      }
    }
    if (this.sessions.size > this.maxSessions) {
      const freshMs = 60 * 1000;
      const sorted = [...this.sessions.values()].sort((a, b) => lastOf(a) - lastOf(b));
      for (const s of sorted) {
        if (this.sessions.size <= this.maxSessions) break;
        if (now - lastOf(s) < freshMs && s.status === 'running') continue;
        this.sessions.delete(s.id); removed.push(s.id);
      }
    }
    if (removed.length) {
      const gone = new Set(removed);
      for (const [key, item] of this.feed) if (gone.has(item.sessionID)) this.feed.delete(key);
    }
  }

  /** Periodic housekeeping even when no SSE clients/snapshots are active. */
  housekeep(now = this.now()) {
    const before = this.sessions.size;
    this._prune(now);
    return this.sessions.size !== before;
  }

  snapshot() {
    const now = this.now();
    this._prune(now);
    const byDirectory = new Map();
    for (const s of this.sessions.values()) {
      if (s.archived) continue;
      const dir = s.directory || 'Sin proyecto';
      if (!byDirectory.has(dir)) byDirectory.set(dir, []);
      byDirectory.get(dir).push(s);
    }
    let offices = [...byDirectory.entries()].map(([dir, sessions]) => this._officeSnapshot(dir, sessions, now));
    offices.sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      if (b.lastActivity !== a.lastActivity) return b.lastActivity - a.lastActivity;
      return a.name.localeCompare(b.name);
    });
    offices = offices.slice(0, this.maxOffices);

    const pref = this.preferredDirectory ? String(this.preferredDirectory).replace(/[\\/]+$/, '') : null;
    let defaultOfficeId = null;
    if (pref) {
      const match = offices.find((o) => o.directory.replace(/[\\/]+$/, '') === pref);
      if (match) defaultOfficeId = match.id;
    }
    if (!defaultOfficeId && offices.length) defaultOfficeId = offices[0].id;

    const allAgents = offices.reduce((n, o) => n + o.agentCount, 0);
    const activeSessions = offices.reduce((n, o) => n + o.activeCount, 0);
    const skillSet = new Set();
    for (const o of offices) for (const sk of o.skills) skillSet.add(sk.name);

    return {
      source: this.source,
      connected: this.connected,
      error: this.connectionError,
      updatedAt: this.lastUpdated || now,
      defaultOfficeId,
      stats: {
        offices: offices.length,
        activeSessions,
        agents: allAgents,
        bosses: offices.reduce((n, o) => n + o.bosses.length, 0),
        skills: skillSet.size
      },
      offices
    };
  }
}

module.exports = { OfficeModel, normalizeTokens, normalizeModel, extractUserText, inferToolFromInput, isFemaleName };

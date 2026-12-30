'use strict';

/**
 * Deterministic offline demo. Reuses the same OfficeModel/events as live mode
 * so the UI renders identical structures without an OpenCode service.
 */

const EMPLOYEES = [
  // Office 1: full day at the pixel office.
  {
    id: 'demo-build-1', directory: 'demo/estudio-pixel', title: 'Construye la oficina pixel',
    agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    prompt: 'Construye la oficina pixel art y revisa la seguridad',
    // v13: delegate early so parent + subagent work in parallel within the first ticks.
    cycle: [
      { tool: 'write', input: { filePath: 'src/office/scene.js' }, ticks: 3 },
      { tool: 'subagent', input: { agent: 'code-reviewer', description: 'Revisar la escena pixel' }, ticks: 3 },
      { tool: 'read', input: { filePath: 'docs/prd-oficina.md' }, ticks: 1 },
      { tool: 'skill', input: { id: 'caveman' }, ticks: 4 },
      { tool: 'shell', input: { command: 'node --test .opencode/office/test' }, ticks: 2 },
      { tool: 'thought', ticks: 1 },
      { tool: 'write', input: { filePath: 'src/office/actions.js' }, ticks: 4 },
      { tool: 'speak', text: 'Escena lista: 3 jefes, 7 empleados y biblioteca de skills.', ticks: 2 }
    ]
  },
  {
    id: 'demo-review-1', directory: 'demo/estudio-pixel', parentID: 'demo-build-1', title: 'Revisar escena pixel',
    agent: 'code-reviewer', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    cycle: [
      { tool: 'read', input: { filePath: 'src/office/scene.js' }, ticks: 2 },
      { tool: 'read', input: { filePath: 'src/office/actions.js' }, ticks: 1 },
      { tool: 'skill', input: { id: 'code-review' }, ticks: 4 },
      { tool: 'write', input: { filePath: 'docs/review-oficina.md' }, ticks: 4 },
      { tool: 'shell', input: { command: 'node .opencode/office/office.js --check' }, ticks: 1 }
    ]
  },
  {
    id: 'demo-frontend-1', directory: 'demo/estudio-pixel', parentID: 'demo-build-1', title: 'Revisar UI accesible',
    agent: 'frontend-reviewer', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    cycle: [
      { tool: 'read', input: { filePath: 'public/js/office.js' }, ticks: 2 },
      { tool: 'skill', input: { id: 'accessibility' }, ticks: 4 },
      { tool: 'write', input: { filePath: 'public/styles.css' }, ticks: 4 },
      { tool: 'subagent', input: { agent: 'a11y-architect', description: 'Auditar contraste y foco' }, ticks: 2 }
    ]
  },
  {
    id: 'demo-explore-1', directory: 'demo/estudio-pixel', title: 'Explorar el repositorio',
    agent: 'explore', model: { id: 'mimo-v2.5', providerID: 'xiaomi' },
    cycle: [
      { tool: 'read', input: { filePath: 'src/office/' }, ticks: 2 },
      { tool: 'grep', input: { pattern: 'renderOffice', path: 'src/office' }, ticks: 1 },
      { tool: 'webfetch', input: { url: 'https://opencode.ai/docs/build/api' }, ticks: 2 },
      { tool: 'skill', input: { id: 'code-explorer' }, ticks: 4 },
      { tool: 'todo', input: { todos: [{ content: 'Mapear eventos SSE', status: 'in_progress' }] }, ticks: 2 }
    ]
  },
  {
    id: 'demo-research-1', directory: 'demo/estudio-pixel', parentID: 'demo-explore-1', title: 'Investigar eventos SSE',
    agent: 'researcher', model: { id: 'mimo-v2.5', providerID: 'xiaomi' },
    cycle: [
      { tool: 'webfetch', input: { url: 'https://opencode.ai/docs/build/api' }, ticks: 2 },
      { tool: 'read', input: { filePath: 'docs/notes-sse.md' }, ticks: 1 },
      { tool: 'write', input: { filePath: 'docs/notes-sse.md' }, ticks: 4 },
      { tool: 'thought', ticks: 1 }
    ]
  },
  {
    id: 'demo-arch-1', directory: 'demo/estudio-pixel', title: 'Diseñar pods por modelo',
    agent: 'architect', model: { id: 'gpt-6-luna', providerID: 'openai' },
    cycle: [
      { tool: 'todo', input: { todos: [{ content: 'Diseñar pods por modelo', status: 'in_progress' }] }, ticks: 2 },
      { tool: 'skill', input: { id: 'architecture-decision-records' }, ticks: 4 },
      { tool: 'subagent', input: { agent: 'docs-writer', description: 'Documentar la decisión' }, ticks: 2 },
      { tool: 'write', input: { filePath: 'docs/adr-oficina.md' }, ticks: 4 },
      { tool: 'speak', text: 'Arquitectura: bridge local + canvas pixel, cero dependencias.', ticks: 2 }
    ]
  },
  {
    id: 'demo-docs-1', directory: 'demo/estudio-pixel', parentID: 'demo-arch-1', title: 'Documentar la oficina',
    agent: 'docs-writer', model: { id: 'gpt-6-luna', providerID: 'openai' },
    cycle: [
      { tool: 'read', input: { filePath: 'docs/prd-oficina.md' }, ticks: 2 },
      { tool: 'skill', input: { id: 'docs-writing' }, ticks: 4 },
      { tool: 'write', input: { filePath: '.opencode/office/README.md' }, ticks: 4 },
      { tool: 'read', input: { filePath: '.opencode/office/README.md' }, ticks: 1 }
    ]
  },

  // Office 2: another project with a different model team.
  {
    id: 'demo-shop-planner', directory: 'demo/tienda-demo', title: 'Sprint de la tienda',
    agent: 'planner', model: { id: 'claude-sonnet-4.6', providerID: 'anthropic' },
    prompt: 'Prepara el sprint de la tienda y sus pruebas',
    cycle: [
      { tool: 'skill', input: { id: 'task-decomposition' }, ticks: 4 },
      { tool: 'todo', input: { todos: [{ content: 'Sprint de la tienda', status: 'in_progress' }] }, ticks: 2 },
      { tool: 'write', input: { filePath: 'docs/sprint-tienda.md' }, ticks: 4 },
      { tool: 'subagent', input: { agent: 'tdd-guide', description: 'Escribir pruebas del carrito' }, ticks: 2 }
    ]
  },
  {
    id: 'demo-shop-tdd', directory: 'demo/tienda-demo', parentID: 'demo-shop-planner', title: 'Pruebas del carrito',
    agent: 'tdd-guide', model: { id: 'claude-sonnet-4.6', providerID: 'anthropic' },
    cycle: [
      { tool: 'read', input: { filePath: 'src/cart.js' }, ticks: 1 },
      { tool: 'write', input: { filePath: 'tests/cart.test.js' }, ticks: 4 },
      { tool: 'shell', input: { command: 'npm test -- cart' }, ticks: 2 },
      { tool: 'skill', input: { id: 'tdd-workflow' }, ticks: 4 }
    ]
  },
  {
    id: 'demo-shop-build', directory: 'demo/tienda-demo', title: 'Implementar carrito',
    agent: 'build', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    cycle: [
      { tool: 'read', input: { filePath: 'src/cart.js' }, ticks: 2 },
      { tool: 'edit', input: { filePath: 'src/cart.js' }, ticks: 4 },
      { tool: 'shell', input: { command: 'npm test -- cart' }, ticks: 1 },
      { tool: 'speak', text: 'Carrito implementado y pruebas en verde.', ticks: 1 }
    ]
  },

  // Office 3: quieter office, one active reviewer and one resting agent.
  {
    id: 'demo-api-backend', directory: 'demo/api-pagos', title: 'Migrar endpoints de pagos',
    agent: 'backend-reviewer', model: { id: 'gemini-2.5-pro', providerID: 'google' },
    prompt: 'Migra los endpoints de pagos sin romper contratos',
    cycle: [
      { tool: 'read', input: { filePath: 'api/payments.js' }, ticks: 2 },
      { tool: 'skill', input: { id: 'api-design' }, ticks: 4 },
      { tool: 'write', input: { filePath: 'docs/api-pagos.md' }, ticks: 4 },
      { tool: 'shell', input: { command: 'node --test api/payments.test.js' }, ticks: 2 }
    ]
  },
  {
    id: 'demo-api-security', directory: 'demo/api-pagos', title: 'Revisar seguridad de pagos',
    agent: 'security-reviewer', model: { id: 'gpt-6-luna', providerID: 'openai' },
    cycle: []
  },

  // Office 4: quiet floor to enjoy idle routines (coffee, sofa, plant, window, phone).
  {
    id: 'demo-idle-general', directory: 'demo/descanso', title: 'Equipo en pausa',
    agent: 'general', model: { id: 'mimo-v2.5', providerID: 'xiaomi' },
    prompt: 'Tómate un respiro mientras llega la próxima orden',
    cycle: []
  },
  {
    id: 'demo-idle-docs', directory: 'demo/descanso', title: 'Documentación pendiente',
    agent: 'docs-writer', model: { id: 'mimo-v2.5', providerID: 'xiaomi' },
    cycle: []
  },
  {
    id: 'demo-idle-design', directory: 'demo/descanso', title: 'Revisión de UI',
    agent: 'frontend-reviewer', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    cycle: []
  },
  {
    id: 'demo-idle-research', directory: 'demo/descanso', title: 'Investigación libre',
    agent: 'researcher', model: { id: 'deepseek-v4.1-flash', providerID: 'opencode-go' },
    cycle: []
  }
];

class DemoSource {
  constructor(model, options = {}) {
    this.model = model;
    this.now = typeof options.now === 'function' ? options.now : () => Date.now();
    this.intervalMs = options.intervalMs || 1400;
    this.timer = null;
    this.initialized = false;
    this.step = 0;
    this.employees = new Map();
    this.usage = new Map();
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;
    this.model.reset({ source: 'demo' });
    this.model.setConnection({ connected: true, source: 'demo' });
    const now = this.now();
    for (const emp of EMPLOYEES) {
      this.model.upsertSession({
        id: emp.id,
        parentID: emp.parentID || null,
        agent: emp.agent,
        model: emp.model,
        title: emp.title,
        cost: 0,
        tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
        location: { directory: emp.directory },
        time: { created: now, updated: now }
      });
      if (emp.prompt) {
        this.model.ingestMessages(emp.id, [
          { type: 'user', time: { created: now }, content: [{ type: 'text', text: emp.prompt }] }
        ]);
      }
      this.employees.set(emp.id, {
        def: emp, cursor: 0, current: null, ticksLeft: 0, rest: 0, callSeq: 0
      });
      this.usage.set(emp.id, { input: 1200, output: 240, reasoning: 90, cacheRead: 4000, cost: 0 });
    }
    // Stagger first actions so the floor does not move in lockstep.
    let order = 0;
    for (const state of this.employees.values()) {
      if (!state.def.cycle.length) continue;
      state.rest = order % 3;
      order += 1;
    }
  }

  _event(type, employee, data, at) {
    this.model.applyEvent({
      id: `demo-evt-${this.step}-${employee.id}-${type}-${at}`,
      type,
      created: at,
      location: { directory: employee.directory },
      data: Object.assign({ sessionID: employee.id }, data)
    });
  }

  _start(employee, state, at) {
    const item = employee.cycle[state.cursor % employee.cycle.length];
    state.cursor = (state.cursor + 1) % employee.cycle.length;
    state.current = item;
    state.ticksLeft = item.ticks || 1;
    state.callSeq += 1;
    const callID = `demo-call-${employee.id}-${this.step}-${state.callSeq}`;
    if (item.tool === 'thought') {
      this._event('session.execution.started', employee, {}, at);
      this._event('session.step.started', employee, { agent: employee.agent, model: employee.model }, at);
      this._event('session.reasoning.started', employee, { assistantMessageID: callID, ordinal: 0 }, at);
      state.current = { kind: 'thought', callID };
      return;
    }
    if (item.tool === 'speak') {
      this._event('session.execution.started', employee, {}, at);
      this._event('session.step.started', employee, { agent: employee.agent, model: employee.model }, at);
      this._event('session.text.started', employee, { assistantMessageID: callID, ordinal: 0 }, at);
      state.current = { kind: 'speak', callID, text: item.text || '' };
      return;
    }
    this._event('session.execution.started', employee, {}, at);
    this._event('session.step.started', employee, { agent: employee.agent, model: employee.model }, at);
    this._event('session.tool.input.started', employee, { id: callID, name: item.tool, assistantMessageID: callID }, at);
    this._event('session.tool.called', employee, { id: callID, input: item.input || {}, assistantMessageID: callID }, at);
    state.current = { kind: 'tool', callID, tool: item.tool };
  }

  _finish(employee, state, at) {
    const cur = state.current;
    if (!cur) return;
    if (cur.kind === 'thought') {
      this._event('session.reasoning.ended', employee, { assistantMessageID: cur.callID, ordinal: 0, text: '…' }, at);
    } else if (cur.kind === 'speak') {
      this._event('session.text.ended', employee, { assistantMessageID: cur.callID, ordinal: 0, text: cur.text || '' }, at);
    } else {
      this._event('session.tool.success', employee, { id: cur.callID }, at);
    }
    state.current = null;
    state.ticksLeft = 0;
    const usage = this.usage.get(employee.id);
    const out = 180 + (this.step * 37) % 260;
    usage.input += 900 + (this.step * 53) % 700;
    usage.output += out;
    usage.reasoning += 60;
    usage.cacheRead += 2400;
    usage.cost = Math.round((usage.cost + 0.0012 + ((this.step % 5) * 0.0004)) * 10000) / 10000;
    this._event('session.usage.updated', employee, {
      cost: usage.cost,
      tokens: { input: usage.input, output: usage.output, reasoning: usage.reasoning, cache: { read: usage.cacheRead, write: 0 } }
    }, at);
    // Short pause (one tick) after finishing a cycle, then go idle visibly.
    if (state.cursor === 0) {
      this._event('session.execution.succeeded', employee, {}, at);
      state.rest = 1;
    } else {
      state.rest = 0;
    }
  }

  /** Advance the simulation by one tick. Safe to call manually in tests. */
  tick() {
    if (!this.initialized) this.init();
    this.step += 1;
    const at = this.now();
    for (const state of this.employees.values()) {
      const emp = state.def;
      if (!emp.cycle.length) continue;
      if (state.current) {
        state.ticksLeft -= 1;
        if (state.ticksLeft <= 0) {
          this._finish(emp, state, at);
          if (state.rest === 0) this._start(emp, state, at);
        }
      } else if (state.rest > 0) {
        state.rest -= 1;
        if (state.rest === 0) this._start(emp, state, at);
      } else {
        this._start(emp, state, at);
      }
    }
    this.model.expire(at);
  }

  startAuto() {
    if (this.timer) return;
    this.init();
    // Prime the first tick immediately so the office opens alive.
    if (this.step === 0) this.tick();
    this.timer = setInterval(() => this.tick(), this.intervalMs);
    if (this.timer && typeof this.timer.unref === 'function') this.timer.unref();
  }

  stopAuto() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}

module.exports = { DemoSource, EMPLOYEES };

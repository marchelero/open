'use strict';

const { cleanText, baseName, shortCommand, shortUrl, shortPath, redactSecrets } = require('./sanitize');

/**
 * Action catalog. Every visual kind knows its Spanish label and whether it
 * animates a second character (partner) interacting with the agent.
 */
const KINDS = Object.freeze({
  write:    { label: 'Escribiendo',    verb: 'escribe',    partner: null,        prop: 'pencil'   },
  read:     { label: 'Leyendo',        verb: 'lee',        partner: null,        prop: 'book'     },
  shell:    { label: 'En terminal',    verb: 'ejecuta',    partner: 'operator',  prop: 'terminal' },
  research: { label: 'Investigando',   verb: 'investiga',  partner: 'scout',     prop: 'magnifier'},
  browse:   { label: 'Navegando',      verb: 'navega',     partner: 'scout',     prop: 'globe'    },
  skill:    { label: 'Consultando skill', verb: 'consulta', partner: 'librarian', prop: 'skillbook'},
  delegate: { label: 'Delegando',      verb: 'delega',     partner: 'boss',      prop: 'folder'   },
  plan:     { label: 'Planificando',   verb: 'planifica',  partner: 'assistant', prop: 'clipboard'},
  think:    { label: 'Pensando',       verb: 'piensa',     partner: null,        prop: 'thought'  },
  speak:    { label: 'Respondiendo',   verb: 'responde',   partner: null,        prop: 'speech'   },
  compact:  { label: 'Compactando',    verb: 'compacta',   partner: null,        prop: 'box'      },
  review:   { label: 'Revisando',      verb: 'revisa',     partner: null,        prop: 'check'    },
  idle:     { label: 'Descansando',    verb: 'descansa',   partner: null,        prop: 'zzz'      },
  error:    { label: 'Error',          verb: 'falla',      partner: null,        prop: 'bang'     },
  work:     { label: 'Trabajando',     verb: 'trabaja',    partner: null,        prop: 'gear'     }
});

const TOOL_KIND = Object.freeze({
  write: 'write', edit: 'write', patch: 'write', apply_patch: 'write', multiedit: 'write',
  create_file: 'write', write_file: 'write', notebookedit: 'write', str_replace: 'write', insert: 'write',
  read: 'read', grep: 'read', glob: 'read', list: 'read', ls: 'read', find: 'read', view: 'read',
  cat: 'read', read_file: 'read', search_files: 'read', code_search: 'read', codesearch: 'read',
  shell: 'shell', bash: 'shell', execute: 'shell', run: 'shell', terminal: 'shell',
  cmd: 'shell', powershell: 'shell', shell_command: 'shell', exec: 'shell',
  webfetch: 'research', websearch: 'research', fetch: 'research', context7: 'research',
  docs_lookup: 'research', research: 'research', search_web: 'research', grep_app: 'research',
  browser: 'browse', browser_open: 'browse', playwright: 'browse',
  skill: 'skill', skills: 'skill', load_skill: 'skill',
  subagent: 'delegate', task: 'delegate', agent: 'delegate', delegate: 'delegate',
  spawn_agent: 'delegate', parallel: 'delegate',
  todo: 'plan', todowrite: 'plan', plan: 'plan', update_plan: 'plan', task_create: 'plan',
  question: 'speak', ask: 'speak', respond: 'speak', message: 'speak',
  review: 'review'
});

const MODEL_FAMILIES = [
  [/deepseek/i, 'DeepSeek'],
  [/mimo/i, 'MiMo'],
  [/gpt|openai|^o[134](?:-|$)/i, 'GPT'],
  [/claude|anthropic/i, 'Claude'],
  [/gemini|google/i, 'Gemini'],
  [/qwen/i, 'Qwen'],
  [/llama|meta/i, 'Llama'],
  [/mistral|mixtral/i, 'Mistral'],
  [/kimi|moonshot/i, 'Kimi'],
  [/glm|zhipu/i, 'GLM'],
  [/grok/i, 'Grok'],
  [/command|cohere/i, 'Command'],
  [/phi/i, 'Phi'],
  [/gemma/i, 'Gemma']
];

function kindForTool(toolName) {
  const key = String(toolName || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  return TOOL_KIND[key] || 'work';
}

function kindInfo(kind) {
  return KINDS[kind] || KINDS.work;
}

/** Turn a model id into a short boss name ("deepseek-v4.1-flash" -> "DeepSeek"). */
function modelFamily(modelId) {
  const id = String(modelId || '');
  for (const [re, name] of MODEL_FAMILIES) if (re.test(id)) return name;
  return '';
}

function prettyModelId(modelId, max = 18) {
  const id = String(modelId || '').split('/').pop() || 'modelo';
  const family = modelFamily(id);
  if (family) return family;
  const cleaned = id.replace(/^[^a-z0-9]+/i, '').replace(/[-_.]+/g, ' ');
  const words = cleaned.split(' ').filter(Boolean).slice(0, 2).join(' ');
  const out = words ? words.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Modelo';
  return cleanText(out, max);
}

function modelColorSeed(modelId) {
  return 'model:' + String(modelId || 'desconocido').toLowerCase();
}

function pickTarget(kind, tool, input) {
  const obj = input && typeof input === 'object' ? input : {};
  switch (kind) {
    case 'write':
      return baseName(obj.filePath || obj.path || obj.file || obj.filename || obj.target || obj.notebook_path || '', 42);
    case 'read':
      return baseName(obj.pattern || obj.query || obj.filePath || obj.path || obj.file || obj.target || '', 42);
    case 'shell':
      return shortCommand(obj.command || obj.cmd || obj.script || obj.code || '', 58);
    case 'skill':
      return cleanText(obj.id || obj.name || obj.skill || obj.skillID || '', 32).replace(/[<>"'`&]/g, '');
    case 'delegate':
      return cleanText([obj.agent || obj.subagent_type || obj.subagent || obj.name, obj.description || obj.title]
        .filter(Boolean).join(' · '), 48);
    case 'research':
      return shortUrl(obj.url || obj.query || obj.q || '', 42);
    case 'browse':
      return shortUrl(obj.url || obj.query || '', 42);
    case 'plan': {
      const todos = Array.isArray(obj.todos) ? obj.todos : null;
      if (todos && todos.length) return cleanText(todos[0].content || todos[0].title || todos[0], 48);
      return cleanText(obj.title || obj.description || (Array.isArray(obj.plan) ? obj.plan[0] : '') || '', 48);
    }
    case 'speak':
      return cleanText(obj.question || obj.prompt || obj.text || obj.message || '', 48);
    default: {
      const src = obj.input || obj.code || obj.script || obj.cmd || obj.command;
      if (typeof src === 'string') return shortCommand(src, 42);
      if (typeof obj.url === 'string') return shortUrl(obj.url, 42);
      const generic = obj.filePath || obj.path || obj.query || obj.description || '';
      return redactSecrets(typeof generic === 'string' ? generic : '', 42);
    }
  }
}

/**
 * Describe a tool call for the office.
 * @returns {{kind:string,label:string,target:string,partner:string|null,prop:string,verb:string,tool:string}}
 */
function describeTool(toolName, input) {
  const tool = cleanText(toolName, 32).toLowerCase() || 'tool';
  const kind = kindForTool(tool);
  const info = kindInfo(kind);
  let target = pickTarget(kind, tool, input);
  if (kind === 'write' && target) target = shortPath(target, 42);
  if (kind === 'read' && target) target = shortPath(target, 42);
  return {
    tool,
    kind,
    label: info.label,
    verb: info.verb,
    partner: info.partner,
    prop: info.prop,
    target
  };
}

/** One-line action text for UI cards and the canvas speech bubble. */
function actionLine(kind, target) {
  const info = kindInfo(kind);
  return cleanText(target ? `${info.verb} ${target}` : info.label.toLowerCase(), 64);
}

/** Model key used to group sessions by boss. */
function modelKey(model) {
  if (!model) return 'model:desconocido';
  if (typeof model === 'string') return 'model:' + model.toLowerCase();
  const id = cleanText(model.id || model.modelID || 'desconocido', 80).toLowerCase();
  const provider = cleanText(model.providerID || model.provider || '', 40).toLowerCase();
  return 'model:' + (provider ? provider + '/' : '') + id;
}

function modelIdOf(model) {
  if (!model) return 'desconocido';
  if (typeof model === 'string') return model;
  return String(model.id || model.modelID || 'desconocido');
}

function providerOf(model) {
  if (!model || typeof model === 'string') return '';
  return String(model.providerID || model.provider || '');
}

module.exports = {
  KINDS,
  TOOL_KIND,
  kindForTool,
  kindInfo,
  modelFamily,
  prettyModelId,
  modelColorSeed,
  describeTool,
  actionLine,
  modelKey,
  modelIdOf,
  providerOf,
  pickTarget
};

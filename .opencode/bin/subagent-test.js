#!/usr/bin/env node
/**
 * subagent-test.js - contract + discovery gate for V2 subagents.
 *
 * What it checks (zero deps, no model, runs in CI):
 *   S1 every .opencode/agents/*.md is mode: subagent with steps >= 1
 *   S2 every agent has a permissions block
 *   S3 no V1 `task { subagent_type: ... }` syntax remains in active docs
 *   S4 every `subagent { agent: "...", description: "...", prompt: "..." }`
 *      names an existing, visible, subagent-mode agent and has all 3 fields
 *   S5 /orchestrate runs as `build` (a primary can spawn subagents)
 *   S6 /prd runs as `prd-agent` and does not dispatch itself
 *   S7 /orchestrate documents the V2 background-result contract
 *
 * Optional:
 *   --opencode  also load `opencode debug agents` and verify every agent ID
 *               is registered. Requires the opencode CLI; not used in CI.
 *   --json      machine-readable output.
 *
 * It is a contract/registration test. A true model-spawning E2E needs a
 * provider and is intentionally out of scope for a deterministic CI gate.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const AGENTS_DIR = path.join(ROOT, '.opencode', 'agents');
const COMMANDS_DIR = path.join(ROOT, '.opencode', 'commands');
const ACTIVE_DOCS = [
  path.join(ROOT, '.opencode', 'commands'),
  path.join(ROOT, '.opencode', 'manual'),
  path.join(ROOT, '.opencode', 'skills'),
];

const AS_JSON = process.argv.includes('--json');
const WITH_OPENCODE = process.argv.includes('--opencode');
const results = [];
let failures = 0;

function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  if (!ok) failures++;
}

function read(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return ''; }
}

function frontmatter(text) {
  const m = String(text || '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? m[1] : '';
}

function listMarkdown(dir) {
  try {
    return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
  } catch { return []; }
}

function listActiveDocs() {
  const out = [];
  function walk(dir) {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile() && e.name.endsWith('.md')) out.push(p);
    }
  }
  for (const d of ACTIVE_DOCS) walk(d);
  return out;
}

function parseInvocations(text) {
  const out = [];
  const re = /subagent\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(String(text || '')))) {
    const body = m[1];
    const field = (key) => {
      const r = new RegExp('(?:^|[,\\s])' + key + '\\s*:\\s*(?:"([^"]*)"|\'([^\']*)\'|([^,}]+))');
      const x = body.match(r);
      return x ? (x[1] || x[2] || x[3] || '').trim() : '';
    };
    out.push({ agent: field('agent'), description: field('description'), prompt: field('prompt'), raw: m[0] });
  }
  return out;
}

const agentIds = new Set();
for (const f of listMarkdown(AGENTS_DIR)) {
  const id = f.replace(/\.md$/, '');
  agentIds.add(id);
  const text = read(path.join(AGENTS_DIR, f));
  const fm = frontmatter(text);
  const mode = (fm.match(/^mode:\s*(\S+)/m) || [])[1] || '';
  const steps = Number((fm.match(/^steps:\s*(\d+)/m) || [])[1] || 0);
  check('S1 ' + id + ' mode: subagent', mode === 'subagent', 'mode=' + (mode || 'missing'));
  check('S2 ' + id + ' steps >= 1', steps >= 1, 'steps=' + steps);
  check('S3 ' + id + ' permissions block', /^permissions:/m.test(fm), 'missing permissions:');
}

const docs = listActiveDocs();
const v1Hits = [];
for (const p of docs) {
  const text = read(p);
  if (/\btask\s*\{\s*subagent(?:_type)?\b/i.test(text)) v1Hits.push(path.relative(ROOT, p));
}
check('S4 no V1 task { subagent_type } syntax', v1Hits.length === 0, v1Hits.join(', '));

const invocations = [];
for (const f of listMarkdown(COMMANDS_DIR)) {
  const p = path.join(COMMANDS_DIR, f);
  for (const inv of parseInvocations(read(p))) {
    invocations.push({ file: f, ...inv });
  }
}
for (const inv of invocations) {
  const where = inv.file + ': ' + inv.agent;
  check('S5 ' + where + ' has agent/description/prompt', !!inv.agent && !!inv.description && !!inv.prompt, inv.raw);
  check('S6 ' + where + ' agent exists', agentIds.has(inv.agent), 'unknown agent');
}

const orchestrate = read(path.join(COMMANDS_DIR, 'orchestrate.md'));
const orchFm = frontmatter(orchestrate);
check('S7 /orchestrate runs as build', /^agent:\s*build\s*$/m.test(orchFm), 'frontmatter agent must be build');
check('S8 /orchestrate documents background result', /background-result|background result|End your turn/i.test(orchestrate), 'missing background contract');

const prd = read(path.join(COMMANDS_DIR, 'prd.md'));
const prdFm = frontmatter(prd);
check('S9 /prd runs as prd-agent', /^agent:\s*prd-agent\s*$/m.test(prdFm), 'frontmatter agent must be prd-agent');
check('S10 /prd does not dispatch itself', !/subagent\s*\{/.test(prd), 'prd.md must execute directly');

if (WITH_OPENCODE) {
  const exe = 'opencode';
  const r = spawnSync(exe, ['debug', 'agents'], {
    encoding: 'utf8',
    timeout: 20000,
    maxBuffer: 32 * 1024 * 1024,
    shell: process.platform === 'win32',
  });
  if (r.error || r.status !== 0) {
    check('S11 opencode debug agents', false, (r.error && r.error.message) || ('exit ' + r.status));
  } else {
    let list = null;
    try { list = JSON.parse(r.stdout); } catch {}
    const ids = new Set(Array.isArray(list) ? list.map((a) => a.id) : []);
    check('S11 opencode debug agents', Array.isArray(list) && list.length > 0, 'agents=' + ids.size);
    const missing = [...agentIds].filter((id) => !ids.has(id));
    check('S12 every agent registered in opencode', missing.length === 0, missing.join(', '));
  }
}

if (AS_JSON) {
  process.stdout.write(JSON.stringify({ ok: failures === 0, failures, results }, null, 2) + '\n');
} else {
  for (const r of results) {
    if (!r.ok) console.log('FAIL  ' + r.name + (r.detail ? '  [' + r.detail + ']' : ''));
  }
  console.log('');
  console.log('subagent-test: ' + (results.length - failures) + '/' + results.length + ' passed | failures=' + failures);
}
process.exit(failures === 0 ? 0 : 1);

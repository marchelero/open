#!/usr/bin/env node
/**
 * catalog.js — shared enumerator for skills + agents (zero deps, CommonJS)
 *
 * SINGLE SOURCE OF TRUTH for "what skills/agents exist, how big are they, and
 * what does their frontmatter description say". Consumed by:
 *   - .opencode/bin/measure-tokens.js   (catalog token estimate)
 *   - .opencode/bin/verify-lockfile.js  (sha256 drift check)
 *
 * NOTE: lives in bin/lib/ (not bin/) on purpose. counts.js counts *.js files
 * directly under bin/ as "native CLIs" (non-recursive), so a file in lib/ is
 * intentionally NOT a CLI and does not change the counts block.
 *
 * Exports:
 *   listCatalog()        -> { skills:[Entry], agents:[Entry] }
 *   listCommands()       -> [Entry]   (optional; commands have no triggers)
 *   parseFrontmatter(s)  -> object|null
 *   estimateTokens(b, n) -> round(b / n)   (n default 4)
 *   ROOT, relPosix
 *
 * Entry = { name, path (posix, relative to ROOT), description, triggers, bytes }
 *
 * NOTE (additive): `triggers` was added for the semantic router
 * (.opencode/bin/lib/route-engine.js). Consumers that read only `description`
 * (measure-tokens) or `path` (verify-lockfile) are unaffected; the {skills,
 * agents} shape is unchanged.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');
// Native V2 path first; `.agents/skills` stays readable for user-installed skills.
const SKILL_DIRS = [path.join(ROOT, '.opencode', 'skills'), path.join(ROOT, '.agents', 'skills')];
const SKILLS_DIR = SKILL_DIRS[0];

function skillRoots() {
  return SKILL_DIRS.filter((d) => fs.existsSync(d));
}
const AGENTS_DIR = path.join(ROOT, '.opencode', 'agents');
const COMMANDS_DIR = path.join(ROOT, '.opencode', 'commands');

const BYTES_PER_TOKEN = 4;

function byteLen(s) {
  return s ? Buffer.byteLength(s, 'utf8') : 0;
}

function relPosix(abs) {
  return path.relative(ROOT, abs).split(path.sep).join('/');
}

// ---------------------------------------------------------------------------
// Prompt cost of ONE catalog entry (measured, not guessed).
//
// opencode re-serializes the whole catalog into the system prompt on every
// model step, so the real cost of an entry is its description PLUS the
// scaffolding the harness wraps around it. Measured against the live V2 prompt:
//
//   skill: "  <skill>\n    <id>NAME</id>\n    <name>NAME</name>\n" +
//          "    <description>DESC</description>\n  </skill>\n"
//          -> 85 bytes of scaffolding + name twice + description
//   agent: "- NAME: DESC\n"   -> 5 bytes + name + description
//
// Counting descriptions only (the old behaviour) under-reported the catalog by
// ~80%, which is how a 4.3k "catalog" number hid a 9.3k real boot cost.
// ---------------------------------------------------------------------------
const SKILL_PROMPT_OVERHEAD = 85;
const AGENT_PROMPT_OVERHEAD = 5;

function promptBytes(type, entry) {
  const name = byteLen(entry && entry.name);
  const desc = byteLen(entry && entry.description);
  return type === 'skill'
    ? SKILL_PROMPT_OVERHEAD + 2 * name + desc
    : AGENT_PROMPT_OVERHEAD + name + desc;
}

// Whether an entry is advertised to the model (and therefore costs prompt bytes).
// opencode omits from the catalog: skills without a description, skills with
// `disable-model-invocation: true` (or `metadata.opencode/autoinvoke: false`),
// and agents with `hidden: true` / `disabled: true`. Hidden entries stay
// registered and loadable by ID, they just stop being injected every step.
function isAdvertised(content, fm, type) {
  if (!fm || !fm.description) return false;
  if (type === 'skill') {
    if (/^disable-model-invocation:\s*(true|1|yes|on)\b/im.test(content)) return false;
    if (/^\s*autoinvoke:\s*(false|0|no|off)\b/im.test(content)) return false;
    return true;
  }
  if (/^(hidden|disabled):\s*(true|1|yes|on)\b/im.test(content)) return false;
  return true;
}

// Total advertised-catalog bytes for a {skills, agents} catalog.
// advertisedOnly=false reproduces the old "everything counts" number.
function catalogPromptBytes(cat, advertisedOnly = true) {
  let total = 0;
  for (const e of cat.skills) if (!advertisedOnly || e.advertised !== false) total += promptBytes('skill', e);
  for (const e of cat.agents) if (!advertisedOnly || e.advertised !== false) total += promptBytes('agent', e);
  return total;
}

function estimateTokens(bytes, bytesPerToken = BYTES_PER_TOKEN) {
  if (!bytes) return 0;
  return Math.round(bytes / bytesPerToken);
}

// Frontmatter parser (handles leading HTML comments, quotes and inline arrays).
// Line endings are normalized first: on CRLF checkouts `slice` leaves a stray
// `\r` on the last field, and `.` in a regex does not match `\r`, which silently
// dropped the `description` when it was the last frontmatter key.
function parseFrontmatter(content) {
  if (!content) return null;
  const stripped = content.replace(/^(?:<!--[^-]*(?:-[^-]+)*-->\s*\n)+/, '');
  if (!stripped.startsWith('---')) return null;
  const end = stripped.indexOf('\n---', 3);
  if (end === -1) return null;
  const fm = stripped.slice(3, end).replace(/\r\n?/g, '\n');
  const out = {};
  for (const line of fm.split('\n')) {
    const m = line.match(/^([a-z_][a-z0-9_-]*)\s*:\s*(.*)$/i);
    if (!m) continue;
    let v = m[2].trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (v.startsWith('[') && v.endsWith(']')) {
      try {
        out[m[1].toLowerCase()] = JSON.parse(v.replace(/'/g, '"'));
      } catch {
        out[m[1].toLowerCase()] = v
          .slice(1, -1)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    } else {
      out[m[1].toLowerCase()] = v;
    }
  }
  return out;
}

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

// `triggers:` is stored as an inline array (`[a, b, "c d"]`). parseFrontmatter
// already JSON.parses it when possible; otherwise it falls back to a comma
// split. Normalize either shape (and a bare string) to a clean string array.
function normalizeTriggers(v) {
  if (v === undefined || v === null) return [];
  let arr = v;
  if (typeof v === 'string') {
    const s = v.trim();
    if (s.startsWith('[') && s.endsWith(']')) arr = s.slice(1, -1).split(',');
    else arr = s.split(',');
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .map((x) => String(x).replace(/^["']+|["']+$/g, '').trim())
    .filter(Boolean);
}

function listSkills() {
  const seen = new Set();
  const out = [];
  for (const dir of skillRoots()) {
    for (const dirName of fs.readdirSync(dir)) {
      if (seen.has(dirName)) continue;
      if (!isDir(path.join(dir, dirName))) continue;
      const skillFile = path.join(dir, dirName, 'SKILL.md');
      if (!fs.existsSync(skillFile)) continue;
      seen.add(dirName);
      const stat = fs.statSync(skillFile);
      const content = fs.readFileSync(skillFile, 'utf8');
      const fm = parseFrontmatter(content) || {};
      out.push({
        name: dirName,
        path: relPosix(skillFile),
        description: (fm.description || '').trim(),
        triggers: normalizeTriggers(fm.triggers),
        advertised: isAdvertised(content, fm, 'skill'),
        bytes: stat.size,
      });
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

function listAgents() {
  if (!fs.existsSync(AGENTS_DIR)) return [];
  return fs
    .readdirSync(AGENTS_DIR)
    .filter((f) => f.endsWith('.md') && f !== 'INDEX.md')
    .map((f) => {
      const full = path.join(AGENTS_DIR, f);
      const stat = fs.statSync(full);
      const content = fs.readFileSync(full, 'utf8');
      const fm = parseFrontmatter(content) || {};
      return {
        name: f.replace(/\.md$/, ''),
        path: relPosix(full),
        description: (fm.description || '').trim(),
        triggers: normalizeTriggers(fm.triggers),
        advertised: isAdvertised(content, fm, 'agent'),
        bytes: stat.size,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Optional: commands are NOT scored by the router (mapped by /route tables),
// but exposing them keeps catalog.js a complete enumerator for other consumers.
function listCommands() {
  if (!fs.existsSync(COMMANDS_DIR)) return [];
  return fs
    .readdirSync(COMMANDS_DIR)
    .filter((f) => f.endsWith('.md') && f !== 'INDEX.md')
    .map((f) => {
      const full = path.join(COMMANDS_DIR, f);
      const stat = fs.statSync(full);
      const content = fs.readFileSync(full, 'utf8');
      const fm = parseFrontmatter(content) || {};
      return {
        name: f.replace(/\.md$/, ''),
        path: relPosix(full),
        description: (fm.description || '').trim(),
        triggers: normalizeTriggers(fm.triggers),
        bytes: stat.size,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function listCatalog() {
  return { skills: listSkills(), agents: listAgents() };
}

module.exports = {
  listCatalog,
  listSkills,
  skillRoots,
  SKILLS_DIR,
  listAgents,
  listCommands,
  normalizeTriggers,
  parseFrontmatter,
  estimateTokens,
  bytesPerToken: BYTES_PER_TOKEN,
  byteLen,
  promptBytes,
  catalogPromptBytes,
  isAdvertised,
  SKILL_PROMPT_OVERHEAD,
  AGENT_PROMPT_OVERHEAD,
  ROOT,
  relPosix,
};

#!/usr/bin/env node
/**
 * init-opencode.js - cross-platform installer for the `open` pack
 *
 * WHY THIS EXISTS
 *   A pack of 102 skills / 68 agents / 73 commands only pays off if it can be
 *   dropped into any project reproducibly. This is a zero-dependency,
 *   Node >=18, CommonJS installer (Windows + Linux) that copies the pack in
 *   7 phases, filters the language agents to the target stack, and merges the
 *   root config conservatively (the project ALWAYS wins).
 *
 * UPGRADE (re-installing over an older version)
 *   Running it again on a path that already has the pack replaces every
 *   pack-managed file with the new version. User skills are NEVER pruned:
 *   pack skills are refreshed, and skills the project added are kept and
 *   reported. Each install writes `.opencode/.pack-manifest.json`; on the next
 *   install, files listed there that the new pack no longer ships are removed
 *   (obsolete leftovers), without ever touching user files. For a manifest-less
 *   old install, `--prune` performs that cleanup once, removing `.opencode/`
 *   files the new pack no longer ships but keeping agents/commands/plugins/tools
 *   (they may be the project's own); `--prune-all` also cleans those. Never
 *   `.opencode/skills/`, `.agents/skills/` or `docs/`. It prints every path it removes.
 *
 * WHAT IT DOES NOT DO
 *   - No junctions / symlinks: opencode >=1.14 reads .opencode/agents/ and
 *     .opencode/skills/ and .agents/skills/ natively, so .opencode/agent and .opencode/skill stay
 *     absent (smoke-test asserts this).
 *   - No skill filtering: every skill is always copied (Q3). Only language
 *     agents are filtered by stack; process / multi-stack agents are always
 *     kept.
 *   - No root README: out of scope for this phase.
 *
 * Phases:
 *   1. root files       opencode.json (merge), .gitignore (merge), skills-lock.json
 *   2. .opencode/       filtered agents, commands, bin, manual, plugins, AGENTS.md,
 *                       templates, AGENTS_INDEX.md
 *   3. .opencode/skills/ all skills + router + INDEX.md (native V2 path)
 *   4. docs/            skeleton unless --skip-docs
 *   5. regenerate       ## Counts + AGENTS_INDEX + skills/INDEX in the installed project
 *   6. npm plugins      unless --skip-install
 *   7. summary          real counts
 *
 * Usage:
 *   node init-opencode.js [--project-path <dir>] [--pack-path <dir>]
 *                         [--stack <name>] [--all-agents]
 *                         [--skip-install] [--skip-docs] [--force] [--prune|--prune-all]
 *                         [--no-hooks] [--no-graph]
 *
 *   --project-path  target project            (default: process.cwd())
 *   --pack-path     pack origin               (default: directory of this script)
 *   --stack         flutter|node|python|rust|go|java|csharp|cpp|php|swift|kotlin
 *                   (default: auto-detect from config files)
 *   --all-agents    copy every agent, no stack filter (biblioteca completa)
 *   --skip-install  skip the `npm install` of plugins
 *   --skip-docs     skip the docs/ skeleton
 *   --force         accepted for compatibility: the installer never prompts
 *   --prune         cleanup of a manifest-less old install: removes .opencode/
 *                   files the new pack no longer ships, except agents/commands/
 *                   plugins/tools (may be the project's own). Never touches
 *                   .opencode/skills/, .agents/skills/ or docs/. Prints deletions.
 *   --prune-all     same, but also removes stale agents/commands/plugins/tools.
 *
 * Exit codes:
 *   0 = installed (possibly with warnings)
 *   1 = bad arguments, or the pack path does not exist / is not a pack
 */

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

// ---------------------------------------------------------------------------
// Pack data - real catalog of `open`. Do not fork these lists: the verifiers
// read the same shape.
// ---------------------------------------------------------------------------

const VALID_STACKS = ['flutter', 'node', 'python', 'rust', 'go', 'java', 'csharp', 'cpp', 'php', 'swift', 'kotlin'];

// Pool of agents tied to a language (28). Everything NOT in this list is a
// process / multi-stack agent (prd, plan, verify, audit, security, testing,
// review, orchestration, ...) and is ALWAYS copied.
const STACK_AGENTS = [
  'angular-build-resolver', 'angular-reviewer',
  'cpp-build-resolver', 'cpp-reviewer',
  'csharp-reviewer',
  'dart-build-resolver', 'flutter-reviewer',
  'django-build-resolver', 'django-reviewer', 'fastapi-reviewer',
  'pytorch-build-resolver', 'python-reviewer',
  'go-build-resolver', 'go-reviewer',
  'java-build-resolver', 'java-reviewer',
  'kotlin-build-resolver', 'kotlin-reviewer',
  'php-reviewer',
  'react-build-resolver', 'react-reviewer', 'svelte-reviewer',
  'typescript-reviewer', 'vue-reviewer',
  'rust-build-resolver', 'rust-reviewer',
  'swift-build-resolver', 'swift-reviewer',
];

// Which language agents are KEPT per stack. Everything else in STACK_AGENTS
// is dropped; the multi-stack/process agents are never touched.
const STACK_KEEP = {
  flutter: ['dart-build-resolver', 'flutter-reviewer'],
  node: ['angular-build-resolver', 'angular-reviewer', 'react-build-resolver', 'react-reviewer',
    'svelte-reviewer', 'typescript-reviewer', 'vue-reviewer'],
  python: ['django-build-resolver', 'django-reviewer', 'fastapi-reviewer',
    'pytorch-build-resolver', 'python-reviewer'],
  rust: ['rust-build-resolver', 'rust-reviewer'],
  go: ['go-build-resolver', 'go-reviewer'],
  java: ['java-build-resolver', 'java-reviewer'],
  kotlin: ['kotlin-build-resolver', 'kotlin-reviewer'],
  csharp: ['csharp-reviewer'],
  cpp: ['cpp-build-resolver', 'cpp-reviewer'],
  php: ['php-reviewer'],
  swift: ['swift-build-resolver', 'swift-reviewer'],
};

// Directory names never copied verbatim: node_modules is regenerated by the
// npm install phase (52 MB / 3.4k files in the pack), .git is the pack's own
// history and must not leak into the target project.
const SKIP_DIR_NAMES = new Set(['node_modules', '.git']);
// Pack-maintenance-only files that must NOT land in an installed project:
// eval-static.js asserts full-pack invariants (agents == 67, etc.) and needs
// `evals/`, which is not shipped. Running it in a stack-filtered install would
// always fail. It stays in the pack repo / CI, not in user projects.
const SKIP_FILE_NAMES = new Set(['eval-static.js']);

// Paths (relative to `.opencode/`) that are demos/tests of a skill, not runtime
// assets: they add ~5.4 MB per installed project and nothing loads them.
const COPY_SKIP_REL = new Set([
  // No skill subdirectories are dev-only today.
]);

const SEP = '='.repeat(52);
const DASH = '-'.repeat(52);

// Contadores (mirror the .ps1/Node fork: copied / skipped / errors)
let copied = 0;
let skipped = 0;
let errors = 0;

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------

function firstLine(msg) {
  return String(msg).split('\n')[0].replace(/\r$/, '');
}

/** Read a text file; null when unreadable. Strips a UTF-8 BOM so that
 *  line comparisons behave like a plain text read. */
function readText(p) {
  let t;
  try { t = fs.readFileSync(p, 'utf8'); } catch { return null; }
  if (t.charCodeAt(0) === 0xFEFF) t = t.slice(1);
  return t;
}

/** Line semantics: split on any newline, drop the trailing empty element a
 *  final newline produces. */
function textLines(t) {
  const lines = t.split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** Top-level .md files in a directory. */
function countMd(dir) {
  try { return fs.readdirSync(dir).filter(f => f.endsWith('.md')).length; } catch { return 0; }
}

/** Top-level .js files in a directory. */
function countJs(dir) {
  try { return fs.readdirSync(dir).filter(f => f.endsWith('.js')).length; } catch { return 0; }
}

/** Direct child directories. */
function countDirs(dir) {
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory()).length; } catch { return 0; }
}

/** Every file below dir. Symlinks are not traversed (keeps a stray link from
 *  inflating the count). */
function countFilesDeep(dir) {
  let n = 0;
  const walk = (d) => {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(d, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) walk(full);
      else n++;
    }
  };
  walk(dir);
  return n;
}

function usage() {
  console.log('Uso: node init-opencode.js [--project-path <dir>] [--pack-path <dir>]');
  console.log('                           [--stack <name>] [--all-agents]');
  console.log('                           [--skip-install] [--skip-docs] [--force] [--prune|--prune-all]');
  console.log('                           [--migrate-skills] [--no-hooks] [--no-graph]');
  console.log('');
  console.log('  --no-hooks  no instala .githooks/ ni toca core.hooksPath');
  console.log('  --no-graph  no intenta instalar/construir el grafo Graphify (opt-in)');
  console.log('  --prune   limpieza de una instalacion vieja SIN manifest: borra lo que el pack');
  console.log('            nuevo ya no trae, pero respeta agents/commands/plugins/tools (pueden ser tuyos).');
  console.log('            Nunca toca tus skills ni docs/. Imprime cada borrado.');
  console.log('  --prune-all  como --prune, pero tambien limpia agents/commands/plugins/tools.');
  console.log('  --migrate-skills  mueve a .agents/.migrated-skills/ las skills viejas del pack que');
  console.log('            quedaron en .agents/skills (tapadas por .opencode/skills). Tus skills');
  console.log('            propias nunca se tocan; sin este flag solo se avisa.');
}

// ---------------------------------------------------------------------------
// CLI parsing (kebab-case Node conventions)
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { projectPath: '', packPath: '', stack: '', allAgents: false, skipInstall: false, skipDocs: false, prune: false, pruneAll: false, migrateSkills: false, graph: true, hooks: true };
  const valueFlags = { '--project-path': 'projectPath', '--pack-path': 'packPath', '--stack': 'stack' };
  const boolFlags = { '--all-agents': 'allAgents', '--skip-install': 'skipInstall', '--skip-docs': 'skipDocs', '--prune': 'prune', '--prune-all': 'pruneAll', '--migrate-skills': 'migrateSkills', '--force': true };

  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    let inline = null;
    const eq = arg.indexOf('=');
    if (arg.startsWith('--') && eq > 0) {
      inline = arg.slice(eq + 1);
      arg = arg.slice(0, eq);
    }
    if (arg === '--help' || arg === '-h') {
      usage();
      process.exit(0);
    }
    if (valueFlags[arg]) {
      const v = inline !== null ? inline : argv[++i];
      if (v === undefined) {
        console.log('[ERROR] Falta el valor de ' + arg);
        usage();
        process.exit(1);
      }
      opts[valueFlags[arg]] = v;
      continue;
    }
    if (arg === '--no-graph') { opts.graph = false; continue; }
    if (arg === '--with-graph') { opts.graph = true; continue; }
    if (arg === '--no-hooks') { opts.hooks = false; continue; }
    if (boolFlags[arg]) {
      if (boolFlags[arg] === true) continue; // --force: no-op kept for compatibility
      opts[boolFlags[arg]] = true;
      continue;
    }
    console.log('[ERROR] Argumento no reconocido: ' + arg);
    usage();
    process.exit(1);
  }
  return opts;
}

/** Only those 11 stacks, case-insensitive. */
function validateStack(stack) {
  if (!stack) return '';
  const lower = stack.toLowerCase();
  if (VALID_STACKS.indexOf(lower) === -1) {
    console.log("[ERROR] Stack invalido: '" + stack + "' - valores permitidos: " + VALID_STACKS.join(', '));
    usage();
    process.exit(1);
  }
  return lower;
}

// ---------------------------------------------------------------------------
// STACK DETECTION - same file order as the original installer
// ---------------------------------------------------------------------------

function detectStack(p) {
  const has = (f) => fs.existsSync(path.join(p, f));
  if (has('pubspec.yaml')) return 'flutter';
  if (has('pyproject.toml')) return 'python';
  if (has('requirements.txt')) return 'python';
  if (has('setup.py')) return 'python';
  if (has('Cargo.toml')) return 'rust';
  if (has('go.mod')) return 'go';
  try {
    if (fs.readdirSync(p).some(f => f.toLowerCase().endsWith('.csproj'))) return 'csharp';
  } catch { /* dir ilegible -> seguimos */ }
  if (has('pom.xml')) return 'java';
  // Gradle alone is ambiguous (Java or Kotlin). Only call it Kotlin when the
  // sources say so; a plain `build.gradle` in a Java repo is Java.
  if (has('build.gradle') || has('build.gradle.kts')) {
    const kotlinSrc = ['src/main/kotlin', 'src/test/kotlin'].some((d) => fs.existsSync(path.join(p, d)));
    if (has('build.gradle.kts') || kotlinSrc) return 'kotlin';
    return 'java';
  }
  if (has('composer.json')) return 'php';
  if (has('Package.swift')) return 'swift';
  if (has('package.json')) return 'node';
  return '';
}

// ---------------------------------------------------------------------------
// Copy primitives
// ---------------------------------------------------------------------------

/**
 * Copy a directory's CHILDREN into dest (creating dest when missing).
 *
 * Never copy the folder itself against an existing destination, or you get
 * proj/.opencode/.opencode (the historical nesting bug). Skipped:
 *   - symlink/junction children (would point back into the PACK);
 *   - src === dest (installer run against the pack itself);
 *   - node_modules / .git (regenerated history or verbatim deps).
 */
function copyDirChildren(src, dest, rel = '') {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP_DIR_NAMES.has(entry.name) || SKIP_FILE_NAMES.has(entry.name)) continue;
    const childRel = rel ? rel + '/' + entry.name : entry.name;
    if (COPY_SKIP_REL.has(childRel)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    let st = null;
    try { st = fs.lstatSync(s); } catch { continue; }
    if (st.isSymbolicLink()) continue;
    if (path.resolve(s) === path.resolve(d)) continue;
    if (st.isDirectory()) copyDirChildren(s, d, childRel);
    else if (st.isFile()) fs.copyFileSync(s, d);
  }
}

function copyFileSafe(src, dest) {
  if (path.resolve(src) === path.resolve(dest)) return; // self-install
  fs.copyFileSync(src, dest);
}

/** Copy with counters and messages. */
function copyItemSafe(src, dest, description, isFile) {
  if (!fs.existsSync(src)) {
    console.log('  [SKIP] ' + description);
    skipped++;
    return;
  }
  try {
    if (isFile) {
      const destDir = path.dirname(dest);
      if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
      copyFileSafe(src, dest);
    } else {
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      copyDirChildren(src, dest);
    }
    console.log('  [OK] ' + description);
    copied++;
  } catch (e) {
    console.log('  [ERROR] ' + description + ' - ' + firstLine(e.message));
    errors++;
  }
}

// ---------------------------------------------------------------------------
// Upgrade / manifest - safe in-place upgrades.
//
// Every install records the pack-managed files under `.opencode/` in
// `.opencode/.pack-manifest.json`. On the NEXT install, any manifest entry that
// no longer exists in the new pack is obsolete and gets removed. This prunes
// leftovers from an older version WITHOUT ever touching user files (they are
// not in the manifest) and WITHOUT touching `.agents/skills/` (never pruned).
// `--prune` does the same cleanup for a manifest-less old install, but only
// inside pack-owned dirs (never agents/commands/plugins/skills).
// ---------------------------------------------------------------------------

const PACK_MANIFEST = '.opencode/.pack-manifest.json';

// With --prune (manifest-less old install), files under .opencode/ that the new
// pack no longer ships are removed. These paths are never pruned (runtime /
// upgrade state / deps). NOTE: --prune also removes project-local agents/commands
// that are not in the pack, so it is opt-in and prints every deletion.
const PRUNE_KEEP = new Set(['.opencode/.stack', '.opencode/.pack-manifest.json', '.opencode/.deps-guard.lock']);
const PRUNE_KEEP_PREFIXES = ['.opencode/node_modules/', '.opencode/logs/', '.opencode/state/', '.opencode/skills/'];
// User-owned surfaces inside .opencode/: a manifest-less --prune must not delete
// someone's own agents/commands/plugins. `--prune-all` opts into that cleanup.
const PRUNE_KEEP_USER = ['.opencode/agents/', '.opencode/commands/', '.opencode/plugins/', '.opencode/tools/'];

/** Sorted posix-relative paths of every file under root (skips node_modules/.git,
 *  symlinks, and SKIP_FILE_NAMES), relative to `base`. */
function walkFilesRel(root, base) {
  const out = [];
  const walk = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (SKIP_DIR_NAMES.has(e.name) || SKIP_FILE_NAMES.has(e.name)) continue;
      const full = path.join(dir, e.name);
      let st;
      try { st = fs.lstatSync(full); } catch { continue; }
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) walk(full);
      else if (st.isFile()) out.push(path.relative(base, full).replace(/\\/g, '/'));
    }
  };
  walk(root);
  return out.sort();
}

function packFilesUnder(packPath, sub) {
  return walkFilesRel(path.join(packPath, sub), packPath);
}

function readManifest(projectPath) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(projectPath, PACK_MANIFEST), 'utf8'));
    if (data && Array.isArray(data.files)) return data.files;
  } catch { /* no manifest: fresh install or version older than the manifest */ }
  return null;
}

function writeManifest(projectPath, files) {
  try {
    const p = path.join(projectPath, PACK_MANIFEST);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify({ version: 1, files }, null, 2) + '\n', 'utf8');
  } catch { /* best effort */ }
}

/** Remove obsolete pack files, then prune now-empty dirs (never `.opencode` itself). */
function pruneFiles(projectPath, rels) {
  let removed = 0;
  const dirs = new Set();
  for (const rel of rels) {
    if (!rel.startsWith('.opencode/')) continue; // never touch .agents/, docs/, root files
    const abs = path.join(projectPath, rel);
    try {
      if (fs.existsSync(abs)) { fs.rmSync(abs, { force: true }); removed++; dirs.add(path.dirname(abs)); }
    } catch { /* keep going */ }
  }
  const stop = path.join(projectPath, '.opencode');
  for (const d of [...dirs].sort((a, b) => b.length - a.length)) {
    let cur = d;
    while (cur.length > stop.length && cur.startsWith(stop)) {
      try {
        if (fs.readdirSync(cur).length === 0) fs.rmdirSync(cur);
        else break;
      } catch { break; }
      cur = path.dirname(cur);
    }
  }
  return removed;
}

/** Files in the installed project under .opencode/ that came from the pack
 *  (the manifest), i.e. pack files minus stack-filtered agents. */
function installedPackFiles(projectPath, packFileSet) {
  return walkFilesRel(path.join(projectPath, '.opencode'), projectPath)
    .filter((rel) => packFileSet.has(rel));
}

// ---------------------------------------------------------------------------
// Conservative root-file merges - the project MANDA. Only entries missing from
// the project are added; nothing already present is overwritten.
// ---------------------------------------------------------------------------

function mergeGitignore(src, dest) {
  if (!fs.existsSync(src)) { skipped++; return; }
  if (!fs.existsSync(dest)) {
    copyItemSafe(src, dest, '.gitignore', true);
    return;
  }
  try {
    const destText = readText(dest);
    const packText = readText(src);
    if (destText === null || packText === null) throw new Error('no se pudo leer el fichero');
    const destLines = textLines(destText);
    const missing = textLines(packText).filter(l => l.trim().length > 0 && destLines.indexOf(l) === -1);
    if (missing.length === 0) {
      console.log('  [OK] .gitignore (sin cambios: ' + destLines.length + ' entradas propias ya cubren el pack)');
      copied++;
      return;
    }
    let out = destText;
    if (out.length > 0 && !/\r?\n$/.test(out)) out += '\n';
    out += '\n'; // linea en blanco separadora
    for (const l of missing) out += l + '\n';
    fs.writeFileSync(dest, out, 'utf8');
    console.log('  [OK] .gitignore (fusionado: +' + missing.length + ' del pack, ' + destLines.length + ' propias conservadas)');
    copied++;
  } catch (e) {
    console.log('  [ERROR] .gitignore - ' + firstLine(e.message));
    errors++;
  }
}

function mergeJsonConservative(src, dest, description) {
  if (!fs.existsSync(src)) { skipped++; return; }
  if (!fs.existsSync(dest)) {
    copyItemSafe(src, dest, description, true);
    return;
  }
  try {
    const dstText = readText(dest);
    const srcText = readText(src);
    if (dstText === null || srcText === null) throw new Error('no se pudo leer el fichero');
    const dst = JSON.parse(dstText);
    const srcObj = JSON.parse(srcText);
    let changed = false;
    const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const isStrArr = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
    const isObjArr = (v) => Array.isArray(v) && v.every((x) => x !== null && typeof x === 'object' && !Array.isArray(x));
    for (const key of Object.keys(srcObj)) {
      if (!(key in dst)) {
        dst[key] = srcObj[key];
        changed = true;
        continue;
      }
      // Additive arrays of strings (instructions, plugins): the project's entries
      // must NOT shadow the pack's, or `.opencode/AGENTS.md` never loads.
      if (isStrArr(srcObj[key]) && isStrArr(dst[key])) {
        for (const v of srcObj[key]) {
          if (!dst[key].includes(v)) { dst[key].push(v); changed = true; }
        }
        continue;
      }
      // Arrays of objects (permissions, policies): union by identity. Without this,
      // a project that already had `permissions` silently lost the pack's ask rules
      // and `external_directory: ask`.
      if (isObjArr(srcObj[key]) && isObjArr(dst[key])) {
        const seen = new Set(dst[key].map((x) => JSON.stringify(x)));
        for (const v of srcObj[key]) {
          const id = JSON.stringify(v);
          if (!seen.has(id)) { dst[key].push(v); seen.add(id); changed = true; }
        }
        continue;
      }
      // Nested objects that grow by key: mcp / skills / plugin
      if (isObj(srcObj[key]) && isObj(dst[key])) {
        for (const k of Object.keys(srcObj[key])) {
          if (!(k in dst[key])) {
            dst[key][k] = srcObj[key][k];
            changed = true;
          }
        }
      }
    }
    if (!changed) {
      console.log('  [OK] ' + description + ' (sin cambios: lo del proyecto ya lo cubre)');
      copied++;
      return;
    }
    // V2: server names live under `mcp.servers`, never directly under `mcp`.
    if (isObj(dst.mcp)) {
      const servers = isObj(dst.mcp.servers) ? dst.mcp.servers : {};
      let moved = false;
      for (const k of Object.keys(dst.mcp)) {
        if (k === 'servers') continue;
        if (isObj(dst.mcp[k])) {
          if (!(k in servers)) servers[k] = dst.mcp[k];
          delete dst.mcp[k];
          moved = true;
        }
      }
      if (moved || Object.keys(servers).length > 0) dst.mcp = { servers };
    }
    const newJson = JSON.stringify(dst, null, 2);
    JSON.parse(newJson); // integridad antes de escribir
    fs.writeFileSync(dest, newJson + '\n', 'utf8');
    console.log('  [OK] ' + description + ' (fusionado conservador: solo claves nuevas del pack)');
    copied++;
  } catch (e) {
    // Si algo no parsea, no toco el archivo del proyecto
    console.log('  [WARN] ' + description + ' ilegible -> se conserva el del proyecto (no se sobreescribe)');
    skipped++;
  }
}

/** Run node silently. Returns the Error ONLY when it could not start: a
 *  non-zero exit code still counts as "it ran". */
function spawnNodeQuiet(args, cwd) {
  try {
    execFileSync(process.execPath, args, { cwd, stdio: 'ignore' });
    return null;
  } catch (e) {
    if (e.status === null || e.status === undefined) return e;
    return null;
  }
}

/** Run a node script and return its exit code (0 ok, -1 spawn failure). */
function runNodeStatus(args, cwd) {
  try {
    execFileSync(process.execPath, args, { cwd, stdio: 'ignore' });
    return 0;
  } catch (e) {
    return e.status === null || e.status === undefined ? -1 : e.status;
  }
}

function mcpNamesOf(file) {
  try {
    const cfg = JSON.parse(readText(file) || '');
    const m = cfg && cfg.mcp;
    if (!m || typeof m !== 'object' || Array.isArray(m)) return [];
    // V2 shape: { mcp: { servers: { name: {...} } } }
    if (m.servers && typeof m.servers === 'object' && !Array.isArray(m.servers)) return Object.keys(m.servers);
    // V1 shape: { mcp: { name: {...} } }
    return Object.keys(m).filter((k) => m[k] && typeof m[k] === 'object' && !Array.isArray(m[k]));
  } catch { /* sin config o JSON roto */ }
  return [];
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

/**
 * Point core.hooksPath at .githooks without stealing a user's own hooks path.
 * Returns: installed | already | kept:<value> | no-git | error
 */
function installGitHooks(projectPath) {
  if (!fs.existsSync(path.join(projectPath, '.git'))) return 'no-git';
  const hookFile = path.join(projectPath, '.githooks', 'pre-commit');
  if (!fs.existsSync(hookFile)) return 'error';
  try { fs.chmodSync(hookFile, 0o755); } catch { /* Windows: no-op */ }

  const current = spawnSync('git', ['config', '--get', 'core.hooksPath'], {
    cwd: projectPath, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  const value = (current.stdout || '').trim();
  if (value === '.githooks') return 'already';
  if (value) return 'kept:' + value;

  const set = spawnSync('git', ['config', 'core.hooksPath', '.githooks'], {
    cwd: projectPath, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  return !set.error && set.status === 0 ? 'installed' : 'error';
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  opts.stack = validateStack(opts.stack);

  const projectPath = path.resolve(opts.projectPath || process.cwd());
  const packPath = path.resolve(opts.packPath || __dirname);

  if (!fs.existsSync(packPath)) {
    console.log('[ERROR] No se encontro el pack en: ' + packPath);
    process.exit(1);
  }
  if (!fs.existsSync(path.join(packPath, '.opencode'))) {
    console.log('[ERROR] No se encontro el pack en: ' + packPath);
    console.log('        (la ruta existe pero no contiene .opencode/)');
    console.log('        Indica el origen con: --pack-path <ruta del pack>');
    process.exit(1);
  }
  if (!fs.existsSync(projectPath)) {
    console.log('[INFO] Creando directorio del proyecto: ' + projectPath);
    fs.mkdirSync(projectPath, { recursive: true });
  }

  // Upgrade state: the new pack's file set + the previous install's manifest.
  const packFileSet = new Set(packFilesUnder(packPath, '.opencode'));
  const oldManifest = readManifest(projectPath);
  const wasInstalled = oldManifest !== null ||
    fs.existsSync(path.join(projectPath, '.opencode', 'bin', 'counts.js'));

  // ============================================================
  // STACK DETECTION + AGENT FILTER
  // ============================================================
  // The master pack keeps ALL agents. Here we decide how many the project
  // starts with: the spec-driven core is identical across stacks; only
  // reviewers/resolvers of other languages are discarded.
  let agentsToDrop = [];
  let detectedStack = '';

  if (opts.allAgents) {
    detectedStack = 'all';
    console.log('[INFO] --all-agents: se copian todos los agentes (sin filtro de stack).');
  } else {
    if (!opts.stack) opts.stack = detectStack(projectPath);
    detectedStack = opts.stack || 'unknown';

    if (opts.stack && STACK_KEEP[opts.stack]) {
      const keep = STACK_KEEP[opts.stack];
      agentsToDrop = STACK_AGENTS.filter(a => keep.indexOf(a) === -1);
    } else {
      // Unknown stack -> keep everything rather than over-filter
      agentsToDrop = [];
    }

    if (agentsToDrop.length > 0) {
      console.log('[STACK] Detectado: ' + detectedStack + '  |  agentes de lenguaje que NO aplican: ' + agentsToDrop.length);
      console.log('        (nucleo spec-driven completo: prd, plan, tasks, verify, audit, security, testing)');
    } else if (detectedStack === 'unknown') {
      console.log('[STACK] No detecte stack en el proyecto -> copio todos los agentes.');
      console.log('        Usa --stack flutter para filtrar, o --all-agents para forzar la biblioteca completa.');
    }
  }

  console.log('');
  console.log(SEP);
  console.log('   PACK OPENCODE COMPLETO - INSTALADOR');
  console.log(SEP);
  console.log('');
  console.log('Pack origen:      ' + packPath);
  console.log('Proyecto destino: ' + projectPath);
  console.log('');
  console.log('Contenido del pack:');
  const pkAgents = countMd(path.join(packPath, '.opencode', 'agents'));
  const pkCommands = countMd(path.join(packPath, '.opencode', 'commands'));
  const pkSkills = countDirs(path.join(packPath, '.opencode', 'skills'));
  const pkClis = countJs(path.join(packPath, '.opencode', 'bin'));
  const pkMcpNames = mcpNamesOf(path.join(packPath, 'opencode.json'));
  console.log('  - ' + pkAgents + ' agents especializados');
  console.log('  - ' + pkCommands + ' slash commands');
  console.log('  - ' + pkSkills + ' skills');
  console.log('  - ' + (pkMcpNames.length ? pkMcpNames.length + ' MCPs (' + pkMcpNames.join(', ') + ')' : 'MCPs: sin configurar'));
  console.log('  - ' + pkClis + ' CLI scripts');
  console.log('  - Plugin (dcp)');
  console.log('  - Manual completo');
  if (agentsToDrop.length > 0) {
    console.log("  - Filtro de stack '" + detectedStack + "': " + agentsToDrop.length + ' agentes de lenguaje NO se copian');
  } else if (opts.allAgents) {
    console.log('  - Sin filtro: se copian todos los agentes (--all-agents)');
  }
  console.log('');

  // ============================================================
  // FASE 1: ARCHIVOS RAIZ
  // ============================================================
  console.log(DASH);
  console.log('[1/7] Archivos raiz...');
  console.log(DASH);

  mergeJsonConservative(path.join(packPath, 'opencode.json'), path.join(projectPath, 'opencode.json'),
    'opencode.json (MCP activo: context7; el resto, opt-in)');
  // skills-lock.json is NOT merged: it is regenerated authoritatively in FASE 5
  // (verify-lockfile --fix) so it matches the project's real skills + agents
  // (custom skills, stack-filtered agents). Merging it would re-add filtered
  // agents and break idempotency.
  mergeGitignore(path.join(packPath, '.gitignore'), path.join(projectPath, '.gitignore'));

  if (opts.hooks) {
    copyItemSafe(path.join(packPath, '.githooks'), path.join(projectPath, '.githooks'),
      '.githooks/ (pre-commit: secrets, counts, frontmatter, lockfile, docs)');
  }

  // ============================================================
  // FASE 2: .opencode/ COMPLETO
  // ============================================================
  console.log('');
  console.log(DASH);
  console.log('[2/7] Carpeta .opencode/ completa...');
  console.log(DASH);

  copyItemSafe(path.join(packPath, '.opencode'), path.join(projectPath, '.opencode'),
    '.opencode/ (agents, commands, plugins, bin, manual, templates, AGENTS.md, AGENTS_INDEX.md, etc.)');

  // --- Filtro de agentes por stack (solo si corresponde) ---
  const agentsDir = path.join(projectPath, '.opencode', 'agents');
  if (agentsToDrop.length > 0) {
    let dropped = 0;
    for (const name of agentsToDrop) {
      const f = path.join(agentsDir, name + '.md');
      if (fs.existsSync(f)) {
        try { fs.rmSync(f, { force: true }); } catch { /* SilentlyContinue */ }
        if (!fs.existsSync(f)) dropped++;
      }
    }
    const remaining = countMd(agentsDir);
    console.log('  [OK] Agentes: ' + remaining + ' en el proyecto (' + dropped + " descartados por stack '" + detectedStack + "')");
  } else {
    console.log('  [OK] Agentes: ' + countMd(agentsDir) + ' en el proyecto (sin filtro)');
  }

  // --- Marcador de stack instalado ---
  // Lo lee smoke-test.js para exigir el umbral de agents correcto:
  // filtrado por stack (~33) vs pack maestro (~59).
  const stackMarkerFile = path.join(projectPath, '.opencode', '.stack');
  if (agentsToDrop.length > 0) {
    try {
      fs.mkdirSync(path.dirname(stackMarkerFile), { recursive: true });
      fs.writeFileSync(stackMarkerFile, detectedStack, 'ascii'); // no newline, ascii
    } catch (e) {
      console.log('  [WARN] No pude escribir .stack: ' + firstLine(e.message));
    }
  } else if (fs.existsSync(stackMarkerFile)) {
    try { fs.rmSync(stackMarkerFile, { force: true }); } catch { /* best effort */ }
  }

  // --- Poda de comandos huerfanos ---
  // A command whose frontmatter `agent:` points at an agent filtered out by
  // stack would be broken. Drop it alongside the agent. `build` is an
  // opencode built-in (not an .md file): it never applies. In `open` this is
  // a no-op because no command points at a stack agent, but the pruning is
  // correct and cheap to keep.
  if (agentsToDrop.length > 0) {
    const cmdsDir = path.join(projectPath, '.opencode', 'commands');
    let cmdFiles = [];
    try { cmdFiles = fs.readdirSync(cmdsDir).filter(f => f.endsWith('.md')); } catch { /* sin commands */ }
    let droppedCmds = 0;
    for (const name of cmdFiles) {
      const f = path.join(cmdsDir, name);
      let raw = null;
      try { raw = fs.readFileSync(f, 'utf8'); } catch { continue; }
      const hit = /^[ \t]*agent:[ \t]*(\S+)/m.exec(raw);
      if (!hit) continue;
      const cmdAgent = hit[1];
      if (cmdAgent === 'build') continue;
      if (agentsToDrop.indexOf(cmdAgent) !== -1) {
        try { fs.rmSync(f, { force: true }); } catch { /* SilentlyContinue */ }
        if (!fs.existsSync(f)) droppedCmds++;
      }
    }
    if (droppedCmds > 0) {
      console.log('  [OK] Commands: ' + droppedCmds + ' descartados (su agent se filtro por stack)');
    }
  }

  // --- Junctions legacy (.opencode/agent, .opencode/skill): siempre obsoletas ---
  // opencode >=1.14 lee las rutas plurales nativas; estos symlinks/duplicados
  // viejos rompen smoke-test. Se eliminan en cada install (symlink, no datos).
  for (const legacy of ['.opencode/agent', '.opencode/skill']) {
    const lp = path.join(projectPath, legacy);
    try {
      if (!fs.existsSync(lp)) continue;
      const st = fs.lstatSync(lp);
      if (st.isSymbolicLink()) fs.unlinkSync(lp);
      else fs.rmSync(lp, { recursive: true, force: true });
      console.log('  [OK] Junction/duplicado legacy eliminado: ' + legacy);
    } catch { /* best effort */ }
  }

  // ============================================================
  // UPGRADE: limpiar archivos obsoletos de una version anterior
  // ============================================================
  // Manifest presente -> borra lo que el pack ya no trae (seguro: solo borra
  // lo que el propio instalador registro antes). Sin manifest -> --prune opt-in,
  // limitado a directorios pack-owned (nunca agents/commands/plugins/skills).
  {
    const obsoleteSet = new Set();
    // Manifest present: prune everything the previous install recorded that the
    // new pack no longer ships (safe — the installer wrote that list).
    if (oldManifest) {
      for (const rel of oldManifest) {
        if (rel.startsWith('.opencode/') && !packFileSet.has(rel)) obsoleteSet.add(rel);
      }
    }
    // --prune: force full-surface cleanup of a manifest-less old install.
    // Removes any .opencode/ file not in the new pack (except runtime/deps).
    if (opts.prune) {
      const projectFiles = walkFilesRel(path.join(projectPath, '.opencode'), projectPath);
      let keptUser = 0;
      for (const rel of projectFiles) {
        if (packFileSet.has(rel)) continue;
        if (PRUNE_KEEP.has(rel)) continue;
        if (PRUNE_KEEP_PREFIXES.some((p) => rel.startsWith(p))) continue;
        if (!opts.pruneAll && PRUNE_KEEP_USER.some((p) => rel.startsWith(p))) { keptUser++; continue; }
        obsoleteSet.add(rel);
      }
      if (keptUser > 0) {
        console.log('');
        console.log('[UPGRADE] --prune dejo ' + keptUser + ' archivo(s) en agents/commands/plugins/tools');
        console.log('          (pueden ser tuyos). Para limpiarlos tambien: --prune-all');
      }
    }
    const obsolete = [...obsoleteSet].sort();
    if (obsolete.length > 0) {
      const n = pruneFiles(projectPath, obsolete);
      console.log('');
      console.log(DASH);
      console.log('[UPGRADE] Instalacion existente: ' + n + ' archivo(s) del pack obsoletos eliminados');
      console.log(DASH);
      for (const rel of obsolete.slice(0, 20)) console.log('  - ' + rel);
      if (obsolete.length > 20) console.log('  ... y ' + (obsolete.length - 20) + ' mas');
    } else if (wasInstalled) {
      console.log('');
      console.log('[UPGRADE] Instalacion existente detectada: sin archivos del pack obsoletos.');
      if (!oldManifest) {
        console.log('          (sin manifest previo: limpia los obsoletos de una version vieja');
        console.log('           con --prune; de aqui en mas es automatico)');
      }
    }
  }

  // ============================================================
  // FASE 3: SKILLS (viven dentro de .opencode/, ya copiadas en la fase 2)
  // ============================================================
  console.log('');
  console.log(DASH);
  console.log('[3/7] Skills (' + pkSkills + ' en .opencode/skills/)...');
  console.log(DASH);
  console.log('  [OK] Copiadas con .opencode/ en la fase 2 (ruta nativa de opencode V2).');
  // --- .agents/skills: skills propias + residuo de instalaciones viejas ---
  // Hasta v0.4 el pack copiaba sus skills a .agents/skills. Tras migrar a
  // .opencode/skills (ruta nativa V2) esas copias quedan TAPADAS (la nativa gana),
  // pero ocupan disco y pueden confundir al modelo. Regla:
  //   - el manifest prueba que el archivo lo instalo el pack -> se borra (seguro)
  //   - mismo nombre que una skill del pack, sin prueba -> se avisa; con
  //     --migrate-skills se mueve a .agents/.migrated-skills/<fecha>/ (reversible)
  //   - nombre distinto -> es tuya: se conserva y se reporta
  const packSkillsDir = path.join(packPath, '.opencode', 'skills');
  let packNames = new Set();
  try {
    packNames = new Set(fs.readdirSync(packSkillsDir, { withFileTypes: true })
      .filter(e => e.isDirectory()).map(e => e.name));
  } catch { /* best effort */ }

  const legacySkillsDir = path.join(projectPath, '.agents', 'skills');
  let legacyCustom = [];
  if (fs.existsSync(legacySkillsDir)) {
    const ownedByManifest = new Set(
      (oldManifest || [])
        .filter(rel => rel.startsWith('.agents/skills/'))
        .map(rel => rel.split('/')[2])
        .filter(Boolean)
    );
    let entries = [];
    try {
      entries = fs.readdirSync(legacySkillsDir, { withFileTypes: true })
        .filter(e => e.isDirectory() && !e.name.startsWith('.'));
    } catch { /* best effort */ }

    const stale = entries.filter(e => ownedByManifest.has(e.name));
    const collide = entries.filter(e => !ownedByManifest.has(e.name) && packNames.has(e.name));
    legacyCustom = entries.filter(e => !packNames.has(e.name)).map(e => e.name).sort();

    for (const e of stale) {
      try { fs.rmSync(path.join(legacySkillsDir, e.name), { recursive: true, force: true }); } catch { /* best effort */ }
    }
    if (stale.length > 0) {
      console.log('  [OK] ' + stale.length + ' skill(s) viejas del pack eliminadas de .agents/skills (el manifest probo que eran del pack).');
    }

    if (collide.length > 0) {
      if (opts.migrateSkills) {
        const dest = path.join(projectPath, '.agents', '.migrated-skills', new Date().toISOString().slice(0, 10));
        fs.mkdirSync(dest, { recursive: true });
        let moved = 0;
        for (const e of collide) {
          try { fs.renameSync(path.join(legacySkillsDir, e.name), path.join(dest, e.name)); moved++; } catch { /* best effort */ }
        }
        console.log('  [OK] ' + moved + ' skill(s) tapadas movidas a .agents/.migrated-skills/ (recuperables; opencode no las lee ahi).');
      } else {
        console.log('  [WARN] ' + collide.length + ' skill(s) en .agents/skills tienen el mismo nombre que una del pack:');
        console.log('         ' + collide.slice(0, 8).map(e => e.name).join(', ') + (collide.length > 8 ? ', ...' : ''));
        console.log('         Gana la version del pack (ruta nativa). Para limpiarlas: --migrate-skills');
      }
    }

    if (legacyCustom.length > 0) {
      console.log('  [INFO] Skills propias en .agents/skills conservadas (' + legacyCustom.length + '): ' +
        legacyCustom.slice(0, 8).join(', ') + (legacyCustom.length > 8 ? ', ...' : '') +
        ' (se anuncian y /route las puntua)');
    }
  }

  // --- Auto-limpieza de anidados ---
  // The historical bug (copy <dir> against an existing <dir>) left
  // .opencode/.opencode and .agents/.agents in installed projects. The pack
  // never contains those paths, so they are always residue.
  for (const nested of ['.opencode/.opencode', '.agents/.agents']) {
    const junk = path.join(projectPath, nested);
    if (fs.existsSync(junk)) {
      const n = countFilesDeep(junk);
      try { fs.rmSync(junk, { recursive: true, force: true }); } catch { /* SilentlyContinue */ }
      if (!fs.existsSync(junk)) {
        console.log('  [OK] Limpieza: ' + nested + ' eliminado (' + n + ' archivos residuales del bug de copia)');
      }
    }
  }

  // --- Skills propias del proyecto (no vienen del pack): NUNCA se borran ---
  let customSkills = [];
  try {
    const projSkillsDir = path.join(projectPath, '.opencode', 'skills');
    const nativeCustom = fs.readdirSync(projSkillsDir, { withFileTypes: true })
      .filter(e => e.isDirectory() && !packNames.has(e.name))
      .map(e => e.name);
    customSkills = [...new Set([...nativeCustom, ...legacyCustom])].sort();
  } catch { /* best effort */ }
  if (customSkills.length > 0) {
    console.log('  [INFO] Skills propias del proyecto conservadas (' + customSkills.length + '): ' +
      customSkills.slice(0, 8).join(', ') + (customSkills.length > 8 ? ', ...' : ''));
  }

  // ============================================================
  // FASE 4: ESTRUCTURA DOCS
  // ============================================================
  if (!opts.skipDocs) {
    console.log('');
    console.log(DASH);
    console.log('[4/7] Estructura docs/...');
    console.log(DASH);

    const docFolders = [
      'docs',
      'docs/audits',
      'docs/instincts',
      'docs/memory',
      'docs/plans',
      'docs/prds',
      'docs/reports',
      'docs/sessions',
      'docs/state',
    ];

    for (const folder of docFolders) {
      const dest = path.join(projectPath, folder);
      if (!fs.existsSync(dest)) {
        try {
          fs.mkdirSync(dest, { recursive: true });
          console.log('  [OK] ' + folder + '/');
          copied++;
        } catch (e) {
          console.log('  [ERROR] ' + folder + '/ - ' + firstLine(e.message));
          errors++;
        }
      } else {
        console.log('  [SKIP] ' + folder + '/ (ya existe)');
        skipped++;
      }
    }

    // Copy .gitkeep files that exist in the pack docs tree
    const gitkeepSource = path.join(packPath, 'docs');
    const gitkeeps = [];
    const walkGitkeep = (d) => {
      let entries;
      try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const full = path.join(d, e.name);
        if (e.isSymbolicLink()) continue;
        if (e.isDirectory()) walkGitkeep(full);
        else if (e.name === '.gitkeep') gitkeeps.push(full);
      }
    };
    walkGitkeep(gitkeepSource);
    for (const gk of gitkeeps) {
      const relativePath = path.relative(gitkeepSource, gk);
      const destGk = path.join(projectPath, 'docs', relativePath);
      const destDir = path.dirname(destGk);
      if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
      if (!fs.existsSync(destGk)) fs.copyFileSync(gk, destGk);
    }

    // Memory digest docs (generated DIGEST.md stays gitignored).
    const memoryReadme = path.join(packPath, 'docs', 'memory', 'README.md');
    const memoryDest = path.join(projectPath, 'docs', 'memory', 'README.md');
    if (fs.existsSync(memoryReadme) && !fs.existsSync(memoryDest)) {
      fs.mkdirSync(path.dirname(memoryDest), { recursive: true });
      fs.copyFileSync(memoryReadme, memoryDest);
      console.log('  [OK] docs/memory/README.md');
    }

    // Copy PROJECT.md WITHOUT the pack's "## Recent Activity" history: that
    // history is the pack's, not the project's, and project-init --refresh
    // fills it later with the project's real files.
    const projectSrc = path.join(packPath, 'docs', 'PROJECT.md');
    const projectDest = path.join(projectPath, 'docs', 'PROJECT.md');
    if (fs.existsSync(projectSrc)) {
      if (!fs.existsSync(projectDest)) {
        copyItemSafe(projectSrc, projectDest, 'docs/PROJECT.md', true);
      } else {
        console.log('  [SKIP] docs/PROJECT.md (ya existe en destino)');
        skipped++;
      }
      if (fs.existsSync(projectDest)) {
        try {
          let raw = readText(projectDest);
          if (raw === null) raw = '';
          const marker = '## Recent Activity';
          const idx = raw.toLowerCase().indexOf(marker.toLowerCase());
          if (idx >= 0) {
            const eol = raw.includes('\r\n') ? '\r\n' : '\n';
            const head = raw.slice(0, idx).replace(/[ \r\n]+$/, '');
            const clean = head + eol + eol + marker + eol +
              '<!-- auto-managed: appended by project-init.js. Do not edit by hand. -->' + eol + eol +
              '<!-- (no activity detected yet) -->' + eol;
            fs.writeFileSync(projectDest, clean, 'utf8');
          }
        } catch (e) {
          console.log('  [WARN] no se pudo recortar PROJECT.md: ' + firstLine(e.message));
        }
      }
    }
  } else {
    console.log('');
    console.log(DASH);
    console.log('[4/7] Estructura docs/ (OMITIDO)');
    console.log(DASH);
  }

  // ============================================================
  // FASE 5: REGENERAR COUNTS + INDICES DEL PROYECTO INSTALADO
  // ============================================================
  console.log('');
  console.log(DASH);
  console.log('[5/7] Regenerando conteos e indices...');
  console.log(DASH);

  // The READMEs are copied from the pack with the MASTER numbers. Without
  // regenerating them, a filtered project would claim "59 agents" when it has
  // 33. counts.js --update only touches files that carry the markers.
  const countsScript = path.join(projectPath, '.opencode', 'bin', 'counts.js');
  const countTargets = [
    path.join(projectPath, '.opencode', 'README.md'),
    path.join(projectPath, '.opencode', 'manual', 'README.md'),
  ].filter(f => fs.existsSync(f));
  if (fs.existsSync(countsScript) && countTargets.length > 0) {
    const err = spawnNodeQuiet([countsScript, '--update', ...countTargets], projectPath);
    if (err) {
      console.log('  [WARN] No pude regenerar los conteos: ' + firstLine(err.message));
    } else {
      console.log('  [OK] Conteos (## Counts) regenerados para este proyecto');
      copied++;
    }
  } else {
    console.log('  [SKIP] counts.js o ficheros destino no encontrados');
    skipped++;
  }

  // AGENTS_INDEX.md and .agents/skills/INDEX.md scan the disk: their footer
  // `**Total**: N` is a real number. Copied from the pack they would carry
  // the MASTER total and lie in a filtered project.
  const indexBuilders = [
    path.join(projectPath, '.opencode', 'bin', 'build-agents-index.js'),
    path.join(projectPath, '.opencode', 'bin', 'build-skills-index.js'),
  ].filter(f => fs.existsSync(f));
  if (indexBuilders.length > 0) {
    let err = null;
    for (const b of indexBuilders) {
      err = spawnNodeQuiet([b], projectPath);
      if (err) break;
    }
    if (err) {
      console.log('  [WARN] No pude regenerar los indices: ' + firstLine(err.message));
    } else {
      console.log('  [OK] Indices regenerados (AGENTS_INDEX, skills/INDEX)');
      copied++;
    }
  } else {
    console.log('  [SKIP] generadores de indices no encontrados');
    skipped++;
  }

  // Re-pin skills-lock.json for THIS project: custom skills and stack-filtered
  // agents make the pack's lockfile drift, so verify-lockfile would fail
  // downstream. Mirrors the counts/index regeneration above.
  const lockScript = path.join(projectPath, '.opencode', 'bin', 'verify-lockfile.js');
  if (fs.existsSync(lockScript)) {
    // Check first: only rewrite when there is real drift, so a 2nd run is a
    // no-op (the lockfile carries a timestamp that would churn otherwise).
    if (runNodeStatus([lockScript], projectPath) === 0) {
      console.log('  [OK] skills-lock.json ya consistente');
    } else {
      const fixStatus = runNodeStatus([lockScript, '--fix'], projectPath);
      if (fixStatus === 0) {
        console.log('  [OK] skills-lock.json re-pinneado para este proyecto');
        copied++;
      } else {
        console.log('  [WARN] No pude re-pinnear skills-lock.json (exit ' + fixStatus + ')');
      }
    }
  } else {
    console.log('  [SKIP] verify-lockfile.js no encontrado');
    skipped++;
  }

  // ============================================================
  // FASE 5b: GIT HOOKS (pre-commit gate)
  // ============================================================
  if (opts.hooks) {
    const hooksResult = installGitHooks(projectPath);
    if (hooksResult === 'installed') console.log('  [OK] core.hooksPath = .githooks (pre-commit activo)');
    else if (hooksResult === 'already') console.log('  [OK] core.hooksPath = .githooks (ya activo)');
    else if (hooksResult.indexOf('kept:') === 0) console.log('  [SKIP] core.hooksPath propio: ' + hooksResult.slice(5) + ' (no lo piso)');
    else if (hooksResult === 'no-git') console.log('  [SKIP] sin .git: hooks no instalados');
    else console.log('  [WARN] no pude configurar core.hooksPath');
  } else {
    console.log('  [SKIP] git hooks (--no-hooks)');
  }

  // ============================================================
  // FASE 6: INSTALAR DEPENDENCIAS NPM
  // ============================================================
  const installPkgPath = path.join(projectPath, '.opencode', 'package.json');
  let installDeps = {};
  try { installDeps = JSON.parse(fs.readFileSync(installPkgPath, 'utf8')).dependencies || {}; } catch {}
  if (!opts.skipInstall && Object.keys(installDeps).length === 0) {
    console.log('');
    console.log(DASH);
    console.log('[6/7] Sin dependencias npm declaradas: skip.');
    console.log(DASH);
    skipped++;
  } else if (!opts.skipInstall) {
    console.log('');
    console.log(DASH);
    console.log('[6/7] Instalando plugins npm...');
    console.log(DASH);

    const opencodeDir = path.join(projectPath, '.opencode');
    const packageJson = path.join(opencodeDir, 'package.json');

    if (fs.existsSync(packageJson)) {
      console.log('  Ejecutando npm install...');
      const r = spawnSync('npm', ['install', '--silent'], {
        cwd: opencodeDir,
        stdio: 'ignore',
        shell: process.platform === 'win32',
      });
      // Verificacion dura: sin node_modules, los tools (.opencode/tools/*.ts)
      // no resuelven @opencode-ai/plugin y el chat del desktop MUERE EN
      // SILENCIO (ERR_MODULE_NOT_FOUND en prompt_async, sin error en la UI).
      // No basta con confiar en el codigo de salida de npm: comprobamos las
      // dependencias declaradas una por una con el mismo script del pack.
      const installScript = path.join(opencodeDir, 'bin', 'install-plugins.js');
      const depsOk = fs.existsSync(installScript) &&
        runNodeStatus([installScript, '--check'], opencodeDir) === 0;
      if (r.error) {
        console.log('  [ERROR] Fallo npm install: ' + firstLine(r.error.message));
        console.log('          Repara con: cd "' + opencodeDir + '" && npm install');
        errors++;
      } else if (r.status === 0 && depsOk) {
        console.log('  [OK] Plugins instalados correctamente');
        copied++;
      } else if (!depsOk) {
        console.log('  [ERROR] Dependencias de .opencode/node_modules AUSENTES o incompletas.');
        console.log('          Sin ellas, el chat puede NO responder (los tools importan');
        console.log('          @opencode-ai/plugin) y el desktop no muestra el error.');
        console.log('          Repara con: cd "' + opencodeDir + '" && npm install');
        errors++;
      } else {
        console.log('  [WARN] npm termino con codigo: ' + r.status);
      }
    } else {
      console.log('  [SKIP] package.json no encontrado');
      skipped++;
    }
  } else {
    console.log('');
    console.log(DASH);
    console.log('[6/7] Instalacion npm (OMITIDA)');
    console.log(DASH);
  }

  // ============================================================
  // FASE 6b: GRAFO DE CODIGO (GRAPHIFY, OPCIONAL)
  // ============================================================
  if (opts.graph) {
    console.log('');
    console.log(DASH);
    console.log('[6b/7] Grafo de codigo (Graphify, opcional)...');
    console.log(DASH);
    const graphScript = path.join(projectPath, '.opencode', 'bin', 'graphify-init.js');
    if (!fs.existsSync(graphScript)) {
      console.log('  [SKIP] graphify-init.js no encontrado');
    } else {
      const g = spawnSync(process.execPath, [graphScript, '--project', projectPath], {
        cwd: projectPath, encoding: 'utf8', timeout: 600000,
      });
      const gOut = ((g.stdout || '') + (g.stderr || '')).trim();
      if (g.error && g.error.code === 'ETIMEDOUT') {
        console.log('  [WARN] Graphify tardo mas de 10 min; corre /graphify en la primera sesion.');
      } else if (g.status === 0) {
        const lines = gOut.split(/\r?\n/).filter(l => l.indexOf('[OK]') >= 0 || l.indexOf('skipped') >= 0);
        for (const l of lines.slice(-3)) console.log('  ' + l.trim());
        if (lines.length === 0) console.log('  [SKIP] Graphify no disponible (el pack funciona sin el)');
      } else {
        console.log('  [SKIP] Graphify no disponible (opcional): ' + firstLine(gOut));
      }
    }
  } else {
    console.log('');
    console.log(DASH);
    console.log('[6b/7] Grafo de codigo (OMITIDO: --no-graph)');
    console.log(DASH);
  }

  // ============================================================
  // FASE 7: VERIFICACION FINAL + RESUMEN
  // ============================================================
  console.log('');
  console.log(DASH);
  console.log('[7/7] Verificacion final...');
  console.log(DASH);

  // Minimum agent count depends on filtering:
  //   filtered   -> core + detected stack (>= 30)
  //   unfiltered -> the full catalog (59, min 55)
  const agentsMin = agentsToDrop.length > 0 ? 30 : 55;

  const checks = [
    { rel: '.opencode/agents', name: 'Agents', min: agentsMin },
    { rel: '.opencode/commands', name: 'Commands', min: 50 },
    { rel: '.opencode/skills', name: 'Skills', min: 55, dirs: true },
    { rel: '.opencode/plugins', name: 'Plugins', min: 1 },
    { rel: '.opencode/bin', name: 'CLI Scripts', min: 10 },
    { rel: '.opencode/manual', name: 'Manual', min: 5 },
    { rel: '.opencode/templates', name: 'Templates', min: 1 },
    { rel: 'opencode.json', name: 'Config (MCPs)', min: 1 },
  ];

  let allGood = true;
  for (const check of checks) {
    const fullPath = path.join(projectPath, check.rel);
    if (fs.existsSync(fullPath)) {
      // Skills are counted by folder: counting files would include every
      // skill's assets and paint a number larger than the real skill count.
      const isDir = fs.statSync(fullPath).isDirectory();
      const count = !isDir ? 1 : (check.dirs ? countDirs(fullPath) : countFilesDeep(fullPath));
      const good = count >= check.min;
      console.log('  ' + (good ? '[OK]' : '[WARN]') + ' ' + check.name + ': ' + count + ' archivos (min: ' + check.min + ')');
      if (!good) allGood = false;
    } else {
      console.log('  [FAIL] ' + check.name + ': No encontrado');
      allGood = false;
    }
  }

  // Verify symlinks are absent (smoke-test asserts this too)
  const legacyLinks = ['.opencode/agent', '.opencode/skill'].filter(rel => fs.existsSync(path.join(projectPath, rel)));
  if (legacyLinks.length === 0) {
    console.log('  [OK] Sin junctions legacy (.opencode/agent, .opencode/skill ausentes)');
  } else {
    console.log('  [FAIL] Junctions legacy detectados: ' + legacyLinks.join(', '));
    allGood = false;
  }

  const mcpConfig = path.join(projectPath, 'opencode.json');
  if (fs.existsSync(mcpConfig)) {
    const mcpNames = mcpNamesOf(mcpConfig);
    console.log('  [OK] MCPs configurados: ' + mcpNames.length + ' (' + mcpNames.join(', ') + ')');
  }

  // Record the pack-managed files actually installed, for the next upgrade.
  writeManifest(projectPath, installedPackFiles(projectPath, packFileSet));

  console.log('');
  console.log(SEP);
  console.log('   RESUMEN');
  console.log(SEP);
  console.log('');
  console.log('  Copiados:  ' + copied + ' elementos');
  console.log('  Omitidos:  ' + skipped + ' elementos');
  console.log('  Errores:   ' + errors + ' elementos');
  console.log('');

  if (allGood && errors === 0) {
    const finAgents = countMd(path.join(projectPath, '.opencode', 'agents'));
    const finCommands = countMd(path.join(projectPath, '.opencode', 'commands'));
    const finSkills = countDirs(path.join(projectPath, '.opencode', 'skills'));
    const finMcpNames = mcpNamesOf(mcpConfig);
    const filterText = agentsToDrop.length > 0
      ? "(filtrados por stack '" + detectedStack + "'; " + agentsToDrop.length + ' de lenguaje descartados)'
      : '(biblioteca completa)';

    console.log('  [EXITO] Pack instalado correctamente!');
    console.log('');
    console.log('  Contenido instalado:');
    console.log('    - ' + finAgents + ' agents ' + filterText);
    console.log('    - ' + finCommands + ' slash commands');
    console.log('    - ' + finSkills + ' skills (todas; no se filtran)');
    console.log('    - ' + finMcpNames.length + ' MCPs' + (finMcpNames.length ? ' (' + finMcpNames.join(', ') + ')' : '') +
      '  | anydoc y el resto: opt-in via /mcp-on');
    console.log('    - CLI scripts de validacion y utilidades');
    console.log('    - Plugins (dcp)');
    console.log('    - Manual completo');
    console.log('    - Templates y estructura docs');
    if (customSkills.length > 0) {
      console.log('    - ' + customSkills.length + ' skill(s) propias del proyecto conservadas');
    }
    console.log('    - Manifest de upgrade: .opencode/.pack-manifest.json');
    console.log('    - Memoria acotada: /session-start lee docs/memory/DIGEST.md; /session-end la poda');
    if (opts.hooks) console.log('    - Pre-commit: .githooks/pre-commit (SKIP_PACK_HOOKS=1 para saltar)');
    if (opts.graph) console.log('    - Graphify: auto al instalar (uv o python/pip); /graphify para refrescar');
    if (wasInstalled) console.log('      (re-instalacion: pack reemplazado, skills intactas, obsoletos limpiados)');
    console.log('');
    console.log('  Ciclo Spec-Driven disponible desde el minuto 1:');
    console.log('    /prd -> /plan -> /tasks -> /verify -> /audit-report');
    console.log('');
    console.log('  Siguiente paso:');
    console.log('    cd ' + projectPath);
    console.log('    opencode .');
    console.log('');
    console.log('  Ejemplos de uso:');
    console.log('    "Crea una app SaaS con login y pagos"');
    console.log('    "Deploy a Vercel"');
    console.log('    "Crea app movil con React Native"');
  } else {
    console.log('  [AVISO] Instalacion completada, pero la verificacion final dio advertencias');
    console.log('  Revisa los [WARN]/[FAIL] de arriba');
  }

  console.log('');
  console.log(SEP);
  // A failed copy/merge must be visible to scripts and CI, not just in the log.
  if (errors > 0) process.exitCode = 1;
}

try {
  main();
} catch (e) {
  console.log('[ERROR] ' + firstLine(e && e.message ? e.message : e));
  process.exit(1);
}

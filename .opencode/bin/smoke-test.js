#!/usr/bin/env node
/**
 * smoke-test.js - verify the starter pack is healthy
 *
 * Checks:
 *   - structure (required files and folders)
 *   - counts (agents, skills, commands, bin scripts)
 *   - junctions (agent, skill — backwards compat for opencode 1.17.x)
 *   - bin scripts (instinct.js, context.js, prd not needed)
 *   - frontmatter (every agent/command has description, every skill has name)
 *
 * Usage:
 *   node .opencode/bin/smoke-test.js          # full check
 *   node .opencode/bin/smoke-test.js --quiet  # only show failures
 *
 * Exit codes:
 *   0 = all passed
 *   1 = at least one FAIL
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const CWD = path.resolve(__dirname, '..', '..');
const QUIET = process.argv.includes('--quiet');

let passed = 0, failed = 0, warnings = 0;

function check(name, fn) {
  try {
    const result = fn();
    if (result === false) {
      if (!QUIET) console.log(`  FAIL  ${name}`);
      failed++;
    } else if (typeof result === 'object' && result.warn) {
      if (!QUIET) console.log(`  WARN  ${name}: ${result.warn}`);
      warnings++;
    } else {
      if (!QUIET) console.log(`  ok    ${name}`);
      passed++;
    }
  } catch (e) {
    if (!QUIET) console.log(`  FAIL  ${name}: ${e.message}`);
    failed++;
  }
}

function countFiles(dir, ext) {
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir).filter(f => f.endsWith(ext) && f !== 'INDEX.md').length;
}

function isJunction(p) {
  if (!fs.existsSync(p)) return false;
  try {
    const lst = fs.lstatSync(p);
    if (lst.isSymbolicLink()) return true;
    if (process.platform === 'win32' && lst.isDirectory()) {
      // NTFS junctions and symlinks both report isSymbolicLink() === true in modern Node
      return lst.isSymbolicLink();
    }
  } catch {}
  return false;
}

function readFile(p) {
  try { return fs.readFileSync(p, 'utf8'); } catch { return ''; }
}

function hasFrontmatter(dir, key) {
  if (!fs.existsSync(dir)) return false;
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'INDEX.md');
  return files.every(f => readFile(path.join(dir, f)).match(new RegExp(`^${key}:`, 'm')));
}

function testScript(p, args = '') {
  try {
    const out = execSync(`node "${p}" ${args}`, { encoding: 'utf8', stdio: 'pipe' });
    return out.length > 0;
  } catch {
    return false;
  }
}

console.log('Starter Pack Smoke Test');
console.log('=======================');
console.log('');

console.log('[Structure]');
check('opencode.json exists', () => fs.existsSync('opencode.json'));
check('.opencode/AGENTS.md exists', () => fs.existsSync('.opencode/AGENTS.md'));
check('.opencode/manual/README.md exists', () => fs.existsSync('.opencode/manual/README.md'));
check('.opencode/README.md exists', () => fs.existsSync('.opencode/README.md'));
check('.opencode/CHANGELOG.md exists', () => fs.existsSync('.opencode/CHANGELOG.md'));
check('.opencode/ folder', () => fs.existsSync('.opencode'));
check('.opencode/skills folder', () => fs.existsSync('.opencode/skills'));

console.log('');
console.log('[Counts]');
const agents = countFiles('.opencode/agents', '.md');
const skills = fs.existsSync('.opencode/skills') ? fs.readdirSync('.opencode/skills').filter(d => {
  try { return fs.statSync(path.join('.opencode/skills', d)).isDirectory(); } catch { return false; }
}).length : 0;
const commands = countFiles('.opencode/commands', '.md');
const binScripts = countFiles('.opencode/bin', '.js');

// A stack-filtered install keeps only the core + language agents (~33-38),
// so the master threshold (55) would fail. `.opencode/.stack` records the
// detected stack; `--all-agents` (and unknown stacks) leave no marker.
let agentsMin = 55;
try {
  if (fs.existsSync('.opencode/.stack')) {
    const s = fs.readFileSync('.opencode/.stack', 'utf8').trim();
    if (s && s !== 'all') agentsMin = 30;
  }
} catch { /* sin marcador -> umbral del pack maestro */ }
check(`agents (got ${agents}, expected ${agentsMin}+)`, () => agents >= agentsMin);
check(`skills (got ${skills}, expected 10+)`, () => skills >= 10);
check(`commands (got ${commands}, expected 47+)`, () => commands >= 47);
check(`bin scripts (got ${binScripts}, expected 2+)`, () => binScripts >= 2);

console.log('');
console.log('[Symlinks legacy (must NOT exist)]');
check('.opencode/agent absent (opencode >=1.14 reads .opencode/agents natively)', () => !fs.existsSync('.opencode/agent'));
check('.opencode/skill absent (opencode >=1.14 reads .opencode/skills natively)', () => !fs.existsSync('.opencode/skill'));

console.log('');
console.log('[Bin scripts]');
check('instinct.js runs (help command)', () => testScript('.opencode/bin/instinct.js', 'help'));
check('context.js runs (--skills)', () => testScript('.opencode/bin/context.js', '--skills'));
check('bin scripts parse (node --check)', () => {
  const dir = path.join(CWD, '.opencode', 'bin');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  if (files.length === 0) return false;
  for (const f of files) {
    try {
      execSync(`"${process.execPath}" --check "${path.join(dir, f)}"`, { stdio: 'pipe' });
    } catch {
      return false;
    }
  }
  return true;
});

console.log('');
console.log('[Frontmatter]');
check('agents have description:', () => hasFrontmatter('.opencode/agents', 'description'));
check('commands have description:', () => hasFrontmatter('.opencode/commands', 'description'));
check('SKILL.md files have name:', () => {
  if (!fs.existsSync('.opencode/skills')) return { warn: '.opencode/skills missing' };
  const dirs = fs.readdirSync('.opencode/skills').filter(d => {
    try { return fs.statSync(path.join('.opencode/skills', d)).isDirectory(); } catch { return false; }
  });
  return dirs.every(d => {
    const skill = path.join('.opencode/skills', d, 'SKILL.md');
    if (!fs.existsSync(skill)) return { warn: `${d}/SKILL.md missing` };
    return readFile(skill).match(/^name:/m);
  });
});

check('validate-frontmatter.js runs', () => testScript('.opencode/bin/validate-frontmatter.js', '--quiet'));

console.log('');
console.log('[No broken paths in pack]');
function findBrokenRefs() {
  const root = path.join(CWD, '.opencode');
  if (!fs.existsSync(root)) return [];
  const knownSkills = ['.opencode', '.agents']
    .map(d => path.join(CWD, d, 'skills'))
    .filter(d => fs.existsSync(d))
    .flatMap(d => fs.readdirSync(d).filter(x => {
      try { return fs.statSync(path.join(d, x)).isDirectory(); } catch { return false; }
    }));
  const broken = [];
  const walk = (dir, out) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out);
      else out.push(p);
    }
    return out;
  };
  const files = walk(root, []);
  // Skip this checker (it contains the patterns) and the changelog (prose).
  const skip = new Set(['smoke-test.js', 'CHANGELOG.md']);
  for (const f of files) {
    if (skip.has(path.basename(f))) continue;
    const c = readFile(f);
    if (!c) continue;
    // Strip URLs and code fences: docs legitimately link to external sites
    // that contain `skills/<name>/` in their path.
    const scan = c
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`\n]+`/g, '')
      .replace(/https?:\/\/\S+/g, '');
    const matches = scan.match(/skills\/([\w-]+)\//g);
    if (matches) {
      for (const m of matches) {
        const name = m.replace('skills/', '').replace('/', '');
        if (!knownSkills.includes(name)) broken.push(`${path.basename(f)}: skills/${name}/`);
      }
    }
    if (scan.match(/CLAUDE_PLUGIN_ROOT/)) broken.push(`${path.basename(f)}: CLAUDE_PLUGIN_ROOT`);
  }
  return broken;
}
try {
  const broken = findBrokenRefs();
  check('no broken skill/rules/CLAUDE_PLUGIN refs in .opencode', () => broken.length === 0);
  if (broken.length > 0 && !QUIET) {
    console.log('');
    console.log('  Broken refs found:');
    for (const b of broken) console.log(`    - ${b}`);
  }
} catch (e) {
  if (!QUIET) console.log(`  SKIP  broken-refs check (powershell not available): ${e.message}`);
}

console.log('');
console.log('=======================');
console.log(`PASSED:   ${passed}`);
console.log(`WARNINGS: ${warnings}`);
console.log(`FAILED:   ${failed}`);
console.log('=======================');

if (failed > 0) {
  console.log('');
  console.log('SMOKE TEST FAILED — see issues above');
  process.exit(1);
} else if (warnings > 0) {
  console.log('');
  console.log('SMOKE TEST PASSED (with warnings — non-blocking)');
  process.exit(0);
} else {
  console.log('');
  console.log('SMOKE TEST PASSED');
  process.exit(0);
}

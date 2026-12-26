#!/usr/bin/env node
/**
 * installer-test.js - verifies init-opencode.js breaks nothing
 *
 * WHY THIS EXISTS
 *   init-opencode.js installs the 102-skill / 68-agent / 73-command pack into
 *   another project. The risks are the historical ones (nesting, over-filter,
 *   destructive merge), so this suite runs the Node installer from Node with
 *   zero dependencies and adapted assertions.
 *
 * Usage: node installer-test.js [--quiet] [--json] [--only=t1..t11]
 *   --only runs one scenario (debugging a single failure without the 5-min suite).
 *
 * Scenarios:
 *   T1  clean install (flutter filter) -> 0 orphans, .stack, all skills, no
 *       nesting, regenerated counts, smoke-test PASS
 *   T2  conservative merge -> does NOT overwrite .gitignore / opencode.json
 *   T3  idempotency -> 2nd run changes nothing (gitignore / opencode.json /
 *       skills-lock.json stable), no nesting
 *   T4  --all-agents -> 68 agents, no .stack marker
 *   T5  bad --pack-path -> fails cleanly, installs nothing half-way
 *   T6  stack not detected -> keeps all 68 agents and all pack skills
 *   T7  scaffolders produce valid frontmatter and refresh ## Counts
 *   T8  upgrade in-place -> replaces pack files, keeps project skills, prunes
 *       obsolete pack files via the manifest (never touches user files)
 *   T10 migration of stale pack skills in .agents/skills (manifest-owned vs user)
 *
 * Scratch projects live under os.tmpdir() (never inside the repo) and are
 * removed when the run ends. The installer is invoked as
 *   child_process.execFileSync(process.execPath, [...])
 * so this suite works anywhere Node runs.
 *
 * Usage:
 *   node .opencode/bin/installer-test.js           # full report
 *   node .opencode/bin/installer-test.js --json    # machine readable
 *   node .opencode/bin/installer-test.js --quiet   # summary only
 *
 * Exit codes:
 *   0 = all checks passed
 *   1 = at least one check failed (or init-opencode.js is missing)
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const PACK = path.resolve(__dirname, '..', '..');
const INIT = path.join(PACK, 'init-opencode.js');
// Windows can hold a handle on a temp dir for a moment after the child exits
// (antivirus, indexer). Retry instead of crashing the whole gate.
function rmrf(dir) {
  for (let i = 0; i < 6; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return true;
    } catch {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
  return false;
}

const WORK = path.join(os.tmpdir(), 'opencode', 'installer-test-' + process.pid);

const AS_JSON = process.argv.includes('--json');
const QUIET = process.argv.includes('--quiet');

// Real catalog of `open`, derived from the pack itself (never hardcode: the
// catalog grows and shrinks, and a stale constant turns this gate red for the
// wrong reason).
const countDirs = (dir, marker) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(dir, d.name, marker))).length
    : 0;
const countFiles = (dir, ext) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).length : 0;
const EXPECT_AGENTS_ALL = countFiles(path.join(PACK, '.opencode', 'agents'), '.md');
const EXPECT_COMMANDS = countFiles(path.join(PACK, '.opencode', 'commands'), '.md');
const EXPECT_SKILLS = countDirs(path.join(PACK, '.opencode', 'skills'), 'SKILL.md');

const results = [];
let pass = 0;
let fail = 0;
let scenario = '';

function ok(msg) {
  results.push({ scenario, msg, ok: true });
  pass++;
  if (!QUIET && !AS_JSON) console.log('  PASS  ' + msg);
}

function bad(msg) {
  results.push({ scenario, msg, ok: false });
  fail++;
  if (!QUIET && !AS_JSON) console.log('  FAIL  ' + msg);
}

function head(msg) {
  scenario = msg;
  if (!QUIET && !AS_JSON) {
    console.log('');
    console.log('=== ' + msg + ' ===');
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Fresh project dir; the marker file is written BEFORE init so that
 *  stack detection sees the real stack of the project. Pass marker=null to
 *  simulate a project with NO recognizable stack. */
function newProject(dir, marker = 'pubspec.yaml') {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  if (marker) fs.writeFileSync(path.join(dir, marker), 'name: x\n');
  return dir;
}

function runInit(p, extraArgs = []) {
  try {
    execFileSync(process.execPath, [
      INIT, '--project-path', p, '--skip-install', '--skip-docs', '--force', ...extraArgs,
    ], { cwd: PACK, stdio: 'pipe', encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  } catch (e) {
    throw new Error('init devolvio exit ' + e.status + (e.stdout ? '\n' + e.stdout : ''));
  }
}

function readFile(p) {
  try { return fs.readFileSync(p, 'utf8'); } catch { return ''; }
}

function listMd(dir) {
  try { return fs.readdirSync(dir).filter(f => f.endsWith('.md')); } catch { return []; }
}

function skillDirs(p) {
  const d = path.join(p, '.opencode', 'skills');
  try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()); } catch { return []; }
}

/** Commands whose frontmatter `agent:` points at a missing agent. */
function getOrphans(p) {
  const agents = new Set(listMd(path.join(p, '.opencode', 'agents')).map(f => f.replace(/\.md$/, '')));
  const bad = [];
  for (const f of listMd(path.join(p, '.opencode', 'commands'))) {
    const raw = readFile(path.join(p, '.opencode', 'commands', f));
    const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
    if (!m) continue;
    const a = /^\s*agent:\s*(\S+)/m.exec(m[1]);
    if (!a) continue;
    const name = a[1].trim();
    if (name === 'build') continue;
    if (!agents.has(name)) bad.push(f.replace(/\.md$/, '') + ' -> ' + name);
  }
  return bad;
}

function testSmoke(p) {
  let out = '';
  try {
    out = execFileSync(process.execPath, [path.join(p, '.opencode', 'bin', 'smoke-test.js')], {
      cwd: p, encoding: 'utf8', stdio: 'pipe', maxBuffer: 16 * 1024 * 1024,
    });
  } catch (e) {
    out = String(e.stdout || '') + String(e.stderr || '');
  }
  return out.indexOf('SMOKE TEST PASSED') !== -1;
}

function testCounts(p) {
  // counts.js --check only validates the files passed as args; without args
  // it is a no-op. Always pass the two tracked READMEs explicitly.
  try {
    execFileSync(process.execPath, [path.join(p, '.opencode', 'bin', 'counts.js'), '--check',
      '.opencode/README.md', '.opencode/manual/README.md'], {
      cwd: p, stdio: 'pipe', maxBuffer: 16 * 1024 * 1024,
    });
    return true;
  } catch {
    return false;
  }
}

function testDigest(p) {
  return runNodeIn(p, 'measure-tokens.js', ['--digest', '--check']) === 0;
}

/** Historical residue from copying <dir> against an existing <dir>. */
function getNesting(p) {
  return ['.opencode/.opencode', '.agents/.agents'].filter(n => fs.existsSync(path.join(p, n)));
}

/** Absent by design: opencode >=1.14 reads the native plural paths. */
function getLegacyLinks(p) {
  return ['.opencode/agent', '.opencode/skill'].filter(n => fs.existsSync(path.join(p, n)));
}

function hashFile(p) {
  try { return require('crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex'); }
  catch { return 'missing'; }
}

/** Run a bin script of the INSTALLED project; returns its exit code. */
function runNodeIn(p, script, args = []) {
  try {
    execFileSync(process.execPath, [path.join(p, '.opencode', 'bin', script), ...args], {
      cwd: p, encoding: 'utf8', stdio: 'pipe', maxBuffer: 16 * 1024 * 1024,
    });
    return 0;
  } catch (e) {
    return e.status === null || e.status === undefined ? -1 : e.status;
  }
}

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------


// The installer drops commands whose frontmatter agent: was filtered out by the
// stack, so the expected count depends on the installed agents, not the pack total.
function expectedCommandsFor(projectDir) {
  const packAgents = new Set(
    listMd(path.join(PACK, '.opencode', 'agents')).map((f) => f.replace(/\.md$/, ''))
  );
  const installed = new Set(
    listMd(path.join(projectDir, '.opencode', 'agents')).map((f) => f.replace(/\.md$/, ''))
  );
  const dir = path.join(PACK, '.opencode', 'commands');
  let n = 0;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = /^[ \t]*agent:[ \t]*(\S+)/m.exec(raw);
    // No agent -> primary. Agent outside the pack -> built-in (build/plan/...): kept.
    // Pack agent -> kept only if the stack filter installed it.
    if (!m || !packAgents.has(m[1]) || installed.has(m[1])) n++;
  }
  return n;
}

function t1() {
  head('T1 - instalacion limpia con filtro de stack (flutter)');
  const t1 = newProject(path.join(WORK, 't1-flutter'));
  runInit(t1);

  const ag = listMd(path.join(t1, '.opencode', 'agents')).length;
  if (ag >= 30 && ag < EXPECT_AGENTS_ALL) ok('agents filtrados: ' + ag + ' (pack completo=' + EXPECT_AGENTS_ALL + ')');
  else bad('agents=' + ag + ', se esperaba 30..' + (EXPECT_AGENTS_ALL - 1));

  const cm = listMd(path.join(t1, '.opencode', 'commands')).length;
  const wantCm = expectedCommandsFor(t1);
  if (cm === wantCm) ok('commands: ' + cm + ' (los del stack; pack=' + EXPECT_COMMANDS + ')');
  else bad('commands=' + cm + ', se esperaba ' + wantCm + ' para este stack');

  const or = getOrphans(t1);
  if (or.length === 0) ok('0 comandos huerfanos');
  else bad('huerfanos: ' + or.join(', '));

  const stackFile = path.join(t1, '.opencode', '.stack');
  if (fs.existsSync(stackFile) && readFile(stackFile).trim() === 'flutter') ok('marcador .stack = flutter');
  else bad('.opencode/.stack ausente o distinto de flutter');

  const sk = skillDirs(t1).length;
  if (sk === EXPECT_SKILLS) ok('skills: ' + sk + ' (todas, no se filtran)');
  else bad('skills=' + sk + ', se esperaba ' + EXPECT_SKILLS);

  // diagram-design/SKILL.md reads references/ and ships assets/ for style examples.
  if (fs.existsSync(path.join(t1, '.opencode', 'skills', 'diagram-design', 'references'))) ok('diagram-design/references copiado');
  else bad('diagram-design/references ausente: SKILL.md apunta a un directorio que no existe');
  if (fs.existsSync(path.join(t1, '.opencode', 'skills', 'diagram-design', 'assets'))) ok('diagram-design/assets copiado');
  else bad('diagram-design/assets ausente');

  const nest = getNesting(t1);
  if (nest.length === 0) ok('sin anidados residuales (.opencode/.opencode)');
  else bad('anidados: ' + nest.join(', '));

  const links = getLegacyLinks(t1);
  if (links.length === 0) ok('sin junctions legacy (agent/skill)');
  else bad('junctions legacy: ' + links.join(', '));

  const rd = readFile(path.join(t1, '.opencode', 'README.md'));
  if (rd.indexOf('**' + ag + '** agents') !== -1) ok('conteos del README regenerados (' + ag + ' agents)');
  else bad('el README sigue con los conteos del maestro');

  if (testCounts(t1)) ok('counts --check PASS');
  else bad('counts --check FAIL');

  if (testDigest(t1)) ok('catalog-digest --check PASS tras filtrado de stack');
  else bad('catalog-digest --check FAIL tras filtrado de stack');

  if (testSmoke(t1)) ok('smoke-test PASSED');
  else bad('smoke-test FAILED');
}

function t2() {
  head('T2 - fusion conservadora (NO pisa archivos del proyecto)');
  const t2 = newProject(path.join(WORK, 't2-merge'));
  fs.writeFileSync(path.join(t2, '.gitignore'), '# PROYECTO\nbuild/\n.dart_tool/\nreportes/\n');
  const custom = {
    theme: 'mi-tema',
    model: 'mi-modelo',
    mcp: { 'mi-mcp': { type: 'local', command: ['npx', '-y', 'x@1'] } },
  };
  fs.writeFileSync(path.join(t2, 'opencode.json'), JSON.stringify(custom, null, 2) + '\n');

  runInit(t2);

  const g = readFile(path.join(t2, '.gitignore')).split(/\r?\n/);
  for (const need of ['build/', '.dart_tool/', 'reportes/']) {
    if (g.indexOf(need) !== -1) ok(".gitignore conserva '" + need + "'");
    else bad(".gitignore PERDIO '" + need + "'");
  }

  const j = JSON.parse(readFile(path.join(t2, 'opencode.json')));
  if (j.theme === 'mi-tema') ok('opencode.json conserva theme propio');
  else bad('opencode.json PERDIO theme propio');
  if (j.model === 'mi-modelo') ok('opencode.json conserva model propio');
  else bad('opencode.json PERDIO model propio');
  const mcpServers = (cfg) => (cfg && cfg.mcp && cfg.mcp.servers) || cfg?.mcp || {};
  if (mcpServers(j)['mi-mcp']) ok('opencode.json conserva MCP propio');
  else bad('opencode.json PERDIO MCP propio');

  const packCfg = JSON.parse(readFile(path.join(PACK, 'opencode.json')));
  const packMcpNames = Object.keys(mcpServers(packCfg));
  const destMcpNames = Object.keys(mcpServers(j));
  const missingMcp = packMcpNames.filter(n => destMcpNames.indexOf(n) === -1);
  if (packMcpNames.length === 0) {
    ok('el pack no declara MCPs activos (todos opt-in): 0 en boot');
  } else if (missingMcp.length === 0) {
    ok('opencode.json anade los ' + packMcpNames.length + ' MCP(s) del pack: ' + packMcpNames.join(', '));
  } else {
    bad('faltan MCPs del pack (faltan: ' + missingMcp.join(', ') + ' / pack declara: ' + packMcpNames.join(', ') + ')');
  }
}

function t3() {
  head('T3 - idempotencia (2a corrida no cambia nada)');
  const t3 = newProject(path.join(WORK, 't3-idem'));
  runInit(t3);

  const h1g = hashFile(path.join(t3, '.gitignore'));
  const h1o = hashFile(path.join(t3, 'opencode.json'));
  const h1l = hashFile(path.join(t3, 'skills-lock.json'));
  const a1 = listMd(path.join(t3, '.opencode', 'agents')).length;

  runInit(t3);

  const h2g = hashFile(path.join(t3, '.gitignore'));
  const h2o = hashFile(path.join(t3, 'opencode.json'));
  const h2l = hashFile(path.join(t3, 'skills-lock.json'));
  const a2 = listMd(path.join(t3, '.opencode', 'agents')).length;

  if (h1g === h2g) ok('.gitignore estable en la 2a corrida');
  else bad('.gitignore cambio en la 2a corrida');
  if (h1o === h2o) ok('opencode.json estable en la 2a corrida');
  else bad('opencode.json cambio en la 2a corrida');
  if (h1l === h2l) ok('skills-lock.json estable en la 2a corrida');
  else bad('skills-lock.json cambio en la 2a corrida');
  if (a1 === a2) ok('agents no se duplican (' + a1 + ' -> ' + a2 + ')');
  else bad('agents cambiaron (' + a1 + ' -> ' + a2 + ')');

  const nest = getNesting(t3);
  if (nest.length === 0) ok('la 2a corrida no crea anidados');
  else bad('anidados: ' + nest.join(', '));

  if (testCounts(t3)) ok('counts --check PASS tras 2 corridas');
  else bad('counts --check FAIL tras 2 corridas');

  if (testDigest(t3)) ok('catalog-digest --check PASS tras 2 corridas');
  else bad('catalog-digest --check FAIL tras 2 corridas');

  if (testSmoke(t3)) ok('smoke-test PASSED tras 2 corridas');
  else bad('smoke-test FAILED tras 2 corridas');
}

function t4() {
  head('T4 - --all-agents (biblioteca completa)');
  const t4 = newProject(path.join(WORK, 't4-all'));
  runInit(t4, ['--all-agents']);

  const ag = listMd(path.join(t4, '.opencode', 'agents')).length;
  if (ag === EXPECT_AGENTS_ALL) ok('biblioteca completa: ' + ag + ' agents');
  else bad('agents=' + ag + ', se esperaba ' + EXPECT_AGENTS_ALL);

  if (fs.existsSync(path.join(t4, '.opencode', '.stack'))) {
    bad('no deberia haber marcador .stack con --all-agents');
  } else {
    ok('sin marcador .stack (biblioteca completa)');
  }

  const nest = getNesting(t4);
  if (nest.length === 0) ok('sin anidados residuales');
  else bad('anidados: ' + nest.join(', '));

  if (testCounts(t4)) ok('counts --check PASS');
  else bad('counts --check FAIL');

  if (testDigest(t4)) ok('catalog-digest --check PASS');
  else bad('catalog-digest --check FAIL');

  if (testSmoke(t4)) ok('smoke-test PASSED');
  else bad('smoke-test FAILED');
}

function t5() {
  head('T5 - valida un --pack-path invalido (falla limpio)');
  const t5 = path.join(WORK, 't5-badpack');
  rmrf(t5);
  fs.mkdirSync(t5, { recursive: true });
  fs.writeFileSync(path.join(t5, 'pubspec.yaml'), 'name: x\n');

  let out = '';
  try {
    out = execFileSync(process.execPath, [
      INIT, '--project-path', t5, '--pack-path', path.join(WORK, 'no-existe'),
      '--skip-install', '--skip-docs', '--force',
    ], { cwd: PACK, encoding: 'utf8', stdio: 'pipe', maxBuffer: 16 * 1024 * 1024 });
  } catch (e) {
    out = String(e.stdout || '') + String(e.stderr || '');
  }

  if (/No se encontro el pack/.test(out)) ok('--pack-path invalido -> error claro');
  else bad('no reporto el error de --pack-path (salida: ' + out.trim() + ')');

  if (!fs.existsSync(path.join(t5, '.opencode', 'agents'))) ok('no instalo nada a medias');
  else bad('instalo parcialmente con --pack-path invalido');
}

function t6() {
  head('T6 - stack no detectado -> conserva los ' + EXPECT_AGENTS_ALL + ' agents');
  const t6 = newProject(path.join(WORK, 't6-unknown'), null);
  runInit(t6);

  const ag = listMd(path.join(t6, '.opencode', 'agents')).length;
  if (ag === EXPECT_AGENTS_ALL) ok('sin stack: ' + ag + ' agents (conservador)');
  else bad('agents=' + ag + ', se esperaba ' + EXPECT_AGENTS_ALL + ' (sin filtrar)');

  const sk = skillDirs(t6).length;
  if (sk === EXPECT_SKILLS) ok('sin stack: ' + sk + ' skills');
  else bad('skills=' + sk + ', se esperaba ' + EXPECT_SKILLS);

  if (fs.existsSync(path.join(t6, '.opencode', '.stack'))) {
    bad('no deberia haber marcador .stack sin filtro');
  } else {
    ok('sin marcador .stack (no se filtro)');
  }

  const or = getOrphans(t6);
  if (or.length === 0) ok('0 comandos huerfanos');
  else bad('huerfanos: ' + or.join(', '));

  const nest = getNesting(t6);
  if (nest.length === 0) ok('sin anidados residuales');
  else bad('anidados: ' + nest.join(', '));

  if (testCounts(t6)) ok('counts --check PASS');
  else bad('counts --check FAIL');

  if (testSmoke(t6)) ok('smoke-test PASSED');
  else bad('smoke-test FAILED');
}

function t7() {
  head('T7 - scaffolders generan artefactos VALIDOS y refrescan ## Counts');
  const t7 = newProject(path.join(WORK, 't7-scaffold'));
  runInit(t7);

  const agentCode = runNodeIn(t7, 'scaffold-new-agent.js',
    ['zz-scaffold', '--description', 'Scaffolded agent for the installer test.']);
  if (fs.existsSync(path.join(t7, '.opencode', 'agents', 'zz-scaffold.md'))) {
    ok('scaffold-new-agent crea el archivo');
  } else {
    bad('scaffold-new-agent no creo nada (exit ' + agentCode + ')');
  }

  const skillCode = runNodeIn(t7, 'scaffold-new-skill.js',
    ['zz-scaffold-skill', '--description', 'Scaffolded skill for the installer test.']);
  if (fs.existsSync(path.join(t7, '.opencode', 'skills', 'zz-scaffold-skill', 'SKILL.md'))) {
    ok('scaffold-new-skill crea el archivo');
  } else {
    bad('scaffold-new-skill no creo nada (exit ' + skillCode + ')');
  }

  const vfCode = runNodeIn(t7, 'validate-frontmatter.js');
  if (vfCode === 0) ok('validate-frontmatter PASS con lo recien creado');
  else bad('validate-frontmatter FAIL con lo recien creado (frontmatter del scaffolder roto)');

  // The scaffolders in `open` add files but do NOT rewrite ## Counts; refresh
  // through the documented counts.js mechanism and assert the check is green.
  runNodeIn(t7, 'counts.js', ['--update', '.opencode/README.md', '.opencode/manual/README.md']);
  if (testCounts(t7)) ok('counts --check PASS (## Counts refrescado)');
  else bad('counts --check FAIL: ## Counts no refrescado');

  if (testSmoke(t7)) ok('smoke-test PASSED');
  else bad('smoke-test FAILED');
}

function t8() {
  head('T8 - upgrade in-place: reemplaza el pack, conserva skills, limpia obsoletos');
  const t8 = newProject(path.join(WORK, 't8-upgrade'));
  runInit(t8);

  const manifestPath = path.join(t8, '.opencode', '.pack-manifest.json');
  if (fs.existsSync(manifestPath)) ok('manifest de upgrade escrito (.pack-manifest.json)');
  else { bad('sin manifest de upgrade'); return; }

  // Skill propia del proyecto (no viene del pack): debe sobrevivir al upgrade.
  const customSkill = path.join(t8, '.agents', 'skills', 'zz-proj-skill');
  fs.mkdirSync(customSkill, { recursive: true });
  fs.writeFileSync(path.join(customSkill, 'SKILL.md'),
    '---\nname: zz-proj-skill\ndescription: "Use when project-only."\n---\n\n# zz\nproject only\n');

  // Archivo pack-owned que el "pack viejo" traia y el nuevo ya no: registrado en
  // el manifest -> la proxima corrida debe eliminarlo (sin tocar nada del usuario).
  const obsoleteRel = '.opencode/bin/zz-obsolete.js';
  fs.writeFileSync(path.join(t8, '.opencode', 'bin', 'zz-obsolete.js'), '// legacy\n');
  const man = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  man.files.push(obsoleteRel);
  man.files.sort();
  fs.writeFileSync(manifestPath, JSON.stringify(man, null, 2) + '\n');

  // Editar un archivo del pack: la re-instalacion debe restaurarlo.
  const cmdFile = path.join(t8, '.opencode', 'commands', 'build-fix.md');
  fs.writeFileSync(cmdFile, fs.readFileSync(cmdFile, 'utf8') + '\n<!-- USER EDIT -->\n');

  runInit(t8);

  if (fs.existsSync(path.join(customSkill, 'SKILL.md'))) ok('skill propia conservada');
  else bad('skill propia PERDIDA');

  if (!fs.existsSync(path.join(t8, '.opencode', 'bin', 'zz-obsolete.js'))) ok('obsoleto pack-owned eliminado');
  else bad('obsoleto NO eliminado (conflicto)');

  if (fs.readFileSync(cmdFile, 'utf8').indexOf('USER EDIT') === -1) ok('archivo del pack reemplazado por la version nueva');
  else bad('archivo del pack NO reemplazado');

  const man2 = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (man2.files.indexOf(obsoleteRel) === -1) ok('manifest actualizado sin el obsoleto');
  else bad('manifest todavia lista el obsoleto');

  if (testCounts(t8)) ok('counts --check PASS tras upgrade');
  else bad('counts --check FAIL tras upgrade');

  if (testDigest(t8)) ok('catalog-digest --check PASS tras upgrade');
  else bad('catalog-digest --check FAIL tras upgrade');
}

function t9() {
  head('T9 - upgrade: elimina junctions legacy y re-pinnea el lockfile');
  const t9 = newProject(path.join(WORK, 't9-legacy'));
  runInit(t9);

  // Junction legacy simulada (directorio duplicado .opencode/agent).
  const legacy = path.join(t9, '.opencode', 'agent');
  fs.mkdirSync(legacy, { recursive: true });
  fs.writeFileSync(path.join(legacy, 'dup.md'), '# duplicate\n');

  // Skill propia: el lockfile del pack no la tiene -> drift que el install re-pinnea.
  const projSkill = path.join(t9, '.agents', 'skills', 'zz-proj-skill2');
  fs.mkdirSync(projSkill, { recursive: true });
  fs.writeFileSync(path.join(projSkill, 'SKILL.md'),
    '---\nname: zz-proj-skill2\ndescription: "Use when project-only."\n---\n\n# zz2\n');

  runInit(t9);

  if (!fs.existsSync(legacy)) ok('junction legacy (.opencode/agent) eliminada');
  else bad('junction legacy .opencode/agent todavia presente');

  if (runNodeIn(t9, 'verify-lockfile.js') === 0) ok('verify-lockfile CLEAN tras re-pin (skill propia pinneada)');
  else bad('verify-lockfile con drift tras upgrade');

  if (fs.existsSync(path.join(projSkill, 'SKILL.md'))) ok('skill propia conservada');
  else bad('skill propia PERDIDA');
}

function t10() {
  head('T10 - migracion de skills viejas en .agents/skills (pack-owned vs propias)');
  const t10 = newProject(path.join(WORK, 't10-migrate'));
  runInit(t10);

  const manifestPath = path.join(t10, '.opencode', '.pack-manifest.json');
  const mk = (name) => {
    const d = path.join(t10, '.agents', 'skills', name);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'SKILL.md'),
      '---\nname: ' + name + '\ndescription: "Use when ' + name + '."\n---\n\n# ' + name + '\n');
  };

  mk('pdf');        // nombre del pack + registrado en el manifest -> se borra solo
  mk('testing');    // nombre del pack, sin prueba -> aviso / --migrate-skills
  mk('zz-mine');    // propia -> nunca se toca

  const man = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  man.files.push('.agents/skills/pdf/SKILL.md');
  man.files.sort();
  fs.writeFileSync(manifestPath, JSON.stringify(man, null, 2) + '\n');

  runInit(t10);
  if (!fs.existsSync(path.join(t10, '.agents', 'skills', 'pdf'))) ok('skill del pack probada por el manifest eliminada');
  else bad('skill del pack probada por el manifest NO eliminada');
  if (fs.existsSync(path.join(t10, '.agents', 'skills', 'testing'))) ok('colision sin prueba solo avisa (no borra)');
  else bad('colision sin prueba borrada sin consentimiento');
  if (fs.existsSync(path.join(t10, '.agents', 'skills', 'zz-mine'))) ok('skill propia conservada');
  else bad('skill propia PERDIDA');

  runInit(t10, ['--migrate-skills']);
  if (!fs.existsSync(path.join(t10, '.agents', 'skills', 'testing'))) ok('--migrate-skills saca la skill tapada');
  else bad('--migrate-skills no movio la skill tapada');
  const migRoot = path.join(t10, '.agents', '.migrated-skills');
  let recovered = false;
  try { recovered = fs.readdirSync(migRoot).some(d => fs.existsSync(path.join(migRoot, d, 'testing', 'SKILL.md'))); } catch {}
  if (recovered) ok('copia recuperable en .agents/.migrated-skills/');
  else bad('sin copia recuperable de la skill migrada');
  if (fs.existsSync(path.join(t10, '.agents', 'skills', 'zz-mine'))) ok('skill propia intacta tras migrar');
  else bad('skill propia PERDIDA tras migrar');
}

function t11() {
  head('T11 - merge conservador: instructions y permissions del proyecto sobreviven');
  const t11 = newProject(path.join(WORK, 't11-merge'));
  fs.writeFileSync(path.join(t11, 'opencode.json'), JSON.stringify({
    instructions: ['./MINE.md'],
    permissions: [{ action: 'read', resource: '*', effect: 'allow' }],
  }, null, 2));
  runInit(t11);
  let cfg = {};
  try { cfg = JSON.parse(readFile(path.join(t11, 'opencode.json'))); } catch {}
  const instr = Array.isArray(cfg.instructions) ? cfg.instructions : [];
  if (instr.includes('./MINE.md') && instr.includes('.opencode/AGENTS.md')) ok('instructions: proyecto + pack');
  else bad('instructions perdidas: ' + JSON.stringify(instr));
  const perms = Array.isArray(cfg.permissions) ? cfg.permissions : [];
  if (perms.some((p) => p.action === 'read' && p.resource === '*')) ok('permission propia conservada');
  else bad('permission propia perdida');
  if (perms.some((p) => p.action === 'external_directory' && p.effect === 'ask')) ok('regla del pack agregada (external_directory ask)');
  else bad('regla del pack no agregada');
  const pol = Array.isArray(cfg.policies) ? cfg.policies : [];
  if (pol.length > 0) ok('policies del pack presentes (' + pol.length + ')');
  else bad('policies del pack ausentes');
}

const SCENARIOS = [t1, t2, t3, t4, t5, t6, t7, t8, t9, t10, t11];
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const SELECTED = ONLY ? SCENARIOS.filter((t) => t.name === ONLY) : SCENARIOS;

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

function run() {
  if (!fs.existsSync(INIT)) {
    if (AS_JSON) console.log(JSON.stringify({ passed: 0, failed: 1, results: [], error: 'init-opencode.js no encontrado: ' + INIT }, null, 2));
    else console.log('  FAIL  init-opencode.js no encontrado: ' + INIT);
    process.exit(1);
  }

  rmrf(WORK);
  fs.mkdirSync(WORK, { recursive: true });

  if (!QUIET && !AS_JSON) {
    console.log('Pack: ' + PACK);
    console.log('Work: ' + WORK);
  }

  for (const t of SELECTED) {
    try {
      t();
    } catch (e) {
      bad('excepcion: ' + String(e.message || e).split('\n')[0]);
    }
  }

  if (AS_JSON) {
    console.log(JSON.stringify({ passed: pass, failed: fail, results }, null, 2));
  } else {
    console.log('');
    console.log('================================');
    console.log('  PASS: ' + pass + '   FAIL: ' + fail);
    console.log('================================');
    if (fail > 0) console.log('  INSTALLER TEST FAILED');
    else console.log('  INSTALLER TEST PASSED');
  }
}

try {
  run();
} finally {
  // Scratch projects never stay behind.
  rmrf(WORK);
}

process.exit(fail > 0 ? 1 : 0);

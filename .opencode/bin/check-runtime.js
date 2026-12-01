#!/usr/bin/env node
/**
 * check-runtime.js - verify the installed opencode matches the pack's range
 *
 * Usage:
 *   node check-runtime.js [--strict] [--json]
 *
 * Reads `.opencode/pack.json` (`name`, `version`, `opencode`), runs
 * `opencode --version` and compares against the supported range.
 *
 * Exit codes:
 *   0  compatible, or opencode not installed (warning only)
 *   1  incompatible (or not installed with --strict)
 *
 * The range syntax is intentionally small: `>=X.Y.Z <A.B.C` (the form used by
 * pack.json). Anything else is reported as unsupported rather than guessed.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const IS_WIN = process.platform === 'win32';

function parseArgs(argv) {
  const opts = { strict: false, json: false };
  for (const a of argv) {
    if (a === '--strict') opts.strict = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node check-runtime.js [--strict] [--json]');
      process.exit(0);
    } else {
      console.error('[ERROR] Unknown argument: ' + a);
      process.exit(2);
    }
  }
  return opts;
}

function readPack() {
  const file = path.join(__dirname, '..', 'pack.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function versionOf(text) {
  const m = String(text || '').match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return { raw: m[0], parts: [Number(m[1]), Number(m[2]), Number(m[3])] };
}

function cmp(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a.parts[i] !== b.parts[i]) return a.parts[i] < b.parts[i] ? -1 : 1;
  }
  return 0;
}

function inRange(version, range) {
  const m = String(range || '').match(/^>=\s*(\d+\.\d+\.\d+)\s+<\s*(\d+\.\d+\.\d+)$/);
  if (!m) return { ok: false, reason: 'unsupported range syntax: ' + range };
  const min = versionOf(m[1]);
  const max = versionOf(m[2]);
  if (cmp(version, min) < 0) return { ok: false, reason: `${version.raw} < ${min.raw}` };
  if (cmp(version, max) >= 0) return { ok: false, reason: `${version.raw} >= ${max.raw}` };
  return { ok: true, reason: `${version.raw} in ${range}` };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const pack = readPack();
  if (!pack) {
    console.error('[ERROR] .opencode/pack.json not found or invalid');
    process.exit(2);
  }

  const r = spawnSync(
    IS_WIN ? (process.env.ComSpec || 'cmd.exe') : 'opencode',
    IS_WIN ? ['/d', '/s', '/c', 'opencode --version'] : ['--version'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const output = (r.stdout || '') + (r.stderr || '');
  const version = r.error ? null : versionOf(output);

  let result;
  if (!version) {
    result = {
      status: 'unknown',
      pack: pack.version,
      required: pack.opencode,
      message: 'opencode not found on PATH; cannot verify runtime compatibility',
    };
  } else {
    const range = inRange(version, pack.opencode);
    result = {
      status: range.ok ? 'ok' : 'incompatible',
      pack: pack.version,
      opencode: version.raw,
      required: pack.opencode,
      message: range.reason,
    };
  }

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`pack ${result.pack} | requires opencode ${result.required}`);
    console.log(`runtime: ${result.opencode || 'not installed'} — ${result.message}`);
  }

  if (result.status === 'incompatible') process.exit(1);
  if (result.status === 'unknown' && opts.strict) process.exit(1);
}

main();

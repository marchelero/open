#!/usr/bin/env node
/**
 * scan-secrets.js - deterministic secret scan (no deps, no network)
 *
 * Usage:
 *   node scan-secrets.js [--staged] [--all] [--warn] [--json] [--path <file>]
 *
 *   --staged  scan only files staged for commit (pre-commit hook)
 *   --all     include untracked files (default: tracked files via git ls-files)
 *   --warn    report findings but exit 0 (use in informative CI legs)
 *   --json    machine-readable output
 *   --path    scan one file (finds still respect the allowlist)
 *
 * Allowlist: `.opencode/secrets-allowlist.json`
 *   { "paths": ["docs/example.md"], "patterns": ["TEST_KEY_[A-Z]+"] }
 * A line can also opt out with `allowlist secret` (or `pragma: allowlist secret`).
 *
 * Noise control: in test/fixture/spec paths only the low-confidence
 * `generic-assignment` heuristic is skipped (prefix-based rules such as AWS,
 * GitHub, JWT or private keys still apply everywhere). Obvious sequential
 * dummy values (e.g. `0123456789abcdef...`) are ignored in any file.
 *
 * Exit: 0 clean, 1 findings, 2 usage/IO error.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const IS_WIN = process.platform === 'win32';
const MAX_BYTES = 512 * 1024;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', '.next', 'target', 'vendor']);

const RULES = [
  { id: 'aws-access-key', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: 'github-token', re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g },
  { id: 'anthropic-key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g },
  { id: 'openai-key', re: /\bsk-(?!ant-)[A-Za-z0-9]{20,}\b/g },
  { id: 'stripe-live-key', re: /\bsk_live_[A-Za-z0-9]{20,}\b/g },
  { id: 'slack-token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { id: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { id: 'private-key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { id: 'jwt', re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  {
    id: 'generic-assignment',
    re: /\b(?:api[_-]?key|secret|token|password|passwd|client[_-]?secret)\b\s*[:=]\s*["']([A-Za-z0-9_\-+/=]{24,})["']/gi,
    capture: 1,
  },
];

const PLACEHOLDER = /^(?:x+|\*+|\.+|<.*>|\$\{.*\}|example|your[_-]|changeme|placeholder|redacted|dummy|test[_-]?key|fake)/i;
const DUMMY_SEQUENCE = /0123456789abcdef|1234567890|fedcba9876543210|abcdefghij|qwertyuiop/i;
const TEST_PATH = /(^|\/)(?:tests?|__tests__|specs?|fixtures?|integration_test)\/|[._-](?:test|spec)\.[A-Za-z0-9]+$/i;

function isTestPath(rel) {
  return TEST_PATH.test(rel.replace(/\\/g, '/'));
}

function parseArgs(argv) {
  const opts = { staged: false, all: false, warn: false, json: false, file: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--staged') opts.staged = true;
    else if (a === '--all') opts.all = true;
    else if (a === '--warn') opts.warn = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--path') opts.file = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scan-secrets.js [--staged] [--all] [--warn] [--json] [--path <file>]');
      process.exit(0);
    } else {
      console.error('[ERROR] Unknown argument: ' + a);
      process.exit(2);
    }
  }
  return opts;
}

function git(args, cwd) {
  return spawnSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function listFiles(opts, cwd) {
  if (opts.file) return [path.resolve(cwd, opts.file)];
  const gitArgs = opts.staged
    ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']
    : opts.all
      ? ['ls-files', '-z', '--cached', '--others', '--exclude-standard']
      : ['ls-files', '-z'];
  const r = git(gitArgs, cwd);
  // A successful git query with no output means "nothing to scan" (for
  // --staged, no staged files); never fall back to walking ignored files.
  if (!r.error && r.status === 0) {
    return (r.stdout || '').split('\0').filter(Boolean).map(f => path.resolve(cwd, f));
  }
  const out = [];
  const walk = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name));
      } else {
        out.push(path.join(dir, e.name));
      }
    }
  };
  walk(cwd);
  return out;
}

function loadAllowlist(cwd) {
  const file = path.join(cwd, '.opencode', 'secrets-allowlist.json');
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      paths: Array.isArray(data.paths) ? data.paths : [],
      patterns: (Array.isArray(data.patterns) ? data.patterns : []).map(p => new RegExp(p)),
    };
  } catch {
    return { paths: [], patterns: [] };
  }
}

function isBinary(buf) {
  const n = Math.min(buf.length, 8192);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return false;
}

function redact(value) {
  if (value.length <= 8) return '****';
  return value.slice(0, 4) + '…' + value.slice(-2);
}

function scanFile(file, allowlist, cwd) {
  const rel = path.relative(cwd, file).replace(/\\/g, '/');
  if (allowlist.paths.some(p => rel.includes(p))) return [];
  let stat;
  try { stat = fs.statSync(file); } catch { return []; }
  if (!stat.isFile() || stat.size > MAX_BYTES) return [];
  let buf;
  try { buf = fs.readFileSync(file); } catch { return []; }
  if (isBinary(buf)) return [];

  const text = buf.toString('utf8');
  const findings = [];
  const lines = text.split(/\r?\n/);
  const testPath = isTestPath(rel);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/allowlist secret|pragma: allowlist secret/i.test(line)) continue;
    for (const rule of RULES) {
      // Low-confidence heuristic: test/fixture code legitimately contains
      // dummy passwords/tokens. High-signal rules still run everywhere.
      if (rule.id === 'generic-assignment' && testPath) continue;
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(line)) !== null) {
        const raw = rule.capture ? m[rule.capture] : m[0];
        if (!raw || raw.length < 12) continue;
        if (PLACEHOLDER.test(raw) || DUMMY_SEQUENCE.test(raw)) continue;
        if (allowlist.patterns.some(p => p.test(raw))) continue;
        findings.push({ file: rel, line: i + 1, rule: rule.id, match: redact(raw) });
        if (!rule.re.global) break;
      }
    }
  }
  return findings;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const cwd = process.cwd();
  const allowlist = loadAllowlist(cwd);
  const files = listFiles(opts, cwd);
  const findings = [];
  for (const f of files) findings.push(...scanFile(f, allowlist, cwd));

  if (opts.json) {
    console.log(JSON.stringify({ scanned: files.length, findings }, null, 2));
  } else if (findings.length === 0) {
    console.log(`[secrets] clean (${files.length} files)`);
  } else {
    console.log(`[secrets] ${findings.length} finding(s) in ${files.length} files:`);
    for (const f of findings) console.log(`  ${f.file}:${f.line}  ${f.rule}  ${f.match}`);
    console.log('');
    console.log('Fix: move the value to an env var, or add a narrow entry to .opencode/secrets-allowlist.json.');
  }

  if (findings.length > 0 && !opts.warn) process.exit(1);
}

main();

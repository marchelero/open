#!/usr/bin/env node
/**
 * refresh-project.js - compatibility shim
 *
 * Historically this script generated docs/PROJECT.md with its own format,
 * which drifted from project-init.js and destroyed manual sections on refresh.
 * It now delegates to `project-init.js`, the single source of truth.
 *
 * Supported flags (mapped 1:1): --init, --refresh, --status, --check, --dry-run.
 * Default: --refresh.
 *
 * Exit code is the delegate's exit code.
 */

const path = require('path');
const { spawnSync } = require('child_process');

const MODES = new Set(['--init', '--refresh', '--status', '--check', '--dry-run']);
const argv = process.argv.slice(2);
const mode = argv.find(a => MODES.has(a)) || '--refresh';

const target = path.join(__dirname, 'project-init.js');
const res = spawnSync(process.execPath, [target, mode], { stdio: 'inherit' });

if (res.error) {
  console.error(`refresh-project: cannot run project-init.js: ${res.error.message}`);
  process.exit(1);
}
process.exit(res.status === null ? 1 : res.status);

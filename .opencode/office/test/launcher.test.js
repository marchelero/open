'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { parseArgs, helpText, findAppBrowser, which, fallbackCommand, DEMO_DIRECTORY } = require('../office');

test('parseArgs defaults and flags', () => {
  assert.deepEqual(parseArgs([]), { demo: false, noOpen: false, keepAlive: false, quiet: false, help: false, version: false, port: 0, theme: null, model: null });
  const a = parseArgs(['--demo', '--no-open', '--port', '8080', '--theme', 'night', '--model', 'loft', '--keep-alive', '--quiet']);
  assert.equal(a.demo, true); assert.equal(a.noOpen, true); assert.equal(a.port, 8080); assert.equal(a.theme, 'night'); assert.equal(a.model, 'loft'); assert.equal(a.keepAlive, true); assert.equal(a.quiet, true);
  assert.equal(parseArgs(['--port=0']).port, 0);
  assert.equal(parseArgs(['--theme=dusk']).theme, 'dusk');
  assert.equal(parseArgs(['--model=moderna']).model, 'moderna');
  assert.throws(() => parseArgs(['--model', 'neon']), /--model/);
  assert.equal(parseArgs(['-h']).help, true);
  assert.equal(parseArgs(['-v']).version, true);
  assert.throws(() => parseArgs(['--port', 'abc']), /--port/);
  assert.throws(() => parseArgs(['--port', '70000']), /--port/);
  assert.throws(() => parseArgs(['--theme', 'neon']), /--theme/);
  assert.throws(() => parseArgs(['--wat']), /desconocida/);
});

test('help mentions usage, flags and privacy', () => {
  const h = helpText();
  assert.match(h, /--demo/);
  assert.match(h, /--no-open/);
  assert.match(h, /127\.0\.0\.1/);
  assert.match(h, /No envía datos a Internet/i);
  assert.equal(DEMO_DIRECTORY, 'demo/estudio-pixel');
});

test('findAppBrowser honours explicit override and PATH lookup', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'office-launcher-'));
  const fake = path.join(tmp, 'fake-browser');
  const noExec = path.join(tmp, 'fake-browser-noexec');
  fs.writeFileSync(fake, '#!/bin/sh\n');
  fs.writeFileSync(noExec, '#!/bin/sh\n');
  try {
    try { fs.chmodSync(fake, 0o755); } catch { /* Windows */ }
    const found = findAppBrowser({ OPEN_OFFICE_BROWSER: fake, PATH: '/nonexistent' }, 'linux');
    assert.equal(found, fake);
    const inPath = findAppBrowser({ PATH: tmp }, 'linux');
    assert.equal(inPath, null, 'fake-browser is not a known browser name');
    assert.equal(which('fake-browser', { PATH: tmp }), path.join(tmp, 'fake-browser'));
    assert.equal(which('definitely-not-a-browser-xyz', { PATH: tmp }), null);
    if (process.platform !== 'win32') {
      try { fs.chmodSync(noExec, 0o644); } catch { /* ignore */ }
      assert.equal(which('fake-browser-noexec', { PATH: tmp }), null, 'non-executable files are ignored on POSIX');
    }
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ }
  }
});

test('fallback browser commands keep full URLs intact (no shell injection on Windows)', () => {
  const url = 'http://127.0.0.1:4789/?theme=dusk&demo=1';
  const win = fallbackCommand(url, 'win32');
  assert.equal(win.command, 'rundll32.exe');
  assert.deepEqual(win.args, ['url.dll,FileProtocolHandler', url]);
  assert.ok(win.args.includes(url), 'URL with & stays a single argv element');
  const linux = fallbackCommand(url, 'linux');
  assert.equal(linux.command, 'xdg-open');
  assert.deepEqual(linux.args, [url]);
  const mac = fallbackCommand(url, 'darwin');
  assert.equal(mac.command, 'open');
  assert.deepEqual(mac.args, [url]);
});

test('office files exist and launchers are present', () => {
  const root = path.join(__dirname, '..');
  for (const rel of ['office.js', 'open-office.sh', 'open-office.cmd', 'README.md', 'lib/server.js', 'lib/service.js', 'public/index.html', 'public/js/app.js', 'public/js/font.js', 'public/js/sprites.js', 'public/js/office.js']) {
    assert.ok(fs.existsSync(path.join(root, rel)), rel);
  }
});

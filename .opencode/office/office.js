#!/usr/bin/env node
'use strict';

/**
 * OpenCode Office - pixel-art desktop visualizer (zero dependencies).
 *
 *   node .opencode/office/office.js           # live office from the local OpenCode service
 *   node .opencode/office/office.js --demo    # offline deterministic demo
 *
 * Read-only observer: never sends prompts, never modifies OpenCode config.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { OfficeModel } = require('./lib/model');
const { DemoSource } = require('./lib/demo');
const { OpenCodeClient } = require('./lib/service');
const { createBridgeServer } = require('./lib/server');

const DEMO_DIRECTORY = 'demo/estudio-pixel';

function parseArgs(argv) {
  const args = {
    demo: false, noOpen: false, keepAlive: false, quiet: false, help: false, version: false,
    port: 0, theme: null, model: null
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--demo') args.demo = true;
    else if (a === '--no-open') args.noOpen = true;
    else if (a === '--keep-alive') args.keepAlive = true;
    else if (a === '--quiet' || a === '-q') args.quiet = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--version' || a === '-v') args.version = true;
    else if (a === '--port') {
      const next = argv[++i];
      const port = Number(next);
      if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('--port requiere un entero 0..65535');
      args.port = port;
    } else if (a.startsWith('--port=')) {
      const port = Number(a.slice(7));
      if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('--port requiere un entero 0..65535');
      args.port = port;
    } else if (a === '--theme') {
      const next = argv[++i];
      if (!['day', 'dusk', 'night'].includes(next)) throw new Error('--theme requiere day, dusk o night');
      args.theme = next;
    } else if (a.startsWith('--theme=')) {
      const next = a.slice(8);
      if (!['day', 'dusk', 'night'].includes(next)) throw new Error('--theme requiere day, dusk o night');
      args.theme = next;
    } else if (a === '--model') {
      const next = argv[++i];
      if (!['clasica', 'moderna', 'loft'].includes(next)) throw new Error('--model requiere clasica, moderna o loft');
      args.model = next;
    } else if (a.startsWith('--model=')) {
      const next = a.slice(8);
      if (!['clasica', 'moderna', 'loft'].includes(next)) throw new Error('--model requiere clasica, moderna o loft');
      args.model = next;
    } else {
      throw new Error('Opción desconocida: ' + a);
    }
  }
  return args;
}

function helpText() {
  return [
    'Oficina pixel art para OpenCode (read-only, sin dependencias)',
    '',
    'Uso:',
    '  node .opencode/office/office.js [opciones]',
    '',
    'Opciones:',
    '  --demo           No usa OpenCode: abre la oficina de demostración',
    '  --no-open        No abre la ventana; solo levanta el servidor local',
    '  --port <n>       Puerto local (0 = puerto libre automático)',
    '  --theme <t>      Tema inicial: day | dusk | night',
    '  --model <m>      Modelo de oficina: clasica | moderna | loft',
    '  --keep-alive     No cerrar el servidor cuando se cierre la ventana',
    '  --quiet, -q      Silencio en consola',
    '  --version, -v    Versión del pack',
    '  --help, -h       Esta ayuda',
    '',
    'Entorno:',
    '  OPENCODE_SERVER_URL + OPENCODE_SERVER_PASSWORD   Servicio explícito',
    '  OPENCODE_SERVICE_FILE                            Ruta a service.json',
    '  OPEN_OFFICE_BROWSER                              Navegador para la ventana --app',
    '',
    'Privacidad: escucha solo en 127.0.0.1; no envía datos a Internet.'
  ].join('\n');
}

function which(name, env) {
  const pathEnv = (env && env.PATH) || process.env.PATH || '';
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  for (const dir of pathEnv.split(path.delimiter)) {
    if (!dir) continue;
    for (const ext of exts) {
      const candidate = path.join(dir, name + ext);
      try {
        const st = fs.statSync(candidate);
        if (!st.isFile()) continue;
        if (process.platform !== 'win32') fs.accessSync(candidate, fs.constants.X_OK);
        return candidate;
      } catch { /* keep looking */ }
    }
  }
  return null;
}

/** Locate a Chromium-family browser that supports --app windows. */
function findAppBrowser(env = process.env, platform = process.platform) {
  if (env.OPEN_OFFICE_BROWSER && fs.existsSync(env.OPEN_OFFICE_BROWSER)) return env.OPEN_OFFICE_BROWSER;
  const exists = (p) => { try { return Boolean(p) && fs.existsSync(p); } catch { return false; } };
  if (platform === 'win32') {
    const roots = [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA, env.ProgramFiles && path.join(env.ProgramFiles, '..')].filter(Boolean);
    const rels = [
      'Microsoft\\Edge\\Application\\msedge.exe',
      'Google\\Chrome\\Application\\chrome.exe',
      'Chromium\\Application\\chrome.exe',
      'BraveSoftware\\Brave-Browser\\Application\\brave.exe'
    ];
    for (const root of roots) for (const rel of rels) {
      const p = path.join(root, rel);
      if (exists(p)) return p;
    }
    return null;
  }
  if (platform === 'darwin') {
    const paths = [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
    ];
    for (const p of paths) if (exists(p)) return p;
    return null;
  }
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser', 'vivaldi-stable']) {
    const found = which(name, env);
    if (found) return found;
  }
  return null;
}

/** Shell-free fallback command to open a URL in the default browser. */
function fallbackCommand(url, platform = process.platform) {
  if (platform === 'win32') return { command: 'rundll32.exe', args: ['url.dll,FileProtocolHandler', url] };
  if (platform === 'darwin') return { command: 'open', args: [url] };
  return { command: 'xdg-open', args: [url] };
}

/** Spawn a detached process and resolve true only once the OS actually spawned it. */
function launchDetached(command, args, platform = process.platform) {
  return new Promise((resolve) => {
    let settled = false;
    let child;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (ok) { try { child.unref(); } catch { /* ignore */ } }
      resolve(ok);
    };
    try {
      // windowsHide keeps the helper console from flashing on Windows.
      child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true });
    } catch {
      resolve(false);
      return;
    }
    child.once('error', () => finish(false));
    child.once('spawn', () => finish(true));
  });
}

async function openInWindow(url, options = {}) {
  const env = options.env || process.env;
  const platform = options.platform || process.platform;
  const browser = findAppBrowser(env, platform);
  if (browser) {
    // Per-launch private profile: avoids fixed-path tmp squatting and cross-run state.
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'opencode-office-profile-'));
    try { fs.chmodSync(profile, 0o700); } catch { /* best effort on Windows */ }
    const args = [
      `--app=${url}`,
      '--window-size=1420,920',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-mode'
    ];
    if (await launchDetached(browser, args, platform)) return { opened: true, kind: 'app', browser };
  }
  const fallback = fallbackCommand(url, platform);
  if (await launchDetached(fallback.command, fallback.args, platform)) {
    return { opened: true, kind: 'browser', browser: fallback.command };
  }
  return { opened: false, kind: 'none', browser: null };
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); } catch (err) {
    process.stderr.write(String(err.message) + '\n');
    process.exitCode = 2;
    return;
  }
  if (args.help) { process.stdout.write(helpText() + '\n'); return; }
  if (args.version) {
    let version = '0.0.0';
    try { version = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'pack.json'), 'utf8')).version || version; } catch { /* ignore */ }
    process.stdout.write(`opencode-office ${version}\n`);
    return;
  }

  const log = (...parts) => { if (!args.quiet) process.stdout.write(parts.join(' ') + '\n'); };
  const warn = (...parts) => { if (!args.quiet) process.stderr.write(parts.join(' ') + '\n'); };

  const cwd = process.cwd();
  const liveModel = new OfficeModel({ preferredDirectory: cwd, source: 'live' });
  const demoModel = new OfficeModel({ preferredDirectory: DEMO_DIRECTORY, source: 'demo' });
  const demo = new DemoSource(demoModel, { intervalMs: 1400 });
  const liveClient = new OpenCodeClient({ env: process.env });
  let mode = args.demo ? 'demo' : 'live';
  const listeners = new Set();
  const notify = () => { for (const fn of listeners) { try { fn(); } catch { /* ignore */ } } };

  // Wrap demo ticks so the browser receives each frame of the simulation.
  const demoTick = demo.tick.bind(demo);
  demo.tick = () => {
    demoTick();
    if (mode === 'demo') notify();
  };

  liveClient.on('status', (status) => {
    liveModel.setConnection({ connected: Boolean(status.connected), error: status.error, source: 'live' });
    if (mode === 'live') notify();
  });
  liveClient.on('service', (info) => {
    log(`  OpenCode: conectado (${info.source})`);
  });
  liveClient.on('sessions', ({ active, sessions }) => {
    for (const raw of sessions) liveModel.upsertSession(raw);
    liveModel.setActive(active);
    if (mode === 'live') notify();
  });
  liveClient.on('messages', ({ sessionID, messages }) => {
    liveModel.ingestMessages(sessionID, messages);
    if (mode === 'live') notify();
  });
  const quietEvent = /(\.delta|\.streamed|\.first-token|\.progress)$/;
  liveClient.on('event', (evt) => {
    liveModel.applyEvent(evt);
    if (mode === 'live' && evt && !quietEvent.test(evt.type || '')) notify();
  });

  const server = createBridgeServer({
    publicDir: path.join(__dirname, 'public'),
    log,
    getMode: () => mode,
    getSnapshot: () => (mode === 'demo' ? demoModel : liveModel).snapshot(),
    getMetrics: () => {
      const m = mode === 'demo' ? demoModel : liveModel;
      const dirs = new Set();
      for (const s of m.sessions.values()) if (!s.archived) dirs.add(s.directory || 'Sin proyecto');
      return { sessions: m.sessions.size, feed: m.feed.size, source: m.source, connected: Boolean(m.connected), offices: dirs.size, agents: m.sessions.size };
    },
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    setMode: async (next) => {
      if (next === mode) return;
      if (next === 'demo') {
        mode = 'demo';
        liveClient.stop();
        liveModel.setConnection({ connected: false, source: 'live' });
        demo.startAuto();
      } else {
        mode = 'live';
        demo.stopAuto();
        liveModel.setConnection({ connected: false, source: 'live' });
        liveClient.start();
      }
      notify();
    },
    onReset: async () => {
      if (mode === 'demo') {
        demo.stopAuto();
        demoModel.reset({ source: 'demo' });
        demoModel.bumpGeneration();
        demo.initialized = false; demo.step = 0; demo.employees.clear(); demo.usage.clear();
        demo.init();
        demo.startAuto();
      } else {
        liveClient.stop();
        liveModel.reset({ source: 'live' });
        liveModel.bumpGeneration();
        liveModel.setConnection({ connected: false, source: 'live' });
        liveClient.start();
      }
      notify();
    },
    onClientChange: (count) => {
      if (count > 0) {
        everConnected = true;
        if (exitTimer) { clearTimeout(exitTimer); exitTimer = null; }
      } else if (opened && everConnected && !args.keepAlive && !args.noOpen) {
        if (exitTimer) clearTimeout(exitTimer);
        exitTimer = setTimeout(() => { void shutdown('ventana cerrada'); }, 20000);
        if (exitTimer.unref) exitTimer.unref();
      }
    }
  });

  let everConnected = false;
  let exitTimer = null;
  let shuttingDown = false;

  async function shutdown(reason) {
    if (shuttingDown) return;
    shuttingDown = true;
    liveClient.stop();
    demo.stopAuto();
    try { await server.close(); } catch { /* ignore */ }
    if (reason && !args.quiet) log(`  Cerrando (${reason}).`);
    process.exit(0);
  }

  process.on('SIGINT', () => { void shutdown('SIGINT'); });
  process.on('SIGTERM', () => { void shutdown('SIGTERM'); });

  let started;
  try {
    started = await server.start(args.port, '127.0.0.1');
  } catch (err) {
    warn('No se pudo iniciar el servidor local: ' + (err && err.message ? err.message : err));
    process.exitCode = 1;
    return;
  }

  const query = [];
  if (args.theme) query.push('theme=' + encodeURIComponent(args.theme));
  if (args.model) query.push('model=' + encodeURIComponent(args.model));
  if (args.demo) query.push('demo=1');
  const url = started.url + '/' + (query.length ? '?' + query.join('&') : '');

  if (mode === 'demo') {
    demo.startAuto();
  } else {
    liveClient.start();
  }

  let opened = false;
  let windowKind = 'none';
  if (!args.noOpen) {
    const result = await openInWindow(url, { env: process.env });
    opened = result.opened;
    windowKind = result.kind;
  }

  log('Oficina OpenCode');
  log('  Modo   : ' + mode + (args.demo ? ' (sin conexión al servicio)' : ''));
  log('  URL    : ' + url);
  log('  Ventana: ' + (args.noOpen ? 'no abierta (--no-open)' : windowKind === 'app' ? 'app nativa del navegador' : windowKind === 'browser' ? 'navegador por defecto' : 'sin navegador; abre la URL manualmente'));
  log('  Cerrar : Ctrl+C');
  if (args.noOpen) log('  (servidor activo hasta Ctrl+C)');

  // Periodic housekeeping for stale tools/sessions even when no client polls snapshots.
  const housekeeping = setInterval(() => {
    if (mode !== 'live') return;
    const expired = liveModel.expire();
    const pruned = liveModel.housekeep();
    if (expired || pruned) notify();
  }, 1500);
  if (housekeeping.unref) housekeeping.unref();
}

if (require.main === module) {
  main().catch((err) => {
    process.stderr.write('office: ' + (err && err.message ? err.message : String(err)) + '\n');
    process.exitCode = 1;
  });
}

module.exports = { parseArgs, helpText, findAppBrowser, openInWindow, which, fallbackCommand, launchDetached, DEMO_DIRECTORY };

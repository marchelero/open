# Plan técnico — Oficina pixel art v8

> PRD: `docs/prds/2026-12-28_2000-oficina-pixel-art-v8.prd.md`

## Backend
- `lib/sanitize.js`: `redactSecrets` para comandos/URLs/headers/flags; `shortCommand` redacta.
- `lib/actions.js`: targets de shell/URL pasan por redacción.
- `lib/service.js`: `discoverService` restringe URLs http a loopback literal; polling con cursor round-robin (hasta 14 por ciclo).
- `lib/model.js`: generación para nombres/apariencia; `appearance.female`; sanitización de `session.moved/forked`; TTL duro 10 min; tope `skillKeys`; `housekeep()` booleano; `updatedAt` en snapshot; prompt/título redactados.
- `lib/server.js`: CSP Trusted Types + COOP; tope SSE 32 con backpressure; rate-limit `/api/mode`; validación Origin/Sec-Fetch-Site + JSON; `/api/reset`; health/metrics sin snapshot.
- `lib/appearance.js`: paleta de piel mayoritariamente clara + tonos diversos; exporta paletas para tests.
- `office.js`: `getMetrics` sin snapshot, `onReset` demo/live con bumpGeneration, housekeeping periódico, desconexión live al pasar a demo.

## Frontend
- `office.js`: tareas de pasante con paradas (`stops`) y lotes de hasta 5; entrada/salida lateral; carrito autónomo con waypoints, recolección, viaje al archivo y descarga; escritorio del robot operador; render del carrito y pasantes por fase; caché de gradientes; fallback sólo si rAF se estanca.
- `sprites.js`: `drawPaperCart`, pila de papeles; guardia de barba/bigote según `female`; caché de brillo de lámpara.
- `models.js`: posiciones de operador y carrito fuera de recepción; duraciones idle 8–19 s.
- `closeup.js`: `drawRobotFace` para operador; branch de tarea de biblioteca en idle; sin rama `stretch` duplicada; caché de gradiente de PC.
- `app.js`: política Trusted Types, reinicio, close-up 30 fps con texto cacheado, foco preservado, close-up/photo/tabs/search ARIA, teclado en canvas y guardas de atajos, guardado de vista diferido, `?demo=1` fuera, feed con `selectOffice`, tope 4 jefes.
- `font.js`: memoización de normalize/measure/wrap y caché de píxeles de glifos.
- `index.html`/`styles.css`: botón reiniciar, canvas accesible y fallback, regiones live, pausa del close-up, contraste/objetivos/reduced-motion.

## Tests y docs
- Unitarios: SSE multi-cliente/cap, reset/CSRF/rate-limit, health/metrics sin snapshot, redacción, polling >14, `session.moved`, TTL duro, skillKeys, housekeep, apariencia clara, generación/female.
- `browser-smoke.js`: 83 checks (pasantes por lote, write/read/shell, carrito, robot, reinicio, ARIA/foco/teclado, sin barras obsoletas).
- `soak.js`: topes, TTL duro, pendingTools, secretos, updatedAt.
- READMEs/PROJECT/docs v8 y gates de pack.

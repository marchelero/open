# Plan técnico — Oficina pixel art v6

> PRD: `docs/prds/2026-12-28_1800-oficina-pixel-art-v6.prd.md`

## Backend
- `lib/model.js`: `sessionTtlMs` (24 h), `maxSessions` (300), `_prune(now)` en `snapshot()`; poda sesiones viejas/tope y limpia feed; demo excluido de TTL.
- `lib/server.js`: `sendSseJson`, `snapshotJson` con dedupe/throttle, contadores de broadcast/snapshot, ruta `GET /api/metrics` con memoria de proceso y métricas del modelo.
- `office.js`: `getMetrics` con sesiones/feed del modelo activo.
- `test/soak.js`: topes, TTL, tamaño de snapshot, 3000 ticks demo.

## Frontend
- `font.js`: glifos `…`, `¿`, `¡` + normalize.
- `models.js`: `zone` en spots, `coffee2`, `mergeTheme` menos oscuro.
- `sprites.js`: (v5) laptop/escritorio jefe; sin cambios nuevos.
- `office.js`:
  - caché estática (`_staticFor`, `_drawWallStatic`, `_drawWallDynamic`), dinámicas de zona (pizarrón de reunión, lámpara biblioteca, zona seleccionada).
  - rAF único + `_closeupFn`, `_onVis`/visibilidad, fallback sin render oculto.
  - layout adaptativo (columnas según visibles, `rugX0/rugX1`, `maxSlots` por capacidad), `_drawPodDecor`, `_drawBossBackdrop` integrado.
  - gestor de etiquetas/burbujas/badges anticolisión; hover/selección; `hitZone`/`zoneSummary`.
  - actividades por hora; `actorRuntime` con zona; `actorPartner`; punto/teléfono/placa del jefe IA; luces en `_drawTint`.
- `closeup.js`: `zoneBackdrop` por zona; fondos; ya tenía pasillo/acompañante/manos v5.
- `app.js`: tema auto y ciclo de 4 modos, pausa por oficina, cámara zoom/pan, búsqueda, filtro feed, zonas, métricas/MEM, PNG, sonido opcional, tema automático, deep-link/URL, atajos, trampa de foco, persistencia y caché de retratos; close-up loop movido al renderer.
- `index.html` / `styles.css`: controles nuevos, buscador, filtro de feed, panel de métricas, estilos de zoom, tooltip, close-up, transiciones y reduced-motion.

## Tests
- `browser-smoke.js`: 61 checks (agrega caché estática, métricas, zoom, búsqueda, filtro, zona, sonido, PNG, tema auto, atajo, deep-link, métricas de servidor).
- `soak.js`.

## Riesgo y reversibilidad
Medio en frontend; bajo en backend. Revertir = restaurar archivos v6 manteniendo v5.

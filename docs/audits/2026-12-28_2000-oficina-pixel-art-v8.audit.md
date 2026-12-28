# Auditoría — Oficina pixel art v8

> Reporte: [`docs/reports/2026-12-28_2000-oficina-pixel-art-v8.report.md`](../reports/2026-12-28_2000-oficina-pixel-art-v8.report.md)

## Veredicto

**PASS** — v8 implementado y verificado; hallazgos de las 4 revisiones corregidos y sin regresión del pack.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC8-01 Pasantes por lote y puerta lateral | PASS | `_dispatchInternTasks` lotes hasta 5 / máx 3; smoke `agrupan tareas en lote`, `leave` |
| AC8-02 write/read/shell con pasantes | PASS | `_makeInternTask` stops archivo/biblioteca/robot; smoke `llevan documentos al archivo`, `shell va al robot operador`, `nadie del equipo va caminando al archivador` |
| AC8-03 Carrito recorriendo y archivando | PASS | `_updateCart`/`_collectNearCart`/`_cartWaypoints`; smoke carrito no estacionado en recepción, crece, va/descarga/archiva e hitbox |
| AC8-04 Operador robot y close-up | PASS | `drawRobotFace`, escritorio en `_drawPods`, close-up metal detectado en smoke, hitbox operador |
| AC8-05 Idle calmo y apariencia/nombres | PASS | duraciones 8–19 s; test piel clara ≥72% con diversidad; test `appearance.female` vs nombres; guardias en sprites/closeup |
| AC8-06 Reinicio | PASS | `POST /api/reset` + botón; smoke regenera nombres/aspecto y limpia selección/vista/carrito + anuncio |
| AC8-07 Hallazgos revisión | PASS | tests SSE multi/cap, CSRF/reset/rate-limit, health/metrics sin snapshot, polling >14, redacción, session.moved, TTL duro, skillKeys, housekeep; smoke ARIA/foco/teclado/modo foto/búsqueda |
| AC8-08 Sin regresión | PASS | 62 unit tests, 83 smoke checks, soak PASS, tokens 4898, gates verdes |

## Notas
- La tasa de 250 ms en `/api/mode` evita dobles clics accidentales; los tests esperan la ventana antes de reintentar.
- Los documentos se archivan por pasantes; el carrito recoge pilas de escritorio y ambas vías convergen en el archivador.

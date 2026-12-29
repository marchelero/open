# Reporte — Oficina pixel art v6

> PRD: [`docs/prds/2026-12-28_1800-oficina-pixel-art-v6.prd.md`](../prds/2026-12-28_1800-oficina-pixel-art-v6.prd.md)

## Entregado

- **Visual**: paletas/iluminación con luces cálidas por tema y viñeta; layout adaptativo con columnas/espaciado según agentes visibles, alfombras ajustadas y decoración lateral (plantas, dispensador, biblioteca, lámpara); fondo de vidrio/madera y planta en el despacho de cada jefe IA; gestor anticolisión de etiquetas/burbujas/badges con carteles de zona/biblioteca reservados; glifos `…`, `¿`, `¡`; fondos de close-up por zona (baño, cocina, biblioteca, reunión, juegos, descanso, archivo, recepción); pizarrón de reunión animado.
- **Funcional**: zoom/pan con rueda/botones/teclado/arrastre y doble clic de foco; búsqueda de agentes; filtro de feed; clic/hover de zona con detalle lateral; pausa por oficina; atajos (`1/2/3`, `T`, `L`, `F`, `+/-/0`, `/`, `←/→`, `Esc`); deep-link y URL sincronizada; tema automático por hora; persistencia de tema/modelo/etiquetas/filtro/vista/sonido; panel de métricas con tokens/costo por modelo, acciones >30 s y botón `MEM` (servidor+navegador); export PNG; sonido opcional WebAudio apagado por defecto; trampa de foco/aria en close-up; actividades sesgadas por hora, segundo puesto de café y pizarrón animado.
- **Memoria/rendimiento**: un solo rAF para oficina+close-up; render/timers detenidos con `document.hidden` y puesta al día al volver; escenario estático cacheado en canvas offscreen por modelo+tema; retratos e ícono de teléfono cacheados por apariencia+tema; DOM con firmas HTML; backend con SSE serializado una vez, dedupe y throttle 120 ms, `GET /api/metrics`, poda de sesiones por TTL 24 h y tope 300 (acciones 40, feed 240, cachés 150/100); soak test.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 52/52 |
| `node .opencode/office/test/browser-smoke.js` | PASS 61 checks, 0 errores de navegador |
| `node .opencode/office/test/soak.js` | PASS (60 sesiones tope, feed 240, snapshot <300 KB, TTL, demo 3000 ticks; ~12 MB heap) |
| Smoke nuevos controles | caché `clasica\|day`, métricas 4+, zoom/reset, búsqueda 7→0→7, filtro feed, clic zona, sonido, PNG, tema auto, atajo modelo, métricas servidor, URL profunda |
| `GET /api/metrics` | responde `rssBytes`, `heapUsedBytes`, `sessions`, `broadcasts`, `lastSnapshotBytes` |
| `measure-tokens.js --max=5200` | 4898 = baseline |
| Gates del pack | smoke, eval-static, wiring, subagent, plugins, stack-env, installer, counts, lockfile, lint-docs, scan-secrets, catalog-digest verdes |

## Notas
- Reiniciar la oficina en ejecución para cargar backend/frontend nuevos.
- Sin dependencias externas ni cambios de boot/tokens.

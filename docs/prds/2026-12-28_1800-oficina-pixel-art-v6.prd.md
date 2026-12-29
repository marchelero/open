# Oficina pixel art v6 — pulido visual, más interacción y memoria acotada

> PRD v6: aplicación completa de las propuestas pro sobre v5: mejoras visuales, funcionales y de memoria/rendimiento.

## Status
IMPLEMENTED — 52 tests unitarios, browser smoke 61 checks, soak test PASS, gates del pack verdes y tokens 4898.

## Alcance

### Visual
- Paletas/iluminación por tema (día/atardecer/noche con menos oscurecimiento, luces ambientales cálidas en zonas/escritorios/ventanas y viñeta).
- Layout adaptativo por cantidad de agentes con columnas/escalas dinámicas, alfombra ajustada y decoración lateral (plantas, dispensador, biblioteca, lámpara).
- Despacho del jefe IA con fondo de vidrio/madera, planta y escritorio ejecutivo ya existente.
- Gestor de etiquetas anticolisión (`_drawNameSmart`, `_drawBubbleSmart`, `_drawBadgeSmart`) con reserva de carteles de zona/biblioteca y prioridades.
- Fuente con glifos `…`, `¿`, `¡`.
- Close-up con fondos por zona (baño, cocina, biblioteca, reunión, juegos, descanso, archivo, recepción) y transición CSS.
- Pizarrón de reunión con progreso animado; polvo/luces; foco/zoom.

### Funcional
- Actividades sesgadas por hora, segundo puesto de café, charlas entre cercanos, reuniones con pizarrón.
- Zoom/pan (rueda, botones, teclado, arrastre), doble clic para foco en zona/escritorio, foco desde feed/búsqueda.
- Buscador de agentes por nombre/cargo/acción, filtro de feed por estado.
- Clic/hover en zonas con resumen y detalle lateral.
- Pausa por oficina, atajos (`←/→`, `1/2/3`, `T`, `L`, `F`, `+/-/0`, `/`, `Esc`), deep-link `office/agent/model/theme`, URL sincronizada.
- Tema automático por hora, persistencia de tema/modelo/etiquetas/filtro/vista/sonido.
- Panel de métricas (tokens/costo por modelo, activos, acciones >30 s, memoria navegador/servidor con botón `MEM`).
- Exportar captura PNG; sonido opcional WebAudio (apagado por defecto); accesibilidad (trampa de foco, aria-hidden, reduced motion).

### Memoria/rendimiento
- Un solo bucle rAF para oficina+close-up; se detiene render/timers con `document.hidden` y reanuda con reloj real.
- Escenario estático cacheado por modelo+tema (canvas offscreen).
- Retratos/ícono teléfono cacheados por apariencia+tema; DOM con firmas de HTML.
- SSE: snapshot serializado una vez, dedupe por JSON idéntico y throttle 120 ms; `GET /api/metrics`.
- Modelo: poda por TTL (24 h) y tope de sesiones (300), feed 240, acciones 40, caches 150/100.
- `test/soak.js` verifica topes/TTL/snapshot y 3000 ticks de demo.

## Criterios de aceptación

- [ ] AC6-01 Visual: temas/luces, layout adaptativo, despacho jefe IA, etiquetas sin solapes, fuente completa, fondos close-up.
- [ ] AC6-02 Funcional: zoom/pan, búsqueda, filtros, zonas, atajos, deep-link, tema auto, pausa por oficina, PNG, sonido opcional, métricas.
- [ ] AC6-03 Memoria: un rAF, pausa al ocultar, caché estática, retratos cacheados, SSE dedupe, TTL/topes, métricas/soak.
- [ ] AC6-04 Calidad: 52 unitarios, 61 checks de browser smoke, soak PASS, tokens 4898, gates verdes.

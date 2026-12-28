# Reporte — Oficina pixel art v8

> PRD: [`docs/prds/2026-12-28_2000-oficina-pixel-art-v8.prd.md`](../prds/2026-12-28_2000-oficina-pixel-art-v8.prd.md)

## Entregado

- **Pasantes por lote y flujo de archivo**:
  - Cola con lotes de hasta 5 tareas similares por pasante (tope 3 pasantes), entrada/salida caminando por la puerta lateral derecha.
  - `write`/`compact`: pasante recoge el documento en el escritorio del agente y lo archiva; `read`: pasa por biblioteca y entrega libro; `shell`: pasa por el robot operador y entrega resultado; `delegate` y otras: handoff en mano. El agente ya no camina al archivador.
  - Soporte de paradas múltiples por tarea (`stops`), carrito opcional en pasantes, etiquetas por fase (`GUARDAR`, `ARCHIVO`, `ARCHIVANDO`, lote `+N`).
- **Carrito de archivo autónomo**:
  - Waypoints por modelo frente a los pods; recoge pilas de los escritorios cercanos; la torre crece; viaja al archivo, descarga con brillo/archivador activo y retoma el recorrido.
  - Ya no queda estacionado en recepción; tiene hitbox/tooltip con estado y contador.
- **Operador robot**:
  - Escritorio-terminal propio en la franja inferior fuera del archivo, con silla, laptop/teléfono, etiqueta `ROBOT · TERMINAL` y nombre; filas reacomodadas para dejar espacio.
  - Close-up con `drawRobotFace` (cabeza metálica, visor, ojos cyan, antena) sin rostro humano.
- **Ritmo y apariencia**:
  - Actividades idle de 8–19 s y rotaciones más calmas.
  - ~84% de tonos de piel claros con diversidad; `appearance.female` en nombres femeninos evita barba/bigote en sprites y close-up; generación determinista para nombres/apariencia.
- **Reinicio**:
  - Botón `REINICIAR` + `POST /api/reset` con validación de Origin/JSON; demo y live se reinician y avanzan generación; el cliente limpia close-up, selección, pausa, zoom, runtime y carrito; anuncio accesible.
- **Revisión de seguridad/backend**:
  - SSE multi-cliente con snapshot/último payload, tope configurable (32) con 503 y corte por backpressure; rate-limit 250 ms en `/api/mode`; `/api/health` y `/api/metrics` no construyen snapshot; CSP `require-trusted-types-for 'script'; trusted-types office` + COOP.
  - Redacción de secretos en comandos/URLs/headers/flags/prompt/título; `session.moved/forked` sanitizado; TTL duro 10 min; `pendingTools` 5 min; tope `skillKeys`; `housekeep()` booleano; polling de historial con round-robin >14 sesiones; URLs de entorno restringidas a loopback literal/https.
- **Revisión de rendimiento/accesibilidad/código**:
  - Close-up 30 fps con textos DOM cacheados; fallback sólo si rAF se estanca; vista guardada al final del gesto; caché de fuente/glifos/medición/wrap y gradientes; Trusted Types; foco preservado en re-render.
  - Canvas con `tabindex`/role/fallback, `Tab` recorre personajes, `Enter` abre close-up, flechas desplazan con zoom, `aria-live`; atajos con guarda de modificadores y controles.
  - Tabs ARIA/roving, close-up con `inert` + pausa + foco atrapado, modo foto con foco/anuncio, búsqueda con estado y Escape, contraste/objetivos/reduced-motion.
  - Fixes: close-up de tarea de biblioteca en idle, rama `stretch` muerta, feed usa `selectOffice`, `?demo=1` eliminado, tope de jefes en panel, límites de pasantes, live desconectado al pasar a demo.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 62/62 |
| `node .opencode/office/test/browser-smoke.js` | PASS 83 checks, 0 errores |
| `node .opencode/office/test/soak.js` | PASS (~12–18 MB heap) |
| `node .opencode/bin/measure-tokens.js --max=5200` | 4898 = baseline |
| Gates del pack | smoke, eval-static, wiring, subagent, plugins, stack-env, installer, counts, lockfile, lint-docs, scan-secrets, catalog-digest verdes |

## Notas
- Reiniciar la oficina en ejecución (`Ctrl+C` y volver a lanzar `node .opencode/office/office.js`) para ver v8.
- Sin dependencias externas ni cambios de boot/tokens.

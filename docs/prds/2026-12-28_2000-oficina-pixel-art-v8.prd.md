# Oficina pixel art v8 — pasantes por lote, carrito archivador, robot operador y hardening

> PRD v8: evolución pedida sobre v7 (flujo de pasantes/carrito/archivo, operador robot, ritmo idle, nombres/apariencia, reinicio) + corrección de todos los hallazgos de las 4 revisiones (seguridad, rendimiento, accesibilidad y código).

## Status
IMPLEMENTED — 62 tests unitarios, browser smoke 83 checks, soak PASS, gates verdes y tokens 4898.

## Alcance

- **Pasantes por lote (3–5 tareas)**:
  - Cola de tareas y despacho en lotes de hasta 5 tareas similares por pasante (tope 3 pasantes simultáneos).
  - Entran y salen caminando por la puerta lateral derecha (`exit {x:1222,y:592}`), sin aparecer de golpe.
  - `write`/`compact`: el pasante retira el documento en el escritorio del agente y lo lleva al archivo; el agente no abandona su puesto.
  - `read`: el pasante pasa por la biblioteca (bibliotecaria) y entrega el libro al agente.
  - `shell`: el pasante va al escritorio-terminal del robot operador y luego entrega el resultado al agente.
  - `delegate` y resto de tareas: handoff en mano al agente destino; el pasante puede llevar carrito.
- **Carrito de archivo recorriendo la oficina**:
  - Deja de estar fijo en recepción: recorre los carriles frente a los pods con waypoints por modelo.
  - Recoge pilas de papel de los escritorios que tiene enfrente, la torre crece con los papeles y va al archivo al superar el umbral o al recibir papeles.
  - Descarga y archiva en el archivador, luego retoma el recorrido; hitbox y tooltip propios.
- **Operador robot**:
  - Robot con nombre propio en escritorio-terminal fuera del archivo, con silla, escritorio equipado, laptop/teléfono y etiqueta `ROBOT · TERMINAL`.
  - Close-up con rostro robótico (`drawRobotFace`) y sin rostro humano/barba.
  - Filas de trabajo reacomodadas para dejar libre la franja inferior del operador.
- **Ritmo idle más calmo**: duraciones de actividades ~8–19 s (antes ~3–6 s), recorridos más pausados y rotaciones menos frecuentes.
- **Nombres y apariencia coherentes**:
  - Mayoría clara de tonos de piel claros (~84%) con diversidad (tonos trigueños/oscuros).
  - Nombres femeninos marcados (`appearance.female`) y sin barba/bigote; apariencia y nombres deterministas por generación.
  - `REINICIAR` rota nombres/apariencia y limpia runtime visual, carrito, selección y vista.
- **Reinicio**: botón `REINICIAR` + `POST /api/reset` (mismo control CSRF/JSON que `/api/mode`), limpia demo/live y avanza generación de nombres/apariencia; el cliente limpia selección, pausa, close-up, carrito, zoom y runtime.
- **Revisión de seguridad/backend**:
  - SSE: cliente nuevo recibe snapshot/último payload correcto; tope 32 clientes (503) y corte por backpressure; dedupe con `updatedAt`.
  - Polling de historial con round-robin más allá de 14 sesiones; URLs de entorno restringidas a loopback literal HTTPS/loopback http; redacción de secretos en comandos/URLs/headers/flags/prompt/título; sanitización de `session.moved/forked`; TTL duro de tools 10 min; tope de `skillKeys`; poda en housekeeping; `/api/health` y `/api/metrics` sin construir snapshot; CSP con Trusted Types y COOP.
- **Revisión de frontend/rendimiento/accesibilidad**:
  - Close-up a 30 fps con una sola actualización de texto DOM; fallback sólo si rAF se estanca >650 ms; guardado de vista en `localStorage` al final del gesto; caché de fuente/glifos, medición, wrap y gradientes.
  - Trusted Types (`policy office`), preservación de foco en re-render de paneles, `?demo=1` eliminado de la URL, clic del feed usa `selectOffice`, tope de 4 jefes en el panel.
  - Canvas accesible: `tabindex`, role, texto alternativo, `Tab` recorre personajes, `Enter` abre close-up, flechas desplazan con zoom, región `aria-live`; atajos ignoran Ctrl/Meta/Alt y controles interactivos.
  - Tabs ARIA con roving tabindex, close-up con `inert`, pausa accesible, foco gestionado en modo foto, búsqueda con estado/limpieza Escape, foco visible, contrastes y objetivos táctiles ≥24 px, `prefers-reduced-motion`.
  - Correcciones de lógica: close-up de tarea de biblioteca en idle, eliminación de rama `stretch` muerta, límites de pasantes/tareas, desconexión de live al cambiar a demo.
- **No regresión del pack**: sin agents/commands/skills/plugins/bin/`opencode.json`; `measure-tokens --max=5200` sigue en 4898.

## Criterios de aceptación
- [ ] AC8-01 Pasantes por lote (hasta 5 tareas similares) con entrada/salida por puerta lateral.
- [ ] AC8-02 `write`/`read`/`shell` usan pasantes (archivo, biblioteca y robot operador); el agente no camina al archivo.
- [ ] AC8-03 Carrito recorre la oficina, recoge pilas de papel, va al archivo y descarga.
- [ ] AC8-04 Operador robot en escritorio-terminal propio y close-up robótico.
- [ ] AC8-05 Idle más calmo; nombres/apariencia coherentes (mayoría piel clara, sin barba en nombres femeninos).
- [ ] AC8-06 Botón `REINICIAR` regenera nombres/apariencia y limpia runtime/carrito/selección/vista.
- [ ] AC8-07 Hallazgos de seguridad, rendimiento, accesibilidad y código corregidos con tests.
- [ ] AC8-08 Sin regresión: 62 tests unitarios, 83 checks smoke, soak PASS, tokens 4898, gates verdes.

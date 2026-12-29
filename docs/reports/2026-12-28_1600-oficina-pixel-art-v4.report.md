# Reporte — Oficina pixel art v4

> PRD: [`docs/prds/2026-12-28_1600-oficina-pixel-art-v4.prd.md`](../prds/2026-12-28_1600-oficina-pixel-art-v4.prd.md)

## Entregado

- **Pizarras**: `MISIONES` → `RESUMEN` (stats de activos/agentes/skills). `ORDEN DEL JEFE` se evaluó: al no existir avatar y llegar la orden por llamada, el pizarrón pasa a `LLAMADA DEL JEFE`, con teléfono sonando y encabezado resaltado cuando entra una llamada; el pedido se sigue viendo debajo.
- **Jefe sin avatar**: `lib/model.js` ya no serializa `supreme.appearance`; en el canvas el despacho muestra una línea directa roja grande (`drawHotlinePhone`) y el cartel `LLAMADA ENTRANTE`; los escritorios de los jefes de modelo muestran el teléfono sonando al entrar la orden; el panel lateral usa un ícono de teléfono en vez de retrato; el close-up del Jefe dibuja la central telefónica con la orden y sin rostro.
- **Nombres y cargos**: nombres aleatorios deterministas únicos (`PERSON_NAMES`) y cargos derivados del agente (`Builder`, `Code Reviewer`, `Docs Writer`, etc.); jefes `Jefe`, personal `Bibliotecaria`/`Operador`, pasantes `Pasante`, con nombres propios también para bibliotecaria, operador y pasantes. En el canvas solo se ve el nombre (`JOE`, `JULIA`, `IKER`); tooltip, filas del panel, detalle, feed y close-up muestran `NOMBRE - CARGO`.
- **Más escritorios**: `maxAgents` 18; capacidad visible 12/9/6/4 según 1/2/3/4 jefes; filas centradas según los agentes reales de cada pod, carriles dinámicos y alfombras recortadas al uso.
- **Asientos**: spots con `chair`, `stool`, `beanbag`, `armchair`, `mat` o `builtin` (sofá/banco/mesa); sprites nuevos y sillas de lectura en la biblioteca; tapete `SALIDA` en la puerta.
- **Pasantes**: nombre propio, velocidad 86–88 (similar a empleados), fases `to → handoff → back → leave`; al volver caminan hasta la salida y salen del canvas; sin borrado instantáneo por límite (12) ni al cambiar de oficina (se redirigen caminando a la salida). Las etiquetas de memo solo se muestran mientras van de ida.
- **Diálogos**: 38 frases y `_pairDialogues` para que dos personajes idle cercanos conversen alternando turnos.
- **Close-up con manos**: brazos/mangas y manos animadas para teclado (escribir/terminal/planificar/investigar), lápiz sobre hoja, libro grande, skill con brillo, café/taza, comida con tenedor, control de juegos, lavado de manos, regadera, teléfono, reunión, charla, ventana, siesta y estiramiento; Jefe en central telefónica.
- **UI**: `SIN TAREAS ACTIVAS` reemplaza a `OFICINA EN PAUSA` para no confundir el idle con una pausa.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 52/52 |
| `node .opencode/office/test/browser-smoke.js` | PASS 42 checks, 0 errores de navegador |
| Smoke — Jefe | sin avatar (`supremeAppearance=false`), sin retrato, close-up `JEFE` con 55+ colores |
| Smoke — nombres | jefes/agentes con nombre y cargo; tooltip `Max - Backend Reviewer`; panel/close-up `NOMBRE - CARGO` |
| Smoke — escritorios/asientos | capacidad 18; asientos `builtin, armchair, mat, stool, beanbag, chair` |
| Smoke — pasantes | `Ivy leave=true`; tipos `plan, read, research, write`; entrega en mano |
| Smoke — diálogos | `_pairDialogues` devuelve línea entre personajes cercanos |
| Capturas revisadas | Clásica/Moderna/Loft, descanso, Jefe, acciones (write/read/shell/skill/delegate/think/plan/research) y actividades idle (coffee/eat/game/wash/nap/phone/chat/meet/gaze) |
| `measure-tokens.js --max=5200` | 4898 = baseline |
| Gates del pack | smoke, eval-static, wiring, subagent, plugins, stack-env, installer, counts, lockfile, lint-docs, scan-secrets, catalog-digest verdes |

## Notas

- La oficina activa del usuario debe reiniciarse para cargar el backend nuevo (sin `supreme.appearance`, nombres/cargos, límite 18); el frontend nuevo se sirve al recargar.
- El detalle de pedidos por teléfono se apoya en el prompt existente del snapshot; no se agregaron endpoints ni campos sensibles.

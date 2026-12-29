# Reporte — Oficina pixel art v3

> PRD: [`docs/prds/2026-12-28_1430-oficina-pixel-art-v3.prd.md`](../prds/2026-12-28_1430-oficina-pixel-art-v3.prd.md)

## Entregado

- **3 modelos de oficina** (`public/js/models.js`): Clásica (cálida, zonas a ambos lados), Moderna (fría/teal-coral, zonas en columna izquierda + fila superior), Loft (industrial oscuro, open-space a la izquierda y zonas a la derecha). Selector `OFICINA` en la cabecera, flag `--model`, query `?model=`, persistencia en `localStorage`.
- **Áreas distribuidas** en cada modelo: REUNIÓN, DESCANSO, COMEDOR, JUEGOS, BAÑO, BIBLIOTECA, ARCHIVO y RECEPCIÓN (Clásica/Loft), con muebles propios (mesa y pizarra, sofá, heladera/mesada/mesa, arcade/foosball/consola, lavatorio/espejo/toilette, estanterías, archivadores, banco/cabina) y actividades idle (`eat`, `game`, `meet`, `wash`, `coffee`, `read`, `nap`, `chat`, `phone`, `gaze`, `stretch`).
- **Canvas 1200×675** a ancho completo, sprites v2 reutilizados, fuente con `Ñ` (BAÑO/REUNIÓN/COMEDOR).
- **Archivo**: `write`/`edit` → 0.75 s escribiendo → camina con el papel al ARCHIVO → abre archivador y guarda 1.15 s (`GUARDAR …` / `GUARDANDO`) → vuelve caminando al escritorio. `write`/`edit` de demo con ticks 4.
- **Close-up** (`public/js/closeup.js` + modal): rostro grande con gafas/ojos que parpadean/boca/peinado/corona/gorra/capa + escena POV animada por acción (`write`, `read`, `shell`, `plan`, `research`, `skill`, `delegate`, `think`, `speak`), tarea de archivo y actividades idle; se abre con clic en canvas, fila de agente, botón `VER CLOSE-UP`/`VER`, o Jefe; cierra con `Esc`, botón o backdrop.
- **Fixes**:
  - Letreros de escritorio solo si el personaje está sentado (sin etiquetas fantasma ni duplicadas); etiquetas de actores clampeadas, `tagDy` en sofá/comida/lounge/recepción y 4 capas para pasantes.
  - `JEFE SUPREMO` → `JEFE` en canvas, panel, close-up, estado y docs actuales.
  - Al llegar una instrucción, el personaje camina de vuelta a su escritorio (`_sendToDeskWalk`/tarea `summon`) en vez de teletransportarse; también al salir de biblioteca/archivo.
  - Simulador con reloj real: `_step()` + `setInterval` de respaldo si `requestAnimationFrame` se pausa/atenúa; `Espacio` ya no pausa; cartel `PAUSA ACTIVA` sobre el canvas al pausar con el botón.
  - Orden estable de pods/escritorios; jefes re-rutean si el objetivo se mueve.
- **Demo**: 4 oficinas, 5 modelos, 16 agentes.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 51/51 |
| `node .opencode/office/test/browser-smoke.js` | PASS 34 checks, 0 errores de navegador |
| Smoke — modelos | Clásica/Moderna/Loft cambian `layout.model.key`; 8 zonas presentes |
| Smoke — close-up | Abre por panel y por clic en canvas, canvas 61+ colores, cierra |
| Smoke — idle | `eat`, `game`, `meet` + caminatas |
| Smoke — retorno | caminando (`toDesk` + `summon`) sin teletransporte |
| Smoke — reloj real | `_step` avanza ~493 ms simulados sin rAF |
| Smoke — pasantes/archivo/biblioteca/jefe | tipos `plan,read,research,write`; archivo, biblioteca, llamada y visita OK |
| `measure-tokens.js --max=5200` | 4898 = baseline |
| Gates del pack | smoke, eval, wiring, subagents, plugins, installer, counts, lockfile, lint-docs, scan-secrets verdes |
| Capturas revisadas | Clásica, Moderna, Loft, close-up write y lectura, biblioteca, descanso, archivo |

## Notas

- El modo `--demo` con `?model=moderna|loft` o el selector permiten ver los 3 modelos.
- La oficina activa del usuario debe reiniciarse (cerrar y volver a ejecutar `node .opencode/office/office.js`) para cargar el backend nuevo (`internAppearance`, demo de 4 oficinas); el frontend nuevo se sirve al recargar.

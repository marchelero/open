# Auditoría — Oficina pixel art v10

> Reporte: [`docs/reports/2026-12-29_0020-oficina-pixel-art-v10.report.md`](../reports/2026-12-29_0020-oficina-pixel-art-v10.report.md)
> PRD: [`docs/prds/2026-12-29_0020-oficina-pixel-art-v10.prd.md`](../prds/2026-12-29_0020-oficina-pixel-art-v10.prd.md)

## Veredicto

**PASS** — los 6 puntos pedidos implementados y verificados; sin regresión de la oficina ni del pack.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC10-01 Carrito siempre con portador visible | PASS | `_cartAttendant`/`_syncCartAttendantPose`; smoke `v10 carrito con pasante que lo lleva` (pos a 43 px) y `v10 carrito: siempre acompanado por su pasante (sin separarse)`; captura día revisada |
| AC10-02 Portador pasante y reinicio limpio | PASS | Pasante con nombre/gorra/morral, hitbox `Pasante - Pasante`, `pose:'point'` sobre el manubrio; reset verifica `papers === 0` + `attendant` + `pusherPos`; smoke 113 |
| AC10-03 Placa `TERMINAL` anclada sin `ROBOT · TERMINAL` | PASS | `sprites.drawDesk({type:'operator'})` con badge 2x `TERMINAL` + nombre debajo; smoke `v10 terminal con placa anclada al escritorio y sin cartel flotante` y `v10 textos limpios`; captura revisada (IKER/TERMINAL) |
| AC10-04 Biblioteca sin `OPENCODE` gigante | PASS | `_librarySkills` filtra `opencode`; etiquetas escala 1 `SKILL: …` o `SIN SKILLS`; smoke `v10 biblioteca filtra opencode…`; captura revisada (`SKILL: DOCS-WRITING`) |
| AC10-05 Bibliotecaria nombre corto + cargo consistente | PASS | Canvas solo `ALBA`; hitbox/panel/close-up `ALBA - Bibliotecaria`; smoke `v10 textos limpios… bibliotecaria con cargo` |
| AC10-06 Clic de área útil con resaltado y detalle en vivo | PASS | Overlay + corchetes dorados en `_drawZoneDynamics`; `zoneSummary` con `people:[{name,cargo,activity}]`; `DETALLE` con `ZONA SELECCIONADA`, ocupantes + actividad o estado vacío; smoke `clic en zona muestra detalle util…` |
| AC10-07 Interacción de áreas predecible | PASS | `selectAgent` limpia zona; `Esc`/segundo clic deselecciona; anuncio aria-live; smoke `v10 zona: seleccion, reemplazo por personaje y deseleccion con Esc`; prioridad hitTest personaje > zona |
| AC10-08 Franja superior reorganizada sin solapes | PASS | `models.js` 3 modelos sin `shelf`, order+mission+clock sin solapes; smoke `v10 franja superior ordenada… en 3 modelos`; captura revisada |
| AC10-09 Módulos con uso concreto | PASS | `EN CURSO` (agentes/acciones o `SIN TAREAS`/`EQUIPO EN CALMA`), `LLAMADA DEL JEFE` ampliado, reloj + placa `DÍA`/`ATARDECER`/`NOCHE`; smoke `v10 … reloj muestra momento del dia` |
| AC10-10 Tres skills online de pixel art | PASS | `pixel-art` (PixelForge), `pixel-art-studio`, `pxl-pixel-art`: frontmatter válido, triggers propios, `ORIGIN.md`, guía/scripts; pruebas de import/build OK; `validate-frontmatter` 564/0/0 |
| AC10-11 Procedencia y licencias | PASS | MIT en las 3 (LICENSE/LICENSE.txt incluidos), fuente/autor/commit en `ORIGIN.md`, adaptación documentada; `scan-secrets` clean |
| AC10-12 Índices, conteos, gates y tokens | PASS | `INDEX.md` 106 skills; `counts --update/--check` ok; lockfile CLEAN 106/836+68; eval-static 27/27; `measure-tokens` 5164 ≤ 5200 (boot 1358) |
| AC10-13 Pruebas sin regresión y ampliadas | PASS | 62 unit tests, smoke 113 checks (+8 v10), soak PASS, carrito+pasante en director; sin checks eliminados |
| AC10-14 Restricciones técnicas intactas | PASS | Sin dependencias nuevas en runtime, sin recursos externos ni estilos inline; CSP/Trusted Types sin cambios; backend/SSE/datos/API/`--demo` intactos |
| AC10-15 Accesibilidad y rendimiento | PASS | ARIA/aria-live en zona, teclado/Esc, `inert`/focus trap, reduced-motion intactos; un solo rAF, caché estática y `_syncCartAttendantPose` sin timers nuevos |
| AC10-16 Documentación al día | PASS | README oficina v10, `docs/PROJECT.md`, PRD/plan/report/audit v10; counts en README/manual/changelog/AGENTS_INDEX actualizados |

## Notas
- Ajustes de implementación documentados en el PRD: la franja superior usa `EN CURSO` en lugar del `RESUMEN` duplicado y retira la estantería decorativa; la biblioteca filtra `opencode` y usa etiquetas `SKILL: …`; la bibliotecaria solo muestra su nombre en el canvas.
- `measure-tokens` reporta 5164 (≤5200); el boot no cambia (1358) y las skills no se cargan en contexto obligatorio.
- `installer-test.js` puede tardar >2 min en Windows; se ejecutó fuera del primer plano y terminó PASS 68/68.
- Sin commit ni push.

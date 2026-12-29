# Plan técnico — Oficina pixel art v10

> PRD: `docs/prds/2026-12-29_0020-oficina-pixel-art-v10.prd.md`

## Oficina (Canvas 2D)

- **`public/js/office.js`**
  - Carrito: `_cartAttendant()` (pasante determinista con gorra/morral), `attendant`/`pusherPos` en `_initCartState()`, `_syncCartAttendantPose()` llamado por `_updateCart()` en cada paso; en `_drawPaperCartEntity()` se dibuja el carrito con `flip` según `facing` y el pasante con `pose:'point'` y mano sobre el manubrio (offset 43 px), etiqueta de nombre, badge sobre el carrito y hitboxes de carrito + pasante. En `_updateCart` se conserva `facing` al descargar. `resetOfficeRuntime`/`_resetDirector` regeneran carrito + portador.
  - Operador: se elimina el `_drawBadgeSmart('ROBOT · TERMINAL')`; `SP.drawDesk(..., { type:'operator', ... })` dibuja escritorio ancho con placa `TERMINAL` 2x anclada al frente; nombre debajo.
  - Biblioteca: `_librarySkills(office)` filtra la meta-skill `opencode`; `_drawSkillOverlay` dibuja etiquetas escala 1 `SKILL: <nombre>` (o abreviatura conocida) o `SIN SKILLS`; la bibliotecaria en canvas solo muestra su nombre corto (cargo en hitbox/panel/close-up ya existente).
  - Zonas: resaltado seleccionado con overlay dorado + borde punteado + corchetes; `zoneSummary()` devuelve `people:[{name,cargo,activity}]` y `line`; `selectZone` en `app.js` activa `DETALLE` y anuncia en aria-live; detalle renderiza ocupantes `nombre - cargo` + actividad (mapeada con `IDLE_LABELS`) o estado vacío.
  - Franja superior: `_drawMissionBoard` pasa a `EN CURSO` (hasta 3 agentes activos + total, o `SIN TAREAS` / `EQUIPO EN CALMA`); `_wallClockLabel()` (`DÍA`/`ATARDECER`/`NOCHE`) con placa bajo el reloj; `_drawWallStatic` tolera ausencia de `shelf`; `_drawOrderBoard` con tablero más ancho.
- **`public/js/models.js`**: `wall` de los 3 modelos reacomodado (order + mission + clock + ventanas sin solapes), sin `shelf` decorativa.
- **`public/js/sprites.js`**: `drawPaperCart` acepta `flip`; `drawDesk` agrega rama `type:'operator'` (escritorio ancho, laptop/teléfono/taza, placa `TERMINAL` 2x) y mantiene opción `plaque`.
- **`public/index.html`**: hint actualizado (`clic zona = ver quiénes están en DETALLE`).

## Skills online de pixel art

- 3 skills MIT descargadas con estructura completa (sin docs/imágenes pesadas), `ORIGIN.md` (fuente, commit, licencia, fecha), triggers en frontmatter y descripciones acotadas para el presupuesto de tokens:
  - `pixel-art` (ervareza/agent-skill-pixel-art · PixelForge).
  - `pixel-art-studio` (Gamezxz/pixel-art-studio).
  - `pxl-pixel-art` (crsolver/claude-pxl).
- Regenerar `INDEX.md` (`build-skills-index.js`), actualizar bloques de conteos (`counts.js --update`), ajustar `skills-lock.json` si el gate lo requiere y mantener `measure-tokens` ≤5200 (objetivo ~5164).

## Pruebas, documentación y gates

- `browser-smoke.js`: +8 checks v10 (pasante del carrito, franja superior, resumen de zona, filtro de biblioteca/reloj, placa `TERMINAL`, textos limpios, selección/reemplazo/Esc de zona, pasante durante recorrido del director) → 113 checks.
- `service.test.js` sin cambios; suite unitaria 62.
- Docs: README oficina v10, `docs/PROJECT.md`, PRD v10 actualizado, reporte/auditoría v10.
- Verificación: unit tests, smoke, soak, smoke-test, eval-static, measure-tokens `--max=5200`, counts `--check`, installer, lint-docs, scan-secrets, wiring, validate-frontmatter, lockfile.

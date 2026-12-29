# Reporte — Oficina pixel art v10

> PRD: [`docs/prds/2026-12-29_0020-oficina-pixel-art-v10.prd.md`](../prds/2026-12-29_0020-oficina-pixel-art-v10.prd.md)
> Plan: [`docs/plans/2026-12-29_0020-oficina-pixel-art-v10.plan.md`](../plans/2026-12-29_0020-oficina-pixel-art-v10.plan.md)

## Entregado

- **Carrito siempre con un pasante** (`public/js/office.js`, `sprites.js`):
  - El carrito archivador tiene un pasante dedicado y visible (`attendant`, nombre determinista de la lista de pasantes, gorra/morral) que lo empuja con la mano sobre el manubrio; el carrito se dibuja espejado según la dirección para que el handle quede del lado del pasante (`drawPaperCart` acepta `flip`).
  - `_syncCartAttendantPose()` mantiene la posición del pasante sincronizada en cada paso de simulación (no solo al renderizar); nombre debajo, badge sobre el carrito a mayor altura y hitboxes propios (carrito + `Pasante - Pasante` en tooltip).
  - Reinicio y cambio de modelo regeneran carrito + portador (`_initCartState`), sin restos.
- **Operador robot con placa `TERMINAL` anclada** (`sprites.js`, `office.js`):
  - Eliminado el cartel flotante `ROBOT · TERMINAL`. Nuevo escritorio `type:'operator'` más ancho (112 px) con laptop, teléfono, taza y placa badge 2x `TERMINAL` en el frente (mismo patrón que el cartel del Jefe, borde cian); nombre del operador debajo; identidad de operador robot intacta en tooltip/panel/close-up.
- **Biblioteca clara y bibliotecaria** (`office.js`):
  - `_librarySkills()` filtra la meta-skill `opencode`; la estantería muestra etiquetas pequeñas `SKILL: <nombre>` (escala 1, abreviaturas conocidas para nombres largos) o `SIN SKILLS`; sin letreros gigantes ni `OPENCODE`.
  - La bibliotecaria solo dibuja su nombre corto en el canvas; tooltip/panel/close-up muestran `NOMBRE - Bibliotecaria`.
- **Clic en áreas claramente útil** (`office.js`, `app.js`, `index.html`):
  - Selección con overlay dorado + borde punteado + corchetes en las esquinas (persistente en 3 temas), `selectZone` activa `DETALLE` y anuncia en `aria-live`.
  - `zoneSummary()` devuelve `people:[{name,cargo,activity}]`; el detalle muestra `ZONA SELECCIONADA`, cantidad, ocupantes con `nombre - cargo` y actividad legible (`IDLE_LABELS`) o estado vacío explícito; se actualiza en vivo con la simulación.
  - Reemplazo por selección de personaje, deselección con `Esc`/segundo clic, sin interferir con zoom/arrastre/doble clic; hint actualizado.
- **Franja superior aprovechada** (`models.js`, `office.js`):
  - `RESUMEN` duplicado reemplazado por `EN CURSO`: hasta 3 agentes activos con acción (`NOMBRE ACCION`), total en el encabezado, o `SIN TAREAS` / `EQUIPO EN CALMA`.
  - `LLAMADA DEL JEFE` ampliado (392–418 px según modelo) con la orden vigente y aviso de llamada; reloj con placa `DÍA`/`ATARDECER`/`NOCHE` coherente con el tema.
  - Retirada la estantería decorativa de la pared (los libros viven en la biblioteca); tableros, reloj y ventanas reacomodados sin solapes en los 3 modelos; caché estática del escenario intacta.
- **Tres skills online de pixel art** (`.opencode/skills/`):
  - `pixel-art` (PixelForge, `ervareza/agent-skill-pixel-art`, MIT, 373 KB): personajes multi-dirección con rigs, animación, tilesets/autotiles, isométrico, VFX, UI, paletas, QA y export.
  - `pixel-art-studio` (`Gamezxz/pixel-art-studio`, MIT, 200 KB): estudio Python/Pillow con patrones, técnicas, paletas, personajes, animación LPC, limpieza y aprendizaje de estilos.
  - `pxl-pixel-art` (`crsolver/claude-pxl`, MIT, 344 KB): DSL JavaScript pxl para sprites, escenas, capas, dither/lighting, animaciones y previews.
  - Cada una con `ORIGIN.md` (fuente, autoría, commit, licencia, adaptación), `LICENSE`/`LICENSE.txt`, triggers propios y descripción acotada; índice regenerado (106 skills), `counts --update` en README/manual/changelog/AGENTS_INDEX, lockfile re-pinneado (106 skills/836 archivos + 68 agentes), `catalog-digest.json` regenerado (174 entradas) y `evals/cases/static.json` E11/E15 actualizados a 106/174.
- **Pruebas y documentación**:
  - `browser-smoke.js` ampliado a **113 checks** (+8 v10): pasante del carrito, franja superior 3 modelos, resumen de zona, biblioteca/reloj, placa `TERMINAL`, textos limpios, selección/reemplazo/Esc de zona, pasante durante el recorrido del director y limpieza de carrito+portador en reinicio.
  - README de oficina v10, `docs/PROJECT.md`, PRD/plan/reporte/auditoría v10.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 62/62 |
| `node .opencode/office/test/browser-smoke.js` | PASS 113 checks |
| `node .opencode/office/test/soak.js` | PASS (~9.7–21 MB heap) |
| `node .opencode/bin/measure-tokens.js --max=5200` | 5164 ≤ 5200 (boot 1358; 106 skills) |
| `node .opencode/bin/eval-static.js` | 27/27 |
| `node .opencode/bin/smoke-test.js` | 21/21 |
| `node .opencode/bin/counts.js --check ...` | exit 0 |
| `node .opencode/bin/validate-frontmatter.js` | 564 PASS, 0 warn, 0 fail |
| `node .opencode/bin/lint-docs.js` | 657 .md, 0 issues |
| `node .opencode/bin/scan-secrets.js` | clean (1086 files) |
| `node .opencode/bin/wiring-test.js` | 8/8 |
| `node .opencode/bin/plugins-test.js` | 41/41 |
| `node .opencode/bin/verify-lockfile.js` | CLEAN — 106 skills (836 files), 68 agents |
| `node .opencode/bin/installer-test.js` | PASS 68/68 |
| Skill pxl (`bin/pxl.js build` en temp) | `dot.png` generado OK |
| Skill PixelForge (`pixel_studio.py info`) | 16 paletas, 9 personajes, 8 acciones, 11 terrenos, 12 VFX, 10 ítems, 5 UI, 5 stacks |
| Skill pixel-art-studio | `pixelstudio` import OK (Python 3.12 + Pillow) |

## Notas
- `measure-tokens` sube de 4898 a **5164** por las descripciones de las 3 skills nuevas en el catálogo (boot sigue en 1358; dentro del tope 5200).
- Las skills son documentación de desarrollo; la oficina no las carga en runtime ni agregó dependencias.
- Reiniciar la oficina (`node .opencode/office/office.js`) para ver los cambios.

# Plan v13 — flujo estable de personajes, selector en menús, piel clara y colaboración demo/OpenCode

> Source PRD: `docs/prds/2026-12-29_2324-oficina-pixel-art-v13.prd.md` · timestamp `2026-12-29_2324`

## Archivos y cambios
- `.opencode/office/lib/appearance.js`: `SKIN_TAN = ['#d79a6c','#c98f63']`, sin `#96603d/#70472c/#4f3222`; probabilidad canela ~6 %; sin prendas `#000000`; catálogo v12 intacto.
- `.opencode/office/lib/model.js`: orden estable por identidad (`rootCreatedAt`, `rootID`, `roleRank`, `createdAt`, `id`), jefes ordenados por nombre/modelo (no por estado/updatedAt); campos de equipo en agentes (`rootID`, `parentFirstName`, `teamKey`, `teamSize`, `teamModels`, `teamRunning`, `teamTask`); sin cambios de contrato backend.
- `.opencode/office/lib/demo.js`: ciclos alineados para delegación temprana (`subagent` de `demo-build-1` en los primeros ticks), hijos con `parentID` en paralelo y equipos por modelo listos para sincronización cruzada; determinismo intacto.
- `.opencode/office/public/js/office.js`: orden/z-order estables con `actor.order`; llegada ordenada (`enterAt`/`enterDur`, `globalAlpha`+deslizamiento, reducida con `prefers-reduced-motion`); cola diferida de etiquetas con prioridad (seleccionado > jefe > activo > resto), detección de solapes entre etiquetas, carteles y sprites; `lastLabelDebug`; colaboración: scheduler determinista (`_updateCollaboration`), tareas `collab` (padre/subagente y modelos distintos) a la mesa de reunión, vínculo visual, burbujas conjuntas, `_partnerInfo(..., 'team')`, `actorRuntime` con tarea/equipo.
- `.opencode/office/public/js/closeup.js`: escena `EN EQUIPO CON <nombre>` con `meetPOV`, acompañante y tarea compartida; congelado reduced-motion.
- `.opencode/office/public/index.html`, `styles.css`, `public/js/app.js`: 4.º menú `PERSONAJES` (`#menuCast`) con `#castSearch`, `#castList`, `#castEmpty`, badge de conteo; listado agrupado por Jefe/modelo/equipo (Jefe, jefes, agentes, subagentes con padre, bibliotecaria, operador), filtro vivo, teclado/foco, selección → foco + close-up; panel con parentesco/equipo/tarea compartida; estilos pixel sin inline.
- Pruebas: `test/v13.test.js` (≥12 tests nuevos, total ≥95); `test/browser-smoke.js` (+≥12 checks v13, total ≥148); ajustar tests de apariencia de forma documentada.
- Docs: README oficina v13 (flujo extremo a extremo), `docs/PROJECT.md`, PRD checkboxes, reporte/auditoría v13.

## Milestones
1. Flujo estable de personajes (orden, llegada, z-order, etiquetas, grupos).
2. Selector `PERSONAJES` en menús (listado, filtro, teclado, foco, close-up, vivo).
3. Piel clara sin tonos negros y apariencias sin negro total.
4. Colaboración demo/OpenCode (padre/subagente, modelos distintos, vínculo, burbuja, close-up, panel).
5. QA, pruebas (≥95 unit / ≥148 smoke), soak, gates, tokens ≤5200, docs.

## Verificación
- `node --test .opencode/office/test/*.test.js`
- `node .opencode/office/test/browser-smoke.js`
- `node .opencode/office/test/soak.js`
- `smoke-test`, `eval-static`, `counts --check`, `verify-lockfile`, `measure-tokens --max=5200`, `validate-frontmatter`, `lint-docs`, `scan-secrets`, `wiring-test`, `plugins-test`
- Capturas: smoke day/night/director + grilla close-ups/colaboración/selector.

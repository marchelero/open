# Auditoría — Oficina pixel art v13 (flujo estable, selector PERSONAJES, piel clara y colaboración)

> Reporte: [`docs/reports/2026-12-29_2347-oficina-pixel-art-v13.report.md`](../reports/2026-12-29_2347-oficina-pixel-art-v13.report.md)
> PRD: [`docs/prds/2026-12-29_2324-oficina-pixel-art-v13.prd.md`](../prds/2026-12-29_2324-oficina-pixel-art-v13.prd.md)

## Veredicto

**PASS** — flujo de personajes estable y ordenado, selector `PERSONAJES` accesible en menús, paleta de piel clara sin tonos casi negros ni atuendos totalmente negros, y colaboración visible/determinista entre padre/subagente y modelos distintos en el demo y con `parentID` real; sin regresiones de pruebas, rendimiento, seguridad ni gates.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC13-01 Orden/escritorio estables por identidad | PASS | `lib/model.js` orden por `rootCreated`/`rootID`/raíz→subagente/`createdAt`/`id` y jefes por nombre/modelo; test `v13 model order…` con ráfagas de estado/`updatedAt`/tokens/título/feed y orden de llegada invertido; smoke `v13 flujo estable…` (escritorios/orden/lista sin cambios en varios ticks); panel/selector anidan subagentes (`subagente de`) |
| AC13-02 Aparición ordenada, z-order y etiquetas | PASS | `enterAt`/`_actorAppear` escalonados (instantáneo con reduced-motion); orden de overlay por `y`→`actor.order`→clave; cola diferida `_flushLabels` con prioridad jefe 5 > seleccionado/equipo 4 > activo 3 > resto 1, rechazo de solapes etiqueta-etiqueta/cartel/sprite ajeno y `lastLabelDebug`; tests `v13 arrival…`, `v13 labels…`; smoke `v13 etiquetas…` (`labels=19 sprites=17 rejected=10 overlap=false/false`); capturas día/noche/director |
| AC13-03 Flujo documentado extremo a extremo | PASS | `.opencode/office/README.md` sección v13: origen live/demo, agrupación, plaza estable, apariencia por semilla, z-order/prioridad de etiquetas y qué se recalcula vs conserva |
| AC13-04 Selector `PERSONAJES` en menús | PASS | 4.º `details.menu` `#menuCast` con `#castSearch`, listbox agrupado (Jefe, jefes/modelo, agentes/subagentes, bibliotecaria/operador), búsqueda, teclado, selección→foco canvas + close-up, conserva selección al cerrar; tests de marcado y 6 checks smoke (listado, filtro/vacío, selección, teclado, jefes/staff/Jefe, vivo) |
| AC13-05 Accesibilidad y actualización viva del selector | PASS | `aria-expanded`/`aria-controls`/`aria-current`/`aria-selected`/roles listbox-option-group, foco preservado (`data-cast-id`), foco visible, objetivos 38 px, sin estilos inline; cambio de oficina actualiza lista/selección; CSS pixel; smoke `v13 selector…`, `v13 vivo…`, `v13 chrome…` |
| AC13-06 No rompe chrome v9 ni escena | PASS | 4 menús (límite 1–5), exclusividad/Esc/clic fuera, responsive 1440×900/1280×720/1120×800/620×800 existente en verde, `PERSONAJES` dentro del viewport, sin cambios de rAF/caché; smoke v9 + `v13 chrome…` |
| AC13-07 Piel sin tonos casi negros | PASS | `SKIN_TAN=['#d79a6c','#c98f63']`, fuera `#96603d/#70472c/#4f3222`; luma de toda la paleta ≥0,45 (mín. 0,61); muestra 400 semillas 93,0 % clara / 7,0 % canela; tests `v13 skin palette…`; smoke Node `v13 piel…` (`removed=true luma=true light=93.0% tan=7.0%`); `appearance.test.js` existente sigue en verde |
| AC13-08 Sin atuendos/siluetas totalmente negras | PASS | Sin `#000000` en pelo/camisas/pantalones/zapatos; toda apariencia de 400 semillas tiene camisa ≥0,22 luma y pieza ≥0,30; test `v13 outfits…`; smoke Node `v13 atuendos…` (`noBlack=true looks=true catalog=true`); capturas día/noche sin personajes negros |
| AC13-09 Catálogo v12 y coherencia conservados | PASS | 17 peinados, 10 sombreros, 6 gafas, 7 vellos, 26 camisas, 18 pelos, 8 accesorios; sin barba femenina; firmas únicas ≥90 % y ninguna variante >35 % (tests/smoke v12); colores contractuales `#c8d1de`/`ACTION_META` intactos; `drawBigFace`/retratos usan la nueva piel |
| AC13-10 Demo muestra colaboración temprana y determinista | PASS | `demo-build-1` delega `subagent` temprano; test `v13 demo collaboration window…` verifica delegación + hijo corriendo en paralelo y ≥2 modelos activos en ≤12 ticks; test de determinismo/reset; smoke `v13 colaboracion demo…` (`delegate:… | sync:…`) |
| AC13-11 Visualización de colaboración | PASS | `_updateCollaboration` (delegate/sync alternados ~1 s y ~5,4 s), mesa de reunión, vínculo punteado animado/congelado, burbuja conjunta `EN EQUIPO` con posiciones alternativas, `actorPartner` `reason:'team'` + tarea, close-up `EN EQUIPO CON <nombre>`, panel con `subagente de`/equipo/tarea; tests renderer/close-up; smoke `v13 colaboracion UI…`, `v13 panel…`; capturas `qa-v13-collab.png` (+crop), `qa-v13-team-closeup.png` |
| AC13-12 Compatible con OpenCode real (`parentID`), sin backend nuevo | PASS | Solo `parentID`/modelo/proveedor/eventos ya modelados; `lib/model.js` añade metadatos derivados; sin endpoints/SSE/dependencias nuevas; pruebas con sesiones reales simuladas (`seedOffice`) y demo |
| AC13-13 Demo determinista/offline/limpio | PASS | `demo.test.js` 5/5 en verde; nuevo test de ventana ≤12 ticks y snapshots deterministas; reset limpio (smoke reset PASS); `--demo` sin OpenCode PASS |
| AC13-14 Pruebas ≥95 unit / ≥148 smoke | PASS | **95** tests unitarios (12 nuevos `v13.test.js`), **151** checks smoke (+15 v13: 13 UI + 2 Node), base 83/136 intacta; soak PASS (14.3 MB) |
| AC13-15 Restricciones técnicas/seguridad/rendimiento | PASS | Canvas 2D 1200×675 procedural, cero deps/recursos externos; CSP/Trusted Types/COOP/nosniff/X-Frame intactos; sin estilos inline nuevos; un rAF, caché estática/retratos, close-up 30 fps; `reduced-motion` en aparición, vínculo, mascota, close-ups; ARIA/teclado/objetivos ≥24 px; tokens 5164; soak 14.3 MB (rango 10–25) |
| AC13-16 Gates y tokens | PASS | `measure-tokens` **5164 ≤ 5200** (boot 1358); `eval-static` 27/27; `smoke-test` 21/21; `counts --check` exit 0; `verify-lockfile` CLEAN (106 skills/836 files/68 agents); `validate-frontmatter` OK; `lint-docs` 0 issues; `scan-secrets` clean; `wiring-test` 8/8; `plugins-test` 41/41 |
| AC13-17 Documentación y sin commit/push | PASS | README oficina v13 (flujo, selector, piel, colaboración), `docs/PROJECT.md` v13, PRD DONE, plan/reporte/auditoría v13; sin commit ni push |

## Checklist QA
- [x] **Carritos v12**: sin regresión (smoke v12 PASS).
- [x] **Selector**: captura `qa-v13-selector.png` revisada — 4.º menú, agrupación, filtro, scroll, contraste; objetivo 38 px; sin solapes.
- [x] **Colaboración**: captura `qa-v13-collab.png`/crop revisada — pareja en mesa, vínculo punteado + icono, burbuja conjunta `EN EQUIPO`, nombres visibles; `qa-v13-team-closeup.png` con título `EN EQUIPO CON LEO`, acompañante y globo.
- [x] **Piel/negro**: 93 % clara / 7 % canela; paleta sin tonos casi negros ni `#000000`; capturas día/noche sin personajes negros.
- [x] **Flujo**: tests de ráfagas/orden invertido; smoke multi-tick sin saltos; etiquetas sin solapes; llegada escalonada y reduced-motion.
- [x] **Gates**: unit 95, smoke 151, soak PASS 14.3 MB, `measure-tokens` 5164, resto de gates verdes.

## Notas
- Sin commit ni push.
- No se modificó el backend/SSE/API/`--demo` ni el chrome v9; solo se enriquecieron datos demo y la capa de presentación.

# Auditoría — Oficina pixel art v12 (carritos unificados, variedad y close-ups)

> Reporte: [`docs/reports/2026-12-29_0150-oficina-pixel-art-v12.report.md`](../reports/2026-12-29_0150-oficina-pixel-art-v12.report.md)
> PRD: [`docs/prds/2026-12-29_0114-oficina-pixel-art-v12.prd.md`](../prds/2026-12-29_0114-oficina-pixel-art-v12.prd.md)

## Veredicto

**PASS** — carritos unificados sin `CARRITO`, catálogo amplio y determinista de apariencias con cobertura verificada, más capacidad visible sin solapes, mascota y props nuevos cacheados, close-ups en primera persona enriquecidos en todas las actividades/tareas, rendimiento/gates verdes y tokens intactos.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC12-01 Carritos mismo sprite/escala/orientación | PASS | `CART_SCALE=0.8` único; test unitario `v12 carts…` (small ignorado, bbox idéntico, flip espeja); smoke `v12 carritos: mismo sprite/escala…` (`scale=0.8 box=36x36 flip=36x36`); captura día con carrito del pasante |
| AC12-02 Sin badge `CARRITO`; `PAPELES N`/`ARCHIVANDO` condicionales | PASS | `_drawPaperCartEntity` sin rama `CARRITO`; test `no CARRITO badge anywhere`; smoke `v12 carrito: 0 etiqueta CARRITO y badges condicionales` (`none=true papeles=true archivando=true`) |
| AC12-03 Carrito recurso visual de pasantes, simulación/hitboxes intactos | PASS | Tooltip «Recurso visual de pasantes · …»; hitboxes 44×50 / 40×78; smoke v10 pasante separación ≤50 px PASS + carrito recorre/recoge/archiva PASS; reset limpia carrito PASS |
| AC12-04 Variedad determinista (catálogo + >300 semillas) | PASS | `appearance.js`: 17 peinados, 10 sombreros, 6 gafas, 7 vellos, 26 camisas, 18 pelos, 8 accesorios; tests `v12 appearance catalog…` y `distribution…`; smoke Node `catálogo minimo` y `>300 semillas…` (`unique=100.0%`, todas las variantes, max ≤35 %) |
| AC12-05 Coherencia por género/nombre, sin solapes, tests previos | PASS | Reglas de peinado seguro por sombrero; vello excluido en femenino/librarian/operator/supreme; test `no tall hair under hats and no facial hair on females`; smoke `v12 apariencia: nombres femeninos sin barba/bigote`; `appearance.test.js` intacto |
| AC12-06 Retratos y close-ups reflejan apariencia completa | PASS | `drawCharacter`/`drawPortrait`/`drawBigFace` con sombreros, peinados, 6 gafas, 7 vellos, accesorios y patrones; test `every hat… renders distinctly` + `drawBigFace reflects full appearance`; smoke `v12 close-up grande refleja sombrero/gafas/vello/accesorio`; Jefe sin avatar y robot conservados (tests v11/smoke) |
| AC12-07 Capacidad +25 % sin solapes en ≥2 layouts | PASS | `computeLayout` 4 filas + 2 cols (4 jefes): 16/12/8/8 plazas por jefe vs 12/9/6/4 (+33 %/+33 %/+33 %/+100 %); test `v12 layout…`; smoke `v12 capacidad…` y `v12 layout: posiciones unicas…` (`bounds/unique/gaps/hidden=true`) |
| AC12-08 Mascota + ≥6 props nuevos, deterministas, cacheados, reduced-motion | PASS | `models.js` `PETS` (gato/perro por modelo) + `drawCoatRack/MopBucket/Extinguisher/PendantLamp/PennantBanner/PetCorner` dibujados en `drawZones` (estático); idle de mascota en `_drawZoneDynamics` con guard reduced-motion; test `v12 office novelties…`; smoke `v12 oficina: mascota por modelo cacheada` (`cat@reception(26) dog@games(23) cat@games(35)`); capturas día/noche |
| AC12-09 Close-ups primera persona más detallados en todo | PASS | `closeup.js`: pasada v12 en 12 actividades, 14 acciones, archivo, biblioteca, Jefe, `zoneBackdrop` 8 zonas y fondo; 3 tonos/rim light/props/manos/textos; capturas `%TEMP%/v12-closeups.png` / `%TEMP%/office-crops/qa-v12-closeups.png` (22 escenas) revisadas; smoke 12/12 actividades + 14/14 acciones con color y título |
| AC12-10 Coherencia de close-ups conservada | PASS | Acompañantes/llamada, pasillo con perspectiva, Jefe `SIN AVATAR`, robot, `ARCHIVANDO`/`GUARDAR DOC`; test `v12 closeups: corridor, archive…`; smoke reduced-motion congela (`colors=202`); sin recursos externos ni cambio de modal |
| AC12-11 Rendimiento/caché | PASS | Un rAF; estática por modelo+tema con nuevos props/mascota; soak PASS (14.2 MB heap); close-up a 30 fps; sin gradientes pesados nuevos |
| AC12-12 Pruebas ≥80 unit / ≥136 smoke sin regresión | PASS | 83 unit (13 nuevos `v12.test.js`), smoke 136 (+12 v12; base 124 conservada); soak PASS; sin checks eliminados |
| AC12-13 Restricciones técnicas/seguridad/colores/accesibilidad | PASS | Cero deps/recursos externos; CSP/Trusted Types/COOP/nosniff/X-Frame sin tocar; metal `#c8d1de` y `ACTION_META` intactos (tests v11); ARIA/teclado/reduced-motion conservados; sin estilos inline nuevos |
| AC12-14 Gates y tokens | PASS | `measure-tokens` 5164 ≤ 5200 (boot 1358); `eval-static` 27/27; `smoke-test` 21/21; `counts --check` exit 0; lockfile CLEAN (106 skills/836 files/68 agents); `validate-frontmatter` 564; `lint-docs` 666 md 0 issues; `scan-secrets` clean; wiring 8/8; plugins 41/41; `installer-test` T1 PASS (suite completa no re-ejecutada por duración; instalador sin cambios desde v11 68/68) |
| AC12-15 Documentación y sin commit/push | PASS | README oficina v12, `docs/PROJECT.md` v12, PRD marcado DONE, plan/report/audit v12; `git status` sin commit/push |

## Checklist QA
- [x] **Carritos**: un sprite/una escala; `PAPELES N` y `ARCHIVANDO` legibles y sin solapes en día/noche.
- [x] **Apariencias**: 17 peinados, 10 sombreros, 6 gafas, 7 vellos, 8 accesorios, 26 camisas, 18 pelos; firma única 100 % en 300 semillas; todas las variantes en 500; ninguna >35 %.
- [x] **Retratos/close-ups**: sombrero/gafas/vello/accesorio visibles en panel y `drawBigFace`; Jefe sin avatar; robot intacto.
- [x] **Capacidad**: 16/12/8/8 plazas por jefe; posiciones únicas; sin solapes de hitboxes; `hiddenAgents` exacto.
- [x] **Oficina**: mascota por modelo + lámpara, dispensador, cubo/fregona, extintor, banderines, perchero; cacheados; reduced-motion.
- [x] **Close-ups**: 12 actividades + 14 acciones + archivo/biblioteca/Jefe con 3 tonos, profundidad, props y textos; capturas revisadas.
- [x] **Rendimiento**: soak PASS 14.2 MB; un rAF; caché estática; tokens 5164.
- [x] **Pack**: gates verdes; sin commit ni push.

## Notas
- `installer-test.js`: se verificó T1 (instalación limpia con filtro de stack, counts/catalog/smoke en la copia) y se detuvo la suite completa por duración (~18 min para 10 escenarios); no hubo cambios en `init-opencode.js` ni en el instalador respecto de v11 (68/68 PASS).
- Las únicas modificaciones a checks existentes del smoke fueron endurecer esperas (tema/reinicio) sin reducir cobertura.

# Auditoría — Oficina pixel art v15 (oficina moderna, rostros/ropa refinados y personajes especiales)

> Reporte: [`docs/reports/2026-12-30_0055-oficina-pixel-art-v15.report.md`](../reports/2026-12-30_0055-oficina-pixel-art-v15.report.md)
> PRD: [`docs/prds/2026-12-30_0035-oficina-pixel-art-v15.prd.md`](../prds/2026-12-30_0035-oficina-pixel-art-v15.prd.md)

## Veredicto

**PASS** — pool de sombreros de oficina moderno sin sombreros de otra época en empleados/jefes regulares (legacy conservado como override), rostros y ropa con más detalle, 3 accesorios y 2 patrones nuevos, y 4 personajes especiales raros editables (luchador, mago, astronauta, detective) visibles en sprite/retrato/close-up; sin regresiones de pruebas, rendimiento, seguridad ni gates.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC15-01 Sombreros de oficina modernos y legacy | PASS | `OFFICE_HATS` 10 variantes + `LEGACY_HATS` fuera del RNG; `BOSS_HATS` `none`/`glasseshead`; tests `v15 office hats…` (700 semillas sin legacy, cobertura 10, jefes/bibliotecaria/operador) y render distinto; smoke `v15 sombreros…` (`legacy=false bossOld=false modern=7`) y `v15 render…` (`sprite=11 faces=4 legacy=4`); `appearance.test.js` actualizado a contrato moderno |
| AC15-02 Pulido de rostros determinista | PASS | Pecas (`seed % 4`), catchlight/párpado inferior, brillo nasal, sombreado nariz/boca/cejas/mejillas/orejas en `sprites.js` y `closeup.js`; test `v15 faces…` (pecas sprite+bigface deterministas y género/6 caras v14) y smoke `v15 render…` (`freckles=true/true`); v14 tests de género siguen verdes |
| AC15-03 Accesorios y patrones nuevos | PASS | `lanyard`/`cardigan`/`bomber` en `ACCESSORY_POOL`; `plaid`/`vstripe` en `SHIRT_PATTERNS`; editor y bigface/sprite distintos; tests `v15 catalog…`, `v15 new accessories…`, `v15 new shirt patterns…`, `v15 customize…`; smoke `v15 editor…` (`acc=12 pat=7`), `v15 items…` (`ok=true`) y `v15 render…` (`acc=4/4 pat=3/3`); sin `#000000`; piel v13 intacta (smoke 93,0/7,0) |
| AC15-04 `special` determinista y raro + demo | PASS | `SPECIALS` 4 arquetipos; hash independiente `v15:special0:` 55/1000 (5,5 %) solo `employee`; test rareza 5000 semillas (`rate ~5,5 %`, 4 arquetipos, no-empleados `null`); `DEMO_SPECIALS` con mago+luchador en principal y astronauta+detective en demo; tests demo y smoke `v15 demo…` (`main=mago,luchador all=…`) |
| AC15-05 Render de especiales en sprite/retrato/bigface | PASS | `drawSpecialSmall` + `drawSpecialBigFace` prioritarios; colores icónicos verificados (máscara `#1b8a94`/capa `#b83a4a`; mago `#4b3a8f`/`#f4f0e6`/`#3a2d78`; astronauta `#163a5c`/`#e7edf4`; detective `#a07b54`/`#6b4d35`); tests sprite/bigface/reduced-motion; smoke `v15 render…` (`sprites=5 faces=5`) y `v15 especial en vivo…` (`beard=6620 robe=2911`); capturas `qa-v15-closeup-{mago,luchador,astronauta,detective}.png` revisadas |
| AC15-06 Editor, persistencia y estabilidad | PASS | `#customSpecial` Ninguno+4, preview/estado/`aria-label`, controles de vestuario `disabled`, género/cara/piel editables, reset reactiva; sanitize/merge/store/apply/reset de `special`; caché de retratos con `app.special`; tests customize/live/UI estáticos; smoke editor/búsqueda/persistencia/live/reset/items; `v15 live apply…` mantiene plazas/orden/z-order y smoke ticks `true` |
| AC15-07 Unitarias ≥123 sin regresión | PASS | **124/124** (109 base + 15 nuevos `v15.test.js`); solo `appearance.test.js` actualizado de forma justificada al contrato moderno de jefes |
| AC15-08 Smoke ≥177 sin regresión + soak | PASS | **178 checks PASS** (+13 v15; base 165 intacta); espera de colaboración v13 ampliada a 30 s para eliminar flake; soak **PASS 20.0 MB heap** (rango 10–25 MB) |
| AC15-09 Restricciones técnicas/arte/seguridad | PASS | Canvas 2D 1200×675, cero deps/recursos externos; CSP/Trusted Types/COOP/nosniff/X-Frame intactos; sin inline; un rAF; caché estática/retratos invalidada por `special`; reduced-motion en especiales; WCAG (label/altura≥24 px/aria-label/disabled/aria-live); `#c8d1de`/`ACTION_META`/piel v13 intactos; backend/SSE/API sin cambios; `--demo` solo `DEMO_SPECIALS` |
| AC15-10 Gates y tokens | PASS | `measure-tokens` **5164 ≤ 5200** (boot 1358); `eval-static` 27/27; `smoke-test` 21/21; `counts --check` exit 0; `verify-lockfile` CLEAN (106/836/68); `validate-frontmatter` OK; `lint-docs` 0 (681 md); `scan-secrets` clean; `wiring-test` 8/8; `plugins-test` 41/41 |
| AC15-11 Documentación y sin commit/push | PASS | README oficina v15, `docs/PROJECT.md` v15, PRD DONE con checkboxes/milestones, plan/reporte/auditoría v15, capturas QA; sin commit ni push |

## Checklist QA
- [x] **Editor con Mago**: `qa-v15-editor-mago.png` revisada — selector `PERSONAJE ESPECIAL: Mago`, preview sprite + rostro grande con sombrero puntiagudo/túnica/barba blanca, lista con `especial: Mago` y `especial: Luchador`, estado en vivo y controles de vestuario deshabilitados.
- [x] **Oficina**: `qa-v15-office.png` revisada — mago y luchador visibles y legibles en la escena junto al resto de personajes con sombreros de oficina modernos.
- [x] **Close-ups**: `qa-v15-closeup-{mago,luchador,astronauta,detective}.png` y `qa-v15-closeup-builder-mago.png` revisadas — disfraces icónicos claros, sin artefactos de ropa/sombrero base.
- [x] **Persistencia/reset**: unit + smoke (`stored={"special":"mago"}`, `override=false special=null shirtDisabled=false`).
- [x] **Sombreros**: 10 de oficina distintos en sprite, 3 nuevos distintos en close-up, 4 legacy dibujables, sin legacy en empleados regulares (`legacy=false`).
- [x] **Gates**: unit 124, smoke 178, soak PASS 20.0 MB, tokens 5164, resto verdes.

## Notas
- Sin commit ni push.
- No se modificó backend/SSE/API ni el chrome v9; el editor suma el selector de personaje especial y los nuevos ítems/patrones.
- Ideas opcionales no implementadas quedaron documentadas en el PRD (micro-animaciones, props por rol, name tags, iluminación por tema, más arquetipos, mascotas, foto de equipo, sonido).

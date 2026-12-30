# Auditoría — Oficina pixel art v14 (primera vista editable, caras hombre/mujer y nombre→género)

> Reporte: [`docs/reports/2026-12-30_0022-oficina-pixel-art-v14.report.md`](../reports/2026-12-30_0022-oficina-pixel-art-v14.report.md)
> PRD: [`docs/prds/2026-12-30_0002-oficina-pixel-art-v14.prd.md`](../prds/2026-12-30_0002-oficina-pixel-art-v14.prd.md)

## Veredicto

**PASS** — primera vista/editor de equipo operativo y accesible con Builder primero, edición en vivo con persistencia local y reset, caras hombre/mujer claramente distintas en sprite/retrato/`drawBigFace`, y coherencia nombre→género corregida en todos los roles; sin regresiones de pruebas, rendimiento, seguridad ni gates.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC14-01 Primera vista, marca y reapertura | PASS | `#welcomeModal` auto-abre sin `opencode-office-welcome-v1`; botón `ENTRAR A LA OFICINA` guarda marca; reabre desde `#btnCustomize` en `PERSONAJES`; smoke boot (`welcomeBoot.open=true`, 11 opciones, Builder primero) y reapertura; captura `qa-v14-welcome.png` |
| AC14-02 Modal accesible, CSP, responsive y reduced-motion | PASS | `role=dialog`/`aria-modal`/labelledby/describedby, foco inicial/atrapado/devuelto, `inert`, `Esc`/clic fuera, `aria-pressed`, `role=status`/`aria-live`, objetivos ≥24 px, sin estilos inline; CSS responsive y `prefers-reduced-motion`; smoke ARIA (`label=true trap=true/true sizes=true inline=true esc=true`) y responsive 3 viewports |
| AC14-03 Lista Builder primero, preview y controles | PASS | `OfficeCustomize.listCharacters` (BUILDER→JEFES→AGENTES→EQUIPO DE APOYO); controles género/`face`/peinado/pelo/piel/sombrero/gafas/vello/camisa/accesorio/patrón; tests lista/sanitización/estáticos; smoke grupos y preview; capturas editor |
| AC14-04 Aplicación en vivo coherente sin mover plazas | PASS | `applyIncoming`/`updateAll` aplican overrides desde caché base; `paintPortraits` clave ampliada; canvas/retrato/panel/selector/close-up; smoke edición Builder (`portrait=true closeup=true lip=6 ticks=true`, plaza igual); test renderer `slot stable` y z-order/order intactos |
| AC14-05 Persistencia, reset y fallback | PASS | `opencode-office-custom-v1` versionada por `<officeId>|<kind>:<id>`; `setOverride`/`clearOverride`/`clearAll`; tests persistencia/reset por personaje, JSON corrupto/cuota; smoke persistencia y reset personaje/todo (`base=true`, `before=2 after=0`, bienvenida conservada) |
| AC14-06 Prioridad override y estabilidad v13 | PASS | `mergeAppearance` y `applyToOffice` aplican override sobre base y reset restaura base exacta; tests `applyToOffice` base no mutada y renderer sin cambios de plaza/orden; smoke varios ticks con override |
| AC14-07 `face` determinista y rasgos hombre/mujer | PASS | `FACE_SHAPES`/`face` determinista; bandas y rasgos por género en `sprites.js` y `closeup.js`; tests 6 caras distintas y género distinto en sprite/`drawBigFace`, labios/pestañas femeninos, sin vello; smoke (`facesS=6 facesP=6`, `diff=true`); capturas `qa-v14-editor-femenino.png` y `qa-v14-builder-closeup.png` |
| AC14-08 Nombre→género en todos los roles | PASS | `FEMALE_NAMES` normalizado/ampliado, `isFemaleName` en modelo para jefes/agentes/subagentes/pasantes/bibliotecaria y en `office.js` para carrito; unisex ambiguos masculinos; tests normalización, coherencia por rol (70 iteraciones con pasantes) y snapshots demo; smoke 18/29 femeninos sin vello y close-up femenino |
| AC14-09 Overrides fuente de verdad en todas las superficies | PASS | `applyToOffice`/`mergeAppearance` preceden la derivación por nombre/semilla; editor refleja valores; test prioridad/reset y smoke persistencia + cambio coherente en preview/retrato/canvas/close-up |
| AC14-10 Pruebas ampliadas sin regresión | PASS | **109** tests unitarios (14 nuevos `v14.test.js`; base 95 intacta), **165** checks smoke (+14 v14; base 151 intacta), soak PASS 11.5 MB |
| AC14-11 Restricciones técnicas/arte/rendimiento | PASS | Canvas 2D 1200×675, cero deps/recursos externos; CSP/Trusted Types/COOP/nosniff/X-Frame intactos; sin inline; un rAF; caché estática/retratos invalidada; reduced-motion; catálogo v12 (17/10/6/7/26/18/8), piel v13 y colores contractuales intactos; backend/SSE/API/`--demo` sin cambios; soak 11.5 MB |
| AC14-12 Gates y tokens | PASS | `measure-tokens` **5164 ≤ 5200** (boot 1358); `eval-static` 27/27; `smoke-test` 21/21; `counts --check` exit 0; `verify-lockfile` CLEAN (106 skills/836 files/68 agents); `validate-frontmatter` OK; `lint-docs` 0; `scan-secrets` clean; `wiring-test` 8/8; `plugins-test` 41/41 |
| AC14-13 Documentación y sin commit/push | PASS | README oficina v14, `docs/PROJECT.md` v14, PRD DONE con checkboxes/milestones, plan/reporte/auditoría v14; capturas QA; sin commit ni push |

## Checklist QA
- [x] **Primera vista**: captura `qa-v14-welcome.png` revisada — modal centrado, título, descripción, Builder primero resaltado, grupos, búsqueda, retrato+rostro, controles y acciones; sin desbordes.
- [x] **Edición femenina**: capturas `qa-v14-editor-femenino.png` y `qa-v14-builder-closeup.png` revisadas — género `FEMENINO` activo, `Cara Corazón`, `Bob`, vello `NINGUNO` deshabilitado, rostro con cejas finas, pestañas/ojos, labios coloreados y mejillas; close-up coherente.
- [x] **Persistencia y reset**: tests unitarios y smoke (`override=false base=true`, `before=2 after=0`, JSON corrupto/cuota).
- [x] **Superficies**: smoke de retrato, canvas, close-up y ticks; test de renderer con plazas/order/z-order estables.
- [x] **Responsive**: smoke del editor en 1280×720, 1120×800 y 620×800 sin scroll horizontal y preview visible.
- [x] **Gates**: unit 109, smoke 165, soak PASS 11.5 MB, tokens 5164, resto verdes.

## Notas
- Sin commit ni push.
- No se modificó el backend/SSE/API/`--demo` ni el chrome v9; solo se añadió el acceso al editor en `PERSONAJES`.

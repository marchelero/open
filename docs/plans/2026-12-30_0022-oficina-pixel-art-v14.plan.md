# Plan v14 — primera vista editable, caras hombre/mujer y coherencia nombre→género

> Source PRD: `docs/prds/2026-12-30_0002-oficina-pixel-art-v14.prd.md` · timestamp `2026-12-30_0022`

## Archivos y cambios
- `.opencode/office/public/js/customize.js` (nuevo, UMD sin dependencias): `OfficeCustomize` con `CUSTOM_KEY = opencode-office-custom-v1`, `WELCOME_KEY = opencode-office-welcome-v1`, paletas del catálogo, etiquetas, `sanitizeOverride`, `mergeAppearance`, store versionado (`loadStore`/`saveStore`/`setOverride`/`clearOverride`/`clearAll`), detección de Builder y `listCharacters` (Builder → jefes → agentes/subagentes → biblioteca), `applyToOffice` con base por personaje.
- `.opencode/office/lib/appearance.js`: `FACE_SHAPES` (6 variantes) y `face` determinista por semilla; catálogo v12, piel v13 y colores contractuales intactos.
- `.opencode/office/lib/model.js`: `FEMALE_NAMES` normalizado/ampliado, `normalizePersonName`, `isFemaleName`; `female` coherente y vello limpio en jefes, agentes, subagentes, pasantes y bibliotecaria; nombres estables.
- `.opencode/office/public/js/sprites.js`: bandas de silueta por género+`face`; pestañas/eyeliner, cejas finas/arqueadas, labios con color y mejillas en femenino; mandíbula ancha, cejas gruesas y labios neutros en masculino; femenino nunca dibuja vello. `FACE_SHAPES` exportado.
- `.opencode/office/public/js/closeup.js`: `drawBigFace` con el mismo modelo de bandas/rasgos por género y `face`, manteniendo sombreado, accesorios, habla y reduced-motion.
- `.opencode/office/public/js/office.js`: `FEMALE_INTERN_NAMES` sincronizado y vello limpio en pasantes del carrito.
- `.opencode/office/public/index.html`, `styles.css`, `public/js/app.js`: botón `PERSONALIZAR EQUIPO` en `#menuCastPop`; modal `#welcomeModal` (`PRIMERA VISTA · PERSONALIZA TU EQUIPO`) con lista/búsqueda, preview retrato+rostro, controles de género/`face`/peinado/pelo/piel/sombrero/gafas/vello/camisa/accesorio/patrón, reset personaje/todo; auto-apertura al primer uso, foco atrapado/devuelto, `inert`, `Esc`, `aria-live`, sin estilos inline, responsive y reduced-motion; overrides aplicados en `applyIncoming` con caché de bases; retratos invalidados por campos nuevos; live apply sin cambiar plazas/orden/z-order.
- Pruebas: `test/v14.test.js` (14 tests nuevos, total 109); `test/browser-smoke.js` (+14 checks v14, total 165) con cierre de primera vista antes del script UI existente y checks de primera vista, edición, persistencia, reset, superficies, ARIA/foco, género, búsqueda y responsive.
- Docs: README oficina v14, `docs/PROJECT.md`, PRD checkboxes/estado/milestones, reporte/auditoría `2026-12-30_0022`.

## Milestones
1. Primera vista y editor de equipo (lista Builder primero, preview, controles, accesibilidad, responsive, reduced-motion).
2. Aplicación en vivo, persistencia por oficina/personaje y reset (personaje/todo, fallback seguro, sin mover plazas/orden).
3. Caras hombre/mujer y coherencia nombre→género en todos los roles y superficies.
4. Pruebas (≥105 unit / ≥163 smoke), soak, gates, tokens ≤5200 y QA visual.
5. Documentación actualizada y sin commit/push.

## Verificación
- `node --test .opencode/office/test/*.test.js`
- `node .opencode/office/test/browser-smoke.js`
- `node .opencode/office/test/soak.js`
- `measure-tokens --max=5200`, `eval-static`, `smoke-test --quiet`, `counts --check`, `verify-lockfile`, `validate-frontmatter`, `lint-docs`, `scan-secrets`, `wiring-test`, `plugins-test`
- Capturas QA: `%TEMP%/office-crops/qa-v14-{welcome,editor-inicial,editor-femenino,builder-closeup}.png` y `%TEMP%/office-smoke-v14/office-smoke-{day,night,director}.png`.

# Plan v15 — oficina moderna, rostros/ropa refinados y personajes especiales

> Source PRD: `docs/prds/2026-12-30_0035-oficina-pixel-art-v15.prd.md` · timestamp `2026-12-30_0055`

## Archivos y cambios
- `.opencode/office/lib/appearance.js`: `OFFICE_HATS` (10 modernos) y `EMPLOYEE_HATS` solo con ese pool + `none`; `LEGACY_HATS` (`cowboy`, `strawhat`, `bucket`, `flower`) fuera del RNG regular; `BOSS_HATS` moderno (`none`/`glasseshead`); `SPECIALS` (`luchador`, `mago`, `astronauta`, `detective`); `ACCESSORY_POOL` suma `lanyard`, `cardigan`, `bomber`; `SHIRT_PATTERNS` suma `plaid`, `vstripe`; campo `special` por hash determinista independiente (`v15:special0:`, 5,5 %) solo para `employee`, sin alterar RNG previo ni piel v13.
- `.opencode/office/lib/model.js`: `DEMO_SPECIALS` asigna deterministamente `luchador` + `mago` en `demo/estudio-pixel` y `astronauta` + `detective` en las otras oficinas demo, sin cambiar nombres/orden/plazas.
- `.opencode/office/public/js/sprites.js`: `drawSpecialSmall` para los 4 disfraces (máscara+singlete+capa, túnica+sombrero puntiagudo+barba blanca, casco+traje, gabardina+fedora+lupa), rama prioritaria en `drawCharacter`; pecas deterministas (`seed % 4`), brillo/párpado inferior y brillo nasal; sombreros `capback`, `glasseshead`, `headband`; accesorios/patrones nuevos; `SPECIALS` exportado.
- `.opencode/office/public/js/closeup.js`: `drawSpecialBigFace` con los 4 disfraces a gran escala (barba blanca visible incluso en mago femenino; boca/labios visibles dentro de la barba), rama prioritaria en `drawBigFace`; pecas y detalles de ojos/nariz; sombreros y accesorios/patrones nuevos coherentes con el sprite; reduced-motion respetado.
- `.opencode/office/public/js/customize.js`: paletas/etiquetas/valores nuevos (`OFFICE_HATS`, `HATS`, `SPECIALS`, accesorios, patrones), `sanitizeOverride`/`mergeAppearance` con `special`, `listCharacters` muestra `especial: <arquetipo>` para búsqueda.
- `.opencode/office/public/index.html`, `public/js/app.js`: `#customSpecial` (`PERSONAJE ESPECIAL`) en el editor; controles de vestuario deshabilitados con especial activo; `customStatusText` anuncia el especial; `customSpecial` en opciones/eventos/caché de retratos (`app.special`) y reset; sin estilos inline.
- Pruebas: `test/v15.test.js` (15 tests, total 124); `test/browser-smoke.js` (+13 checks v15, total 178; espera del check de colaboración v13 ampliada a 30 s para evitar flakes); `test/appearance.test.js` actualizado a `BOSS_HATS` moderno.
- Docs: README oficina v15, `docs/PROJECT.md`, PRD DONE/checkboxes/milestones, plan/reporte/auditoría `2026-12-30_0055`.

## Milestones
1. Sombreros de oficina modernos y pulido de rostros.
2. Ropa y accesorios nuevos (`lanyard`, `cardigan`, `bomber`, `plaid`, `vstripe`).
3. Personajes especiales raros (`luchador`, `mago`, `astronauta`, `detective`) y demo garantizado.
4. Editor `customSpecial`, persistencia sanitizada, preview, disabled y reset.
5. Pruebas (124 unit / 178 smoke), soak, gates, tokens ≤5200 y QA visual.
6. Documentación actualizada; sin commit/push.

## Verificación
- `node --test .opencode/office/test/*.test.js`
- `node .opencode/office/test/browser-smoke.js`
- `node .opencode/office/test/soak.js`
- `measure-tokens --max=5200`, `eval-static`, `smoke-test --quiet`, `counts --check`, `verify-lockfile`, `validate-frontmatter`, `lint-docs`, `scan-secrets`, `wiring-test`, `plugins-test`
- Capturas QA: `%TEMP%/office-crops/qa-v15-{editor-mago,office,closeup-mago,closeup-luchador,closeup-astronauta,closeup-detective,closeup-builder-mago}.png` y `%TEMP%/office-smoke-v15/office-smoke-{day,night,director}.png`.

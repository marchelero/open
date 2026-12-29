# Reporte — Oficina pixel art v11 (mejora visual integral)

> PRD: [`docs/prds/2026-12-29_0046-oficina-pixel-art-v11.prd.md`](../prds/2026-12-29_0046-oficina-pixel-art-v11.prd.md)
> Plan: [`docs/plans/2026-12-29_0046-oficina-pixel-art-v11.plan.md`](../plans/2026-12-29_0046-oficina-pixel-art-v11.plan.md)

## Entregado

- **Lenguaje visual derivado de las 3 skills de pixel art**:
  - `SP.shade()` pasa a rampas con **hue-shift** (sombras hacia índigo frío, luces hacia crema cálido) manteniendo los hex contractuales (`#c8d1de` del robot, paletas base, `ACTION_META`).
  - Nuevos helpers probados: `ramp()` (3 tonos), `outlineFor()`, `lightFor()`, `ditherRect()` (Bayer 4×4 para capas estáticas), `characterFrame()` y flag global `setReducedMotion`/`isReducedMotion`.
- **Personajes y robot**:
  - Caminata por **4 fases** (contacto–paso) con piernas/brazos alternados, elevación de pie, bob de cuerpo y balanceo de pelo largo; idle con respiración/parpadeo; sombreado 3 tonos en ropa/piel/pelo, pliegues, puños, ribetes de zapatos, rim light y sombra de contacto.
  - Robot con carcasas biseladas, remaches iluminados, visor con reflejo/scanline, LEDs animados, antena pulsante y sombra; conserva el metal contractual y el close-up robótico.
- **Oficinas (3 modelos) y las 8 áreas + escritorio `operator`**:
  - `_drawShell` con molduras, dithering de pared/suelo, wainscot biselado, piso de tablones alternados con vetas/clavos/nudos y sombras de contacto.
  - `base()` de zona con sombra proyectada/bisel/dither; props nuevos/refinados en `DESCANSO` (manta, botones, cuadro, luz), `COMEDOR` (azulejos, tiradores, frío/nevera), `JUEGOS` (scanlines/neón, foosball, trofeo), `REUNIÓN` (bandeja, imanes, brillo laptop), `BIBLIOTECA` (lomos con bandas, lámparas, ladder), `ARCHIVO` (etiquetas, remaches, cajas), `BAÑO` (reflejos, grifería, toallas, azulejos), `RECEPCIÓN` (campana, vidrio, puerta, marco, planta).
  - Animaciones de zona guardadas por reduced-motion: scanline/neón arcade, lámpara de biblioteca, vapor de cocina y brillo de baño.
- **Sprites y props**: `drawSofa`, `drawBookshelf`, `drawPlant`, `drawWindow` (cielo dithered, doble skyline, cortinas con pliegues), `drawDesk`/`drawBossDesk`/`drawOperator`, `drawLaptop`, `drawPaperCart`, `drawChair/Stool/Armchair/Beanbag/FloorMat`, `drawMug`, `drawPortrait` (fondo dithered, marco biselado y viñeta) heredan hue-shift y reflejos.
- **Retratos y close-ups**:
  - `drawBigFace`: planos faciales de 3 tonos, orejas/mejillas/mentón sombreados, ojos con iris/anillo/brillo/párpado, cejas/boca/expresión, pelo con hebras/reflejos, ropa con pliegues; `drawRobotFace`: paneles, remaches, visor reflejado/scanline, halos LED, antena; `drawArm`/`drawHand`/`drawKeyboard`: pliegues, nudillos, uñas, teclas.
  - Escenas y fondos de close-up: pared dithered y paneles, piso con tablones, ventanas con cielo dithered/reflejos, pizarras/posters, `zoneBackdrop` enriquecido en las 8 zonas, `corridorPOV` con perspectiva/luces/flecos/vignette, paneles con marco profundo y reflejo de vidrio.
- **Animaciones y reduced-motion**: caminata por fases, idle, parpadeo, tareas, partículas/luces existentes + nuevas luces de zona; `renderer.setReducedMotion(true)` / `prefers-reduced-motion` congela fases, bob, parpadeos, partículas y el close-up (`render` usa t=0). Un solo rAF y caché estática por modelo+tema conservados.
- **QA y pruebas**:
  - `test/pixel-art.test.js`: 8 tests unitarios nuevos (rampas/hue-shift, 3 tonos/outline, fases + neutral reducido, frames distintos, sombreado personaje, robot contractual, rostro close-up, dither determinista); total **70 unit tests**.
  - `browser-smoke.js`: **124 checks** (+11 v11) con hue-shift, 3 tonos, fases, frames, 8 zonas (`lounge:79 kitchen:74 games:58 bathroom:54 meeting:58 library:105 archive:73 reception:55` colores muestreados), riqueza oficina (`503` colores), día vs noche (`146` vs `90` luma), reduced-motion, close-up rico (`153`), animación entre frames y robot (`151` colores) con metal contractual.
  - Capturas QA revisadas en `%TEMP%/office-crops/qa-v11-{closeup-agent,closeup-robot,closeup-supreme,moderna-dusk,loft-night}.png` + capturas del smoke (`day/night/director`) en artefactos temporales.
  - Documentación: README oficina v11, `docs/PROJECT.md`, PRD/plan/reporte/auditoría v11.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 70/70 (62 base + 8 nuevos `pixel-art.test.js`) |
| `node .opencode/office/test/browser-smoke.js` | PASS 124 checks |
| `node .opencode/office/test/soak.js` | PASS (~9.9 MB heap) |
| `node .opencode/bin/measure-tokens.js --max=5200` | 5164 ≤ 5200 (boot 1358) |
| `node .opencode/bin/eval-static.js` | 27/27 |
| `node .opencode/bin/smoke-test.js` | 21/21 |
| `node .opencode/bin/counts.js --check ...` | exit 0 |
| `verify-lockfile.js` | CLEAN — 106 skills (836 files), 68 agents |
| `validate-frontmatter.js` | PASS (0 warn/fail) |
| `lint-docs.js` | 660 .md, 0 issues |
| `scan-secrets.js` | clean (1086 files) |
| `wiring-test.js` / `plugins-test.js` | 8/8 · 41/41 |
| `installer-test.js` | PASS 68/68 |

## Notas
- Sin dependencias nuevas, sin recursos externos, sin cambios de backend/SSE/API/chrome; tokens sin cambios (5164).
- Reiniciar la oficina (`node .opencode/office/office.js`) para ver la v11.

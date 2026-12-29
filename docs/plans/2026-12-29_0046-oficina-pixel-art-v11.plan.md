# Plan técnico — Oficina pixel art v11 (mejora visual con skills)

> PRD: `docs/prds/2026-12-29_0046-oficina-pixel-art-v11.prd.md`

## Lenguaje visual (skills `pixel-art`, `pixel-art-studio`, `pxl-pixel-art`)

- `sprites.js`: `shade()` con hue-shift (sombras → índigo frío, luces → crema cálido); helpers `ramp(hex)` [sombra, base, luz], `outlineFor`, `lightFor`, `luma`, `ditherRect` (Bayer 4×4 para capas estáticas), `characterFrame(t, seed, walking, reducedMotion)` y flag global `setReducedMotion`/`isReducedMotion`.
- `office.js`: `renderer.setReducedMotion()` conecta el flag global; `_drawSunbeams` congela sway en reduced-motion.

## Oficinas, áreas y sprites

- `office.js` `_drawShell()`: molduras, dithering de pared/suelo, paneles de wainscot biselados, piso de tablones alternados con vetas/clavos/nudos, sombras de contacto y biseles de marco; `_drawZoneDynamics()` suma arcade scanline/neón, lámpara de biblioteca, vapor de café, brillo de baño y telefonía (guardado por `reducedMotion`); biblioteca acotada a 3 etiquetas `SKILL:`.
- `models.js`: `base()` con sombra proyectada, marco biselado y dithering; `grain()` para madera; detalle nuevo en las 8 zonas (sofá con manta/botones, cocina con azulejos/tiradores, juegos con scanlines/neón/foosball, reunión con bandeja/imanes, biblioteca con lomos/lamparitas, archivo con etiquetas/remaches, baño con reflejos/grifos, recepción con campana/reflejos).
- `sprites.js`: personajes con caminata de 4 fases (piernas/brazos/pie/bob/pelo), sombreado de 3 tonos, pliegues, puños, suela, rim light y sombra de contacto; robot con carcasas biseladas, visor reflejado/scanline, LEDs y antena pulsante (metal `#c8d1de` conservado); `drawSofa`, `drawBookshelf`, `drawPlant`, `drawWindow` (cielo dithered + doble skyline + pliegues de cortina), `drawDesk`/`drawPortrait` y demás props heredan hue-shift y reflejos.

## Retratos y close-ups

- `closeup.js`: `drawBigFace` con planos faciales (frente/mejilla/mandíbula), orejas, ojos con iris/anillo/brillo/párpado, cejas/boca/expresión, pelo con hebras y reflejos; `drawRobotFace` con paneles, remaches, visor reflejado, halos LED y antena; `drawArm/stHand/drawKeyboard` con pliegues/nudillos/uñas/teclas; `drawScene`, `zoneBackdrop` (8 zonas), `corridorPOV`, `panel` y `render` con dithering de pared, piso detalhado, ventana con degradado dithered, carteles, luces/vignette y espejo de vidrio; `SP.isReducedMotion()` congela el tiempo del close-up.

## Pruebas, docs y gates

- Nuevo `test/pixel-art.test.js` (8 tests): hue-shift, ramp 3 tonos + outline, `characterFrame` + reduced, frames de caminata, 3 tonos de ropa/outline, robot contractual + LED, rostro close-up 3 tonos, dither determinista.
- `browser-smoke.js`: +11 checks v11 (hue-shift, ramp 3 tonos, fases caminata, frames/3 tonos personaje, 8 zonas con paleta, riqueza oficina, día vs noche, reduced-motion, close-up rico, close-up animado, robot con detalle) → 124 checks.
- Verificación: `node --test` (70), `browser-smoke` (124), `soak`, `smoke-test`, `eval-static`, `measure-tokens --max=5200`, `counts --check`, `verify-lockfile`, `validate-frontmatter`, `lint-docs`, `scan-secrets`, `wiring-test`, `plugins-test`, `installer-test`.
- Docs: README oficina v11, `docs/PROJECT.md`, PRD v11, reporte/auditoría v11.

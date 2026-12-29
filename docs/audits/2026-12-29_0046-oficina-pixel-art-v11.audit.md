# Auditoría — Oficina pixel art v11 (mejora visual integral)

> Reporte: [`docs/reports/2026-12-29_0046-oficina-pixel-art-v11.report.md`](../reports/2026-12-29_0046-oficina-pixel-art-v11.report.md)
> PRD: [`docs/prds/2026-12-29_0046-oficina-pixel-art-v11.prd.md`](../prds/2026-12-29_0046-oficina-pixel-art-v11.prd.md)

## Veredicto

**PASS** — mejora visual aplicada de forma consistente en oficinas, áreas, personajes, sprites, retratos, close-ups, animaciones y temas; sin regresión de tests, rendimiento, seguridad ni gates del pack.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC11-01 Lenguaje visual con hue-shift/3 tonos/outline | PASS | `SP.shade`/`ramp`/`outlineFor`/`lightFor`/`ditherRect`; tests `pixel-art.test.js` (hue-shift frío/cálido, ramp 3 tonos, dither) y smoke `v11 rampas…`; metal contractual `#c8d1de` conservado |
| AC11-02 Personajes con silueta/sombreado/rim light | PASS | Caminata 4 fases + sombreado 3 tonos/pliegues/suela/rim light; smoke `v11 animacion por fases…`, `v11 personaje: caminata por frames y sombreado de 3 tonos` (4 frames, 30 colores); robot con paneles/visor/LEDs y metal contractual |
| AC11-03 3 modelos con composición/profundidad/iluminación | PASS | `_drawShell` (molduras, dithering, tablones, sombras), `drawWindow` con cielo dithered/skyline doble; smoke `v11 oficina clasica con riqueza cromatica` (503), `v11 temas con iluminacion diferenciada` (día 146 vs noche 90); capturas `moderna-dusk` y `loft-night` revisadas sin solapes |
| AC11-04 8 áreas + operator con detalle distintivo | PASS | `models.js` base bicel + props por zona; smoke `v11 areas con detalle y paleta propia (8 zonas)` (54–105 colores muestreados); capturas día/noche/moderna/loft revisadas |
| AC11-05 Sprites/props unificados y deterministas | PASS | Helpers de rampa compartidos; `drawSofa/Bookshelf/Plant/Window/Desk/PaperCart/Chair/Portrait` refinados; sin recursos externos; determinismo por semillas/PRNG existente |
| AC11-06 Retratos y close-up con rostro/expresión mejorados | PASS | `drawBigFace`/`drawRobotFace` con planos faciales, ojos/iris/brillo/párpado, cejas/boca, pelo/ropa; smoke `v11 close-up con rostro/escena mas ricos` (153), `v11 close-up robot con metal y detalleLed` (151), robot conserva metal; capturas closeup agent/robot/supreme revisadas; Jefe sin avatar intacto |
| AC11-07 Escenas/fondos/zona/caminata mejorados | PASS | `drawScene`, `zoneBackdrop` (8 zonas), `corridorPOV`, `panel`/`render` con dithering, piso, ventana, luces, viñeta y reflejo; smoke `v11 close-up animado entre frames`; captura closeup agent con biblioteca/POV revisada |
| AC11-08 Animaciones/fases/partículas/temas | PASS | `characterFrame` 4 fases, idle/parpadeo, `_drawZoneDynamics` luces/scanlines/vapor, `_drawAmbient`/`_drawSunbeams`; smoke fases + frames distintos + close-up animado + día/noche |
| AC11-09 `prefers-reduced-motion` | PASS | `SP.setReducedMotion`/`renderer.setReducedMotion`, `characterFrame` neutral, close-up congela t=0, luces/partículas guardadas; smoke `v11 reduced-motion congela animacion y se restaura`; test unitario neutral |
| AC11-10 QA pixel art y evidencia | PASS | Checklist QA abajo; capturas en `%TEMP%/office-crops/qa-v11-*.png` y artefactos smoke; sin AA borroso (fillRect + pixelated), paletas deterministas por tema, contraste/textos conservados |
| AC11-11 Rendimiento y caché | PASS | Un rAF, `_staticLayer` por modelo+tema ampliado con dithering/props (calculado una vez), retratos cacheados; solo rects ligeros por frame; soak PASS (~9.9 MB), tokens/boot sin cambios |
| AC11-12 Pruebas sin regresión y ampliadas | PASS | 70 unit tests (8 nuevos ≥6), smoke 124 checks (11 nuevos ≥8; base 113 intacta), soak PASS; sin checks eliminados |
| AC11-13 Restricciones técnicas/seguridad/gates | PASS | Cero deps/recursos externos; CSP/Trusted Types intactos; backend/SSE/API/chrome sin cambios; gates verdes (`smoke-test` 21, `eval-static` 27, counts, lockfile, lint-docs, scan-secrets, wiring, plugins, installer 68) y `measure-tokens` 5164 |
| AC11-14 Documentación | PASS | README oficina v11, `docs/PROJECT.md` nota v11, PRD/plan/report/audit v11 |

## Checklist QA (skills de pixel art)

- [x] **Grid/pixel crisp**: todo con `fillRect`/rects enteros, `imageSmoothingEnabled=false`, `image-rendering: pixelated`; sin anti-aliasing borroso.
- [x] **Paleta limitada/determinista**: `THEMES` + `mergeTheme` por modelo/tema; rampas derivadas con hue-shift; colores contractuales preservados.
- [x] **3 tonos + outline selectivo + rim light**: piel/pelo/ropa/madera/metal/tela/plantas con sombra/base/luz; contorno oscuro `#241a17` y luces cálidas en bordes superiores.
- [x] **Lectura de siluetas y jerarquía**: personajes con sombra de contacto y contraste sobre piso/alfombra; carteles/etiquetas legibles y sin tapar (3 modelos × 3 temas revisados).
- [x] **Animación por fases y timing**: caminata 4 fases a ~9.5 fps lógicos, idle/blink, tareas y luces con `t`; reduced-motion neutral.
- [x] **Rendimiento**: arte estático cacheado por modelo+tema; sin gradientes pesados por frame; soak/mem en rango.

## Notas
- `installer-test.js` terminó PASS 68/68 en ejecución en segundo plano.
- Sin commit ni push.

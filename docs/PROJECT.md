# Project Context

> Auto-refreshed by refresh-project.js on 2026-10-07.
> Source of truth: actual project files (package.json, pubspec.yaml, etc.)
> Edit `Non-Negotiables` / `Architecture Notes` / `Open Questions` sections manually — they are preserved across refreshes.

## Identity
- **Name**: open
- **Type**: unknown
- **Description**: **Un equipo completo de agents, commands y skills que convierte a opencode en un flujo de desarrollo guiado por especificación y verificado en cada paso.**

## Stack
- **Language**: ?
- **Framework**: ?
- **Runtime / Build**: ?
- **Package manager**: ?



## Tooling
- **Test runner**: (not detected)
- **Coverage**: (not detected)
- **Linter**: (not detected)
- **Formatter**: (not detected)
- **CI**: GitHub Actions (1)
- **Container**: (not detected)
- **Env vars**: (not detected)

## Conventions
GitHub Actions CI

## Entry Points
- (no standard entry point detected)

## Directory Layout
- `docs/`

## License
unspecified

## Non-Negotiables
<!-- manual: things that MUST stay true. Preserved across refreshes. -->

- **License**: MIT (from LICENSE)


## Architecture Notes
<!-- manual: ADRs, rationale, key decisions. Preserved across refreshes. -->

- **Oficina pixel art (2026-12-28, v8)**: visualizador de escritorio opcional y read-only en `.opencode/office/` (Node >=20 zero-dep + Canvas 2D 1200×675; ventana `--app` de Chrome/Chromium/Edge con fallback al navegador). El instalador lo copia con `.opencode/`; no se referencia desde `AGENTS.md`, agents, commands, skills, plugins, bin ni `opencode.json`, por lo que no altera el boot ni los tokens (`measure-tokens` sigue en 4898). El bridge consume la API/SSE local de OpenCode con polling round-robin y redacción de secretos, CSP con Trusted Types/COOP, CSRF/JSON/rate-limit, SSE con tope y dedupe, reset con nueva generación, poda por TTL y `/api/health`/`/api/metrics` sin snapshot; `--demo` funciona offline. El frontend anima 3 modelos con layout adaptativo, zonas detalladas e iluminadas, jefes IA con despacho ejecutivo, laptops/teléfonos en todos los escritorios, Jefe sin avatar ni escritorio, nombres/cargos y apariencia coherente (mayoría piel clara, sin barba en nombres femeninos), pasantes por lote que archivan documentos y visitan biblioteca/robot para write/read/shell, carrito archivador recorriendo la oficina, operador robot con escritorio-terminal y close-up robótico, botón reiniciar, asientos, diálogos, actividades idle calmas por hora, close-up 30fps con PC/cálculos al pensar, manos sobre objetos, acompañante/llamada en charlas, pasillo al caminar y fondos por zona; suma render cacheado en un rAF con fallback solo por estancamiento, fuentes/gradientes cacheados, zoom/pan/foco, modo foto, búsqueda, filtros, zonas, deep-link, PNG, tema automático, sonido opcional, métricas/MEM, accesibilidad ARIA/teclado/inert/reduced-motion y soak test. PRDs: `docs/prds/2026-12-28_1123-oficina-pixel-art.prd.md` a `docs/prds/2026-12-28_2000-oficina-pixel-art-v8.prd.md`.
- **Oficina pixel art (2026-12-28, v9, entorno pixel-arcade)**: rediseño completo del chrome de la oficina en `.opencode/office/public/` — topbar, pestañas de oficinas, barra de estado con menús desplegables `ESCENA`/`VISTA`/`CONTROL` (estado visible en disparadores, ARIA/teclado, cierre por Esc/clic fuera, ajuste al viewport), panel lateral con pestañas `EQUIPO`/`DETALLE`/`MÉTRICAS` (ARIA roving, auto-cambio, persistencia) y feed colapsable persistido; estética pixel-arcade por tokens (marco 2 px, radio 0, sombras duras, botones tecla, mono mayúsculas) y canvas protagonista (≥50 % del viewport a 1440×900). Sin cambios en canvas/simulación/backend; smoke 105 checks. Además, descubrimiento del servicio OpenCode V2 en Windows/Linux: el registro `~/.local/state/opencode/service.json` (`$XDG_STATE_HOME`, `%USERPROFILE%\.local\state\...`, `{ url, password }`) se lee antes de los archivos legacy `{ port, password }`, aceptando solo URLs loopback. PRD: `docs/prds/2026-12-28_2357-oficina-entorno-pixel-v9.prd.md`. PRDs previos: `docs/prds/2026-12-28_1123-oficina-pixel-art.prd.md` a `docs/prds/2026-12-28_2000-oficina-pixel-art-v8.prd.md`.
- **Oficina pixel art (2026-12-29, v12, carritos unificados + variedad + close-ups)**: todos los carritos usan un único sprite `CART_SCALE = 0.8` con handle espejado por dirección, pasante a 39 px y sin etiqueta `CARRITO` (solo `PAPELES N`/`ARCHIVANDO` condicionales; hitboxes 44×50 y 40×78); catálogo determinista ampliado en `lib/appearance.js` (18 pelos, 26 camisas, 17 peinados, 10 sombreros, 6 gafas, 7 vellos, 8 accesorios, 5 patrones, colores de accesorio y peinados seguros por sombrero) reflejado en `drawCharacter`, retratos y `drawBigFace`; `computeLayout` con 4 filas y 2 columnas para 4 jefes (16/12/8/8 plazas por jefe en 1/2/3/4 jefes, posiciones únicas, lanes ≤620, `hiddenAgents` exacto); mascota determinista por modelo (gato/perro con cama, plato y pelota, idle con reduced-motion) y props nuevos en zonas (lámpara colgante, dispensador, cubo/fregona, extintor, banderines, perchero) cacheados en `drawZones`; close-ups en primera persona con más profundidad/props/3 tonos/rim light en todas las actividades y tareas; 83 tests unitarios (13 en `v12.test.js`), smoke 136 checks (+12), soak PASS (~14 MB), tokens 5164; docs: `docs/prds/2026-12-29_0114-oficina-pixel-art-v12.prd.md`, plan/reporte/auditoría `2026-12-29_0120`/`0150`.
- **Oficina pixel art (2026-12-29, v11, mejora visual con skills de pixel art)**: arte procedural Canvas 2D elevado con las 3 skills del pack — `SP.shade` hue-shift (sombras frías/luces cálidas), helpers `ramp` (3 tonos), `outlineFor`, `lightFor`, `ditherRect` (Bayer 4×4) y `characterFrame`; personajes con caminata de 4 fases (piernas/brazos/pie/bob/pelo), idle respiración/parpadeo, sombreado 3 tonos + rim light + sombra de contacto, robot biselado con visor/scanline/LEDs; `_drawShell` con molduras, paneles, dithering y piso de tablones alternados con vetas/clavos/sombra; las 8 zonas y el escritorio `operator` con props/sombreado extra; `drawSofa/Bookshelf/Plant/Window/Desk/PaperCart/Chair` refinados (cielo dithered, skyline en capas, cortinas); `drawPortrait`, `drawBigFace`, `drawRobotFace`, manos/brazos/teclado y escenas/fondos de close-up + `corridorPOV` con iluminación, planos faciales, reflejos y viñeta; animaciones de zona/luces/vapor con `prefers-reduced-motion` (módulo `SP.setReducedMotion`, `renderer.setReducedMotion`) que congela fases/parpadeos/partículas y close-up. Tests: 70 unitarios (8 nuevos en `pixel-art.test.js`), smoke 124 checks (+11), soak PASS, tokens 5164 (≤5200); QA/capturas en `docs/reports/2026-12-29_0046-oficina-pixel-art-v11.report.md` / `docs/audits/...v11.audit.md`. PRD: `docs/prds/2026-12-29_0046-oficina-pixel-art-v11.prd.md`.
- **Oficina pixel art (2026-12-29, v10)**: carrito archivador siempre empujado por un pasante visible (nombre, gorra, morral; carrito espejado según dirección; hitbox propio; reinicio limpio); operador robot con escritorio `operator` más ancho y placa `TERMINAL` anclada al frente (badge 2x, sin cartel flotante `ROBOT · TERMINAL`) y nombre debajo; biblioteca con etiquetas pequeñas `SKILL: <nombre>` (filtra la meta-skill `opencode`, vacío `SIN SKILLS`) y bibliotecaria solo con nombre corto en canvas (`NOMBRE - Bibliotecaria` en tooltip/panel/close-up); clic de zona con overlay/corchetes dorados, auto-`DETALLE` con ocupantes `nombre - cargo` + actividad en vivo, estado vacío, `Esc` y anuncio aria-live; franja superior reorganizada: `LLAMADA DEL JEFE` ampliado + `EN CURSO` (agentes/acciones activos o `SIN TAREAS`/`EQUIPO EN CALMA`) + reloj con placa `DÍA`/`ATARDECER`/`NOCHE`, sin estantería decorativa y sin solapes en los 3 modelos (caché estática intacta). Se sumaron 3 skills online MIT de pixel art (`pixel-art`/PixelForge, `pixel-art-studio`, `pxl-pixel-art`) con `ORIGIN.md`, triggers y licencia: catálogo 106 skills, `measure-tokens` 5164 (≤5200), smoke 113 checks. PRD: `docs/prds/2026-12-29_0020-oficina-pixel-art-v10.prd.md`.
- **{decision}**: {rationale}


## Open Questions
<!-- manual: things to resolve later. Preserved across refreshes. -->

- [ ] {question}
- [ ] {question}

## Glossary
<!-- manual: domain-specific terms. Helps sub-agents disambiguate "user" vs "account" vs "tenant" without re-deriving. -->

- **{term}**: {definition in this project's context}
- **{term}**: {definition}

## Token / MCP Opt-in (manual — preserved across refreshes)
<!-- manual: default MCPs are OFF to cut boot tokens (2026-08-12). Override per-project below. -->
- **Default**: MCPs cerrados (`context7`, `playwright` y todos los opcionales NO cargan en boot).
- **Activar**: `/mcp-on context7` (o `node .opencode/bin/setup-mcp.js activate <name>`) → reiniciar opencode.
- **Desactivar**: `/mcp-off <name>` → reiniciar opencode.
- **Per-project override** (bloque manual): descomenta y edita para forzar MCPs en este proyecto aunque el env var global esté vacío:
  `<!-- manual: [mcp] enabled=context7,playwright -->`

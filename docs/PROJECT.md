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
- **Oficina pixel art (2026-12-30, v15, sombreros de oficina modernos + ropa/rostros refinados + personajes especiales raros)**: `lib/appearance.js` define `OFFICE_HATS`/`EMPLOYEE_HATS` (10 variantes modernas: cap, capback, beanie, visor, bandana, beret, headphones, headset, glasseshead, headband), saca del pool aleatorio regular los legacy (`cowboy`, `strawhat`, `bucket`, `flower`, siguen dibujables/seleccionables por override), moderniza `BOSS_HATS` (`none`/`glasseshead`, sin crown/tophat) y añade accesorios `lanyard`/`cardigan`/`bomber`, patrones `plaid`/`vstripe` y `SPECIALS = ['luchador','mago','astronauta','detective']`. `special` es `null` o arquetipo; empleados regulares lo reciben con probabilidad 5,5 % por hash determinista independiente (`v15:special0:`) sin alterar RNG previo ni piel v13; `lib/model.js` (`DEMO_SPECIALS`) garantiza mago+luchador en la oficina principal y astronauta+detective en el demo. `sprites.js` (`drawCharacter`/`drawPortrait`) y `closeup.js` (`drawBigFace`) añaden pecas deterministas, brillo/párpados, sombreado de nariz/boca/cejas/mejillas/orejas, 3 sombreros nuevos, accesorios/patrones nuevos y disfraces especiales completos con prioridad sobre ropa/sombrero/vello base (máscara+singlete, túnica+sombrero puntiagudo+barba blanca de vestuario incluso en femenino, casco+traje, gabardina+fedora+lupa), sin recursos externos y con reduced-motion. `public/js/customize.js`/`app.js`/`index.html` añaden `customSpecial` (`Ninguno`+4) en el editor, deshabilitan controles de vestuario con especial activo, anuncian estado, persisten `special` sanitizado en `opencode-office-custom-v1`, incluyen `special` en la clave de caché de retratos y muestran `especial: <arquetipo>` en la lista/búsqueda; reset personaje/todo restaura base; renderer conserva plazas/orden/z-order. Tests: 124 unitarios (15 nuevos en `v15.test.js`), smoke 178 checks (+13 v15; espera de colaboración v13 ampliada a 30 s), soak PASS 20.0 MB, tokens 5164; docs: `docs/prds/2026-12-30_0035-oficina-pixel-art-v15.prd.md`, plan/reporte/auditoría `2026-12-30_0055`, capturas `qa-v15-*`.
- **Oficina pixel art (2026-12-30, v14, primera vista editable + caras hombre/mujer + nombre→género)**: nuevo módulo frontend UMD `public/js/customize.js` (`OfficeCustomize`, clave `opencode-office-custom-v1`, marca `opencode-office-welcome-v1`) con paletas, `sanitizeOverride`, `mergeAppearance`, store versionado por oficina+personaje (`<officeId>|<kind>:<id>`), `setOverride`/`clearOverride`/`clearAll`, `listCharacters` (Builder primero por cargo/nombre, luego jefes/agentes/subagentes/bibliotecaria) y `applyToOffice`; `public/index.html` + `styles.css` + `app.js` añaden modal `PRIMERA VISTA · PERSONALIZA TU EQUIPO` (automático al primer uso y reabrible con `PERSONALIZAR EQUIPO` en `PERSONAJES`), selector/búsqueda, preview retrato+rostro grande, controles de género/`face`/peinado/pelo/piel/sombrero/gafas/vello/camisa/accesorio/patrón, reset personaje/todo, accesibilidad (`role=dialog`, `aria-modal`, foco atrapado/devuelto, `inert`, `Esc`, `aria-live`, objetivos ≥24 px, sin estilos inline, responsive, reduced-motion) y aplicación en vivo con caché de apariencias base (`applyIncoming`/`updateAll`, retratos invalidados por campos nuevos) sin alterar plazas/orden/z-order. `lib/appearance.js` añade `FACE_SHAPES` (6 variantes deterministas, catálogo v12 intacto); `lib/model.js` normaliza/amplía `FEMALE_NAMES` (`normalizePersonName`/`isFemaleName`, unisex `Kai/Sam/Dani/Ari` masculinos) y asigna `female`+sin vello a jefes/agentes/subagentes/pasantes/bibliotecaria; `office.js` sincroniza pasantes del carrito. `sprites.js` y `closeup.js` (`drawBigFace`) distinguen género y `face` (bandas de mandíbula, pestañas/eyeliner, cejas finas/arqueadas, labios con color/volumen y mejillas en femenino; mandíbula ancha, cejas gruesas, labios neutros sin pestañas en masculino; femenino nunca dibuja vello). 109 tests unitarios (14 nuevos en `v14.test.js`), smoke 165 checks (+14 v14), soak PASS 11.5 MB, tokens 5164 ≤ 5200; docs: `docs/prds/2026-12-30_0002-oficina-pixel-art-v14.prd.md`, plan/reporte/auditoría `2026-12-30_0022`.
- **Oficina pixel art (2026-12-29, v13, flujo estable + selector PERSONAJES + piel clara + colaboración demo/OpenCode)**: orden estable en `lib/model.js` por identidad (`rootCreated`/`rootID`/raíz→subagentes/`createdAt`/`id`) y jefes por nombre/modelo, sin depender de estado/`updatedAt`/feed; metadatos de equipo (`rootID`, `teamKey`, `parentFirstName`, `teamSize`, `teamModels`, `teamRunning`, `teamTask`) con `parentID` real o demo; renderer con plazas estables (`_bossRank`/`_agentRank` + `actor.order`), entrada escalonada (`enterAt`/`_actorAppear`, instantánea con reduced-motion), z-order por `y`+orden+clave y cola diferida de etiquetas (`_flushLabels`) con prioridad jefe 5 > seleccionado/equipo 4 > activo 3 > resto 1 y rechazo de solapes con carteles/sprites (`lastLabelDebug`). 4.º menú `PERSONAJES` (`#menuCast`, `#castSearch`, `#castList`, ARIA listbox/option, `aria-current`, filtro, teclado/Foco, selección→foco+close-up, actualización viva; CSS pixel sin inline). `lib/appearance.js`: `SKIN_TAN=['#d79a6c','#c98f63']`, sin `#96603d/#70472c/#4f3222`, ~94 % piel clara / ~6 % canela (luma ≥0,45), sin `#000000` en prendas y toda apariencia con pieza media/clara; catálogo v12 intacto. Demo (`lib/demo.js`) con `subagent` temprano en `demo-build-1` y ciclos alineados; `_updateCollaboration` alterna parejas `delegate` (padre/subagente) y `sync` (modelos/proveedores distintos) a la mesa de reunión (~1 s, luego cada ~5,4 s), vínculo punteado animado/congelado, burbuja `EN EQUIPO` en ambos, `actorPartner` con `reason:'team'` y `task`, close-up `EN EQUIPO CON <nombre>`, panel con `subagente de`/equipo/tarea compartida. 95 tests unitarios (12 en `v13.test.js`), smoke 151 checks (+15: 13 UI + 2 Node), soak PASS, tokens 5164; docs: `docs/prds/2026-12-29_2324-oficina-pixel-art-v13.prd.md`, plan `2324`, reporte/auditoría `2347`.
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

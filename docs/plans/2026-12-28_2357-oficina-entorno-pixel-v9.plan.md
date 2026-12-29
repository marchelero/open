# Plan técnico — Oficina pixel art v9 (entorno pixel-arcade)

> PRD: `docs/prds/2026-12-28_2357-oficina-entorno-pixel-v9.prd.md`

## Diseño

- **Tokens** (`styles.css` `:root`): primitivos (`--c-ink-*`, `--c-gold-*`, `--c-wood-*`, `--c-leaf`, `--c-coral`, `--c-sky`, `--c-violet`, `--c-teal`) → semánticos (`--bg`, `--panel*`, `--border*`, `--text`, `--muted`, `--faint`, `--amber*`) → componente (`--px-border: 2px`, `--px-shadow`, `--px-shadow-sm`, `--px-radius: 0`). Una sola paleta retro oscura; el chrome no cambia con TEMA del canvas.
- **Reglas pixel-arcade**: marcos 2 px, radio 0, sombras duras sin blur (`0 3px 0`), botones tipo tecla (borde 2 px + sombra inferior + compresión al pulsar), mono del sistema en mayúsculas para etiquetas/botones/encabezados, bordes remachados/dither solo con CSS. Sin recursos externos ni estilos inline.
- **Layout canvas protagonista**: `app` a ancho completo (padding 8 px, max 1780), workspace `minmax(0,1fr) 280px` gap 8; `stage-panel` padding 4, `stage-wrap` padding 2/borde 2; sidebar con pestañas ocupa una columna; feed colapsado por defecto. Objetivo a 1440×900: canvas ≈1110×625 px (≥52 % viewport y ≥1.15× v8).
- **Barra de controles**: estado (badge conexión + texto) + 3 menús desplegables `<details class="menu">`:
  - `ESCENA`: `#modelSelect` (OFICINA), `#btnTheme`, `#btnLabels`, `#btnSound`.
  - `VISTA`: zoom `−/100%/+`, `#btnPhoto`, `#btnExport` (PNG), `#btnFullscreen`.
  - `CONTROL`: `#btnPause`, `#btnReset`.
  - Disparadores muestran estado sin abrir: chip de tema, LEDs ETQ/SON, chips FOTO/PAUSA (clases/atributos actualizados por JS y `aria-label` del summary). `#btnDebug` (MEM) queda en la pestaña MÉTRICAS.
- **Panel lateral con pestañas**: `EQUIPO / DETALLE / MÉTRICAS` (`role=tablist`, tabs con `aria-selected`/roving tabindex/`aria-controls`, paneles `role=tabpanel` + `hidden`); una sola sección visible; persistencia `localStorage` (`opencode-office-side-tab`), default `team`. `selectAgent`/`selectZone`/jefe/zona/feed activan DETALLE; `/` activa EQUIPO y enfoca búsqueda; `MEM` activa MÉTRICAS. El contenido y render de cada panel no cambia (mismos IDs/clases consumidos por tests).
- **Feed**: `#btnFeedToggle` con `aria-expanded`/`aria-controls`; colapsado por defecto y persistido (`opencode-office-feed-collapsed`), ocupa una línea con contador + indicador de actividad; expandido muestra filtro y lista. Nuevas acciones no lo despliegan. Clic en ítem sigue seleccionando/enfocando.
- **Close-up / overlays / tooltip / SALIR**: marco arcade 2 px, sombra dura, botones tecla, animación de apertura en pasos (`steps(3)`), `prefers-reduced-motion` la desactiva; se conservan ARIA, `inert`, focus trap, Esc/clic afuera, pausa.

## Frontend

- `public/index.html`: reestructurar topbar/tabs/workspace/aside/feed con la nueva jerarquía; preservar todos los IDs y ganchos de tests; agregar menús `<details>`, pestañas laterales, botón de colapso del feed, badges/LEDs de estado y etiquetas ARIA (`aria-haspopup`, `aria-expanded`, `aria-controls`, `role=tab/tabpanel`).
- `public/styles.css`: reescritura completa con tokens y componentes pixel-arcade (topbar, tabs de oficina, stage/toolbar/menús, panel lateral con pestañas, feed, close-up, overlay vacío, tooltip, botón foto, responsive ≤1120/≤620, `prefers-reduced-motion`, foco visible, hover en `@media (hover:hover)`).
- `public/js/app.js`:
  - Estado `sideTab` + `setSideTab()` (ARIA, roving, `hidden`, persistencia); bind de click/flechas/Home/End; cambios en `selectAgent`, `selectZone`, búsqueda (`/`), `btnDebug`, cierres de jefe/supremo.
  - Menús: `syncMenuState`, `setMenuOpen`, cierre de otros, clic afuera, Esc devuelve foco al summary, flechas/Home/End recorren ítems, `fitMenu` para mantener el popup dentro del viewport, cierre tras acción con foco al summary, `aria-expanded`; `updateMenuStates()` para chips/LEDs/`aria-label`.
  - Feed: `feedCollapsed` persistido, `applyFeedState()`, toggle accesible, clase `has-running` e indicador de actividad en el contador, `renderFeed` actualiza estado.
  - Llamadas a `updateMenuStates()` en init, tema, etiquetas, sonido, pausa, modo foto y reset.
- Sin cambios en `office.js`, `models.js`, `sprites.js`, `closeup.js`, `font.js`, `lib/*` (backend). Sin estilos inline nuevos.

## Tests y verificación

- `test/browser-smoke.js`: adaptar flujo a la nueva navegación y ampliar checks: estilos computados pixel (borde 2 px, radio 0, sombra dura, mono/uppercase), dominio del canvas y compacidad vertical a 1440×900, menús (ARIA, un solo abierto, teclado/Esc/foco, estado visible), pestañas laterales (ARIA, flechas, auto-cambio, persistencia), feed colapsable (altura, persistencia, filtro/lista), close-up pixel y encaje a 1280×720, responsive 1120/620 sin scroll horizontal. Mantener ≥83 checks existentes.
- `node --test .opencode/office/test/*.test.js` y `soak.js` sin regresión; `browser-smoke.js` PASS.
- Gates del pack: `smoke-test.js`, `eval-static.js`, `measure-tokens.js --max=5200` (4898), `counts.js --check ...`, `installer-test.js`, más checks de seguridad/lint aplicables.
- Docs: `.opencode/office/README.md` a v9 (entorno, menús, pestañas, feed, atajos), `docs/PROJECT.md` nota v9 + PRD; reporte y auditoría v9 en `docs/reports/` y `docs/audits/`.

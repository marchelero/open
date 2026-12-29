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

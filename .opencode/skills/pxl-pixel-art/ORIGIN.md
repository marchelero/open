# Origen de la skill

- **Fuente**: https://github.com/crsolver/claude-pxl
- **Autoría**: crsolver
- **Commit**: `21fee41f7ecce00bc868d7567f24ffd0f3acc8fa`
- **Licencia**: MIT (ver `LICENSE` incluido)
- **Descargada**: 2026-12-29
- **Archivos**: 48 (344 KB); se incluyeron `SKILL.md`, `LICENSE`, `README.md`, `reference.md`, `lighting.md`, `package.json`, `bin/`, `src/`, `types/`, `scripts/` y `examples/`; se omitieron `docs/`, `test/` y `.github/` (documentación pesada/tests)
- **Adaptación**: se acortó la descripción del frontmatter y se agregaron `triggers`; el contenido y los scripts son del autor original
- **Requisito del CLI pxl**: Node >= 22.18 para `bin/pxl.js` (el runtime de la oficina sigue siendo Node >= 20; la skill es herramienta de desarrollo y no se ejecuta en la app)
- **Uso**: DSL JavaScript de pixel art (sprites, escenas, capas, dither/lighting, animaciones, PNG/previews); no se carga en runtime de la oficina ni agrega dependencias al pack

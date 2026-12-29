# Plan técnico — Oficina pixel art v7

> PRD: `docs/prds/2026-12-28_1900-oficina-pixel-art-v7.prd.md`

## Close-up (`public/js/closeup.js`)
- `drawPCScreen` + `deskPOV` (modos `think`/`speak`/`desk`): monitor grande, pantalla con fórmulas/figuras/grafo/barras, waveform o código; teclado/manos/taza/notas.
- `drawMiniPC`: monitor de fondo en write/read/delegate.
- `chatPOV`: mesa con tazas y manos apoyadas; `chat` sin `partner` → `phonePOV` + título `LLAMADA`; sin burbuja `HOLA` al aire.
- `meetPOV`: mesa, cuaderno, lápiz, café y manos; companion si existe.
- `drawBigFace`: `mood` (think/worry/focus/talk/calm) en cejas y boca; render con respiración (`bob`) y mood derivado de acción/actividad.
- `zoneBackdrop` por zona (v6) y `drawMiniPC`.

## Escenario
- `office.js`: `_drawSunbeams`, `_drawAmbient` (polvo, vapor café, luz lounge), `_drawRing` para selección/hover, extras de diploma/vidrio en `_drawPodDecor`, charla idle solo con `pairLine`.
- `models.js`: props extra en lounge, kitchen, games, meeting, library, archive, bathroom, reception; fix `SP.rect` en baño.
- `index.html`/`styles.css`/`app.js`: botón `FOTO`/`#btnPhotoExit`, modo foto CSS, animaciones micro-interacción, `applyView` al cambiar.

## Tests/docs
- `browser-smoke.js`: 62 checks (suma modo foto).
- READMEs/PROJECT/docs v7.

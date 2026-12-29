# Plan técnico — Oficina pixel art v2

> PRD: `docs/prds/2026-12-28_1237-oficina-pixel-art-v2.prd.md`

## Cambios por capa

1. **Backend mínimo**
   - `lib/appearance.js`: rol `intern` (gorra + morral) y export de paleta para tests.
   - `lib/model.js`: `internAppearance` determinista en la acción running de cada agente (`appearanceFor('intern:' + action.key, 'intern')`).
2. **Canvas 1120×600**
   - `public/index.html` y `public/js/app.js`: dimensiones 1120×600 y mapeo de clics.
   - `public/styles.css`: canvas a ancho completo con `aspect-ratio: 1120/600`; sin tope por altura.
3. **`public/js/sprites.js` v2**
   - Personajes ~1.35x con contorno, shading, ojos/cejas/boca, gafas, peinados, corona/tophat, capa suprema, robot operador, pasante con gorra/morral.
   - Poses: caminar, respirar, hablar, señalar, teléfono, sostener memo/carpeta/libro, estirarse, sentarse en sofá.
   - Letras: `drawBadge`/`drawBubble`/`drawNameTag` a escala 2; pads escalados; helpers `shortAgentName`.
   - Props nuevos: teléfono con ondas, café/vapor, regadera, libro de sofá, revista, celular, letreros de escritorio, memo de instrucción por color/acción.
4. **Director de escena (`public/js/office.js`)**
   - `SceneDirector` dentro del renderer: actores (`agent:*`, `boss:*`), spots recreativos con ocupación, caminos por corredores/carriles, tareas (biblioteca, visita, teléfono, summon), pasantes con ruta y entrega.
   - Render en capas: fondo, pizarras, supreme, pods (sentados + escritorios), actores caminando/en spots, pasantes, overlays.
   - Hitboxes actualizados a posiciones reales de actores.
5. **Verificación**
   - Tests nuevos de apariencia intern y `internAppearance`.
   - `browser-smoke.js`: coordenadas 1120×600, chequeos de director (actores en movimiento, pasantes, actividades idle, visita/llamada, biblioteca) y capturas de varios momentos.
6. **Docs**: README de app, report/audit v2, PROJECT note si aplica.

## Riesgo y reversibilidad

Medio en frontend (reescritura de renderer), bajo en backend (solo campo extra en snapshot). Revertir = restaurar `public/js/office.js`, `sprites.js`, `styles.css`, dimensiones y docs.

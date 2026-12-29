# Plan técnico — Oficina pixel art v5

> PRD: `docs/prds/2026-12-28_1700-oficina-pixel-art-v5.prd.md`

## Cambios por capa

1. **Modelos (`public/js/models.js`)**
   - `work.y0` 210 → 126 en los 3 modelos para aprovechar el espacio liberado.
   - `clasica/moderna/loft` sin configuración `supreme`; `exit` lateral `{ x: 1222, y: 592 }`; `moderna.corridorR` = 1160.
   - Tapete/flecha de salida en el borde derecho.
2. **Sprites (`public/js/sprites.js`)**
   - `drawLaptop(ctx, x, yBottom, theme, opts)`: base + pantalla con líneas de código.
   - `drawDesk` de agentes: escritorio más ancho (`half 34`), laptop a la izquierda, teléfono a la derecha y taza.
   - `drawBossDesk(...)`: escritorio ejecutivo (pedestales, tapa, panel frontal, laptop grande, teléfono, taza, lámpara y placa del modelo).
3. **Director (`public/js/office.js`)**
   - Eliminado `_drawSupreme` del render y su hitbox; se mantiene el aviso telefónico en el pizarrón y jefes de modelo.
   - Layout: `bossY` 196 (176 con 4 jefes), filas de agentes 320..568 (286..590 con 4), `crossY` 240/218; `lanes` sin borde inferior; `routeCtx.crossY`.
   - `_drawPods`: usa `drawBossDesk`, placa del modelo, nombre debajo, barra de actividad reubicada, teléfono de jefe en `+34,-8`.
   - `actorRuntime`: `walking` también por modo/tarea (toSpot/toDesk/archive/library/visit) y datos de tarea (`label`, `targetShort`, `dispatch`).
   - `actorPartner(id, type)`: acompañante para `chat`, `meet` y `visit` (jefe→agente o agente visitado), con línea activa de `_pairMap`.
   - `_pairMap` guardado en `_drawOverlayLayer`.
4. **Close-up (`public/js/closeup.js`)**
   - Manos/brazos reescalados (palma 30×21, dedos 6×14, brazo 22/16, cuff 26×12).
   - Objetos reescalados: `bookPOV` 224×120, `drawBigMug` 48×42, `eatPOV` plato 120, `phonePOV` 62×118, `washPOV` canilla centrada, teclado/control/papel/lámpara ajustados.
   - `drawPartner` (+ `partnerReply`): personaje 1.85× con nombre/cargo y globo, con badges clampeados al panel.
   - `corridorPOV` (+ `walkLabel`): pasillo en perspectiva con piso animado, alfombra con franjas en movimiento, puertas/ventanas, planta, luces y destino.
   - `drawScene`: prioriza `walking` → pasillo; `partner.reason === 'visit'` → escena de charla; `chat`/`meet` dibujan acompañante; resto con manos grandes.
5. **App (`public/js/app.js`)**
   - `closeupInfo` incluye `partner` para agentes y jefes.
6. **Tests y docs**
   - `test/browser-smoke.js`: 49 checks.
   - READMEs, `docs/PROJECT.md`, PRD/plan/tasks/report/audit v5.

## Riesgo y reversibilidad

Medio en closeup/layout; bajo en backend (sin cambios de contrato). Revertir = restaurar `models.js`, `sprites.js`, `office.js`, `closeup.js`, `app.js`, tests y docs v5.

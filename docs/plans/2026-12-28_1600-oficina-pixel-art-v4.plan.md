# Plan técnico — Oficina pixel art v4

> PRD: `docs/prds/2026-12-28_1600-oficina-pixel-art-v4.prd.md`

## Cambios por capa

1. **Backend (`lib/model.js`)**
   - `PERSON_NAMES`, `pickPersonName`, `cargoFor`, `internNameFor`, `staffNames`.
   - `firstName`/`cargo` en jefes, agentes, personal y pasantes (`action.internName`); feed con `agentFirstName`/`agentCargo`.
   - `maxAgents` 12 → 18.
   - `supreme` sin `appearance`.
2. **Sprites (`public/js/sprites.js`)**
   - `drawChair`, `drawStool`, `drawBeanbag`, `drawArmchair`, `drawFloorMat`, `drawHotlinePhone`.
   - Sprites v2 reutilizados para personajes y props.
3. **Modelos (`public/js/models.js`)**
   - Spots con `seat` (`builtin`, `armchair`, `stool`, `chair`, `beanbag`, `mat`) y nuevos spots (`armchair`, `game3`, `recept1` en banco, `recept2` con silla).
   - Dibujo de asientos en `drawZones`, sillas de lectura en biblioteca, alfombra de salida (`model.exit`) y más capacidad de puestos.
4. **Director (`public/js/office.js`)**
   - `computeLayout`: filas centradas por pod, `maxSlots` hasta 12/9/6/4, `rugBottom`, `lanes` dinámicos.
   - Jefe: despacho con `drawHotlinePhone`, detección de cambio de prompt (`_orderCallAt`, `_isOrderCall`), `LLAMADA ENTRANTE`, pizarras `RESUMEN` / `LLAMADA DEL JEFE`, aviso telefónico en escritorios de jefes.
   - Nombres: actores con `firstName`/`cargo`, etiquetas de canvas solo con nombre, hitboxes con `NOMBRE - CARGO`, personal y pasantes nombrados.
   - Pasantes: `MAX_INTERNS` 12 sin borrado instantáneo; fases `go/handoff/back/leave`; `_sendInternToExit`; huérfanos redirigidos a la salida.
   - Diálogos: `CHAT_LINES` ampliado y `_pairDialogues` por proximidad/tiempo.
   - Cartel `SIN TAREAS ACTIVAS`.
5. **Close-up (`public/js/closeup.js`)**
   - Helpers de primera persona: `pixelLimb`, `drawArm`, `drawHand`, `drawKeyboard`, `typingHands`, `restingHands`, `drawBigMug`, `drawBigMug`/`coffeePOV`, `eatPOV`, `gamepadHands`, `phonePOV`, `washPOV`, `stretchPOV`, `gazePOV`, `chatPOV`, `meetPOV`, `napPOV`, `bookPOV`.
   - Escenas de acción reescritas con manos/brazos; rama especial del Jefe sin rostro (central telefónica).
6. **UI (`public/js/app.js`, `index.html`, `styles.css`)**
   - Tarjeta del Jefe con ícono de teléfono (`data-phone`, sin retrato), textos `JEFE · LLAMADA`.
   - Panel/detalle/feed/close-up con `NOMBRE - CARGO`; snapshot expone `firstName`, `cargo`, `supremeAppearance`.
7. **Tests y docs**
   - `test/model.test.js`: cap 18 y test de nombres/cargos/sin avatar.
   - `test/browser-smoke.js`: 42 checks (sin avatar, nombres, close-up del Jefe, tooltip, capacidad, asientos, diálogos, pasantes que salen).
   - READMEs, `docs/PROJECT.md`, PRD/plan/tasks/report/audit v4.

## Riesgo y reversibilidad

Medio en frontend (close-up y director), bajo en backend (campos extra y quita de apariencia no usada). Revertir = restaurar `lib/model.js`, `public/js/{sprites,models,office,closeup,app}.js`, tests y docs v4.

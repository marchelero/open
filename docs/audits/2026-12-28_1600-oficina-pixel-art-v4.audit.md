# Auditoría — Oficina pixel art v4

> Reporte: [`docs/reports/2026-12-28_1600-oficina-pixel-art-v4.report.md`](../reports/2026-12-28_1600-oficina-pixel-art-v4.report.md)

## Veredicto

**PASS** — todos los pedidos v4 implementados y verificados; sin regresión de tokens, seguridad ni comportamiento del pack.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC4-01 Pizarras | PASS | `RESUMEN` y `LLAMADA DEL JEFE` en canvas; sin `MISIONES`/`ORDEN DEL JEFE` en código de UI |
| AC4-02 Jefe sin avatar / teléfono | PASS | snapshot sin apariencia; `drawHotlinePhone`; smoke `jefe sin avatar` y `close-up del Jefe sin avatar` |
| AC4-03 Nombres y cargos | PASS | `firstName`/`cargo`/`staffNames`; smoke de nombres, tooltip y panel; test unitario |
| AC4-04 Escritorios y asientos | PASS | `maxAgents` 18, filas centradas, `seat` en spots; smoke capacidad 18 y asientos |
| AC4-05 Pasantes | PASS | fases con `leave`, `_sendInternToExit`, sin `splice` de cupo; smoke `leave=true` |
| AC4-06 Diálogos | PASS | `CHAT_LINES` ampliado + `_pairDialogues`; smoke de diálogo entre cercanos |
| AC4-07 Close-up con manos | PASS | helpers de brazos/manos y escenas revisadas en capturas; smoke de close-up sin errores |
| AC4-08 Sin regresión | PASS | 52 unit tests, browser smoke 42 checks, tokens 4898, gates verdes |

## Notas técnicas

- `supreme.appearance` se quitó del snapshot; `appearance.js` mantiene su contrato histórico `supreme` (test existente) pero el modelo no lo usa para el Jefe.
- El aviso de nueva orden telefónica se detecta comparando el prompt en `setOffice` y dura ~5.6 s; no requiere cambios en el bridge ni en SSE.
- Los pasantes huérfanos (por cambio/cierre de sesión) caminan a la salida en lugar de desaparecer; el límite de 12 simplemente deja de crear nuevos si está lleno.
- Todo el cambio es frontend + campos extra en el snapshot; sin nuevos endpoints, sin recursos externos y sin tocar boot/tokens.

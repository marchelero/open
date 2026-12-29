# Auditoría — Oficina pixel art v5

> Reporte: [`docs/reports/2026-12-28_1700-oficina-pixel-art-v5.report.md`](../reports/2026-12-28_1700-oficina-pixel-art-v5.report.md)

## Veredicto

**PASS** — todos los pedidos v5 implementados y verificados; sin regresión de tokens, seguridad ni comportamiento del pack.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC5-01 Sin escritorio telefónico del Jefe | PASS | `_drawSupreme` eliminado del render; smoke `sin escritorio telefonico del Jefe` |
| AC5-02 Mejor espacio jefe IA | PASS | pods arriba (`bossPos.y<=200`), `drawBossDesk` con placa del modelo; smoke `jefe IA con espacio` |
| AC5-03 Laptop y teléfono en escritorios | PASS | `drawLaptop` en `drawDesk` y `drawBossDesk`; smoke `escritorios con laptop y telefono` |
| AC5-04 Sin caminata por borde inferior | PASS | `lanes` internos, `crossY`, `exit` lateral y `maxY=592`; smoke de salida y borde |
| AC5-05 Acompañante en close-up | PASS | `actorPartner` + `drawPartner`; smoke `close-up muestra al acompanante` |
| AC5-06 Pasillo al caminar | PASS | `corridorPOV` con `walking`; smoke `close-up de caminata muestra pasillo` y capturas |
| AC5-07 Proporción manos/objetos | PASS | helpers reescalados y capturas de acciones/actividades revisadas |
| AC5-08 Sin regresión | PASS | 52 tests unitarios, 49 checks de browser smoke, tokens 4898, gates verdes |

## Notas técnicas

- El pizarrón `LLAMADA DEL JEFE` conserva el aviso de nueva orden; ya no existe el mostrador físico del Jefe en el canvas.
- La salida lateral usa `corridorR` de cada modelo; en Moderna se agregó `corridorR=1160` para que el pasante salga por el borde derecho sin cruzar escritorios.
- `actorRuntime().walking` cubre modos y fases de tarea para que el close-up muestre el pasillo también cuando el personaje camina con una acción en curso (p. ej. volviendo a su escritorio).
- `drawPartner` clampa nombre y globo dentro del panel para que no se corten en el borde.
- Sin nuevos endpoints, recursos externos ni cambios de tokens/boot.

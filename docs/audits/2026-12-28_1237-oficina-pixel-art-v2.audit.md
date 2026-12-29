# Auditoría — Oficina pixel art v2

> Reporte: [`docs/reports/2026-12-28_1237-oficina-pixel-art-v2.report.md`](../reports/2026-12-28_1237-oficina-pixel-art-v2.report.md)
> Fecha: 2026-12-28

## Veredicto

**PASS** — upgrade visual y de simulación entregado sin regresión de tokens, seguridad ni funcionalidad del pack.

## Matriz de criterios

| Criterio | Estado | Evidencia |
|---|---|---|
| AC2-01 Legibilidad | PASS | Canvas 1120×600; textos de canvas a escala 2; capturas día/noche/director revisadas; pizarras y nombres legibles |
| AC2-02 Sprites | PASS | Personajes v2 con contorno/sombreado/variantes, robot y pasantes; capturas revisadas |
| AC2-03 Idle | PASS | Smoke: 3+ actores en spots con `drink`, `coffee`, `read` y caminatas; oficina demo `descanso`; captura revisada |
| AC2-04 Jefe | PASS | Smoke: llamada telefónica y visita caminando con habla; `delegate` despacha/visita y convoca; captura de visita revisada |
| AC2-05 Skill | PASS | Smoke: agente camina a biblioteca, handoff y lectura; captura de handoff/lectura revisada |
| AC2-06 Pasantes | PASS | Smoke: tipos `delegate, plan, read, shell, write` (y `research`), entrega en mano y retorno; cap 8 y 1 por agente |
| AC2-07 Sin regresión | PASS | 51/51 unit tests, browser smoke 25/25, tokens 4898 = baseline, gates del pack verdes |
| AC2-08 Documentación | PASS | PRD, plan, tasks, report, audit v2 + READMEs actualizados |

## Revisión técnica

- **Datos/backend**: cambios mínimos y aislados (`appearance.intern`, `internAppearance` en la acción, demo ampliada). No se alteró el contrato de API local, CSP, bind, auth ni sanitización.
- **Rendimiento**: director en frontend con 30 fps objetivo, hasta 16 actores + 8 pasantes; canvas 1120×600; sin dependencias nuevas.
- **Estabilidad**: ranking estable de pods/escritorios; actores eliminados limpian spot/slot y pasantes asociados; jefes con objetivo móvil re-rutean con tope de persecuciones; biblioteca con slots y fallback a escritorio.
- **Privacidad**: sin cambios en el modelo de datos expuesto; `internAppearance` es solo paleta/sprite, sin información sensible.
- **Tokens**: `measure-tokens` sin cambios (4898). `office/` sigue fuera de agents, skills, commands, plugins y `opencode.json`.

## Hallazgos

Sin hallazgos bloqueantes. Nota de UX: en picos de 4 jefes + 12 agentes + 8 pasantes puede haber solapes transitorios de etiquetas; mitigado con capas verticales para pasantes, offsets en sofá/lounge y etiquetas clampeadas. No afecta legibilidad general ni datos.

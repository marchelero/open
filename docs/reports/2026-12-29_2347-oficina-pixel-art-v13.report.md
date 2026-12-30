# Reporte — Oficina pixel art v13 (flujo estable, selector PERSONAJES, piel clara y colaboración)

> PRD: [`docs/prds/2026-12-29_2324-oficina-pixel-art-v13.prd.md`](../prds/2026-12-29_2324-oficina-pixel-art-v13.prd.md)
> Plan: [`docs/plans/2026-12-29_2324-oficina-pixel-art-v13.plan.md`](../plans/2026-12-29_2324-oficina-pixel-art-v13.plan.md)

## Entregado

- **Flujo estable y ordenado de personajes**:
  - `lib/model.js`: orden por identidad estable (`rootCreated`, `rootID`, raíz antes que subagentes, `createdAt`, `id`); jefes ordenados por nombre/modelo. Cambios de estado/`updatedAt`/tokens/título/feed no reordenan ni reasignan plazas; el orden de llegada de eventos tampoco (`sessionById` + `rootOf`).
  - Metadatos de equipo compatibles con OpenCode real y demo: `rootID`, `teamKey`, `parentFirstName`, `teamSize`, `teamModels`, `teamRunning`, `teamTask`; los subagentes con `parentID` se agrupan con su padre/equipo y el panel los muestra anidados (`↳`, `subagente de`).
  - `office.js`: plazas estables por `_bossRank`/`_agentRank` + `actor.order`; apariencia/nombre derivados de semillas estables; aparición escalonada (`enterAt`, 55 ms entre actores, 320 ms de transición, alpha + deslizamiento; instantánea con `prefers-reduced-motion`); z-order por `y` → `actor.order` → clave; etiquetas en cola diferida (`_flushLabels`) con prioridad **jefe 5 > seleccionado/equipo 4 > activo 3 > resto 1**, rechazo de solapes entre etiquetas/carteles/sprites ajenos y `lastLabelDebug` para QA.
  - Documentado de extremo a extremo en `.opencode/office/README.md` (origen, agrupación, plaza, apariencia, z-order/etiquetas, qué se recalcula vs conserva).
- **Selector `PERSONAJES` en menús**:
  - 4.º `details.menu` `#menuCast` en `.controls` con `#castSearch`, `#castList` (`role="listbox"`), `#castEmpty`, badge de conteo; listado agrupado por Jefe, jefes/modelo/equipo, agentes y subagentes (`↳ padre`, `.cast-subagent`) y equipo de apoyo (bibliotecaria/operador).
  - Filtro por nombre/cargo/modelo/agente/equipo, estado vacío claro, navegación heredada del chrome v9 (flechas/Inicio/Fin/Enter/Esc devuelve foco), exclusividad de menús, objetivos ≥32 px, `aria-expanded`/`aria-controls`/`aria-current`/`aria-selected`; seleccionar agente enfoca/selecciona el canvas y abre su close-up; jefes/Jefe/personal abren su close-up; la selección se conserva al cerrar; actualización viva al cambiar oficina/reiniciar con foco preservado (`data-cast-id`); CSS pixel sin estilos inline.
- **Piel clara y apariencias sin negro total**:
  - `SKIN_TAN = ['#d79a6c', '#c98f63']`; eliminados `#96603d`, `#70472c`, `#4f3222`; luminancia percibida de toda la paleta de piel ≥0,61 (umbral ≥0,45); reparto medido en 400 semillas: **93,0 % clara / 7,0 % canela** (objetivo ≥92 % clara, canela 1–8 %).
  - Sin `#000000` en pelo/camisas/pantalones/zapatos; toda apariencia de 400 semillas tiene camisa con luma ≥0,22 y al menos una pieza ≥0,30; catálogo v12 intacto (17 peinados, 10 sombreros, 6 gafas, 7 vellos, 26 camisas, 18 pelos, 8 accesorios) y coherencia de género/roles conservada.
- **Colaboración entre sesiones/IA**:
  - `lib/demo.js`: `demo-build-1` delega `subagent` en los primeros ticks; ventana verificada ≤12 ticks con padre delegando + subagente trabajando en paralelo y ≥2 modelos distintos (DeepSeek/MiMo/GPT) activos a la vez; determinismo y reset conservados.
  - `office.js`: `_updateCollaboration` alterna parejas `delegate` (padre/subagente) y `sync` (modelos/proveedores distintos) desde ~1 s y luego cada ~5,4 s (solo si hay actividad); ambas van a la mesa de reunión (`meet1`/`meet2`), con vínculo punteado animado (estático con reduced-motion), burbuja conjunta `EN EQUIPO` con posiciones alternativas para evitar carteles/sprites, globo/`line` en `actorPartner` con `reason: 'team'` y tarea compartida, `actorRuntime.team`, close-up `EN EQUIPO CON <nombre>` (escena de reunión + acompañante) y panel con `subagente de`/`equipo`/`tarea compartida`.
  - Compatible con `parentID` real; sin endpoints, eventos SSE ni dependencias nuevas; degrada si falta padre; no interrumpe oficinas sin actividad (`demo/descanso` conserva sus rutinas idle).
- **Pruebas y documentación**:
  - `test/v13.test.js`: 12 tests nuevos (total **95**).
  - `test/browser-smoke.js`: 15 checks v13 nuevos (13 UI + 2 Node; total **151**), sin quitar checks existentes; se endureció la espera del anuncio de reinicio (5000 ms) y se fuerza render en el check de temas para evitar flakes de temporización.
  - README oficina v13, `docs/PROJECT.md`, PRD marcado DONE, plan/reporte/auditoría y capturas QA.

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | **95/95** (83 base + 12 `v13.test.js`) |
| `node .opencode/office/test/browser-smoke.js` | **PASS 151 checks** (+15 v13) |
| `node .opencode/office/test/soak.js` | **PASS** (14.3 MB heap) |
| `node .opencode/bin/measure-tokens.js --max=5200` | **5164 ≤ 5200** (boot 1358) |
| `node .opencode/bin/eval-static.js` | **27/27** |
| `node .opencode/bin/smoke-test.js --quiet` | **PASS 21/21** |
| `node .opencode/bin/counts.js --check` | **exit 0** |
| `node .opencode/bin/verify-lockfile.js` | **CLEAN** — 106 skills (836 files), 68 agents |
| `node .opencode/bin/validate-frontmatter.js` | PASS (0 warn/fail) |
| `node .opencode/bin/lint-docs.js` | PASS (0 issues) |
| `node .opencode/bin/scan-secrets.js` | clean |
| `node .opencode/bin/wiring-test.js` / `plugins-test.js` | 8/8 / 41/41 |

### Smoke v13 (evidencia)
- Selector: 4 menús, 13 personajes (`supreme,boss,agent,staff`), 5 grupos; filtro/estado vacío; selección→close-up→cierre conserva selección; ARIA/teclado/exclusividad (objetivo 38 px); jefe/bibliotecaria/Jefe seleccionables; cambio de oficina actualiza lista y limpia selección; llegada escalonada 17 actores y reduced-motion instantáneo.
- Flujo: escritorios/orden/lista estables tras varios ticks; 19 etiquetas y 17 sprites sin solapes (`rejected=10`).
- Colaboración: historial `delegate:Maya+Celia | sync:Mia+Ana`; vínculo congelado en reduced-motion; close-up `EN EQUIPO`; panel `subagente de`/equipo/tarea compartida.
- Piel/atuendos (Node): `removed=true luma=true light=93.0% tan=7.0%`; `noBlack=true looks=true catalog=true`.
- Capturas QA revisadas: `%TEMP%/office-crops/qa-v13-selector.png`, `qa-v13-collab.png` (+ crop), `qa-v13-team-closeup.png`; smoke `%TEMP%/office-smoke-v13/office-smoke-{day,night,director}.png`.

## Notas
- Sin dependencias nuevas, sin recursos externos, sin cambios funcionales en backend/SSE/API/`--demo` ni chrome v9; CSP/Trusted Types intactos.
- Sin commit ni push.

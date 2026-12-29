# Reporte — Oficina pixel art v9 (entorno pixel-arcade)

> PRD: [`docs/prds/2026-12-28_2357-oficina-entorno-pixel-v9.prd.md`](../prds/2026-12-28_2357-oficina-entorno-pixel-v9.prd.md)
> Plan: [`docs/plans/2026-12-28_2357-oficina-entorno-pixel-v9.plan.md`](../plans/2026-12-28_2357-oficina-entorno-pixel-v9.plan.md)

## Entregado

- **Entorno pixel-arcade completo (`public/index.html`, `public/styles.css`)**:
  - Tokens en `:root` (primitivos → semánticos → componente) con una sola paleta retro oscura; marcos de 2 px, radio 0, sombras duras sin blur, botones tipo tecla (2 px + sombra inferior + compresión al pulsar), tipografía monoespaciada del sistema en mayúsculas, estados hover/focus-visible/active/pressed/seleccionado y pills de acciones por tokens.
  - Revestido todo el chrome: topbar, pestañas de oficinas, barra de estado + menús, leyenda/ayuda, panel lateral EQUIPO/DETALLE/MÉTRICAS, feed, close-up (animación de apertura en pasos `steps(3)`), overlay vacío/desconexión, tooltip y botón `SALIR (P)` del modo foto. Sin recursos externos ni estilos inline nuevos.
- **Canvas protagonista y layout compacto**:
  - Workspace con sidebar de 280 px y marcos finos; a 1440×900 el canvas mide ~1116×628 px (**54 % del viewport**, relación 16:9).
  - Chrome vertical con feed colapsado ~141 px (**16 %** de la altura); con feed expandido ~20 % (límites del PRD ≤22 %/≤28 %). Barra de controles en una fila a ≥1280 px.
- **Menús desplegables compactos**:
  - `ESCENA` (OFICINA/modelo, TEMA, ETIQUETAS, SONIDO), `VISTA` (zoom `−/100%/+`, FOTO, PNG, PANTALLA COMPLETA) y `CONTROL` (PAUSA, REINICIAR). `MEM` permanece en la pestaña MÉTRICAS.
  - Estado visible sin abrir: chip de tema, LEDs `ETQ`/`SON`, chips `FOTO`/`PAUSA`, con `aria-label` descriptivo; `aria-haspopup`/`aria-expanded`/`aria-controls`; abre/cierra con clic/Enter/Espacio/flechas; un solo menú abierto; clic fuera cierra; Esc cierra y devuelve foco al disparador; popup ajustado al viewport; atajos existentes intactos.
- **Panel lateral con pestañas**:
  - `EQUIPO` / `DETALLE` / `MÉTRICAS` con roles ARIA, roving tabindex, flechas/Home/End, una sola sección visible, scroll interno por panel y persistencia (`opencode-office-side-tab`, default EQUIPO).
  - Auto-cambio a DETALLE al seleccionar agente/zona/ítem del feed o abrir jefe/supremo; `/` activa EQUIPO y enfoca el buscador; `MEM` activa MÉTRICAS. Se preservan todos los IDs/clases consumidos por tests (`#teamCount`, `#supremeCard`, `#agentSearch`, `#searchStatus`, `#bossList`, `#detailCard`, `#metricsCard`, `#btnDebug`).
- **Feed colapsable**:
  - Arranca colapsado (una línea ≤40 px) con «ÚLTIMAS ACCIONES», contador y led de actividad si hay acciones activas; botón `MOSTRAR`/`OCULTAR` con `aria-expanded`/`aria-controls`; expandido muestra filtro y lista; estado persistido en `opencode-office-feed-collapsed`; nuevas acciones no lo despliegan; clic en ítem sigue seleccionando/enfocando.
- **Responsive y accesibilidad**:
  - Smoke a 1280×720, 1120×800 y 620×800 sin scroll horizontal, menús dentro del viewport, canvas visible, pestañas operables y close-up que cabe en 720p.
  - `prefers-reduced-motion`, foco visible, `inert`/focus trap del close-up, región `aria-live`, foco del modo foto y `aria-label` de menús/pestañas conservados.
- **Fix en paralelo — descubrimiento del servicio OpenCode V2 en Windows/Linux (`lib/service.js`)**:
  - Causa del cartel «No se encontró el servicio local de OpenCode» en Windows: OpenCode V2 registra el servicio en `~/.local/state/opencode/service.json` con `{ url, password }` (p. ej. `http://127.0.0.1:28894`), mientras el archivo legacy de `~/.config/opencode/service.json` solo tenía `password` + `remote.route` y el bridge exigía `port`.
  - `candidateServiceFiles()` ahora busca primero el registro de estado (`$XDG_STATE_HOME/opencode/service.json`, `~/.local/state/opencode/service.json`, `%USERPROFILE%\.local\state\opencode\service.json`, `%LOCALAPPDATA%\opencode\state\service.json`) y luego los archivos legacy; `discoverService()` soporta `{ url, password }` aceptando **solo hosts loopback** (`127.0.0.1`, `localhost`, `[::1]`) y mantiene el formato legacy `{ port, host?, password }` como fallback.
  - Verificado contra el servidor V2 real en Windows: `/api/state` del bridge reporta `source: live`, `connected: true`, 2 oficinas y 3 agentes; también aplica a Debian/V2 (`~/.local/state/...`).

## Evidencia

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 62/62 (incluye tests nuevos de `service.json` V2 por `url`, rechazo de URL remota y candidatos de estado/XDG) |
| `node .opencode/office/test/browser-smoke.js` | PASS 105 checks, 0 errores |
| `node .opencode/office/test/soak.js` | PASS (~19.4 MB heap) |
| `node .opencode/bin/measure-tokens.js --max=5200` | 4898 = baseline |
| `node .opencode/bin/smoke-test.js` | PASS 21/21 |
| `node .opencode/bin/eval-static.js` | 27/27 |
| `node .opencode/bin/counts.js --check ...` | PASS |
| `node .opencode/bin/installer-test.js` | PASS |
| Prueba manual live Windows | `source=live, connected=true, offices=2, agents=3` |

## Notas
- Reiniciar la oficina en ejecución (`Ctrl+C` y volver a lanzar `node .opencode/office/office.js`) para ver el nuevo entorno.
- Sin dependencias externas ni cambios de boot/tokens; canvas, simulación y backend sin cambios funcionales salvo el descubrimiento de servicio V2.

# Reporte — Oficina pixel art para OpenCode

> PRD: [`docs/prds/2026-12-28_1123-oficina-pixel-art.prd.md`](../prds/2026-12-28_1123-oficina-pixel-art.prd.md)
> Plan: [`docs/plans/2026-12-28_1123-oficina-pixel-art.plan.md`](../plans/2026-12-28_1123-oficina-pixel-art.plan.md)
> Tasks: [`docs/tasks/2026-12-28_1123-oficina-pixel-art.tasks.md`](../tasks/2026-12-28_1123-oficina-pixel-art.tasks.md)

## Resultado

Implementada la app de escritorio pixel art **Oficina OpenCode** dentro de `.opencode/office/`, sin dependencias nuevas, sin tocar agents, commands, skills, plugins, bin ni `opencode.json`.

- **Backend**: Node >=20 solo con módulos nativos. Descubre `service.json`, se conecta por HTTP Basic al loopback, consume SSE `/api/event` y hace polling de sesiones, mensajes y último pedido `type=user`. Expone un modelo de dominio sanitizado por HTTP local y SSE propio.
- **Frontend**: HTML + CSS + Canvas 2D sin build ni recursos externos. Canvas lógico 960×600, fuente bitmap 5×7 propia, sprites, muebles, temas día/atardecer/noche, animaciones y hitboxes.
- **Jerarquía**: Jefe Supremo (quien escribe) → jefes por modelo → agentes/empleados → biblioteca de skills. Una oficina por directorio de proyecto con selector.
- **Acciones**: escribir con lápiz y hoja, leer con libro y gafas variables, terminal con operador robot, skill con bibliotecaria, delegar con jefe, investigar con explorador, planificar con asistente, pensar/responder/descansar.
- **Modos**: `--demo` offline determinista con 3 oficinas, 5 modelos y 12 agentes; conmutación DEMO/EN VIVO desde la UI; estado offline con botón a demo.
- **Distribución**: `.opencode/office/` viaja con el instalador; lanzadores `open-office.sh` y `open-office.cmd`; `--app` de Chrome/Chromium/Edge con perfil temporal privado por lanzamiento y fallback al navegador por defecto.

## Archivos nuevos

- `.opencode/office/office.js`, `open-office.sh`, `open-office.cmd`, `README.md`
- `.opencode/office/lib/`: `actions.js`, `appearance.js`, `sanitize.js`, `model.js`, `demo.js`, `service.js`, `server.js`
- `.opencode/office/public/`: `index.html`, `styles.css`, `favicon.svg`, `js/font.js`, `js/sprites.js`, `js/office.js`, `js/app.js`
- `.opencode/office/test/`: 7 archivos `*.test.js` + `browser-smoke.js`
- Docs: PRD, plan, tasks, reporte y auditoría de esta feature

## Archivos modificados

- `README.md`: sección breve de la oficina y entrada en el árbol.
- `.opencode/README.md`: sección breve y link a `office/README.md`.
- `.github/workflows/ci.yml`: paso `office unit tests` en Windows y Linux (7 archivos explícitos, compatible con Node 20 y PowerShell).

## Evidencia de verificación

| Check | Resultado |
|---|---|
| `node --test .opencode/office/test/*.test.js` | 51/51 pass |
| `node .opencode/office/test/browser-smoke.js` | PASS 17 checks, 0 errores de navegador; capturas día y noche |
| `node .opencode/bin/measure-tokens.js --max=5200` | TOTAL 4898 = baseline (boot 1358, catalog 3540, router 0) |
| `node .opencode/bin/counts.js --check ...` | OK sin cambios |
| `node .opencode/bin/validate-frontmatter.js --quiet` | 558 PASS, 0 FAIL |
| `node .opencode/bin/verify-lockfile.js` | CLEAN (103 skills, 68 agents) |
| `node .opencode/bin/smoke-test.js` | 21 PASS, 0 FAIL |
| `node .opencode/bin/eval-static.js` | 27/27 |
| `node .opencode/bin/wiring-test.js` | 8/8 |
| `node .opencode/bin/subagent-test.js` | 211/211 |
| `node .opencode/bin/plugins-test.js` | 41 PASS, 0 FAIL |
| `node .opencode/plugins/stack-env.js --selftest` | 22/22 |
| `node .opencode/bin/installer-test.js` | 64 PASS, 0 FAIL |
| `node .opencode/bin/lint-docs.js --dir .` | 0 findings (577 .md) |
| `node .opencode/bin/scan-secrets.js` | clean (1017 files) |
| Instalación real en directorio temporal | `.opencode/office/office.js` y frontend copiados; `--version` responde `opencode-office 0.6.0` |
| Prueba manual live contra servicio OpenCode local | conecta, muestra oficina `open`, jefe DeepSeek, agente `build`, acción `shell` con operador, pedido del Jefe Supremo y feed |
| Prueba manual demo (día, atardecer, noche) | 3 oficinas, jefes DeepSeek/GPT/MiMo/Claude, agentes, skills, interacciones de dos personajes, panel y feed |

## Revisiones aplicadas

- **Seguridad (subagente security-reviewer)**: sin hallazgos CRITICAL/HIGH; 5 LOW corregidos (perfil temporal privado, redacción de secretos en comandos, prompt sin adjuntos, Basic Auth solo loopback/HTTPS, topes/poda de buffers y cachés).
- **Código (subagente code-reviewer)**: sin hallazgos CRITICAL/HIGH; 4 MEDIUM y LOW aplicables corregidos (expiración de acciones colgadas, refresco de prompt por polling con TTL y reintento, fallback Windows sin `cmd start`, espera real del `spawn` del navegador con fallback, guarda de generación, listeners de aborto, sanitización de modelo/sessionID, dedupe de nombres de jefes, clic en feed de agente oculto). Tests nuevos cubren los casos 1, 2, 4, 5 y sanitización.

## Decisiones y supuestos

- **Node + ventana `--app` en lugar de Rust/Tauri/Electron**: el pack ya exige Node 20; así no se agrega toolchain, build nativo ni binarios por plataforma. En Debian/Windows con Chrome/Chromium/Edge se obtiene ventana dedicada; sin ellos se usa el navegador por defecto.
- **Una oficina por directorio**: permite ver varios proyectos a la vez; los subagentes se agrupan bajo el modelo/jefe de su sesión.
- **Read-only estricto**: la app observa; no envía prompts, no aprueba permisos ni escribe en OpenCode.
- **Privacidad**: solo salen del bridge etiquetas cortas y el pedido del usuario truncado; razonamiento, respuestas, adjuntos, resultados de tools y credenciales quedan fuera. Los comandos de shell recortan asignaciones `VAR=valor` iniciales y redactan `Bearer`/tokens, query strings sensibles y prefijos de claves conocidos (`sk-`, `ghp_`, `xoxb-`, `AKIA`).
- **Endurecimiento tras revisión de seguridad**: perfil de navegador temporal privado (0700), Basic Auth restringido a loopback o HTTPS, prompt del usuario tomado de `metadata.displayText`/`text` (sin partes adjuntas), tope de frame SSE (2 MB), poda de cachés (`messageCache`, `promptCache`, `pendingTools`) y `Host` sin `:80` aceptado solo en puerto 80.

## Limitaciones conocidas

- El modo en vivo depende de la API local experimental de OpenCode V2 (`/api/event`, `/api/session`, `/api/session/{id}/message`); si cambia el contrato, el modo demo sigue funcionando.
- El smoke de navegador es opcional y requiere Chrome/Chromium/Edge + Node 22 (WebSocket global); los tests unitarios corren en Node 20.
- Se muestran hasta 8 oficinas, 4 jefes por oficina y 12 empleados visibles; hay contadores para el resto.
- Los adjuntos grandes del mensaje de usuario se descartan, pero el endpoint igual los transfiere localmente (límite 24 MB); si superan el límite, el pizarrón muestra el texto por defecto sin afectar el resto.

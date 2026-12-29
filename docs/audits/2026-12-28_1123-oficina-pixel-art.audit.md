# Auditoría — Oficina pixel art para OpenCode

> Reporte: [`docs/reports/2026-12-28_1123-oficina-pixel-art.report.md`](../reports/2026-12-28_1123-oficina-pixel-art.report.md)
> Fecha: 2026-12-28

## Veredicto

**PASS** — feature aislada, read-only, sin aumento de tokens ni cambios funcionales en el pack. Sin hallazgos bloqueantes de seguridad o correctitud tras la revisión.

## Matriz de criterios

| Criterio | Estado | Evidencia |
|---|---|---|
| AC-01 Cero tokens / cero regresión | PASS | `measure-tokens`: 4898 vs 4898 baseline; counts/frontmatter/lockfile/smoke/eval/wiring/subagent/plugins/installer verdes; solo `.opencode/office/`, docs, README y CI step |
| AC-02 Multiplataforma sin dependencias | PASS | Solo built-ins de Node; flags `--demo`, `--no-open`, `--port`, `--theme`, `--keep-alive`; lanzadores `.sh`/`.cmd`; smoke headless |
| AC-03 Datos reales en vivo | PASS | Cliente OpenCode con `service.json`, SSE, polling, reconexión, último mensaje `type=user`; prueba manual contra servicio local y mock en tests |
| AC-04 Jerarquía visible | PASS | Jefe Supremo, jefes por modelo, agentes, biblioteca, selector de oficinas; capturas día/atardecer/noche |
| AC-05 Acciones y relaciones | PASS | Mapeo de tools + props + partners; apariencia determinista con gafas variables; tests de acciones/apariencia/modelo/demo |
| AC-06 Resumen interactivo | PASS | Panel de equipo, detalle, feed, tabs, temas, etiquetas, pausa, pantalla completa, clic en canvas; browser-smoke 17 checks |
| AC-07 Demo offline | PASS | `--demo` + conmutación desde UI; 3 oficinas, 5 modelos, 12 agentes; test determinista y smoke con HOME aislado |
| AC-08 Seguridad y privacidad | PASS | Bind 127.0.0.1, Host/Origin, CSP, path traversal, body limit, sanitización/escape, descarte de adjuntos/razonamiento; tests de servidor/servicio |
| AC-09 Verificación | PASS | 51/51 tests, browser-smoke PASS, installer 64/64, instalación real con office copiada |
| AC-10 Documentación | PASS | README de app, secciones en READMEs, PRD/plan/tasks/report/audit |

## Revisión de seguridad

- **Credenciales**: el password de `service.json` solo vive en `service.js` para construir el header Basic; no se emite en eventos, estado, logs ni HTML. Test explícito sobre `status` y payload de usuario.
- **Exposición**: servidor atado a `127.0.0.1`; valida `Host` (`127.0.0.1`, `localhost`, `[::1]` con puerto) y `Origin` en `POST /api/mode`; sin CORS.
- **XSS / inyección**: el frontend escapa todo dato dinámico con `esc()` antes de `innerHTML`; el canvas usa fuente bitmap que normaliza caracteres; `cleanText` elimina controles, bidi, zero-width y tags Unicode y trunca.
- **Path traversal**: `/api/*` no sirve archivos; estáticos resuelven con `realpath` y verificación de prefijo dentro de `public/`; se rechazan `%2f`, `%5c` y nulos. Tests con cinco variantes.
- **DoSs local**: body de `/api/mode` limitado a 512 bytes (413); respuestas del servicio limitadas (8 MB general, 24 MB para el último mensaje de usuario con adjuntos); cola de mensajes acotada por poll; sin dependencias externas.
- **Privacidad**: no se envían razonamiento, respuestas completas, contenido de archivos, adjuntos ni output de tools; solo acción, objetivo recortado, agente/modelo y pedido truncado. El feed y el detalle usan datos sanitizados.
- **Navegador**: se lanza Chrome/Edge con `--app`, perfil temporal y sin privilegios adicionales; el fallback abre la URL local.

## Revisión de código

- **Reconexión**: SSE y polling comparten `_scheduleReconnect`; al caer el servicio se marca offline y se reintenta con backoff; al volver se refrescan sesiones y prompts. Una guarda de generación evita que polls o conexiones en vuelo emitan tras `stop()` o un reinicio.
- **Ciclo de vida**: `--no-open` no abre ventana; `openInWindow()` confirma el `spawn` real, valida permisos de ejecución en POSIX y cae a `rundll32`/`xdg-open`/`open` si la ventana `--app` falla; con ventana, si no quedan clientes SSE durante 20 s se cierra el servidor; `SIGINT`/`SIGTERM` limpian timers e hijos.
- **Estado**: `OfficeModel` es determinista y testeable con reloj inyectado; los tests cubren flujos de tool, skills, delegación, archival, usage, mensajes históricos, expiración de acciones colgadas y sanitización de ids/modelos.
- **Prompts**: el polling refresca el pedido del Jefe Supremo según TTL; SSE fuerza refresco inmediato en `session.execution.started`/`session.inbox.delivered`; los fallos no bloquean reintentos.
- **Duplicados**: skill tool + `session.skill.activated` se deduplican; jefes con el mismo modelo/familia se desambiguan con bucle sobre nombres usados; sesiones antiguas no pisan acciones activas.

## Hallazgos de revisión

La revisión de seguridad no encontró hallazgos críticos, altos ni bloqueantes. Se resolvieron sus cinco hallazgos LOW:

1. Perfil de Chrome/Edge temporal por lanzamiento con `mkdtempSync` y modo `0700` en vez de ruta fija en `/tmp`.
2. `shortCommand` ahora quita asignaciones `VAR=valor` iniciales y redacta `Bearer`/`Basic`/`Token`, tokens de query y prefijos de claves conocidos (`sk-`, `ghp_`, `xoxb-`, `AKIA`).
3. `extractUserText` prioriza `metadata.displayText` y `text`, y excluye partes de contenido marcadas como adjunto/archivo.
4. Basic Auth solo se envía a loopback por HTTP o a cualquier host por HTTPS; el host de `service.json` fuera de loopback se ignora.
5. `SseParser` descarta buffers anómalos mayores a 2 MB; se podan `messageCache`, `promptCache` y `pendingTools`; `allowedHost` acepta `Host` sin `:80` cuando corresponde al puerto 80.

La revisión de código independiente tampoco encontró hallazgos CRITICAL/HIGH. Se resolvieron sus cuatro MEDIUM y los LOW aplicables:

- **MEDIUM 1 — acción colgada**: al expirar una sesión sin actividad, `expire()` ahora llama a `_setIdle()`, cierra acciones abiertas y limpia `currentKey`; test de regresión añadido.
- **MEDIUM 2 — prompt desactualizado**: el polling refresca el prompt con TTL de 60 s (configurable), los fallos se reintentan con cooldown de 5 s y no pisan el último timestamp válido; test con prompt cambiante sin SSE.
- **MEDIUM 3 — Windows y `&`**: el fallback ya no usa `cmd /c start`; usa `rundll32.exe url.dll,FileProtocolHandler <url>` con argv directo, sin shell; test del comando.
- **MEDIUM 4 — lanzamiento de navegador**: `which()` exige permiso de ejecución en POSIX; `openInWindow()` espera el evento `spawn` real y cae al fallback si falla; el servidor no se cierra si nunca hubo cliente.
- **LOW**: guarda de generación en `OpenCodeClient` para polls/connect en vuelo tras `stop()`; listeners `aborted`/`error` en respuestas HTTP y en `readBody`; `normalizeModel` y `sessionID` sanitizados/validados; limpieza de `pendingTools` por sesión; deduplicación de nombres de jefes en bucle; clic en feed de agente oculto ya no deselecciona; test de lanzador escribe en `os.tmpdir()` en vez del repo.

## Recomendaciones no bloqueantes

- Mantener el contrato de la API local de OpenCode bajo observación en próximas versiones mayores; el modo demo permite seguir usándolo si cambia.
- Si se quiere una ventana 100% nativa sin navegador en Debian mínimos, evaluar un wrapper Tauri opcional en un PRD aparte; hoy implicaría toolchain Rust/WebKit y no es necesario para el objetivo cero-dependencias.

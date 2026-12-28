# Oficina pixel art para OpenCode — visualizador de escritorio

> PRD generado el 2026-12-28_1123 a partir del pedido del usuario y las imágenes de referencia adjuntas.
> Supuestos documentados abajo; no bloquean la implementación porque la app es read-only y se puede retirar sin tocar el pack.

## Status
IMPLEMENTED — supuestos explícitos. Verificado con tests, smoke de navegador y gates del pack (ver reporte y auditoría).

## Intention Map

```
MAPA DE INTENCIÓN
─────────────────────────────────────────────────────────────
Objetivo central : App de escritorio pixel-art, dentro de `.opencode/office/`,
                   que muestra en vivo la actividad de OpenCode como una
                   oficina: humano = Jefe Supremo, cada modelo = jefe,
                   agentes = empleados, skills = biblioteca y cada tool =
                   una acción animada (a veces con dos personajes).
Éxito medible    : (1) `node .opencode/office/office.js` abre una ventana
                   local en Debian/Windows con datos reales del servicio
                   OpenCode o con modo demo; (2) cero tokens nuevos y cero
                   cambios de comportamiento del pack; (3) tests + gates
                   existentes en verde; (4) captura visual verificada.
Fuera de alcance  : Electron, Rust/Tauri, dependencias npm, build nativo,
                   tocar agents/skills/commands/plugins/bin/opencode.json,
                   enviar prompts o controlar sesiones, telemetría, red
                   externa, persistencia de datos.
Ambigüedades     : (Q1) ¿Rust o Node? → Node zero-dep + ventana `--app` de
                   Chrome/Edge; el pack ya exige Node 20 y así no se agrega
                   toolchain ni binarios por plataforma.
                   (Q2) ¿Qué es una oficina? → un directorio de proyecto.
                   (Q3) ¿Datos reales? → servicio local de OpenCode
                   (`service.json` + API/SSE), con modo demo offline.
Riesgo estimado  : MEDIO (feature nueva aislada; no toca hot-path del pack).
Restricciones    : offline-first, solo loopback, read-only, Node >=20,
                   Debian + Windows, UI en español, código y docs sin
                   secretos ni unicode invisible.
Stakeholders     : usuario que escribe en OpenCode y observa la oficina.
─────────────────────────────────────────────────────────────
```

## Contexto

El pack `open` es configuración + prompts + CLIs Node sin dependencias. OpenCode V2 expone un servicio local con API HTTP y SSE (`/api/event`, `/api/session`, `/api/session/active`, `/api/session/{id}/message`), autenticado con el password de `service.json`. El pack ya se copia completo con `init-opencode.js`, así que una carpeta nueva bajo `.opencode/office/` viaja al proyecto instalado sin tocar agentes, skills, commands, plugins ni `opencode.json`.

## Objetivo

Construir un visualizador de escritorio liviano, zero-dependency y read-only que traduzca la actividad real de OpenCode a una oficina pixel art interactiva, sin agregar tokens de arranque ni alterar el comportamiento del pack.

## Supuestos

- La app es un observador read-only: nunca escribe en OpenCode ni envía prompts.
- "Oficina" = directorio de proyecto (`session.location.directory`).
- El Jefe Supremo es quien escribe (último pedido del usuario); cada modelo distinto es un jefe; cada agente es un empleado; las skills usadas se muestran en la biblioteca.
- El frontend corre en una ventana de Chrome/Chromium/Edge en modo `--app`; si no hay navegador compatible, abre el navegador por defecto.
- Sin servicio OpenCode disponible, la app muestra estado offline y ofrece modo demo determinista.
- Se muestran hasta 12 empleados por oficina; el resto se resume como contador.

## Decisión de arquitectura

- **Backend**: Node >=20, solo módulos nativos. Descubre `service.json` (`XDG_CONFIG_HOME`, `~/.config/opencode`, `%APPDATA%`, `%LOCALAPPDATA%`), se conecta por HTTP Basic al loopback, consume SSE y hace polling de respaldo. Sirve estáticos y un SSE propio al frontend. Expone solo un modelo de dominio sanitizado.
- **Frontend**: HTML + CSS + Canvas 2D sin build, sin fuentes ni imágenes externas. Canvas lógico 960×600 escalado con `image-rendering: pixelated`; sprites, muebles y tipografía bitmap dibujados por código.
- **Lanzador**: `office.js` levanta el servidor en `127.0.0.1` con puerto efímero, abre la ventana y se apaga solo cuando la ventana se cierra. Flags `--demo`, `--no-open`, `--port`, `--theme`.
- **Distribución**: `.opencode/office/` dentro del pack, copiada por el instalador. Sin cambios en `opencode.json`, plugins, agents, commands, skills ni bin.

## Success Criteria

- [ ] **AC-01 Cero tokens / cero regresión funcional**: no se modifican agents, commands, skills, plugins, bin ni `opencode.json`; `measure-tokens.js` mantiene TOTAL 4898; `counts --check` sigue verde; los 9 gates siguen verdes.
- [ ] **AC-02 Multiplataforma sin dependencias**: `node .opencode/office/office.js` funciona en Debian y Windows con Node >=20 usando solo built-ins; flags `--no-open`, `--port`, `--demo`; lanzadores `.sh` y `.cmd`.
- [ ] **AC-03 Datos reales en vivo**: el bridge lee `service.json`, consume SSE `/api/event` y consulta sesiones/mensajes; tolera servicio caído y reconecta; nunca envía password ni tokens al navegador.
- [ ] **AC-04 Jerarquía visible**: Jefe Supremo arriba con el último pedido; un jefe por modelo (DeepSeek, MiMo, GPT…); empleados por agente; biblioteca de skills; una oficina por directorio con selector.
- [ ] **AC-05 Acciones y relaciones**: `write`/`edit` → empleado con lápiz/bolígrafo y hoja; `read`/`grep`/`glob` → lectura con o sin gafas; `shell` → terminal con operador; `skill` → bibliotecario entrega libro; `subagent` → jefe y empleado interactúan; apariencia variada por PRNG determinista.
- [ ] **AC-06 Resumen interactivo**: panel de equipo por jefes/agentes, feed de acciones, clic en personaje para detalle, cambio de oficina, tema día/atardecer/noche y pausa.
- [ ] **AC-07 Demo offline**: `--demo` (o botón en UI) muestra oficinas, jefes, agentes, skills y acciones simuladas sin servicio OpenCode, claramente rotulado DEMO.
- [ ] **AC-08 Seguridad y privacidad**: bind solo a `127.0.0.1`; CSP estricta; sin path traversal; contenido de prompts/comandos truncado y sanitizado; sin secretos en logs, código o UI; tests de seguridad.
- [ ] **AC-09 Verificación**: tests unitarios/integración con `node --test`; smoke de navegador headless con captura; `installer-test` confirma que `.opencode/office/` se copia; gates existentes verdes.
- [ ] **AC-10 Documentación**: README de la app, sección breve en README del pack, PRD/plan/tasks/report/audit.

## Out of Scope

- Reemplazar OpenCode Desktop/TUI o embeber el servidor OpenCode.
- Escribir/controlar sesiones, aprobar permisos o lanzar prompts desde la oficina.
- Historial persistente, base de datos propia, multiusuario o acceso remoto.
- Assets binarios, fuentes externas, CDN, telemetría o auto-update.

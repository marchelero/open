# Guía de opencode

> Punto de entrada al pack portable de opencode. Cópialo a cualquier proyecto, reinicia opencode y empieza a trabajar.

## ¿Qué incluye?

<!-- COUNTS-START -->
## Counts

> Auto-managed by `.opencode/bin/counts.js`. Do not edit by hand.
> Regenerate: `node .opencode/bin/counts.js --update <files...>`

- **68** agents (.opencode/agents)
- **73** commands (.opencode/commands)
- **102** skills (.opencode/skills)
- **27** native CLIs (.opencode/bin)
- **1** npm plugins + **4** local plugin(s)
- **0** active MCPs + **13** optional MCP(s)
<!-- COUNTS-END -->

Detalles:

- Sub-agentes: revisores, planners, resolvers, especialistas por stack
- Skills portables: patrones de API, TDD, seguridad, error handling, testing, refactoring, debugging, etc.
- Slash commands: atajos recurrentes
- MCPs: **ninguno activo por defecto** (0 en boot). Hay **13 opt-in** en `.opencode/mcp.optional.json` (context7 incluido): `/mcp-on <name>`; no cargan en boot.
- Plugins npm: `@tarquinen/opencode-dcp` (+ `@opencode-ai/plugin` peer)
- Plugins locales (4, API V2): `stack-env.js` (`ctx.shell.hook("create.before")`: exporta el stack detectado a cada shell), `cost-ledger.js` (`ctx.session.hook("context"|"compaction")`: ledger + snapshot), `memory.js` (`ctx.session.hook("prompt")`: digest opt-in, apagado por defecto) y `deps-guard.js` (guard de arranque). La seguridad ya no vive en plugins: son `policies` + `permissions` nativos de `opencode.json`.
- Variables de stack en bash: `stack-env.js` inyecta `OPENCODE_STACK_{TYPE,LANGUAGE,FRAMEWORK,RUNTIME,PACKAGE_MANAGER,MONOREPO,TEST_RUNNER,LINTER,FORMATTER}` (solo hechos detectados; nunca `"?"`). Detección compartida con `refresh-project.js` vía `.opencode/bin/lib/stack-detect.js`. Desactivar con `OPENCODE_STACK_ENV=0` (`false`/`off`)
- **3 ejemplos downstream** en `.opencode/examples/` (node-api, python-data, react-app) — borrar tras grokking el pack
- CLIs nativos: cero dependencias, solo Node stdlib (ver `node .opencode/bin/counts.js --json`)

## Instalación

```bash
# copia las partes portables a tu proyecto
cp -r .opencode opencode.json .agents /ruta/a/tu/proyecto/

# crea el directorio de project docs
mkdir -p /ruta/a/tu/proyecto/docs

# abre opencode en ese proyecto
cd /ruta/a/tu/proyecto && opencode .
```

> Windows PowerShell: `Copy-Item -Path ".opencode","opencode.json",".agents" -Destination "C:\ruta\a\tu\proyecto" -Recurse -Force`

> Si tu proyecto ya tiene un `README.md`, no se toca. El primer `/refresh-project` auto-genera `docs/PROJECT.md` desde tu stack.

## 9 comportamientos obligatorios (siempre activos)

1. **Caveman mode** — respuestas tersas, ~75% menos tokens. Solo se sale en advertencias de seguridad, acciones irreversibles, secuencias multi-paso o cuando dices "habla normal".
2. **PRD-first** — "construir X" / "crear Y" / "agregar Z" → `@prd-agent` o `/prd` PRIMERO. Nunca se propone una solución sin antes clarificar la intención y escribir el PRD. Solo se omite en preguntas y respuestas, arreglos de una línea, reportes de bug con reproducción o cuando dices "skip PRD" de forma explícita.
3. **Git: nunca commit/push sin permiso explícito** — el agent espera tu "commitea" / "push" en el turno actual. "dale" del turno anterior NO cuenta.
4. **Session memory (auto-snapshot)** — "listo" / "bye" / "hasta mañana" → snapshot automático en `docs/sessions/`. No hace falta `/session-end` manual.
5. **Acciones destructivas requieren consentimiento explícito** — `git commit` / `push` / `rm -rf` / `DROP TABLE` necesitan verbo explícito en ESE turno.
6. **Report + Audit (trazabilidad)** — flujos con agentes dejan artefactos en `docs/reports/` + `docs/audits/`. No se ejecutan agentes en el vacío.
7. **Flow suggestions (primary proactivo)** — si tu request matchea `/flow-feature` / `/flow-bugfix` / `/flow-refactor` / `/flow-security`, el primary lo ofrece antes de implementar.
8. **Routing** — el primary dispatcha sub-agentes solo para implementar/corregir/revisar/planear (o >1 archivo); Q&A pura responde directo. `/route` puntúa el catálogo con `route-match.js`.
9. **Always-On Project Context** — el primary garantiza que `docs/PROJECT.md` esté vigente antes de cualquier task no-trivial. Auto-busca si falta, auto-refresca si stale (>7d).

## 9 comandos principales

| Comando | Función |
|---------|---------|
| `/prd` | Clarifica intención y escribe el PRD |
| `/plan` | Plan de implementación a partir de un PRD |
| `/orchestrate` | Flujo multi-agente (Phase 0 = prd-agent automático) |
| `/verify` | Valida cambios (revisión de código + seguridad + revisor del lenguaje) |
| `/code-review` | Revisión de código puntual |
| `/security` | Auditoría de seguridad puntual |
| `/project-status` | Check freshness de `docs/PROJECT.md` sin escribir |
| `/session-start` / `/session-end` | Memoria entre sessions (automática al cerrar) |
| `/context-budget` | Audita el presupuesto de contexto (skills, agentes, sessions) |

Lista completa: `node .opencode/bin/context.js` o explora `.opencode/commands/`.

## CLIs nativos (cero dependencias, solo Node stdlib)

```bash
node .opencode/bin/smoke-test.js              # 20 comprobaciones estructurales
node .opencode/bin/validate-frontmatter.js    # valida frontmatter de agentes/skills/comandos (incluye body-refs check)
node .opencode/bin/context.js                 # informe de presupuesto de contexto
node .opencode/bin/counts.js                  # --json / --update <files> / --check  (single source of truth)
node .opencode/bin/instinct.js                # add/status/projects/promote/evolve/export/import
node .opencode/bin/refresh-project.js         # regenera docs/PROJECT.md (--status, --auto, --dry-run, --check)
node .opencode/bin/build-agents-index.js      # regenera .opencode/AGENTS_INDEX.md
node .opencode/bin/build-skills-index.js      # regenera .opencode/skills/INDEX.md
node .opencode/bin/measure-tokens.js --digest # regenera .opencode/catalog-digest.json (índice condensado del router)
node .opencode/bin/measure-tokens.js --digest --check   # gate de frescura del digest (CI, Win+Linux)
node .opencode/bin/measure-tokens.js --catalog-report   # descripciones por longitud (reporte de coste)
node .opencode/bin/state.js                   # recovery state por command
node .opencode/bin/setup-mcp.js               # wizard interactivo para activar MCPs opcionales
node .opencode/bin/scaffold-new-project.js    # scaffold <name>  (crea docs/{prds,plans,...} + PROJECT.md)
node .opencode/bin/scaffold-new-skill.js      # scaffold <name>  (crea .opencode/skills/<name>/SKILL.md)
node .opencode/bin/scaffold-new-agent.js      # scaffold <name>  (crea .opencode/agents/<name>.md)
node .opencode/bin/install-plugins.js         # postinstall npm (idempotente)
```

## 4 capas de memoria

| Capa | Qué contiene | Cuándo se carga | Tamaño |
|------|--------------|-----------------|--------|
| 1 | `AGENTS.md` + `docs/PROJECT.md` | siempre | ~2K tokens |
| 2 | `docs/sessions/LATEST.md` | al iniciar sesión | ~1-3K tokens |
| 3 | Skills bajo demanda, archivos, sub-agentes | cuando se piden | variable |
| 4 | Historial git, PRDs, planes, instintos | nunca | disco |

## Índice condensado del catálogo (digest)

El router (`bin/lib/route-engine.js`) solo necesita `name` + `description` +
`triggers` para rankear. En vez de releer y parsear los 147 `SKILL.md`/agentes
en cada dispatch, lee **un único fichero derivado**:
`.opencode/catalog-digest.json` (147 entradas: `name`, `type`, `summary`,
`triggers`, `bytes`, `hash`). Si el digest falta o está stale, el router degrada
automáticamente a `listCatalog()` (147 lecturas) para no romperse.

```bash
# Regenerar el digest (hazlo junto con los índices: build-skills-index / build-agents-index)
node .opencode/bin/measure-tokens.js --digest

# Gate de frescura (falla si el digest no coincide byte a byte con el catálogo; CI)
node .opencode/bin/measure-tokens.js --digest --check

# Reporte de coste: descripciones ordenadas por longitud (nombre + bytes)
node .opencode/bin/measure-tokens.js --catalog-report
```

Es **derivado y determinista** (LF-normalizado, sin timestamps, orden fijo), por
lo que `--check` es válido en Windows y Linux. No se edita a mano.

## Primeros 5 minutos (post-instalación)

```bash
# 1. Verifica que todo funciona
node .opencode/bin/smoke-test.js              # esperado: PASSED 20+, FAILED 0
node .opencode/bin/validate-frontmatter.js    # 0 FAILED esperado

# 2. Genera el contexto del proyecto (si el proyecto es nuevo)
#    Auto-detecta stack, frameworks, tooling, CI, container, env vars.
#    Secciones Non-Negotiables / Architecture Notes / Open Questions son tuyas para editar a mano.
node .opencode/bin/refresh-project.js
# o check freshness sin escribir:
node .opencode/bin/refresh-project.js --status

# 3. Arranca una tarea real
/prd "descripción de tu primera feature"
```

## Documentación adicional

- **[ROUTE.md](./ROUTE.md)** — elige el sub-agente correcto según la intención (legacy; `/route` es la vía automática)
- **[COMMANDS.md](./COMMANDS.md)** — los 73 slash commands agrupados por intención
- **[EXAMPLES.md](./EXAMPLES.md)** — 6 flujos completos de proyectos reales
- **[ARCH.md](./ARCH.md)** — 4 capas, flujo PRD, ciclo de instintos, estructura de archivos
- **[SURFACES.md](./SURFACES.md)** — cuándo usar regla vs skill vs MCP vs agente vs CLI
- **[POLICIES.md](./POLICIES.md)** — policies vs permissions: qué bloquea, qué pregunta y por qué
- **[SANDBOX.md](./SANDBOX.md)** — cerca lógica, sus límites y recetas de contenedor

## Solución de problemas

### La UI no responde / el chat se queda mudo (sin error en pantalla)

Causa más común: falta `.opencode/node_modules`. Es **gitignored**, así que **no viaja** con un `git clone` ni con una copia. Los tools nativos (`.opencode/tools/*.ts`) hacen `import ... from "@opencode-ai/plugin"`; sin dependencias, algunos builds —p.ej. el **desktop**, que embebe opencode 1.19.0— fallan en `prompt_async` con `ERR_MODULE_NOT_FOUND` **y no muestran nada** en la UI.

Repara:

```bash
cd .opencode && npm install
```

Verificación rápida:

```bash
node .opencode/bin/install-plugins.js --check   # exit 1 si faltan dependencias
```

Red de seguridad: el plugin `.opencode/plugins/deps-guard.js` detecta dependencias faltantes al arrancar, lo registra con `[deps-guard] ...` y lanza la instalación **en segundo plano** (no bloquea el arranque). El instalador `init-opencode.js` además verifica las dependencias una a una y falla de forma ruidosa si quedan ausentes.

### ¿Dónde está el log?

```bash
~/.local/share/opencode/log/opencode.log
```

Ahí aparecen `msg="loading plugin"` (correcto) y `failed to load plugin` (rotura). Si el desktop no muestra error, el log sí lo tiene.

## Reinicio tras cambios

opencode lee la configuración una sola vez al arrancar. Tras cualquier cambio:

```
Ctrl+C          # salir
opencode .      # volver a entrar
```

## Referencia

- Esquema del config: <https://opencode.ai/config.json>
- Agentes: <https://opencode.ai/docs/agents/>
- Skills: <https://opencode.ai/docs/skills/>
- Comandos: <https://opencode.ai/docs/commands/>
- Plugins: <https://opencode.ai/docs/plugins/>

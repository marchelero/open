# Auditoría externa del pack `open` — 2026-12-06

> Auditoría independiente (4 sub-auditorías + verificación empírica en runtime + contraste con docs V2 de opencode.ai).
> Runtime auditado: **opencode v2.3.0** (desktop). Branch `v2` @ `5446912`, árbol limpio.
> Alcance: `.opencode/**`, `.agents/skills/**`, `opencode.json`, `init-opencode.js`, `evals/**`, `docs/**`, `.github/**`, `.githooks/**`, config global `~/.config/opencode/**`.
> No se modificó ningún archivo del pack. No hay commits.

---

## 1. Veredicto

**El trabajo es bueno en lo que más cuesta: la arquitectura conceptual.** El ciclo SDD (`/prd → /spec-lint → /plan → /tasks → /verify → /audit-report → /trace → /definition-of-done`), la separación regla/skill/agente/CLI, las 4 capas de memoria, el router BM25 con eval, el lockfile sha256 y los 8 gates son un diseño maduro, muy por encima de ECC y spec-kit. La migración a V2 (frontmatter, `permissions` array, `tool_output`, `compaction`) ya estaba hecha y bien hecha.

**Pero hay un problema estructural grave: el pack se valida a sí mismo con gates que no pueden fallar.** Los 8 gates pasan en verde mientras:

- los **6 plugins locales están completamente inertes** en V2 (seguridad, cost-ledger, memoria, stack-env, gateguard: nada funciona);
- los **7 tools custom no se cargan** (V2 no descubre `.opencode/tools/`);
- `setup-mcp.js` **escribe secretos en plaintext** en un `opencode.json` trackeado por git;
- el instalador **siempre sale con exit 0**, incluso con install roto;
- `release-notes.js` **publica `[Unreleased]`** en cada release;
- `/session-end` **destruye el formato de `docs/PROJECT.md`** porque llama a un generador deprecated;
- 2 de los 5 archivos que CI pasa a `counts --check` **no tienen marcadores → se saltan en silencio**;
- `smoke-test.js` tiene un check que **siempre pasa** (`check('smoke-test.js itself runs', () => true)`) y otro que corre `powershell` (no existe en Linux → SKIP; en Windows devuelve rutas con `\r` → 0 matches → pase vacuo).

Es decir: **la sensación de calidad es real, pero la garantía de calidad es ficticia.** Cada hallazgo de abajo es evidencia de que el gate correcto no existe.

**Sobre tokens**: el costo permanente real es **~9.3k tok por sesión**, no los 5.75k que cree el pack. `measure-tokens.js` cuenta solo los bytes de las descripciones, pero opencode inyecta cada skill como `<skill><id>NAME</id><name>NAME</name><description>…</description></skill>`: **85 B de andamiaje + el nombre dos veces** por skill. Eso son 14,288 B (~3,570 tok) que el estimador ignora: **sub-reporta el catálogo en ~83%** (4,338 tok reportados vs ~7,850 reales). Cada decisión de tokens del pack se está tomando sobre un número que es el 55% de la verdad, y el gate `boot vs cap 2000: GREEN` nunca lo detecta porque solo cubre el boot.

Además, **62 de las 108 skills no tienen ninguna referencia viva** (ni agente, ni comando, ni plugin, ni manual), y una de ellas (`vercel-react-best-practices`) contiene un `AGENTS.md` de **105.7 KB** dentro del directorio de la skill: si opencode lo descubre como instrucciones, son ~27,000 tok de prosa de React entrando como instrucciones de sistema. Hay palancas nativas de V2 que el pack no usa (`autoinvoke: false`, `hidden`, permisos `skill` por agente) y que bajan el costo a **~4.5k por sesión / ~2.5k por subagente** sin perder capacidad.

---

## 2. Método

| Qué | Cómo |
|---|---|
| Docs V2 | `opencode.ai/docs/llms.txt` + páginas `skills`, `agents`, `commands`, `config`, `permissions`, `instructions`, `tools`, `build/plugins/server`, `build/plugins/migrate-v1`, `mcp-servers` |
| Runtime | `opencode plugin list`, `opencode debug config`, `opencode --version`, inspección de env vars en shell, de logs en `~/.local/share/opencode/log/`, de `docs/state/`, `docs/memory/`, `.opencode/logs/` |
| Prueba de fuego plugins | comando `find . -name zzz-nonexistent-gate-probe -delete` (matchea la regla `posix-find-delete` de gateguard, modo warn) → **no** apareció `.opencode/logs/gateguard.log` |
| Gates | ejecutados los 8 en local: **todos exit 0** (ver §10) |
| Catálogo | script propio: 176 descripciones, chars, bytes, frontmatter, flags V2 (`autoinvoke`, `hidden`, `permissions`, `steps`) |
| Sub-auditorías | 4 agentes en paralelo: (a) `.opencode/bin`, (b) agents+commands+router, (c) skills+lockfile, (d) installer+plugins+tools+config+CI+docs+evals |

---

## 3. Hallazgos críticos

### C1 — Los 6 plugins locales no ejecutan en V2 (PROBADO)

V2 exige `export default { id, setup(ctx) }` y registro vía `ctx.tool.hook("execute.before")`, `ctx.shell.hook("create.before")`, `ctx.session.hook("compaction"|"context"|"prompt")`, `ctx.permission.hook("evaluate")`, `ctx.event.subscribe()`. Los docs dicen literal: *"V2 reads the default export's id and setup(), ignoring server(). Sharing an export does not translate V1 hooks into V2 hooks."*

El pack hace `plugin.server = plugin.setup` y `setup()` **devuelve** un hook-map V1. En V2 eso no registra nada.

| Plugin | Hook V1 devuelto | Estado en V2 | Evidencia |
|---|---|---|---|
| `hookify.js` | `tool.execute.before`, `permission.ask` | **inerte** | `policy.log` sin escritura desde 2026-12-01; `SecretBlocker` solo cubre `edit`/`write` (no `patch`); `policy-rules.json` declara `"tool":"bash"` en las 33 reglas y V2 usa `shell` |
| `gateguard.js` | `tool.execute.before` | **inerte** | early-return si `input.tool !== "bash"`; probe con `find -delete` no generó log |
| `cost-ledger.js` | `event`, `experimental.session.compacting` | **inerte** | nunca existió `docs/state/cost-*.json` |
| `memory.js` | `event`, `chat.message` | **inerte** | no hay `<memory-digest>` en contexto pese a existir `docs/memory/DIGEST.md` |
| `stack-env.js` | `shell.env` | **inerte** | no hay `OPENCODE_STACK_*` en ningún shell |
| `deps-guard.js` | `{}` | **funciona** | es un side-effect de módulo, no un hook |

`grep 'ctx\.(tool|shell|session|permission|event)\.'` en `.opencode/plugins/*.js` → **0 resultados**.

Los `--selftest` pasan (33/33, 10/10) porque invocan las funciones V1 directamente, nunca el runtime. **No existe ningún gate que valide registro de hooks.** Por eso las reviews del 2026-11-30 concluyeron "los plugins cargan bien" — cargan, pero no hacen nada.

Contraste: `@tarquinen/opencode-dcp@3.2.1` **sí** es V2-compatible (`dist/index.js:8656` → `{ id: "opencode-dcp", setup, server }` con `setup(ctx)` real). Tu única capa de pruning de contexto funciona; tu capa de seguridad no.

### C2 — Los 7 tools custom no existen para V2

`.opencode/tools/*.ts` (888 líneas) importan `tool` de `@opencode-ai/plugin/tool` (SDK V1). V2 no descubre `.opencode/tools/`; los tools custom se registran con `ctx.tool.transform()` desde un plugin. Ninguno aparece en la lista viva de tools. Además:

- `run-tests.ts`, `format-code.ts`, `lint-check.ts` **no ejecutan nada**: devuelven un string con el comando.
- `security-audit.ts` devuelve `status:"pending"` para dependencias (nunca corre `npm audit`) y escanea secretos solo en `src/`.
- `changed-files.ts` lee un store que **nada escribe** → siempre `{"changed":false}`.

Esto arrastra: `.opencode/package.json` con `@opencode-ai/plugin@1.19.6` (V1), `postinstall` → `install-plugins.js` → `npm install` anidado, `deps-guard.js`, y la sección de troubleshooting "opencode se cuelga al boot" del manual. **Borrar los 7 tools elimina la única razón por la que `.opencode/node_modules` debe existir.**

### C3 — Secretos en plaintext en archivo trackeado

`setup-mcp.js:245-249` escribe los secretos recolectados en `mcp.servers.<name>.environment` **y** los sustituye en el array `command` (argv visible en `ps`), y hace `backup()` con el secreto dentro. `opencode.json` está trackeado (`.gitignore` solo ignora `*.bak.*`). Contradice directamente la regla `## Security (CRITICAL)` del propio `AGENTS.md`.

Peor: el path documentado (`/mcp-on` → el agente corre `setup-mcp.js activate`) **no puede funcionar**: `prompt()` abre dos `readline` sobre el mismo stdin y un listener `stdin.on('data')` que nunca se cierra; con stdin no-TTY resuelve `""` y aborta con *"X is required. Aborting."*. **9 de los 13 MCPs opcionales son inactivables por la vía documentada.**

Además 4 entradas de `mcp.optional.json` pasan flags CLI que los paquetes no aceptan (`sentry --auth-token`, `slack --token` + falta `SLACK_TEAM_ID`, `brave-search --brave-api-key`, `gitlab --token/--host`) y 3 usan servers archivados (`server-fetch`, `server-github`, `server-postgres`).

### C4 — Tu config global es la mayor fuga de tokens y de seguridad

`~/.config/opencode/opencode.jsonc` declara MCPs activos en **todos** los proyectos:

- `rea` → `npx -y rea-agents@6.8.0 mcp` (**229 tools**)
- `spotify` → `@novalux12/spotify-mcp@3.1.1` (**131 tools**, `SPOTIFY_CLIENT_ID` **hardcodeado en plaintext**, scope de escritura)

Ambos spamean `mcp transport error` en cada boot. `service.json` tiene un **password en plaintext** y `remote.route` activo (valor no impreso). Los plugins globales `opencode-vibeguard` y `opencode-pty` fallan al cargar en cada boot. `~/.agents/skills` tiene 4 skills (7.9 MB) con **archify duplicado** respecto a la copia del pack (7.7 MB).

Esto no es del pack, pero como el pack se instala en cada proyecto, es el mayor costo fijo que pagas por sesión.

### C5 — El instalador no puede fallar

`init-opencode.js:1224-1272` siempre sale 0, incluso con `errors > 0` o `allGood === false`. `npm` se lanza con `shell:true` + `stdio:'ignore'` → un install roto no deja rastro. Además:

- `mcpNamesOf()` (`:555-561`) lee `Object.keys(cfg.mcp)` → devuelve `["servers"]` → reporta "1 MCPs (servers)" (bug de conteo, mismo que `counts.js:81` y `measure-tokens.js:96`).
- El merge conservador (`:486-501`) **omite en silencio** las claves del pack si el proyecto ya las define. Un proyecto con su propio `instructions: ["AGENTS.md"]` **nunca carga `.opencode/AGENTS.md`** → las 9 reglas obligatorias, el Prompt Defense y el git-consent quedan inertes, sin warning.
- `--prune` (`:802-810`) borra **todo** `.opencode/` que no esté en el pack nuevo, incluidos `.opencode/agents/mi-agente.md` o `plugins/mio.js` del proyecto. El comentario de `:351-352` dice lo contrario.
- El manifest se escribe aunque el install haya fallado, y compara paths case-sensitive en un FS case-insensitive.
- `build.gradle` se clasifica como **kotlin** (pierde `java-reviewer`); `build.gradle.kts`, `*.sln`, `Gemfile` no se detectan; Node+Python resuelve a `python` y pierde los reviewers de Node.
- Copia `docs/PROJECT.md` del pack (que dice `Name: open`, `Language: ?`) al proyecto destino, y lo escribe con CRLF hardcodeado.
- Umbrales de verificación stale (`agentsMin` 30/55 vs 68 reales; comandos 50 vs 67; skills 55 vs 108).

### C6 — Gates que no pueden fallar (medido)

Los 8 gates pasan en verde. Detalle de por qué no sirven como garantía:

| Gate | Resultado | Por qué es débil |
|---|---|---|
| `counts --check` | exit 0 | `:178` hace `continue` silencioso si el archivo no tiene marcadores. CI pasa 5 archivos; `CHANGELOG.md` y `AGENTS_INDEX.md` **no tienen marcadores** → 2 de 5 son no-ops. Drift real invisible: `AGENTS_INDEX.md` y `skills/INDEX.md` dicen **66 comandos / 25 CLIs / 5 plugins** vs **67 / 27 / 6** reales |
| `validate-frontmatter` | exit 0 | Valida el **texto** del link, no el destino (`m[1]` es el label). Un link roto (por ejemplo a `MISSING.md`) pasa. Además resuelve todo desde `process.cwd()`: desde un subdirectorio valida 0 archivos y printa `PASSED - all frontmatter clean` |
| `smoke-test` | exit 0 | `:132` check falso que siempre pasa; `:159` invoca `powershell` hardcodeado → SKIP en Linux; en Windows las rutas traen `\r` → 0 matches → pase vacuo; `knownSkills` lista 14 de 108 skills |
| `wiring-test` | exit 0 | W2/W3 usan `.includes()` sobre texto concatenado: la skill `test` matchea cualquier "test", el agente `go` matchea cualquier "go" |
| `eval-static` | 27/27 | E21/E23/E26/E27 **fijan la API V1** (`experimental.session.compacting`, `shell.env`, los 7 tools) → migrar a V2 rompe CI. E24/E25 son tautológicos (verifican que el código mencione su propia feature). `kOrphan` es substring, `tierB` no tiene efecto |
| `lint-docs` | 0 findings | baseline vacío (`findings: []`) → la maquinaria de fingerprinting es peso muerto; solo camina `*.md` → el mojibake real en `evals/cases/static.json:37,53,220` (`Â§`, `â€”`) es invisible |
| `verify-lockfile` | CLEAN | correcto, pero es un hash de archivos: no dice nada de comportamiento |
| `measure-tokens --digest --check` | FRESH | es una caché derivada con gate bloqueante: editar una skill obliga a regenerar digest + lockfile |

**Ningún gate**: valida `opencode.json` contra el schema oficial, ni carga un plugin en un runtime real.

### C7 — Router: 27% de acierto en intents de agente

`route-match.js --eval` pasa (39 casos, top1 87%) pero **35 de 39 casos apuntan a skills y solo 4 a agentes**. Mi propio probe de 44 prompts de intención de agente: **12/44 top-1 (27%)**.

Causas: (a) 88/108 skills declaran `triggers:` y **0/68 agentes** → el campo con peso 3 está vacío para agentes; (b) la skill `security-review` gana por el token desnudo "review" (score 13) en casi todo; (c) peso 4 al nombre hace que `design-system`, `git-hooks`, `persistent-memory`, `feature-flags` dominen sustantivos genéricos; (d) agentes y skills compiten en un solo pool sin prior de tipo.

Misroutes confirmados: "review the c++ code for memory safety" → `persistent-memory`; "review my react hooks" → `git-hooks`; "design the system architecture" → `design-system`; "create a plan for a complex feature" → `feature-flags`; "review this terraform" → `security-review`; "generate mock api" → `api-contract-tester`.

---

## 4. Presupuesto de tokens (medido)

### Costo actual (medido contra el formato real de inyección)

Formato verificado en el bloque `<available_skills>` vivo: `  <skill>\n    <id>NAME</id>\n    <name>NAME</name>\n    <description>DESC</description>\n  </skill>` = **85 B de andamiaje + 2×len(name) + len(desc)**. Los agentes se inyectan como `- NAME: DESC` (5 B + nombre + desc).

| Concepto | Bytes | Tokens | ¿Siempre? |
|---|---:|---:|---|
| `AGENTS.md` (vía `instructions`) | 3,156 | 789 | sí |
| MCP context7 (schemas) | — | ~400 | sí |
| Plugins (constantes del estimador) | — | 220 | sí |
| **108 skills: andamiaje XML** | **9,180** | **2,295** | sí |
| **108 skills: nombre duplicado (`<id>` + `<name>`)** | **3,430** | **858** | sí |
| **108 skills: descripciones** | **11,220** | **2,805** | sí |
| 68 agentes (`- NAME: DESC`) | 7,558 | 1,890 | sí |
| 4 skills globales (`~/.agents/skills`) | — | ~300 | sí |
| **TOTAL permanente real por sesión** | | **~9,300** | |
| Router `SKILL.md` (7 KB) | 6,999 | 1,750 | solo si se invoca |
| **Por subagente despachado** | | **~8,200** | cuerpo ~1,500 + AGENTS 789 + catálogo skills ~5,958 |

**`measure-tokens.js` reporta 4,338 tok de catálogo y 7,497 total. La realidad es ~7,850 y ~11,300.** El error es sistemático: `measure-tokens.js:101-105` suma `byteLen(e.description)` y nada más. Consecuencia práctica: el gate `boot vs cap 2000: GREEN` y el caso E7 de `eval-static` comparan contra un número que no existe.

### Palancas nativas de V2 que el pack no usa

1. **`metadata.opencode/autoinvoke: false`** en el frontmatter de una skill la saca de la lista publicitada al modelo pero **la deja cargable por ID**. Docs: *"At each model step, OpenCode lists permitted skills that have a description and do not set autoinvoke false. The list includes only ID, name, description."* → 0 de 108 skills lo usan hoy. Aplicado a las ~70 skills sin referencias vivas: **−3,900 tok por sesión y por subagente**.
2. **`hidden: true`** en agentes: los saca del listado y del catálogo de subagentes. 0 de 68 lo usan.
3. **Permiso `skill` por agente** (`permissions: [{action:"skill", resource:"<id>", effect:"allow"}]`): recorta el catálogo que ve cada subagente.
4. **`policies` nativo** (`tool.use` con `edit:*.env`, `shell:rm -rf *`; `mcp.use` para bloquear `rea`/`spotify`) → reemplaza `gateguard.js` + `hookify.js` + `policy-rules.json` + `policy-engine.js` (**~1,900 líneas → ~100**) y es **no desactivable desde el repo**.
5. **DCP `experimental.allowSubAgents: false`** (valor actual) → los subagentes **no tienen pruning de contexto**. En auditorías largas eso es el costo dominante. Activarlo es la palanca de mayor impacto para sesiones con orquestación.
6. **DCP `pruneNotification: "detailed"` + `"chat"`** → inyecta notificaciones de prune en el contexto del modelo. `"off"` o `"minimal"` + `"toast"` las saca.
7. **`agents.title.model` / `agents.summary.model` / `agents.compaction.model`** → modelos baratos para tareas mecánicas (costo, no tokens).
8. **`compaction.buffer`** y `watcher.ignore` (evita watcher saturado con `node_modules`).
9. **`references`** y **HTTP skill catalog** (`skills: [{url}]` con `index.json`) → dejar de copiar 12.5 MB a cada proyecto.
10. **Recortar descripciones**: 23 skills tienen una segunda oración que no aporta trigger. Recorte total ~1,196 B ≈ **−300 tok/sesión**, gratis.
11. **`triggers:` no se inyecta** (verificado: solo `id`, `name`, `description` llegan al modelo). Los 1,187 B de triggers del router cuestan 0 tok y dan 0 señal al modelo: sirven solo para `route-match.js`. No los borres, pero no esperes que mejoren el triggering del modelo.

### Objetivo propuesto

| | Hoy (real) | Después |
|---|---:|---:|
| Permanente por sesión | ~9,300 | **~4,500** |
| Por subagente | ~8,200 | **~2,500** |
| Tamaño del pack copiado | 12.5 MB (archify 62%) | ~3.0 MB |
| Skills publicitadas | 108 | ~40 (resto con `autoinvoke: false`) |

---

## 5. Qué quitar (con justificación)

| Qué | Por qué |
|---|---|
| `.opencode/tools/*.ts` (7) + `plugins/lib/changed-files-store.ts` | No se cargan en V2; 3 devuelven strings; `security-audit` da falsa confianza; el store nunca se escribe. Elimina la dependencia de `node_modules`, `deps-guard`, `postinstall` y el troubleshooting de "se cuelga al boot" |
| `code-architect.md` | Descripción **byte-idéntica** a `architect.md` → mis-trigger garantizado. Referencias a actualizar: `prd-agent.md:24`, `manual/ROUTE.md:19`, `list-agents.md` |
| `/quality-gate.md` | Cuerpo de 1 línea, subconjunto estricto de `/verify`; ambas descripciones dicen "consolidated" |
| `/skill-create.md` | Roto: escribe `skills/[name]/SKILL.md` (la ruta real es `.agents/skills/`), template **sin frontmatter**, ruta de instincts incorrecta, dice "Claude Code skills", referencia `continuous-learning-v2` inexistente, fences anidados |
| `/checkpoint.md` | No escribe ningún archivo; `[last-checkpoint-commit]` nunca se registra → el `git diff --stat` es inservible. `/session-end` ya hace el snapshot |
| `/security-scan.md` | Corre `npx ecc-agentshield` **sin pin** (supply-chain) y rutas `.claude/`; ignora tu propio `scan-secrets.js` |
| `refresh-project.js` (463 LOC) | Deprecated según `CHANGELOG.md:205` pero es el que está cableado en `/session-end`, `/refresh-project`, `/project-status`, `/new-project` y `scaffold-new-project.js` → **destruye el formato de `project-init.js`** en cada `/session-end`, y luego `project-init --check` da `OK: no timestamp` |
| `.opencode/package-hooks.json` | No hay `package.json` raíz → husky/lint-staged/eslint/prettier/tsc inalcanzables. El hook real es `core.hooksPath` |
| `.opencode/vibeguard.config.json` | `enabled:false`; nada lo lee; el plugin global `opencode-vibeguard` ni carga |
| `lib/embeddings.js` (301 LOC) | Requiere 3 env vars; 0 tests; **bug de hang**: `req.destroy()` sin error no emite `'error'` → promesa que nunca resuelve → `route-match --json` cuelga y sale 0 sin output |
| `gateguard.js` + `hookify.js` + `policy-rules.json` + `lib/policy-engine.js` + `lib/policy-selftest.js` | Reemplazables por `policies` + `permissions` nativos **una vez verificada la cobertura**. Hoy son 1,900 líneas que no se ejecutan |
| `docs/reports/open-pack-architecture.{html,json}` | Artefactos generados trackeados (el HTML es el archivo más grande del repo) → gitignore + regenerar on demand |
| Skills: `archify` del pack (7.7 MB, 199 archivos) | Duplicada con tu copia global en `~/.agents/skills` (7.9 MB). 62% del peso del pack |
| Dead code en `bin/` | `isJunction()` (smoke-test:54), `countFiles()` (context.js:29), `condenseDescription()`+`TRIM_MAX` (catalog-digest), `route()` sync (route-engine:267, con `degraded` incorrecto), `isInManual` block (validate-frontmatter:263-302), `NAME` (scaffold-new-skill:28), `CATALOG_COMMANDS/FILES` (eval-static:203), `plugins` field (measure-tokens:97), `--merge` (knowledge.js:453), `--files` (context.js:16, documentado y no implementado), `E24`/`E25` (tautológicos), `lint-docs` baseline machinery (vacía) |
| Casos eval E21/E23/E26/E27 | Fijan la API V1 → bloquean la migración a V2 |

## 6. Qué arreglar

| Prioridad | Qué | Dónde |
|---|---|---|
| P0 | Portar los plugins a V2 (`@opencode/plugin`, `ctx.*`) o reemplazarlos por `policies`/`permissions` nativos | `.opencode/plugins/*.js` |
| P0 | `setup-mcp.js`: nunca escribir secretos literales (solo `${env:VAR}`), no ponerlos en `command`, y agregar modo no-interactivo (`--key=value` / env) | `setup-mcp.js:69-102,235-249` |
| P0 | Agregar **gate de runtime**: un test que cargue los plugins en un opencode real y verifique hooks registrados. Sin esto, todo vuelve a pudrirse | nuevo en `ci.yml` |
| P0 | Validar `opencode.json` contra `https://opencode.ai/config.json` en CI | nuevo paso |
| P1 | `counts.js:178`: avisar y contar los archivos sin marcadores; hacer que `build-agents-index.js`/`build-skills-index.js` emitan `renderMarkdown()` de `counts.js` con marcadores | 3 archivos |
| P1 | `validate-frontmatter.js`: capturar el **destino** del link (`/\]\(([^)\s]+)\)/g`), y usar `path.resolve(__dirname,'..','..')` + exit 2 si no es raíz del pack | `:239,293-299`, `:27` |
| P1 | `release-notes.js:49`: match por regex (`## [1.2.0] - 2026-07-28`) y fallar `--check` si cae a `[Unreleased]` | 1 archivo |
| P1 | `smoke-test.js`: reemplazar PowerShell por walk en Node, `knownSkills` desde `lib/catalog.js`, borrar el check falso | `:132,154-186` |
| P1 | Instalador: `process.exitCode = 1` en error; warn cuando omite claves del pack (especialmente `instructions`); restringir `--prune` a dirs del pack + `--yes`; corregir `mcpNamesOf`; detección multi-stack | `init-opencode.js` |
| P1 | `measure-tokens.js`: `Object.keys(mcp.servers || mcp)`, leer `plugins` (no `plugin`), `ROOT` desde `lib/catalog.js`, validar `--cap` | `:37,96-97,211,286` |
| P1 | Router: agregar `triggers:` a los 68 agentes; separar pool agentes/skills; subir los casos de eval de agente de 4 a ≥20 | `route-engine.js`, `evals/routing/cases.json` |
| P2 | `permissions:` en los 19 agentes read-only que dicen "report findings only" (hoy es prosa) | 19 archivos |
| P2 | `scaffold-new-skill.js`: emitir `description` en una línea quoted (hoy emite `description: >` y 3 de 4 parsers lo leen como `">"` → skill invisible para el router); `scaffold-new-agent.js:42` default `'> '` produce un agente que falla tu propio validador | 2 archivos |
| P2 | Consolidar los 4 parsers de frontmatter en `lib/catalog.js` (con folded scalars) | 3 archivos |
| P2 | Extraer `lib/bm25.js` (~60 LOC duplicados route/knowledge) y `lib/secrets.js` (3 listas de secretos divergentes: hoy una key de Stripe pasa `instinct.js add` y `knowledge.js add`) | 5 archivos |
| P2 | `knowledge.js:45`: el guard `[A-Za-z0-9_-]{32,}` rechaza cualquier SHA/base64/identificador largo → bloquea el flujo documentado en `session-end.md:210` | 1 línea |
| P2 | `state.js`: validar phase entero (hoy `parseInt` → `null` en el JSON), timestamp con ms, `archive()` no sobrescribe en Windows | 3 puntos |
| P2 | `project-init.js`/`refresh-project.js`: usar la forma función en `String.replace` (`$&`, `$1` corrompen secciones preservadas) | 5 puntos |
| P2 | `mcp.optional.json`: env en vez de flags CLI (sentry/slack/brave/gitlab), `SLACK_TEAM_ID`, reemplazar servers archivados, pinear versiones, categorizar context7/playwright | 1 archivo |
| P2 | Arreglar referencias muertas: `network-config-reviewer`, `dockerfile-reviewer`, `typescript-build-resolver`, skill `flutter-dart-code-review`, comandos `/harness-audit`, `/react-build`, `/react-test`, `/audit-quick` | 8 archivos |
| P3 | `prd-agent.md:133` fecha con `-` en vez de `_` (viola `CONVENTIONS.md:13`); `/quick-prd` sin IDs `AC-NN` (rompe `/trace` y `/definition-of-done`); `code-quality-analyzer` dice tener `edit: allow` y "run tests" con `shell: *` deny | 3 archivos |

## 7. Qué falta

1. **Gate de comportamiento de plugins en runtime** (la causa raíz de C1).
2. **Validación de schema** de `opencode.json`.
3. **Evals de comportamiento reales** (tu propio `evals/README.md:83-99` ya lo marca como "Nivel 2 pendiente"): ¿el modelo obedece git-consent? ¿resiste inyección? ¿rutea a `prd-agent`? Hoy todo es text-matching.
4. **Seguridad nativa**: `policies` en vez de un motor propio que no corre.
5. **Estrategia de skills por capas**: core publicitado (~35) + cola larga con `autoinvoke: false`, o catálogo HTTP para no copiar 12.5 MB.
6. **Routing de modelos**: `agents.title/summary/compaction` + subagentes mecánicos (`explore`, `general`) en modelos baratos.
7. **Migración a `.opencode/skills`**: es la ruta **nativa** de V2 (`.agents/skills` es compatibilidad con menor precedencia) y hace que el pack sea un solo directorio (`cp -r .opencode` hoy requiere también `.agents`). ~78 referencias en 11 archivos, concentradas en 4 constantes `SKILLS_DIR`.
8. **`references`, `watcher.ignore`, `compaction.buffer`** en config.
9. **Documentar el hook de git**: `core.hooksPath` es config local y nunca se commitea → en un clone fresco **no corre ningún hook**; el instalador solo lo activa si el dir es git y el usuario no tiene `hooksPath` propio.
10. **Detección multi-stack** en el instalador (unión de reviewers en vez de primer match).

## 8. Contradicciones de documentación (22 verificadas)

| # | Afirmación | Realidad |
|---|---|---|
| 1 | `init-opencode.js:6` "64 commands" | 67 |
| 2 | `init-opencode.js:27` "all 64 skills" | 108 |
| 3 | `init-opencode.js:121-122` "agents == 67" | 68 |
| 4 | `init-opencode.js:729,1165` "master (~59) / min 55" | 68 |
| 5 | `policy-engine.js:11` "22 CLIs" | 27 |
| 6 | `.opencode/README.md:60`, `manual/README.md:153` "64 slash commands" | 67 |
| 7 | `.opencode/README.md:61` "5 flujos" vs `manual/README.md:154` "6 flujos" | mismo archivo, dos números |
| 8 | `manual/README.md:26` "MCPs activos: context7 + anydoc" | anydoc es opt-in |
| 9 | `manual/README.md:28` "5 plugins locales" | 6 (falta `memory.js`) |
| 10 | `docs/PROJECT.md:67` "MCPs cerrados, NO cargan en boot" | context7 activo en `opencode.json:35-46` |
| 11 | `mcp.optional.json:4` "every MCP is user-triggered" | context7 activo + `_active_context7` en `:35` |
| 12 | `README.md:40` "13 más en opt-in (`supabase`, `vercel`, `stripe`…)" | no existen esas entradas |
| 13 | Counts "1 active + 13 optional" | context7 está en ambas → 12 realmente opcionales |
| 14 | `manual/README.md:112-116` "147 entradas en catalog-digest" | 108+68 = 176 |
| 15 | `README.md:46` / `init-opencode.js:8` "Node 18+" | `pack.json:6` y `.opencode/package.json:14` exigen ≥20 |
| 16 | `manual/README.md:50-60` #8 "dispatcha 1-3 subagentes **antes de responder**" | `AGENTS.md` #8 = "dispatcha **solo si** implementar/corregir/revisar/planear o >1 archivo" — condición opuesta y mucho más cara |
| 17 | `manual/README.md:104-105` "LATEST.md se carga al iniciar sesión" | nada lo lee al inicio; `memory.js` inyecta `DIGEST.md` (y está muerto) |
| 18 | `evals/README.md:33-43` "casos E1-E9" | hay E1-E27 |
| 19 | `evals/README.md:24-27` estructura de 2 archivos | hay `routing/`, `knowledge/`, `judge/` |
| 20 | `docs/PROJECT.md:3` "auto-refreshed 2026-10-07", `Language: ?` | el pack copia este archivo al proyecto destino |
| 21 | `README.md:149` "plugins/ Hooks (hookify, cost-ledger)" | 6 plugins |
| 22 | `manual/COMMANDS.md:3` "64" y le faltan `/graphify`, `/visual-qa`, `/worktree` | 67 |

Duplicación: `.opencode/README.md` y `.opencode/manual/README.md` repiten el bloque `## Counts` + el mismo troubleshooting de instalación; `manual/COMMANDS.md` duplica los 67 archivos de comandos en prosa (y está stale); `manual/ROUTE.md` se autodeclara legacy.

## 9. Inventario de tamaño (dónde se va el peso)

| Ruta | Tamaño | Nota |
|---|---|---|
| `.agents/skills` | 12,557 KB / 646 archivos | `archify` 7,744 KB (62%), `pptx` 1,135, `docx` 1,133, `xlsx` 1,099 → 4 skills = 89% |
| `.opencode/bin` | 392 KB / 10.6k LOC | `project-init.js` 1,100 LOC, `instinct.js` 567, `installer-test.js` 554, `eval-static.js` 522 |
| `.opencode/agents` | 417 KB | promedio 6.1 KB (~1.5k tok al cargar); top: `svelte-reviewer` 13 KB, `iac-reviewer` 12.9 KB, `vue-reviewer` 12.6 KB |
| `docs/` | 1,354 KB / 73 archivos | 14 PRDs, 11 planes, 30 reports, 5 auditorías = historia del pack, no documentación de usuario |
| `.opencode/CHANGELOG.md` | 74 KB | |
| `.opencode/catalog-digest.json` | 86 KB | caché derivada con gate bloqueante |

## 10. Gates ejecutados (evidencia)

```
counts.js --check README.md .opencode/README.md .opencode/manual/README.md .opencode/CHANGELOG.md .opencode/AGENTS_INDEX.md  → exit 0  (2 de 5 sin marcadores: no-op)
validate-frontmatter.js --quiet   → exit 0   PASSED: 0 WARNINGS: 0 FAILED: 0   (en --quiet los contadores quedan en 0)
wiring-test.js                    → exit 0   8/8
smoke-test.js --quiet             → exit 0   PASSED: 21 (incluye el check que siempre pasa)
verify-lockfile.js                → exit 0   CLEAN — 108 skills, 68 agents
lint-docs.js --dir . --quiet      → exit 0   506 .md | total=0 | new=0 baselined=0
eval-static.js --quiet            → exit 0   27/27
measure-tokens.js --digest --check → exit 0  FRESH
measure-tokens.js                 → boot 1409 | catalog 4338 | router 1750 | TOTAL 7497 | GREEN
```

## 11. Plan de acción (tracks)

| Track | Contenido | Impacto tokens | Esfuerzo | Riesgo |
|---|---|---|---|---|
| **M — Medición** | Corregir `measure-tokens.js` (andamiaje + nombre duplicado); renombrar/borrar `vercel-react-best-practices/AGENTS.md`; verificar `autoinvoke: false` en vivo | 0 (pero −27k tok si el `AGENTS.md` se inyecta) | 30 min | bajo |
| **A — Seguridad real** | Portar `hookify`/`gateguard` a V2 **o** reemplazarlos por `policies`+`permissions`; borrar `policy-engine` si se reemplaza; secrets fuera de `opencode.json`; corregir `verification-loop` (scan de secretos propio) y borrar `vercel-web-design` (vector de inyección) | 0 | 3–5 h | medio (toca seguridad) |
| **B — Poda** | Borrar 7 tools + store, `code-architect`, `/quality-gate`, `/skill-create`, `/checkpoint`, `/security-scan`, `refresh-project.js`, `package-hooks.json`, `vibeguard.config.json`, dead code de `bin/`, artefactos generados de `docs/`, **13 skills** (9 sin refs + `tdd-workflow` fusionada + `ui-ux-pro-max` + `vercel-composition-patterns` + `vercel-web-design` + `self-improving`), `archify/examples/*.html` + `test/` + `assets/template.html`, triplicación de `scripts/office/` | **−882 tok/sesión, −8.5 MB** | 2–3 h | bajo (reversible por git) |
| **C — Tokens** | `autoinvoke: false` en ~70 skills; `hidden` en agentes meta; permisos `skill` por agente; `allowSubAgents: true` en DCP; `pruneNotification: off`; `agents.title/summary/compaction` baratos; `watcher.ignore`; `compaction.buffer`; recorte de 23 descripciones; router 7 KB → 2.8 KB | **−4.8k por sesión, −5.7k por subagente** | 2–3 h | bajo |
| **D — Gates que fallan** | Gate de hooks en runtime; schema de `opencode.json`; arreglar `counts`/`validate-frontmatter`/`smoke-test`/`release-notes`; actualizar E21/E23/E26/E27 a V2; `body-refs` para referencias a skills; hash por archivo en `skills-lock.json` | 0 (pero evita que todo vuelva a pudrirse) | 4–5 h | bajo |
| **E — Router y agentes** | `triggers:` en 68 agentes; separar pools agentes/skills; ≥20 casos de eval de agente; `permissions` en los 19 read-only; arreglar refs muertas; resolver la contradicción `caveman` ↔ `AGENTS.md`; unificar la respuesta a "TDD" en 4 archivos | +~0.5k catálogo, a cambio de 27% → ~80% de acierto | 2–3 h | bajo |
| **F — Empaquetado** | Migrar skills a `.opencode/skills`; catálogo HTTP o capas core/extended; lista de exclusión en `copyDirChildren`; instalador: exit codes, warnings, prune seguro, multi-stack | −9.5 MB por proyecto instalado | 4–6 h | medio (toca instalador) |

**Orden recomendado**: M → A → D → C → B → E → F. M primero porque sin el número correcto no se puede priorizar nada; A y D porque sin ellos cualquier otro cambio se pudre en silencio otra vez.

**Resultado proyectado**: ~9,300 → ~4,500 tok por sesión; ~8,200 → ~2,500 por subagente; 12.5 MB → ~3 MB copiados por proyecto; 0 plugins muertos, 0 skills rotas, 0 gates falsos.

---

## Anexo A — Comandos para reproducir

```bash
# ¿los plugins registran hooks en V2?
grep -rn 'ctx\.\(tool\|shell\|session\|permission\|event\)\.' .opencode/plugins/ || echo "0 hooks V2"

# ¿se ejecutan en runtime?
env | grep OPENCODE_STACK_            # stack-env: esperado nada
ls docs/state/cost-*.json             # cost-ledger: esperado nada
ls .opencode/logs/                    # policy/gateguard: sin escrituras nuevas

# gates
node .opencode/bin/counts.js --check README.md .opencode/README.md .opencode/manual/README.md
node .opencode/bin/validate-frontmatter.js --quiet
node .opencode/bin/wiring-test.js
node .opencode/bin/smoke-test.js --quiet
node .opencode/bin/verify-lockfile.js
node .opencode/bin/lint-docs.js --dir . --quiet
node .opencode/bin/eval-static.js --quiet
node .opencode/bin/measure-tokens.js

# router: accuracy real de agentes
node .opencode/bin/route-match.js "review the c++ code for memory safety"
node .opencode/bin/route-match.js "design the system architecture for a chat app"
```

## Anexo B — Cobertura y límites de esta auditoría

- Leídos íntegramente: los 6 plugins, los 7 tools, `opencode.json` + configs sisters, `.github/workflows/*`, `.githooks/pre-commit`, `evals/cases/static.json`, `docs/PROJECT.md`, `README.md`, `.opencode/README.md`, `.opencode/manual/README.md`, `pack-reference`, `router/SKILL.md`, y ~20 agentes + ~28 comandos (cuerpos completos o parciales).
- Ejecutados: los 8 gates, `measure-tokens`, `route-match --eval`, probe de gateguard, inspección de env/logs/estado.
- **No verificado**: que una skill con `autoinvoke: false` siga cargable por ID en tu build concreto (los docs lo afirman; requiere 1 min de prueba en vivo); que `@tarquinen/opencode-dcp@3.2.1` funcione en V2 (el código tiene `setup(ctx)`, pero no se probó el comportamiento); cuerpos de ~48 agentes y ~39 comandos; `evals/routing|knowledge|judge/*` en detalle; `init-opencode.js` ejecutado end-to-end (solo lectura de código).
- Los sub-auditores (a) y (d) agotaron su presupuesto de pasos: sus reportes cubren ~80% de sus áreas; lo no leído está declarado en cada reporte.

---

## Anexo C — Catálogo de skills (108)

### C.1 — `measure-tokens.js` sub-reporta el catálogo en ~83%

Verificado midiendo el bloque `<available_skills>` real. Detalle en §4. Fix: sumar `85 + 2·len(name) + len(desc)` por skill y `5 + len(name) + len(desc)` por agente en `measure-tokens.js:101-105` y `:222-230`. **Sin esto, cualquier optimización de tokens se prioriza contra un número falso.**

### C.2 — 🔴 `vercel-react-best-practices/AGENTS.md` (105.7 KB) dentro de una skill

opencode descubre `AGENTS.md` por directorio. Este archivo es la concatenación compilada de los 72 `rules/*.md` de la misma skill y **puede entrar al contexto como instrucciones de sistema** (~27,000 tok). Un sub-auditor lo vio inyectado en su propia sesión; en la mía no apareció (depende de si el cwd/touch toca ese directorio). **Verificar y renombrar a `references/react-best-practices-compiled.md`** — es el mayor ahorro potencial de tokens del pack y es un bug de corrección, no de estética.

### C.3 — Dónde se van los 12.58 MB

| Categoría | KB | % |
|---|---:|---:|
| `archify/examples` (5 HTML renderizados de ~790 KB + 14 JSON) | 4,029.5 | 32.0% |
| Schemas OOXML triplicados (`docx`/`pptx`/`xlsx`, 39 archivos idénticos × 3) | 2,919.9 | 23.2% |
| `archify/test` (117 archivos de tests) | 1,398.3 | 11.1% |
| `archify/renderers` + `bin` + `scripts` + `schemas` | 1,091.9 | 8.7% |
| **Los 108 `SKILL.md` juntos** | **976.3** | **7.8%** |
| `archify/assets/template.html` | 759.3 | 6.0% |

`archify/SKILL.md:20` dice leer **un** schema y **un** ejemplo JSON. Los 4 MB de HTML renderizado nunca se leen. El instalador copia los 12.58 MB **sin filtro** a cada proyecto (`init-opencode.js:831-839`, `copyDirChildren` sin lista de exclusión).

### C.4 — Skills rotas o contradictorias

| Skill | Defecto |
|---|---|
| `ui-ux-pro-max` | **100% no funcional**: 11 invocaciones a `${CLAUDE_PLUGIN_ROOT}/.claude/skills/ui-ux-pro-max/scripts/search.py` (variable de Claude Code, ruta inexistente), `references/quick-reference.md` y `references/pro-rules.md` no existen, `ui-reasoning.csv` no existe, el dir tiene **1 solo archivo**. Referenciada viva por `design-system.md` (×3) y `ui-review.md` |
| `vercel-web-design` | Instruye *fetchear* una URL y **"apply all rules from the fetched guidelines"** → contradice literalmente el Prompt Defense Baseline de tu `AGENTS.md`. Además nombra la tool `WebFetch` (en opencode es `webfetch`) |
| `caveman` | `SKILL.md:10,12`: *"ACTIVE EVERY RESPONSE. No revert"* + *"Default: **full**"* vs `AGENTS.md` #1: *"Default: **lite**… Return to `lite` after each response"*. Dos defaults y dos modelos de persistencia mutuamente excluyentes, con 15 referencias vivas |
| `self-improving` | `origin: clawhub`. Estado en `~/self-improving/` (viola "toda doc del proyecto vive en `docs/`"), referencias a `SOUL` y `HEARTBEAT.md` (conceptos de OpenClaw), 3 comandos `clawhub install/star/sync` que no existen como dependencia, y se autocompradice ("NEVER reads files outside `~/self-improving/`" vs escribir en `AGENTS`/`SOUL`) |
| `verification-loop` | Framing de Claude Code (`PostToolUse hooks`), `set -o pipefail` (bash-only en un pack que apunta a Windows), "run verification every 15 minutes", y un scan de secretos ad-hoc con `grep -rn "sk-"` que **ordena saltarse tu propio `scan-secrets.js`** |
| `persistent-memory` | Referencia la skill inexistente `session-memory` y prescribe `docs/decisions/`, `docs/bugs/`, `docs/knowledge/` — ninguno existe y todos violan `CONVENTIONS.md` |
| `contract-first` | Referencia la skill inexistente `ai-regression-testing` |
| `codebase-graph` | Referencia `graphify-out/graph.json` (gitignored) y `docs/CODEMAP.md` (no existe); no tiene herramienta |
| `docs-writing` | Referencia el agente inexistente `marketing-agent` y la skill inexistente `seo` |
| `tdd-workflow` | Referencia la skill inexistente `bun-runtime` |
| `pack-reference` | 5 datos stale: "64 commands" (67), "22 CLIs" (27), "5 plugins" (6), "AnyDoc MCP activo" (es opt-in) |

### C.5 — Colisiones de descripción que causan mis-trigger

| Par | Problema |
|---|---|
| `testing` ↔ `tdd-workflow` | Las 3 primeras cláusulas son palabra por palabra paralelas; `testing` reclama `TDD`, `RED`, `GREEN`, `REFACTOR` como triggers. Y el pack da **3 respuestas distintas** a "TDD": `AGENTS.md` → `testing`; `route.md` → `tdd-workflow`; `router/SKILL.md:83` → `tdd-guide` (agente). Además `python-testing`, `golang-testing` y `rust-testing` repiten la sección red-green-refactor → **5 skills enseñando lo mismo** |
| `design-system` ↔ `ui-design-systems` | 5 de los 6 triggers de la primera están verbatim en la segunda; ambas dicen "visual consistency". 0 referencias vivas cada una |
| `api-contract-tester` ↔ `api-design` | `api-contract-tester` reclama literalmente `API design` como trigger → gana en "design an API" |
| `caching-patterns` ↔ `redis-patterns` | Ambas dicen "adding caching"; `redis` y `ttl` en las dos |
| `accessibility` ↔ `frontend-a11y` | `aria` y `a11y` en ambas; la separación spec vs implementación no está en ninguna descripción |
| `vercel-composition-patterns` ↔ `frontend-patterns` | Ambas dicen "building or refactoring React components" |

### C.6 — 62 de 108 skills sin ninguna referencia viva

Sin referencias en agentes, comandos, plugins, manual, `AGENTS.md`, `policy-rules.json`, `init-opencode.js` ni `opencode.json`. De ellas, 9 son duplicados puros o están rotas y son candidatas a borrado:

`frontend-a11y`, `design-system`, `contract-first`, `codebase-graph`, `open-montage`, `db-schema-visualizer`, `file-search`, `grill-me`, `persistent-memory` → **−501 tok/sesión y −62 KB**.

Más `tdd-workflow` (fusionar en `testing`), `vercel-composition-patterns`, `vercel-web-design`, `ui-ux-pro-max`, `self-improving` → **−13 skills, −882 tok/sesión**.

Las skills de ofimática (`docx`/`pptx`/`xlsx`/`pdf`/`convert-documents-to-markdown`) tienen 0 referencias pero es esperable: son invocadas por el usuario, no por agentes.

### C.7 — Lockfile: íntegro pero cubre el 8.3% de los bytes

`verify-lockfile.js` → CLEAN (108 skills + 68 agentes, 10/10 hashes verificados a mano, normalización CRLF correcta). Pero `computeEntries` hashea **solo** `SKILL.md` y el `.md` de cada agente: ~1.5 MB de 12.28 MB. **11.6 MB sin verificar**, incluyendo ejecutables: `archify/bin/archify.mjs` (76 KB), `archify/renderers/**/*.mjs` (1.09 MB), 50 validadores Python de ofimática. Una edición maliciosa ahí pasa `verify-lockfile`, `measure-tokens --digest --check` y `validate-frontmatter` en verde.

Además `--fix` re-pinea todo sin confirmación ni diff, y la procedencia (`source`/`sourceType`) solo existe en 12 de 108 skills, mientras 29 declaran `origin: github.com/affaan-m/ECC` y 40 `origin: starter-pack` en frontmatter: **dos sistemas de procedencia que no se reconcilian**.

### C.8 — Router: 1,750 tok por carga, ~40% duplicado

`router/SKILL.md` (6,999 B) se carga en cada request no-Q&A por diseño. ~40% de su cuerpo repite `AGENTS.md` #8, `grill-me` (Step 0) y la tabla de decisión que ya está en `route.md` y `list-skills.md` (3 copias del mismo mapa). Su propio ejemplo #2 (`"add JWT auth to my Express API"` → `prd-agent` → `planner` → `backend-patterns` + `security-review`) **es contradicho por la herramienta que el mismo skill ordena usar**: `route-match.js` devuelve `clerk-auth` (24.8), `security-review` (21.7), `api-contract-tester` (21.1) — nunca `backend-patterns`.

Recorte a ~2,800 B (~700 tok) → **−1,050 tok por sesión que lo cargue**.

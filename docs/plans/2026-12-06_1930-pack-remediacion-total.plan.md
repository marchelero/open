# Plan maestro — remediación total del pack `open`

> Fecha: 2026-12-06 · Estado: **PLAN, sin ejecutar** (el usuario pidió detenerse; este documento es el contrato de trabajo).
> Base: `docs/audits/2026-12-06_1830-pack-audit-experto.audit.md` + `docs/audits/2026-12-06_1900-pack-remediacion-handoff.audit.md`
> Convenciones: IDs `F{fase}-T{n}`. Nada se ejecuta sin el visto bueno del usuario; los borrados van marcados con ⚠️.

---

## 0. Presupuesto de tokens: de dónde venimos y a dónde vamos

Medición honesta actual (`measure-tokens.js` corregido):

| Componente | Hoy | Meta | Palanca |
|---|---:|---:|---|
| boot (AGENTS.md + MCP + plugins) | 1,409 | ~1,250 | AGENTS.md −30% moviendo detalle a skills; MCP context7 fuera del boot por defecto |
| catálogo (108 skills + 68 agents, con andamiaje) | **7,835** | **~2,300** | `autoinvoke: false` en ~70 skills (−4,000) + `hidden` en ~50 agents (−1,450) |
| router (SKILL.md en cada dispatch) | 1,750 | ~300 | router como CLI (`route-match.js`), no como skill cargada |
| **TOTAL por sesión** | **10,994** | **~3,850** | **−65%** |
| **Por subagent dispatch** (AGENTS + catálogo + body) | ~10,100 | ~2,500 | catálogo podado + `skill` allowlist por agent |
| Skills copiadas por proyecto | 12.5 MB | ≤1 MB | filtro de instalador + catálogo HTTP |

Coste por skill en el prompt ≈ 85 B andamiaje + 2×nombre + descripción ≈ **58 tok**. Por agent ≈ 5 B + nombre + descripción ≈ **29 tok**.

---

## Fase 0 — Cerrar lo ya aplicado (bloqueante, ~30 min)

| ID | Acción | Archivo | Verificación | Esfuerzo |
|---|---|---|---|---|
| F0-T1 | Quitar los 2 steps `gateguard --selftest` y `policy-selftest` (×2 jobs) — **CI rojo hasta hacerlo** | `.github/workflows/ci.yml` (100-107, 158-165) | `node .opencode/bin/plugins-test.js` verde; CI verde | S |
| F0-T2 | Arreglar los 4 enlaces rotos R6 (ejemplos de enlace roto dentro del informe) | `docs/audits/2026-12-06_1830-pack-audit-experto.audit.md` | `node .opencode/bin/lint-docs.js --dir .` → 0 | S |
| F0-T3 | Regenerar counts (plugins locales 6 → 4) | 5 READMEs | `counts.js --check <5 archivos>` exit 0 | S |
| F0-T4 | Re-pinear lockfile (cambió `vercel-react-best-practices/SKILL.md`) | `skills-lock.json` | `verify-lockfile.js` CLEAN | S |
| F0-T5 | Revisar los `policies` deny por falsos positivos en tus proyectos reales | `opencode.json` | probar `edit` sobre un `.key` legítimo, `git push -f`, `format` | S |

**Criterio de salida**: los 9 gates en exit 0.

---

## Fase 1 — Tokens (prioridad #1, ~3 h)

### 1.1 Catálogo de skills: `autoinvoke: false`

| ID | Acción | Detalle |
|---|---|---|
| F1-T1 | Clasificar las 108 skills en **núcleo** (se anuncia al modelo) y **larga cola** (solo por ID) | Núcleo sugerido (~35): las que un agente elige sin que el usuario las nombre: testing, tdd-workflow, security-review, code-review-ish, api-design, frontend-patterns, backend-patterns, database/migrations, docker, git-workflow, debugging, refactoring, performance, accessibility, error-handling, observability, docs-writing, architecture-decision-records, intent-driven-development, task-decomposition, verification-loop, pack-reference, router, caveman, coding-standards, python/js/ts/go/rust patterns, react, fastapi, django, supabase, stripe, clerk… |
| F1-T2 | Añadir `metadata.opencode/autoinvoke: false` al frontmatter de las ~70 de larga cola | 1 línea por `SKILL.md` |
| F1-T3 | **Verificar en vivo** que una skill con `autoinvoke:false` sigue cargable por ID (`skill` tool) y que desaparece de `<available_skills>` | prueba manual de 2 min; si falla, fallback = `permissions` `skill` deny por agent |
| F1-T4 | Actualizar `validate-frontmatter.js` para aceptar `metadata:` y `disable-model-invocation:` | + gate que verifique que ninguna skill de larga cola quedó anunciada |
| F1-T5 | Extender `measure-tokens.js` para reportar **catálogo anunciado** vs **catálogo registrado** | el gate de tokens pasa a medir lo que el modelo ve |

**Ahorro**: ~4,000 tok por sesión **y por cada subagent**.

### 1.2 Catálogo de agents: `hidden` / `disabled`

| ID | Acción | Detalle |
|---|---|---|
| F1-T6 | Marcar `hidden: true` en los agents que solo se lanzan por comando explícito o que nadie usa (los 11 huérfanos + revisores por lenguaje de stacks que no aplican) | `.opencode/agents/*.md` |
| F1-T7 | Para los 15 revisores por lenguaje: `hidden: true` + nota en `ROUTE.md`; el instalador ya descarta los de stacks ausentes, pero en el repo del pack siguen todos cargando | ⚠️ no borrar, solo ocultar |
| F1-T8 | `agents.title.model`, `agents.summary.model`, `agents.compaction.model` → modelo barato | `opencode.json` (coste $, no tokens) |

**Ahorro**: ~1,450 tok por sesión.

### 1.3 Router

| ID | Acción | Detalle |
|---|---|---|
| F1-T9 | Convertir el router en **CLI-only**: borrar el skill `router` (6,999 B) y dejar `route-match.js` + un comando `/route` que lo invoque | ⚠️ borrar skill; `/route` ya existe |
| F1-T10 | Añadir `triggers:` a los 68 agents (hoy 0/68; las skills sí los tienen) → sube el top-1 del 27% | `.opencode/agents/*.md` |
| F1-T11 | Ampliar `evals/routing/*` de 4 agents a ≥30 intents | `evals/routing/` |

**Ahorro**: 1,450 tok por dispatch + mejor routing.

### 1.4 Subagents

| ID | Acción | Detalle |
|---|---|---|
| F1-T12 | `permissions` con `skill` allowlist por agent (deny `*` + allow de las 2-5 que usa) en los agents de uso frecuente | `.opencode/agents/*.md` |
| F1-T13 | `steps` en `loop-operator` (falta) y revisar los topes de 40 en agents que se pasan de vueltas | frontmatter |
| F1-T14 | Documentar en `AGENTS.md` el coste de despachar (≈2.5k tok de arranque) y la regla "dispatcha solo si aporta" | `.opencode/AGENTS.md` |

### 1.5 Boot

| ID | Acción | Detalle |
|---|---|---|
| F1-T15 | `AGENTS.md`: 789 → ~550 tok moviendo el detalle de las 9 behaviors a las skills ya referenciadas | `.opencode/AGENTS.md` |
| F1-T16 | `context7` fuera del boot por defecto (ya existe `/mcp-on`); medir el coste real de su catálogo de tools | `opencode.json` + `mcp.optional.json` |
| F1-T17 | `compaction.buffer` explícito + revisar `keep.tokens: 12000` | `opencode.json` |
| F1-T18 | `watcher.ignore` para `node_modules`, `.git`, `dist`, `build`, `.next` | `opencode.json` |

**Criterio de salida**: `measure-tokens.js` TOTAL ≤ 4,000 tok; catálogo anunciado ≤ 2,500 tok.

---

## Fase 2 — Corregir los CLIs del pack (bugs reales, ~4 h)

| ID | Acción | Archivo:línea | Riesgo |
|---|---|---|---|
| F2-T1 | `counts.js` deja de hacer skip silencioso cuando el archivo no tiene marcadores (hoy 2 de 5 archivos de CI son no-op) | `bin/counts.js:178` | alto (gate falso) |
| F2-T2 | `validate-frontmatter.js`: validar el **destino** del enlace, no el texto; `ROOT` por `__dirname` (hoy desde un subdir valida 0 y printa PASS) | `bin/validate-frontmatter.js:27,239` | alto |
| F2-T3 | `smoke-test.js`: borrar el check que siempre pasa; sustituir `powershell` hardcodeado por un walk en Node; `knownSkills` desde `lib/catalog.js` (hoy 14 de 108) | `bin/smoke-test.js:132,159` | alto |
| F2-T4 | `release-notes.js`: regex de heading (`## [1.2.0] - 2026-07-28`) y fallar si cae a `[Unreleased]` | `bin/release-notes.js:49` | medio |
| F2-T5 | `embeddings.js`: `req.destroy()` sin error deja la promesa colgada → `route-match --json` cuelga y sale 0 | `bin/embeddings.js:159,176` | medio |
| F2-T6 | `scaffold-new-skill.js` / `scaffold-new-agent.js`: `description: >` lo leen 3 de 4 parsers como `">"` → skill invisible al router | `bin/scaffold-new-skill.js:78-81`, `scaffold-new-agent.js:42` | medio |
| F2-T7 | `knowledge.js:45`: el regex de 32+ chars bloquea SHAs/base64 legítimos | `bin/knowledge.js` | medio |
| F2-T8 | `context.js --files`: documentado y no implementado → implementar o borrar la opción | `bin/context.js` | bajo |
| F2-T9 | `refresh-project.js` está deprecated pero cableado en `/session-end`, `/refresh-project`, `/project-status`, `/new-project` y destruye el formato de `project-init.js` | comandos + bin | medio |
| F2-T10 | Unificar: 4 parsers de frontmatter → 1; 2 motores BM25 → 1; 3 detectores de stack → 1; 3 listas de secretos divergentes → 1 | `bin/lib/*` | medio |
| F2-T11 | Borrar dead code: `isJunction`, `countFiles`, `condenseDescription`, `route()` sync, `isInManual`, `NAME`, `CATALOG_*`, `--merge`, E24/E25 tautológicos, baseline vacío de lint-docs | varios | bajo |
| F2-T12 | `setup-mcp.js`: secretos solo `${env:VAR}`, nunca en `command`; modo no-interactivo | `bin/setup-mcp.js` | alto (seguridad) |

**Criterio de salida**: cada bug con un test que falla antes y pasa después; batería verde.

---

## Fase 3 — Agents y commands (calidad + tokens, ~3 h)

| ID | Acción | Detalle |
|---|---|---|
| F3-T1 | `architect.md` y `code-architect.md` tienen descripciones **byte-idénticas** → diferenciar o fusionar | ⚠️ posible borrado |
| F3-T2 | 19 agents read-only sin `permissions` → añadir `edit: deny`, `shell: deny` | frontmatter |
| F3-T3 | `code-quality-analyzer` declara `edit: allow` y dice "run tests" con `shell:*` deny → contradicción | frontmatter + body |
| F3-T4 | `prd-agent.md:133` fecha con `-` (viola CONVENTIONS) | body |
| F3-T5 | Referencias muertas: agents `network-config-reviewer`, `dockerfile-reviewer`, `typescript-build-resolver`; skill `flutter-dart-code-review`; comandos `/harness-audit`, `/react-build`, `/react-test`, `/audit-quick` | ⚠️ borrar o crear |
| F3-T6 | Fusionar comandos duplicados: `/e2e`+`/e2e-run`, `/mcp-on|off`+`/setup-mcp`, `/deps-audit`+`/deps-health`, `/new-skill`+`/skill-create` | ⚠️ borrar |
| F3-T7 | Arreglar comandos rotos: `/quality-gate` (1 línea), `/skill-create` (rutas y frontmatter erróneos), `/checkpoint` (no escribe nada), `/security-scan` (`npx ecc-agentshield` sin pin), `/quick-prd` (sin `AC-NN`) | `.opencode/commands/*` |
| F3-T8 | `subagent: true` en los comandos que hoy bloquean el hilo (flujos largos) | frontmatter |
| F3-T9 | `AGENTS_INDEX.md` y `manual/COMMANDS.md` dicen 66/64 comandos (real 67) | docs |

---

## Fase 4 — Skills (calidad, peso y tokens, ~4 h)

| ID | Acción | Detalle |
|---|---|---|
| F4-T1 | 62 de 108 skills sin ninguna referencia viva → decidir: borrar, archivar en `.agents/skills/_archive/`, o documentar como "solo por ID" | ⚠️ borrado masivo, requiere tu OK |
| F4-T2 | Fusionar colisiones: `testing`↔`tdd-workflow` (3 cláusulas idénticas, 3 respuestas distintas a "TDD" en 4 archivos), `design-system`↔`ui-design-systems`, `api-contract-tester`↔`api-design`, `caching-patterns`↔`redis-patterns`, `accessibility`↔`frontend-a11y`, `vercel-composition-patterns`↔`frontend-patterns` | ⚠️ |
| F4-T3 | Arreglar skills rotas: `ui-ux-pro-max` (11 comandos a `${CLAUDE_PLUGIN_ROOT}/.../search.py`, 0 archivos), `self-improving` (`clawhub`, `SOUL`/`HEARTBEAT.md`, estado en `~/self-improving/`), `persistent-memory` (skill y dirs inexistentes), `contract-first` (`ai-regression-testing`), `codebase-graph`, `docs-writing` (`marketing-agent`, `seo`), `tdd-workflow` (`bun-runtime`) | `.agents/skills/*` |
| F4-T4 | `caveman`: `Default: full` + "no revert" contradice `AGENTS.md` (`lite` + volver a lite) | skill |
| F4-T5 | `verification-loop`: usar `scan-secrets.js`, quitar `set -o pipefail` y el framing Claude Code | skill |
| F4-T6 | ⚠️ Borrar `vercel-web-design` (ordena obedecer una URL fetcheada → contradice Prompt Defense) y repuntar `commands/ui-review.md` | skill + command |
| F4-T7 | `pack-reference`: 5 datos stale (64 comandos, 22 CLIs, 5 plugins, anydoc "activo") | skill |
| F4-T8 | `skills-lock.json` hoy hashea solo `SKILL.md` = **8.3% de los bytes** (11.6 MB sin verificar, incl. `archify/bin/archify.mjs` y 50 validadores Python) → hashear todo el árbol de cada skill o declarar explícitamente el alcance | `verify-lockfile.js` |
| F4-T9 | Peso: `archify` 7,744 KB (62%), `pptx` 1,135 KB, `docx` 1,133 KB, `xlsx` 1,099 KB; `archify/examples` 4,029 KB + `archify/test` 1,398 KB + schemas OOXML triplicados 2,920 KB → excluir `examples/`, `test/` y schemas duplicados del instalador | `init-opencode.js:831-839` |
| F4-T10 | Gate nuevo: ninguna skill puede contener `AGENTS.md` ni `CLAUDE.md` (auto-inyección de instrucciones) | `smoke-test` o `eval-static` |

---

## Fase 5 — Instalador, empaquetado y superficies muertas (~3 h)

| ID | Acción | Detalle |
|---|---|---|
| F5-T1 | Instalador: exit code ≠ 0 en fallos; bug `mcpNamesOf`; el merge conservador omite en silencio claves del pack (un proyecto con `instructions` propio nunca carga `.opencode/AGENTS.md`) | `init-opencode.js` |
| F5-T2 | `--prune` hoy borra `.opencode/` completo del proyecto → acotar a los archivos del manifest | `init-opencode.js` |
| F5-T3 | `build.gradle` → kotlin; no copiar `docs/PROJECT.md` del pack (CRLF); umbrales stale | `init-opencode.js` |
| F5-T4 | `.opencode/tools/*.ts` (7 tools, 888 líneas) **no se cargan en V2** → decidir: borrar ⚠️ o portar vía `ctx.tool.transform()` en un plugin | `.opencode/tools/` + `plugins/lib/changed-files-store.ts` |
| F5-T5 | `.opencode/package-hooks.json` (husky/lint-staged/eslint/prettier/tsc sin `package.json` raíz) → borrar ⚠️ | archivo |
| F5-T6 | `.opencode/mcp.optional.json`: flags CLI erróneos (sentry/slack/brave/gitlab), `SLACK_TEAM_ID` ausente, servers archivados, sin pinear | archivo |
| F5-T7 | `docs/reports/open-pack-architecture.{html,json}` (792 KB) trackeados → gitignore o borrar ⚠️ | docs |
| F5-T8 | `.opencode/package.json`: `@opencode-ai/plugin` 1.19.6 es el SDK **V1**; los plugins planos no lo necesitan → quitar la dep o migrar a `@opencode/plugin` | package.json + lock |
| F5-T9 | Eval cases que fijan la API V1 (E21/E23/E26/E27) — E23/E26/E27 ya actualizados; revisar E21 (tools) según F5-T4 | `evals/cases/static.json` |
| F5-T10 | Catálogo de skills por HTTP (`skills` config acepta `index.json`) para dejar de copiar 12.5 MB por proyecto | `opencode.json` + `init-opencode.js` |

---

## Fase 6 — Higiene de la máquina (tu config global, no el pack)

| ID | Acción | Detalle |
|---|---|---|
| F6-T1 | `~/.config/opencode/opencode.jsonc`: MCP `rea` (229 tools) y `spotify` (131 tools) activos en **todo** proyecto, con errores `mcp transport error` en cada boot → sacarlos o deny con `policies` `mcp.use` | global |
| F6-T2 | **Rotar el `SPOTIFY_CLIENT_ID`** (está en plaintext en tu config global) y el password de `service.json` | global |
| F6-T3 | Plugins globales `opencode-vibeguard` y `opencode-pty` fallan en cada boot → limpiar caché | global |
| F6-T4 | `~/.config/opencode/package.json` fija el SDK V1 | global |
| F6-T5 | `~/.agents/skills` duplica `archify` (7.9 MB) con la copia del pack → dejar una sola | global |
| F6-T6 | `update` solo funciona en config global (en proyecto se ignora) → moverlo | global |

---

## Fase 7 — Coherencia de documentación (~1 h)

| ID | Acción |
|---|---|
| F7-T1 | Resolver las 22 contradicciones de docs detectadas (counts 68/67/66/64, 27 vs 22 CLIs, 5 vs 6 plugins, anydoc "activo") |
| F7-T2 | `pack-reference`, `manual/*`, `AGENTS_INDEX.md`, `README.md` regenerated desde una sola fuente (`counts.js` + `build-agents-index.js`) |
| F7-T3 | `docs/`: 73 archivos / 1.35 MB → archivar reports obsoletos, gitignore de generados |
| F7-T4 | Actualizar `CHANGELOG.md` con la remediación (formato `## [x.y.z] - fecha`) |

---

## Fase 8 — Cierre

| ID | Acción |
|---|---|
| F8-T1 | Batería completa: `counts`, `validate-frontmatter`, `verify-lockfile`, `catalog-digest --check`, `smoke-test`, `lint-docs`, `wiring-test`, `plugins-test`, `installer-test`, `eval-static`, `scan-secrets` |
| F8-T2 | `measure-tokens.js` antes/después (tabla en el report) |
| F8-T3 | Report en `docs/reports/` + snapshot de sesión |
| F8-T4 | Commit (solo con tu verbo explícito) |

---

## Decisiones que necesito de tu parte

| # | Decisión | Impacto |
|---|---|---|
| D1 | ¿Borrar las 62 skills sin referencias, o archivarlasí | peso + ruido de catálogo |
| D2 | ¿Ocultar (`hidden`) o borrar los 15 revisores por lenguaje y los 11 agents huérfanosí | tokens |
| D3 | ¿Borrar `.opencode/tools/` (888 líneas inertes) o portarlas a un plugin? | mantenimiento |
| D4 | ¿Router como CLI-only (borra el skill `router`) o mantenerlo como skill recortada? | 1,450 tok/dispatch |
| D5 | ¿Bloquear `rea`/`spotify` con `policies` `mcp.use` en los proyectos con el pack, o solo sacarlos de tu config global? | tokens + ruido |
| D6 | ¿Catálogo de skills por HTTP (no copiar 12.5 MB) o seguir copiando todo? | peso por proyecto |

## Orden sugerido

Fase 0 (bloqueante) → Fase 1 (tokens, el mayor retorno) → Fase 6 (tu máquina, rápido y gratis) → Fase 2 (bugs de gates) → Fase 4 (skills) → Fase 3 (agents/commands) → Fase 5 (instalador) → Fase 7 → Fase 8.

Cada fase es independiente y commiteable por separado; ninguna requiere las siguientes.

## Estado de ejecución (2026-12-06, sesión 2)

**F0 — hecho y verificado.** CI sin steps muertos (`gateguard --selftest`, `policy-selftest`); los 4 R6 corregidos (el dump duplicado de 106 KB se eliminó en vez de repararse); `counts --update`; lockfile y digest re-pineados.

**F1 — parcial (el mayor retorno ya aplicado).**
- Hecho: `disable-model-invocation: true` en 65 skills (quedan 42 anunciadas), `hidden: true` en 20 agentes (quedan 48), `AGENTS.md` 3,157 → ~2,1 KB, `watcher.ignore`, y `measure-tokens.js` ahora cuenta el andamiaje real y respeta ambos flags.
- Medido: boot 1,409 → **1,159** · catálogo 7,835 → **3,674** · total 10,994 → **6,583 tok (−40 %)**. Verificado en vivo: opencode dejó de anunciar las 65 skills en el mismo turno.
- Pendiente: router CLI-only (D4, −1.750 tok/dispatch), `triggers:` en los 68 agentes, allowlist de `skill` por agente (subagente ~5,1k → ~2,5k), `compaction.buffer`.

**Verificación**: 10/10 gates en verde (counts, frontmatter, lockfile, wiring, smoke, lint-docs, eval-static 27/27, plugins-test 41/41, installer-test 52/52, digest FRESH).

**Siguiente**: resolver D1–D6 → F4 (skills; incluye la migración a `.opencode/skills`) → F3 (agents/commands) → F5 (instalador) → F7 (docs) → F8 (cierre).

## Estado de ejecución (2026-12-06, sesión 3)

**D4 resuelto (router CLI-only, sin borrar la skill).** `router/SKILL.md` lleva
`disable-model-invocation: true` (sigue cargable por ID, pero no se anuncia ni se paga en cada
turno) y `/route` se reescribió de 202 a 78 líneas: ejecuta `bin/route-match.js` y presenta
1 + 2, con la tabla intent→command compacta. `measure-tokens.js` cuenta el router solo si está
anunciado (`routerCostFromCatalog` + `isAdvertised`).

**Medido**: boot 1,159 · catálogo 3,628 (89/175) · router 0 · **TOTAL 4,787 tok**
(baseline git HEAD 10,987 → −56 %).

**Docs corregidas** (afirmaban que el primary auto-cargaba el router): `manual/START-HERE.md`,
`manual/README.md`, `manual/ROUTE.md`, `manual/ARCH.md`, `commands/list-skills.md`,
`commands/new-agent.md`, `commands/new-skill.md`, `bin/build-skills-index.js`.

**Verificación**: 10/10 gates en verde; lockfile re-pinado (107+68), INDEX.md regenerado,
digest FRESH, counts FRESH.

**Siguiente**: allowlist de `skill` por agente (mayor ahorro restante por subagente),
`triggers:` en los 68 agentes, `compaction.buffer`, y luego F4 (migración a `.opencode/skills`).

## Estado de ejecución (2026-12-06, sesión 4)

**Allowlist de `skill` por agente aplicada a los 68.** Cada agente tiene `skill: *` deny +
1-6 allows derivados de las skills que su cuerpo menciona y de su dominio (`*-reviewer`,
`*-build-resolver`, planners, etc.). Probado en vivo: el subagente `report-auditor` reportó
exactamente sus 4 skills permitidas — el deny del agente gana sobre el `allow` global, así que
el catálogo por subagente bajó de ~89 a ~4 entradas.

**Revisión externa verificada punto por punto** (el informe del tercero describía el estado
anterior a F0/F1): CI con plugins borrados → ya corregido; lockfile drift → re-pinado; counts
stale → regenerados; 4 R6 → eliminado el duplicado; instalador 9 fallos → 52/52 verde;
scaffolders exit 1 → corregidos (help 0, YAML válido, mkdir); `manual/README` con anydoc/6
plugins/hookify → corregido; `/setup-pm` con `.claude/` → reescrito; reporte HTML 811 KB →
borrado. Queda como cierto: 3.3 MB de schemas Office duplicados, 8 skills de UI solapadas y el
digest de 86 KB trackeado (decisión D6, catálogo HTTP).

**Corrección al informe externo**: los 7 tools de `.opencode/tools/` **no se cargan en V2** (V2
no descubre esa ruta; los tools se añaden vía plugin `ctx.tool.transform`). No son una ventaja
real hasta portarlos; el eval E21 los cuenta como archivos, no como tools vivas.

## Estado de ejecución (2026-12-06, sesión 3)

Hecho en este bloque (sin commit):

| Ítem | Estado | Evidencia |
|---|---|---|
| 7 tools inertes de `.opencode/tools/` | borrados | E21 ahora `noFiles` |
| Schemas OOXML docx+xlsx | deduplicados (−1,95 MB) | pptx conserva validate.py |
| 5 skills UI + frontend-a11y | 6 → 2 (`ui-design`, `accessibility`) | 108 → 102 skills |
| Skills a `.opencode/skills` | migradas | `catalog.js` multi-raíz; instalador 52/52 |
| `triggers:` en agentes | 68/68 | routing top-1 77%, top-3 97% |
| Router: ES→EN + meta excluidos | hecho | `route-engine.js` |

Pendiente de decisión: commit de este bloque; poda B (skills sin referencias); empaquetado F.


## Estado de ejecución (2026-12-06, sesión 4) → track D + limpieza global

### Gates que mentían: arreglados
- `counts.js`: un archivo pasado a `--check` sin marcadores ahora FALLA (antes `continue` silencioso); `.opencode/AGENTS_INDEX.md` fuera de los args de CI (no tiene bloque).
- `release-notes.js`: el heading se compara por prefijo (`## [1.2.0] - fecha` ya matchea) y con `--version` falla si la sección no existe (nunca más publica `[Unreleased]` bajo un tag).
- `validate-frontmatter.js`: ROOT por `__dirname` (no `process.cwd()`); skills desde ambos roots (`.opencode/skills` + `.agents/skills`); el patrón de links captura el DESTINO, no el texto; contadores ya no quedan en 0 con `--quiet`.
- `smoke-test.js`: check tautológico reemplazado por `node --check` sobre todos los bin; walk en Node (sin PowerShell, funciona en Linux); `knownSkills` derivado del catálogo (antes 14 hardcodeados); URLs y code fences excluidos del scan; se quitó el heurístico `rules/` (ahora es un subdir legítimo de skills).
- `embeddings.js`: `destroy()` en overflow y timeout ahora rechaza la promesa (antes colgaba `route-match --json`).
- `knowledge.js`: el patrón de "token opaco" exige mixto+digito y excluye hex puro (los SHA de git ya no se rechazan).
- `context.js`: `--files` implementado (top 20 por mtime + tamaño).
- `refresh-project.js`: ahora es shim de `project-init.js` (una sola fuente de formato; conserva `--init/--refresh/--status/--check/--dry-run`).

### Config global (fuera del repo)
- `~/.config/opencode/opencode.jsonc`: sin MCPs; `update: disable`. `rea` y `spotify` movidos a `mcp.optional.jsonc` con `SPOTIFY_CLIENT_ID` por `{env:...}`.
- Pendiente del usuario: rotar el Client ID de Spotify (estuvo en texto plano) y exportar `SPOTIFY_CLIENT_ID` si quiere reactivarlo.

### Verificación
10/10 gates verde → `measure-tokens` TOTAL 4.675 tok (boot 1.159 → catálogo 3.516 → router 0).


## Estado de ejecución (2026-12-06, sesión 5) → track 3: comandos y agentes

### Borrados (67 → 62 comandos)
`/quality-gate` (stub de 1 línea; `/verify` ya corre el loop) → `/e2e` (generación fusionada en `/e2e-run`, que ahora tiene sección "Two modes") → `/setup-mcp` (duplicaba `/mcp-on`/`/mcp-off` sobre el mismo CLI) → `/deps-audit` (duplicaba `/deps-health`) → `/skill-create` (duplicaba `/new-skill` + `self-improving`).

### Reescritos
- `/checkpoint`: antes solo imprimía un formato; ahora corre git/tests/build/lint, escribe `docs/state/checkpoint-<ISO>.md` y resume. Read-only; el veredicto sigue siendo `/verify`.
- `/security-scan`: fuera el `npx -y ecc-agentshield` sin pin. Ahora `scan-secrets.js` (tree + `--staged`) + audit del stack + revisión de `policies`/`permissions`/MCPs. AgentShield opcional, action pinneada por SHA.

### Corregidos
- `architect` vs `code-architect`: descripciones idénticas → sistema vs módulo.
- `/quick-prd`: los criterios ahora llevan `AC-NN` (los enlazan `/spec-to-tests` y `/trace`).
- `code-quality-analyzer`: modo `simplify` decía "edits allowed" con `shell: deny`.
- `prd-agent`: ejemplo de fecha `2026-06-23-1430` → `2026-06-23_1430`.
- Refs muertas: `flutter-dart-code-review`, `/harness-audit`, `/react-build`, `/react-test`, `/audit-quick` (− `/audit-report --quick`), `typescript-build-resolver` (− `build-error-resolver`), `network-config-reviewer` (marcado "not in pack").
- Docs: `COMMANDS.md` (62), `START-HERE.md` (62), `list-mcps.md`, `mcp-on.md`, `env-sync.md`, `EXAMPLES.md`.
- E13: 67 → 62 con el motivo de cada fusión.

### Verificación
10/10 gates verde → lockfile re-pineado (102+68) → `measure-tokens` TOTAL 4.683 tok.


## Estado de ejecución (2026-12-06, sesión 6) → tracks 4 y 5

### Track 4 → empaquetado
- `mergeJsonConservative`: los arrays de strings (`instructions`, `plugins`) se unen. Antes, un proyecto con su propio `instructions` nunca cargaba `.opencode/AGENTS.md` (el merge "conservador" se lo comía en silencio).
- `--prune`: respeta `agents/commands/plugins/tools` y reporta cuántos dejó; nuevo `--prune-all` para limpiarlos. Verificado con un proyecto temporal: el agente propio sobrevive.
- Exit code 1 si `errors > 0` (antes siempre 0).
- `mcpNamesOf`: soporta `mcp.servers` (V2) y el mapa plano V1.
- `detectStack`: `build.gradle` ya no implica Kotlin (mira `.kts` y `src/main/kotlin`).
- `COPY_SKIP_REL`: no copia `skills/archify/{examples,test}` (−5,4 MB por proyecto; `bin/` sí).
- `docs/PROJECT.md`: conserva el EOL original en vez de forzar CRLF.
- `installer-test`: la aserción de MCPs ya no falla cuando el pack declara 0 (52/52).

### Track 5 → tokens
- context7 a opt-in: `opencode.json` sin bloque `mcp` → boot 1.159 → 759.
- 10 skills de nicho a `disable-model-invocation` (archify, llm-as-judge, performance-budget, mcp-server-patterns, deep-research, dependency-audit, deployment-patterns, observability, environment-config, typescript-advanced-patterns): catálogo 3.524 → 2.953.
- `mcp.optional.json` v3: secretos fuera de `command` (solo `env`), `SLACK_TEAM_ID`, `fetch` por `uvx`, `status`/`replacement` por entrada.

### Verificación
10/10 gates verde → lockfile re-pineado → `measure-tokens` **TOTAL 3.712** (boot 759 → catálogo 2.953 → router 0) vs 10.987 baseline = **−66%**.


## Estado de ejecución (2026-12-06, sesión 9) → cierre 0.5.0

- `setup-mcp.js`: secretos como `{env:VAR}` (nunca el valor en disco) + lista de `export` al terminar; `promptSecret` eliminado.
- `init-opencode.js`: merge de arrays de objetos (permissions/policies) + verificación final sobre `.opencode/skills` (antes daba "advertencias" con 0 errores) + mensaje de MCPs a `/mcp-on`.
- `verification-loop`: sin Claude Code ni `set -o pipefail`; secretos con `bin/scan-secrets.js`.
- `caveman`: default `lite`.
- `measure-tokens --max=N`: gate de presupuesto; CI lo corre con `--max=4200` (dejó de ser informativo).
- `pack.json` 0.5.0 → CHANGELOG con sección 0.5.0 → `installer-test` T11 (merge) → 62/62.


## Estado de ejecución (2026-12-06, sesión 9) → lista de tareas cerrada

### Hecho
- `loop-operator`: `steps: 40` (era el único de 68 sin tope de pasos).
- 11 comandos nuevos para los agentes que no tenían atajo: `/api-mock`, `/django-review`, `/docker-review`, `/event-arch`, `/graphql-review`, `/iac-review`, `/k8s-review`, `/monorepo`, `/svelte-review`, `/test-data`, `/vue-review` (62 → 73).
- `verify-lockfile` schema v3: cada skill se pinnea como **árbol** (sha256 de todos sus archivos) → 102 skills / 423 archivos verificados (antes 102 = 8,3% de los bytes).
- Allowlist por agente completa: 56 skills no eran cargables por ningún subagente; ahora **102/102** cubiertas (solo caveman/router/self-improving quedan como meta del primary).
- `package-hooks.json` borrado (sin `package.json` raíz nunca corría).
- `archify/test` borrado (−1,4 MB, dev-only, no se instalaba).
- Docs 62 → 73 en 6 archivos + sección "Stack shortcuts" en `COMMANDS.md`.

### Decisiones
- `catalog-digest.json` se queda trackeado: es el artefacto que `measure-tokens --digest --check` valida en CI.
- Duplicación (4 parsers de frontmatter, 2 BM25, 3 detectores de stack, 3 listas de secretos): refactor pendiente, sin bug activo.
- `node_modules` ~146 MB viene de dcp; documentado `--skip-install` + quitar el plugin.

### Pendiente del usuario
- Rotar el Client ID de Spotify en el dashboard (el backup ya está redactado) y `opencode service restart`.

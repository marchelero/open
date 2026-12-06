# Handoff — remediación del pack `open` (tracks M + A + D + migración de skills)

> Fecha: 2026-12-06 · Estado: **DETENIDO por pedido del usuario** (plan de tokens por vencer).
> Nada commiteado ni pusheado. Working tree con cambios + borrados staged.
> Auditoría base: `docs/audits/2026-12-06_1830-pack-audit-experto.audit.md`

## 1. Estado verificado (gates, última corrida)

| Gate | Exit | Detalle |
|---|---|---|
| `plugins-test.js` | 0 | **41/41 PASS** (registro de hooks V2 + comportamiento) |
| `eval-static.js` | 0 | **27/27 PASS** (incluye los nuevos cases `policies` E19/E20) |
| `wiring-test.js` | 0 | WIRING OK |
| `smoke-test.js` | 0 | SMOKE TEST PASSED |
| `validate-frontmatter.js` | 0 | PASSED — frontmatter limpio |
| `measure-tokens.js --digest --check` | 0 | catalog-digest FRESH |
| `counts.js --check` | **1** | STALE: `.opencode/manual/README.md`, `.opencode/CHANGELOG.md` |
| `verify-lockfile.js` | **1** | drift (cambió `vercel-react-best-practices/SKILL.md`) |
| `lint-docs.js --dir .` | **1** | R6=4, los 4 en `docs/audits/2026-12-06_1830-...audit.md` (enlaces de ejemplo rotos) |

Nada está roto en runtime: opencode carga la config (`opencode debug config` sin warnings, 44 policies + 76 permissions) y los 4 plugins locales registran sus hooks.

## 2. Qué quedó aplicado

### M — medición honesta de tokens
- `bin/lib/catalog.js`: `promptBytes()` / `catalogPromptBytes()` (85 B + 2×nombre por skill; 5 B + nombre por agent) — el costo real de lo que opencode re-serializa en cada step.
- `bin/measure-tokens.js`: `ROOT` desde `__dirname` (ya no `process.cwd()`); `mcp.servers` (antes contaba la clave literal `"servers"`); `plugins` plural (antes leía `plugin`); catálogo con andamiaje.
- **Resultado**: catalog 4,338 → **7,835 tok** · TOTAL 7,497 → **10,994 tok**. El número anterior sub-reportaba ~80%.
- `.agents/skills/vercel-react-best-practices/AGENTS.md` (105.7 KB, riesgo de auto-inyección como instrucciones) → `references/react-best-practices-compiled.md`; `SKILL.md` actualizado.

### A — seguridad y plugins (V2 real)
- `opencode.json`: **`policies` nativos** (44 statements deny/allow: secretos `edit:*.env|*.pem|*.key|*id_rsa*` con excepción `allow` para `*.env.example|sample|template`; comandos catastróficos POSIX + Windows; `git push --force`; `DROP DATABASE/SCHEMA`) + **`permissions`** (76 statements: `ask` para `git push`, `git reset --hard`, `git clean`, `git branch -D`, `--no-verify`, `core.hooksPath`, `DROP TABLE`, `TRUNCATE`, `DELETE FROM`, `shutdown/reboot`, configs de linters). Se eliminó `"update": "disable"` (no-op a nivel proyecto).
- Plugins portados a la API V2 (`setup(ctx)` + `ctx.*.hook(...)`):
  - `stack-env.js` → `ctx.shell.hook("create.before")` (inyecta `OPENCODE_STACK_*`).
  - `cost-ledger.js` → `ctx.session.hook("context")` (acumula tokens sin doble conteo) + `ctx.session.hook("compaction")` (flush) + `ctx.event.subscribe()` best-effort.
  - `memory.js` → `ctx.session.hook("prompt")`, **default OFF** (`OPENCODE_MEMORY_AUTO=1` para activar), fail-closed en sesiones hijas/desconocidas.
  - `deps-guard.js` → `setup()` sin mapa V1 (el guard corre a nivel de módulo).
- **Borrados**: `plugins/hookify.js`, `plugins/gateguard.js`, `policy-rules.json`, `bin/lib/policy-engine.js`, `bin/lib/policy-selftest.js`, `vibeguard.config.json`.

### D — gates
- `bin/plugins-test.js` reescrito: gate de **registro de hooks en runtime** (mock ctx que graba `ctx.*.hook`) + tests de comportamiento sobre los callbacks registrados. Falla si un `setup()` devuelve un mapa V1 (la trampa que dejó todo inerte).
- `bin/eval-static.js`: kind `policy`/`confinement` → **`policies`** (valida forma de `policies`/`permissions`, statements requeridos y **orden** deny→allow); `ROOT` por `__dirname`.
- `evals/cases/static.json`: E19, E20, E22, E23, E26, E27 actualizados a la API V2.

## 3. Pendiente (en este orden)

0. **CI rojo garantizado**: `.github/workflows/ci.yml` líneas 100-107 y 158-165 siguen corriendo `node .opencode/plugins/gateguard.js --selftest` y `node .opencode/bin/lib/policy-selftest.js` (archivos borrados). Quitar esos 4 steps (2 por job). El `pre-commit` local NO los usa.
1. `lint-docs`: 4 enlaces rotos R6 en `docs/audits/2026-12-06_1830-pack-audit-experto.audit.md` (son ejemplos de enlace roto dentro del propio informe) → reescribir o mover a bloque de código.
2. `node .opencode/bin/counts.js --update README.md .opencode/README.md .opencode/manual/README.md .opencode/CHANGELOG.md .opencode/AGENTS_INDEX.md` (plugins locales 6 → 4).
3. `node .opencode/bin/verify-lockfile.js --fix` (re-pin tras el cambio de `SKILL.md`).
4. `bin/setup-mcp.js`: secretos solo vía `${env:VAR}`, nunca en `command`; modo no-interactivo.
5. Skill `verification-loop`: usar `scan-secrets.js`, quitar `set -o pipefail` y el framing Claude Code. Borrar skill `vercel-web-design` (ordena obedecer una URL fetcheada) y repuntar `.opencode/commands/ui-review.md`.
6. **Migración de skills** `.agents/skills` → `.opencode/skills` (ruta nativa V2): ~78 referencias en 11 archivos; constantes `SKILLS_DIR` en `build-skills-index.js:18`, `counts.js:29`, `eval-static.js:214`, `validate-frontmatter.js`, más `init-opencode.js`, `smoke-test.js`, `measure-tokens.js`, `context.js`, `project-init.js`, `scaffold-new-skill.js`, `build-agents-index.js`. Después: re-pin de `skills-lock.json` + `catalog-digest.json` + `counts --update`.
7. Re-ejecutar la batería completa (8 gates + `plugins-test`).

## 4. Explícitamente NO tocado (fuera de lo aprobado)

- Track B (poda de skills/agentes: 62 skills sin referencias, colisiones, 11 agentes huérfanos), Track E (router: 27% top-1, `triggers:` en agentes), Track F (empaquetado: 12.5 MB, archify 7.7 MB, HTTP skill catalog).
- `.opencode/tools/*.ts` (7 tools, 888 líneas: **no se cargan en V2**, nadie las usa) y `plugins/lib/changed-files-store.ts`; `package-hooks.json`; `mcp.optional.json` (flags CLI erróneos, sin pinear); `docs/reports/open-pack-architecture.{html,json}` (792 KB trackeados).
- Config global `~/.config/opencode/`: MCP `rea` (229 tools) y `spotify` (131 tools, **client id en plaintext**, scope write) activos en todo proyecto + `service.json` con password en texto plano. Recomendación: sacarlos del global o deny con `policies` `mcp.use`; rotar el client id.

## 5. Riesgos a revisar antes de seguir

- Los `policies` son **deny duros** (no se pueden saltar con "Allow always"). Si algún patrón está de más, bloquea trabajo legítimo: revisar `edit:*.key` (¿proyectos con archivos `.key` legítimos?), `shell:format ?:`, `shell:* > /dev/sd*`, `shell:git push -f*`.
- Los patrones son **globs, no regex**: no cubren todas las variantes de orden de flags (`rm -r -f /`, `del /q /s`) ni de mayúsculas. Cobertura menor que el motor anterior, a cambio de ser nativo y sí funcionar.
- `cost-ledger`: los nombres de eventos del bus (`session.idle`, `message.updated`) no están verificados en runtime V2; el camino garantizado es `context` + `compaction`. El gate prueba el registro, no que el bus emita esos nombres.
- `memory.js` cambió de default ON a **OFF**: si alguien lo usaba, hay que exportar `OPENCODE_MEMORY_AUTO=1`.

## 6. Rollback

Nada commiteado. Para volver atrás:

```bash
git restore --staged .
git checkout -- .
# o: git stash -u
```

Los borrados staged (`hookify.js`, `gateguard.js`, `policy-rules.json`, `policy-engine.js`, `policy-selftest.js`, `vibeguard.config.json`) se recuperan con `git checkout HEAD -- <ruta>`.

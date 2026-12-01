# Pack Review — estado frente a opencode v2.3.0

- Fecha: 2026-11-30
- Alcance: `D:\dev\2026\open` (pack `open`) + config global `~/.config/opencode`
- Modo: solo análisis. Ningún archivo del pack fue modificado.
- Runtime: `opencode v2.3.0`, branch `v2` (limpio, sincronizado con `origin/v2`, HEAD `19ecedd`)

---

## 1. Estado verificado (todo verde)

| Check | Resultado |
|---|---|
| `smoke-test` | 21 passed / 0 failed |
| `wiring-test` | 8 passed / 0 failed |
| `validate-frontmatter` | 550 passed / 0 failed |
| `measure-tokens` | boot 1.527 · catalog 5.128 · router 1.764 · **TOTAL 8.419** (cap boot 2.000: GREEN) |
| `git status` | limpio |
| Plugins locales | 5 cargan (`opencode plugin list` los lista como `local`) |

El trabajo del reporte anterior (`2026-11-30_pack-review-plugins-tokens-graphify`) está commiteado y sostiene
la reducción de −45% de tokens fijos. Nada de eso se rompió con las actualizaciones.

---

## 2. Hallazgos P1 — cosas que hoy no hacen lo que el pack cree

### 2.1 `compaction.tail_turns` se ignora en V2

`opencode.json:17-20` declara `tail_turns: 2`. En V2 ese campo está deprecado y **se descarta**:

- Schema: `compaction.tail_turns` → `"deprecated": true`.
- Docs (migrate-v1 → *Accepted but unsupported fields*): "`compaction.tail_turns` and `compaction.prune`: V2 uses
  `compaction.keep.tokens` and checkpoint-based compaction instead".
- `opencode debug config` confirma que el config mergeado solo conserva `{"auto": true}`.

Efecto: la retención tras compactar ya no son 2 turnos; la decide el presupuesto de tokens por defecto.
Si el pack dependía de ese comportamiento, cambió en silencio.

**Fix:** `"compaction": { "auto": true, "keep": { "tokens": 12000 } }` (ajustar el número al gusto).

### 2.2 Dos plugins externos fallan en cada boot

```
~/.local/share/opencode/log/opencode.log
level=WARN msg="failed to load plugin" target=opencode-vibeguard
level=WARN msg="failed to load plugin" target=opencode-pty
(última ocurrencia: 2026-12-01T03:46:30Z)
```

Están en caché y no declarados en ningún `opencode.json`:

- `~/.cache/opencode/npm/opencode-pty@latest/…`
- `~/.cache/opencode/npm/opencode-vibeguard@latest/…`
- `~/.cache/opencode/packages/opencode-pty{,@latest}/…`
- `~/.cache/opencode/packages/opencode-vibeguard{,@latest}/…`

El reporte anterior los había movido a `%TEMP%`, pero reaparecieron (la UI del desktop los reinstala).
`opencode plugin list` **no** los muestra, así que `opencode plugin remove` no los va a encontrar:
el fix real es borrar/renombrar esos 4 directorios de caché (requiere confirmación explícita).

Nota: `opencode-pty` es redundante (la app trae PTY nativo) y `opencode-vibeguard` ya está `enabled: false`
en `vibeguard.config.json`; `hookify.js` cubre el bloqueo de secretos.

### 2.3 `tool_output` demasiado agresivo

`opencode.json:13-16` → `max_lines: 60`, `max_bytes: 4096`. El default de V2 es **2000 / 51200**.

Durante esta misma revisión el límite cortó 6 veces salidas útiles (`git log`, listados, secciones de docs),
forzando re-lecturas con `offset` → más tokens y más turnos que el ahorro que busca.
`tool_output` sí es campo soportado en V2; el problema es el valor.

**Fix sugerido:** `max_lines: 200`, `max_bytes: 16384`. Sigue habiendo volcado a disco y truncado, pero deja
de partir salidas normales.

### 2.4 `snapshot: false` deja el pack sin undo

`opencode.json:6` → normaliza a `snapshots: false`. Undo/revert dejan de restaurar archivos.
En un pack que ejecuta `rm`, `git reset` y edits masivos, esto elimina la red de seguridad principal.
Decisión consciente o accidente heredado de V1: conviene revisarla.

---

## 3. Hallazgos P2 — deprecaciones que funcionan por shim

V2 normaliza sin warning (docs: "You may keep these fields in V1 syntax. OpenCode normalizes them without warning"),
pero el shim no es eterno y hoy ya hay un campo que se descarta (2.1).

`opencode debug config` muestra la traducción real:

| `opencode.json` hoy | V2 nativo | Estado |
|---|---|---|
| `"plugin": ["@tarquinen/opencode-dcp"]` | `"plugins": [...]` | deprecado, normaliza |
| `"permission": { "skill": "allow" }` | `"permissions": [{ "action": "skill", "resource": "*", "effect": "allow" }]` | deprecado, normaliza |
| `"autoupdate": false` | `"update": "disable"` | deprecado, normaliza |
| `"snapshot": false` | `"snapshots": false` | deprecado, normaliza |
| `"mcp": { "context7": { "type": "local", ... } }` | `"mcp": { "servers": { ... } }` + `"disabled"` en vez de `"enabled"` | normaliza |

### 3.1 Los 68 agentes usan frontmatter V1

Todos: `mode`, `permission: { bash|glob|grep|read: allow }`, y en algunos `tools`/`bash`.
Docs: "V1 agent frontmatter is deprecated but still translated automatically".
Acciones V1 renombradas en V2: `bash`→`shell`, `task`→`subagent`, `write`/`patch`→`edit`.

**Fix:** script de migración (o extender `validate-frontmatter.js` para aceptar solo forma V2 y migrar en lote).
Un archivo que usa `permissions`/`system`/`disabled` se lee como V2, así que la migración es por archivo, no global.

### 3.2 El instalador propaga la config V1

`init-opencode.js:642` copia/mergea `opencode.json` del pack tal cual. Cada proyecto nuevo hereda
`plugin`/`permission`/`snapshot`/`mcp` en formato V1. Arreglar el origen antes de tocar el instalador.

### 3.3 Cambio de defaults de seguridad en V2

- **`external_directory` ahora está permitido por defecto** (V1 preguntaba). El pack predica lo contrario en
  `AGENTS.md` § Security. Agregar:
  `{ "action": "external_directory", "resource": "*", "effect": "ask" }`.
- **Todos (`todo`) vienen apagados** por defecto en V2 (`experimental.todo`). Hoy el pack no usa `todowrite`
  (0 referencias), así que no rompe nada; solo no está disponible.
- **`subagent_depth` top-level se ignora** → usar `experimental.subagent_depth`. Con el default (1), un subagente
  no puede lanzar otro. `audit-orchestrator` es `mode: subagent` pero no despacha, así que hoy no molesta.

### 3.4 V2 ya trae motor de policies nativo

`policies` (docs `/policies`) es binario, nunca pregunta, y no se puede desactivar desde el repo.
El pack mantiene `policy-rules.json` + `hookify.js` con su propio motor. Hay solapamiento; no es urgente,
pero a mediano plazo conviene decidir cuál es la fuente de verdad para no tener dos listas de reglas.

---

## 4. Hallazgos P3 — higiene

| # | Hallazgo | Evidencia | Acción |
|---|---|---|---|
| 1 | `@opencode-ai/plugin` atrasado | proyecto 1.17.11, global 1.17.9, latest **1.19.6** | subir ambos |
| 2 | DCP con dos copias | `plugin list` dice 3.2.0; `.opencode/node_modules` tiene 3.1.14; latest 3.2.1 | unificar |
| 3 | MCP global sin pin | `@novalux12/spotify-mcp@latest` en `~/.config/opencode/opencode.jsonc:25` | pin de versión |
| 4 | Client ID hardcodeado en config global | `SPOTIFY_CLIENT_ID` en `opencode.jsonc:28` | env var (regla del pack) |
| 5 | CI no corre en `v2` | `.github/workflows/ci.yml`: `push: branches: [main]` | agregar `v2` |
| 6 | Docs desactualizadas | `.opencode/README.md:47` ("desktop 1.19.0"), `:49` (`opencode debug skill`; hoy es `debug agents`/`debug config`), "reinicia opencode" (V2 recarga en caliente) | refresh |
| 7 | Skills en ruta de compatibilidad | 108 skills en `.agents/skills` (V2 lo soporta como *Project compatibility*; preferido: `.opencode/skills`) | migración planificada |
| 8 | `archify` duplicado | global `~/.agents/skills/archify` + pack; gana el del proyecto | aceptable, documentar |
| 9 | Token fijo restante | catalog 5.128 tok = 176 descripciones (108 skills + 68 agents) | archivar ~40 skills de stacks no usados ≈ −1k tok |

---

## 5. Plan propuesto

### Lote A — arreglos reales (bajo riesgo, ~30 min)

1. `opencode.json`: `compaction.keep.tokens`, `tool_output` 200/16384, `snapshots` según decisión.
2. Borrar las 4 carpetas de caché de `opencode-pty` / `opencode-vibeguard` (con confirmación).
3. Migrar `opencode.json` a la forma V2 completa (`plugins`, `permissions`, `update`, `snapshots`, `mcp.servers`).
4. Agregar `{ action: "external_directory", resource: "*", effect: "ask" }`.
5. `npm i @opencode-ai/plugin@1.19.6` en `.opencode/` y en `~/.config/opencode/`.

### Lote B — deuda estructural (medio)

6. Script de migración de frontmatter V1→V2 para los 68 agentes + gate en `validate-frontmatter.js`.
7. `ci.yml`: correr también en `v2`.
8. Refresh de `.opencode/README.md` y del comentario de `ci.yml` (habla de `>=1.14`).

### Lote C — opcional / estratégico

9. Archivar skills de stacks no usados en `.agents/skills/_archive/` (−1k tok fijos).
10. Decidir si el policy engine propio se reemplaza por `policies` nativo.
11. Evaluar migración de `.agents/skills` → `.opencode/skills`.

---

## 6. Comandos de verificación post-cambio

```bash
opencode debug config            # confirmar que ya no normaliza nada
opencode plugin list             # 6 plugins, sin rojos
node .opencode/bin/measure-tokens.js
node .opencode/bin/smoke-test.js
node .opencode/bin/validate-frontmatter.js
node .opencode/bin/wiring-test.js
node .opencode/bin/lint-docs.js --dir .
```

Criterio de aceptación: mismo battery verde, `TOTAL` ≤ 8.419 tok, y `opencode.log` sin `failed to load plugin`.

---

## 7. Aplicado (2026-12-01)

Todo el Lote A y B, más los arreglos de tooling que aparecieron al correr el battery.

| Área | Cambio |
|---|---|
| `opencode.json` | Forma V2 completa: `plugins`, `permissions[]`, `update`, `snapshots: true`, `mcp.servers`, `compaction.keep.tokens`, `tool_output` 200/16384 |
| Seguridad | Regla `external_directory → ask`; los 68 agentes ya no anulan el `read *.env → ask` |
| Agentes (68) | `permission:` → `permissions:`; `bash`→`shell`; `write`/`edit`→`edit`; se quitaron allows redundantes |
| Tooling | `validate-frontmatter` rechaza V1; `wiring-test` W8 en V2; `scaffold-new-agent` genera V2; `setup-mcp` escribe `mcp.servers`+`environment`; `init-opencode` normaliza `mcp` |
| Deps | plugin 1.19.6 (proyecto y global), DCP 3.2.1, `engines.node >=20` |
| Global | `mcp.servers`, `spotify-mcp` pinneado a 3.1.1 |
| Plugins rojos | `opencode-pty@latest` y `opencode-vibeguard@latest` fuera de caché (backup en `%TEMP%`) |
| CI | Rama `v2` + Node 20 |
| Lockfile | `skills-lock.json` re-pinneado (estaba desfasado desde el commit anterior) |
| Docs | README, ARCH, SURFACES, START-HERE, `/pack-doctor` |

### Battery final

| Check | Resultado |
|---|---|
| `counts --check` | PASS |
| `validate-frontmatter` | 550 / 0 fail |
| `verify-lockfile` | CLEAN |
| `catalog-digest --check` | FRESH |
| `smoke-test` | PASSED |
| `lint-docs` | 0 issues (501 .md) |
| `wiring-test` | 8 / 8 |
| `installer-test` | 52 / 52 |
| `eval-static` | 27 / 27 |
| self-tests | gateguard 33/33 · stack-env 22/22 · policy OK |
| `measure-tokens` | 8.419 fijos · boot 1.527 (GREEN) |

### No aplicado (decisión, no olvido)

- **Archivar skills de stacks no usados (C9)**: sin datos de uso reales; borrar capacidad por ~1k tok no se justifica.
- **Reemplazar `policy-rules.json` por `policies` nativo (C10)**: el motor propio está probado (self-test OK) y el nativo
  es más nuevo; conviene comparar antes de migrar.
- **Mover `.agents/skills` → `.opencode/skills` (C11)**: `.agents/skills` es ruta de compatibilidad oficial, no deprecada.
- **`rea-agents` 6.8.0 → 7.0.0**: no se tocó para no romper el MCP que hoy funciona.


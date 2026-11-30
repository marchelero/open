# Pack Review — Plugins rojos, consumo de tokens y Graphify

- Fecha: 2026-11-30
- Alcance: `D:\dev\2026\open` (pack `open`), config global `~/.config/opencode`
- Modo: revisión (sin cambios aplicados, sin commits)

---

## 1. Plugins en rojo (2)

### Evidencia

`~/.local/share/opencode/log/opencode.log`:

```
level=WARN msg="failed to load plugin" target=opencode-vibeguard
cause="PluginModule.LoadError: Plugin must export a default definition with an id and an effect or setup function."

level=WARN msg="failed to load plugin" target=opencode-pty
cause="PluginModule.LoadError: Plugin must export a default definition with an id and an effect or setup function."
```

Origen: `~/.cache/opencode/npm/opencode-vibeguard@latest/...` y `~/.cache/opencode/npm/opencode-pty@latest/...`
(instalados desde la UI, no declarados en `opencode.json` del proyecto ni en el global).

### Diagnóstico

| Plugin | Versión instalada | Última publicada | Export | Estado |
|---|---|---|---|---|
| `opencode-vibeguard` | 0.1.0 | 0.1.0 (2026-02-28) | CJS/legacy | Incompatible con loader v2 |
| `opencode-pty` | 0.3.6 | 0.4.0 (2026-09-18) | `export { PTYPlugin, server }` (función) | Incompatible con loader v2 |

El loader v2 exige `export default { id, setup|effect }`. Ambos plugins exponen la API v1
(`server = async (ctx) => hooks`), por eso quedan en rojo aunque el paquete esté instalado.

Comprobación adicional: `opencode-pty@0.4.0` sigue sin `default export`
(`dist/index.js` → `export { PTYPlugin } from "./src/plugin.js"`), así que actualizar no lo arregla.

### Contexto

- Los 5 plugins locales (`cost-ledger`, `deps-guard`, `gateguard`, `hookify`, `stack-env`) **cargan bien**
  a las 06:59 en este proyecto. El fallo es solo de esos 2 paquetes externos.
- `opencode-pty` es redundante: la app ya trae binarios nativos
  (`~/.cache/opencode/bin/opencode-pty/0.5.2-*`, `0.6.0-*`).
- `opencode-vibeguard` ya está desactivado en `.opencode/vibeguard.config.json` (`enabled: false`),
  y `hookify.js` cubre parte del bloqueo de secretos.

### Opciones de arreglo (elegir una)

1. **Desinstalar ambos** desde la UI de plugins (recomendado). Limpia el rojo y no pierde funcionalidad real.
2. **Borrar la caché** `~/.cache/opencode/npm/opencode-vibeguard@latest` y `.../opencode-pty@latest`
   (destructivo: requiere confirmación explícita).
3. **Shim local** `plugins/pty-shim.js` que importe el paquete legacy y exporte `{ id, setup }`.
   Solo si realmente se necesita el PTY del plugin (hoy no: la app ya lo trae).

---

## 2. Consumo de tokens

### Medición actual (`node .opencode/bin/measure-tokens.js`)

```
CURRENT
  boot     : ~1527 tok  (AGENTS.md 907 + MCP 1×400 + plugins 220)
  catalog  : ~6770 tok  (176 descripciones, 27.078 bytes)
  router   : ~7084 tok  (.agents/skills/router/SKILL.md, 28.337 bytes)
  TOTAL    : ~15381 tok
BASELINE (HEAD): ~15277 tok  → SAVINGS: -1%
BOOT vs cap 2000: GREEN
```

### Desglose real del catálogo

| Bloque | Ítems | Bytes | ~Tokens |
|---|---|---|---|
| Skills (`description`) | 108 | 18.880 | ~4.720 |
| Agents (`description`) | 68 | 8.246 | ~2.062 |
| Commands (`description`) | 64 | 12.204 | ~3.051 (on-demand, no en system prompt) |

Distribución de longitud de descripciones de skills:
`50-100: 23 · 100-150: 34 · 150-200: 19 · 200-300: 22 · 300-500: 9 · >500: 1`
Mediana ≈ 175 caracteres. Las más largas: `intent-driven-development` (504 B),
`design-system` (433 B), `contract-first` (407 B), `accessibility` (338 B).

### Hotspots (orden de impacto)

1. **`router/SKILL.md` = 7.084 tok por dispatch.**
   Contiene el catálogo completo de 68 agents + 108 skills (líneas 112–326), que ya viajan en el
   system prompt nativo y en `.opencode/catalog-digest.json`. Es duplicación pura.
2. **Catálogo de 108 skills = 4.720 tok fijos en cada request.**
   Muchas son de stacks que no se usan a diario (django, kotlin, rust, cpp, java, spring, dotnet,
   golang, swift, vue, svelte, angular, flutter, nestjs, fastapi, clickhouse, turso…).
3. **68 agents = 2.062 tok.** Descripciones largas para agentes que casi nunca se despachan.
4. **MCP**: solo `context7` (400 tok) en el proyecto. `rea` (229 tools) y `spotify` (131 tools) son
   globales y ya están comprimidos por Code Mode (`none shown`), así que no listan esquemas.
5. **`tool_output`** ya está ajustado: 60 líneas / 4.096 bytes. Correcto.
6. **DCP** (`dcp.json`): `minContextLimit 80000`, `maxContextLimit 160000`, `nudgeFrequency 10`,
   `turnProtection.turns 2`, dedup + purgeErrors activos. Config razonable, se puede apretar.

### Qué recomienda la industria (fuentes 2026)

- **Caché de prompt**: el costo escala con el tamaño del contexto; cada request reenvía todo.
  Mantener modelo estable y prefijo de instrucciones estable (cambiar de modelo rompe la caché).
- **Model routing**: tareas simples y subagentes (`explore`, `general`) a un modelo barato.
- **Menos contexto enviado**: catálogos cortos, instrucciones scoped, MCP solo lo necesario.
- **Sesión nueva por tarea**: una sesión que mezcla bugfix + feature + docs arrastra las tres historias.
- **Tool output acotado** (ya aplicado).
- **Code graph local** (Graphify): responde preguntas estructurales con un subgrafo acotado en vez
  de abrir archivos completos.

Fuentes: LeanOps "OpenCode Token Usage: See It and Cut It in V2" (2026-11),
UICuts "How to Reduce Token Usage in OpenCode" (2026-07),
Graphify "How to reduce token usage in AI coding agents" (2026-07),
Anthropic "Effective context engineering for AI agents".

### Plan de optimización propuesto (sin perder capacidades)

| # | Acción | Ahorro estimado | Riesgo |
|---|---|---|---|
| 1 | Router: borrar los catálogos duplicados (agents/skills); dejar triggers + proceso + pairing | −5.500 tok/dispatch | Bajo: el catálogo nativo sigue disponible |
| 2 | Cap de `description` a ~110 caracteres con formato "Use when…" | −1.900 tok fijos | Bajo: mantiene triggers |
| 3 | Archivar skills de stacks no usados en `.agents/skills/_archive/` (mover, no borrar) | −1.000 a −1.500 tok | Bajo, reversible |
| 4 | Acortar descripciones de agents a ~90 caracteres | −600 tok | Bajo |
| 5 | Subagentes `explore`/`general` a modelo barato | −30 a −60% en exploración | Bajo |
| 6 | DCP: bajar `maxContextLimit` a ~100k y `nudgeFrequency` a 6 | Menos contexto reenviado | Medio: compacta antes |
| 7 | Regla de sesión nueva por tarea + no cambiar de modelo a mitad | Evita arrastre de historial | Ninguno |

Resultado esperado: de ~15.4k fijos a **~6–7k** (−55/−60%), conservando agents, skills y comandos.

---

## 3. Graphify (lo que te recomendaron)

### Qué es

Graphify (Graphify Labs, YC S26) construye un **grafo de código local** con tree-sitter
(~40 lenguajes + SQL/Postgres/Terraform + Markdown, PDF y Office). Nodos = archivos, funciones,
clases; aristas = llamadas, imports, herencia. Cada arista se marca `EXTRACTED` o `INFERRED`.
Salida: `graphify-out/graph.json`.

### Cómo reduce tokens

- El parseo corre en tu máquina, sin modelo → construir el grafo cuesta 0 tokens.
- El agente consulta el grafo en vez de explorar a ciegas:
  - `graphify query "..."` → subgrafo acotado, **cap por defecto 2.000 tokens** (`--budget`)
  - `graphify path "A" "B"` → camino entre símbolos
  - `graphify explain "X"` → concepto + vecinos
  - `graphify affected "X"` → impacto de un cambio
- Evita el bucle `grep → abrir archivos → leer imports irrelevantes` que se queda en el contexto
  y se reenvía en cada turno.

### Instalación / datos prácticos

- Open source Apache 2.0: `github.com/Graphify-Labs/graphify`
- PyPI: **`graphifyy`** (doble y). `uv tool install graphifyy` — `uvx graphify` NO existe.
- También MCP server (local o `https://api.graphify.com/mcp`) y versión hosted `app.graphify.com`.
- Bench propio: `graphify benchmark` compara tokens del grafo vs leer todos los archivos.

### Caveat honesto (benchmark independiente)

Quang Rau (2026-10-22) lo probó en un juego propio:
- Tan correcto como `rg`, **pero no más barato** en un codebase pequeño, más lento y con algunas
  llamadas faltantes.
- El matching es por **nombre de nodo (keyword), sin embeddings** → encuentra nombres, no significado.
- Veredicto del autor: "es un buen mapa, no un reemplazo del search".

### ¿Te sirve a ti?

- **Para este pack (`open`)**: poco. El costo fijo es el system prompt (catálogo + router), no la
  exploración. Graphify no toca eso.
- **Para tus repos de app** (Flutter/TS, multi-archivo): sí, cuando la sesión hace exploración
  estructural ("qué rompe si cambio X", "quién llama a Y"). Ahí el cap de 2.000 tokens gana.
- **Alternativa distinta**: Graphiti (Zep) es un grafo temporal de *memoria* entre sesiones
  (entidades, hechos con vigencia). Resuelve otro problema y es más pesado (necesita Neo4j/FalkorDB
  y llamadas al modelo para construir). Para memoria del pack ya tienes `docs/sessions/` + DCP.

Recomendación: probarlo en un repo de código real con `graphify benchmark` antes de integrarlo al pack.

---

## 4. Aplicado (2026-11-30)

### 4.1 Plugins rojos

- `opencode-vibeguard@latest` y `opencode-pty@latest` movidos fuera de la caché de plugins a
  `C:\Users\Marcelo\AppData\Local\Temp\opencode\plugin-backup-<ts>\` (no se borraron).
- Solo queda `@tarquinen/opencode-dcp` en `~/.cache/opencode/npm`.
- Ningún `opencode.json` los declaraba, así que no hay que editar config.

### 4.2 Optimización de tokens

| Bloque | Antes | Después | Δ |
|---|---|---|---|
| boot | 1.527 | 1.527 | 0 |
| catalog | 6.770 | 5.128 | −1.642 |
| router | 7.084 | 1.764 | −5.320 |
| **TOTAL fijo** | **15.381** | **8.419** | **−45%** |

Cambios:
1. `router/SKILL.md`: 28.337 B → 7.056 B. Se eliminaron los catálogos duplicados de agentes y
   skills (ya están en el system prompt y en `catalog-digest.json`); se mantuvieron triggers,
   proceso de routing, ejemplos, anti-patrones e integración con `route-match.js`.
2. Descripciones de skills/agents/commands: tope de 180 caracteres cortando solo en límites de
   frase (nunca a mitad de oración). 90 archivos, −10.504 B.
3. Regenerados: `catalog-digest.json`, `AGENTS_INDEX.md`, `skills/INDEX.md`.

Verificación:
- `measure-tokens`: TOTAL 8.419 (−45%), boot GREEN.
- `route-match --eval`: top1 87%, top3 100% → **PASS** (umbral 15 pts / 80%).
- `smoke-test`: 21 passed / 0 failed.
- `validate-frontmatter`: 550 passed / 0 failed.
- `wiring-test`: 8 passed / 0 failed.
- `lint-docs`: 0 issues.

### 4.3 Graphify — prueba real en `D:\dev\2026\3dCal`

Instalado `graphifyy` 0.9.123 en un venv temporal (`%TEMP%\opencode\graphify-venv`), sin tocar
el Python global.

```
graphify extract . --code-only
→ 9.956 nodos, 13.514 aristas, 189 comunidades  (256 archivos Dart)
```

Mediciones:
- `graphify benchmark`: corpus naive 663.733 tok vs ~1.784 tok por query → **372x**.
  (Compara contra leer TODO el corpus; un agente real lee 2-3 archivos, no 500k palabras.)
- Query real ("how is the batch discount calculated"): 10.484 chars ≈ 2.6k tok, con 44 nodos.
  Las 3 fuentes implicadas (`batch_discount_resolver`, `batch_lot_composer`, `calculation_engine`)
  suman 30.789 B ≈ 7.7k tok → la query ahorra ~3x frente a leerlas.
- `graphify affected "CalculationEngine"`: 293 chars ≈ **73 tok** para el mapa de impacto completo.
- `graphify explain "BatchDiscountResolver"`: 368 chars ≈ **92 tok**.

Conclusión: el valor real está en `affected`/`path`/`explain` (impacto estructural barato), no en
`query`, que es comparable a leer 2-3 archivos. El `--budget` es blando: si todos los nodos caben,
devuelve más que el presupuesto.

Artefactos creados en el repo probado: `D:\dev\2026\3dCal\graphify-out\` (sin trackear).
Soporta `graphify install --platform opencode` para registrar el skill nativo.

## 5. Estado general

- `smoke-test` 21/21 · `wiring-test` 8/8 · `validate-frontmatter` 550/550 · `lint-docs` 0 · `route-eval` PASS.
- Los 5 plugins locales cargan correctamente (dual API v1/v2).
- Cambios sin commitear: 94 archivos + este reporte.

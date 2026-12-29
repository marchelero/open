# open — pack portátil de agentes para opencode

**Un equipo completo de agents, commands y skills que convierte a opencode en un flujo de desarrollo guiado por especificación y verificado en cada paso.**

No es una aplicación: es configuración + prompts + herramientas que se copian a cualquier proyecto. Los CLIs usan solo el estándar de Node (cero dependencias).

Aplicado a tu día a día, el pack cubre **cuatro prácticas** a la vez:

| Práctica | Cómo la cubre |
|---|---|
| **Spec-driven** | Especificar antes de construir y demostrar al cerrar: `/prd` → `/threat-model` → `/spec-lint` → `/plan` → `/tasks` → `/verify` → `/audit-report` → `/definition-of-done` |
| **Context engineering** | Las skills se cargan **solo cuando hacen falta**; `AGENTS.md` se mantiene corto para no inflar cada turno |
| **Verification gate** | 9 verificadores automáticos (CI en Windows + Linux) que no dejan pasar una regresión |
| **Eval-driven** | Un dataset de invariantes de comportamiento (`eval-static`) que protege las reglas del pack |

<!-- COUNTS-START -->
## Counts

> Auto-managed by `.opencode/bin/counts.js`. Do not edit by hand.
> Regenerate: `node .opencode/bin/counts.js --update <files...>`

- **68** agents (.opencode/agents)
- **73** commands (.opencode/commands)
- **106** skills (.opencode/skills)
- **27** native CLIs (.opencode/bin)
- **0** npm plugins + **4** local plugin(s)
- **1** active MCPs + **12** optional MCP(s)
<!-- COUNTS-END -->

## Qué hace

Especificar antes de construir, y demostrar con evidencia que lo construido cumple.

| Componente | Función |
|---|---|
| **Agents** | *Quién* hace el trabajo: roles especializados (`code-reviewer`, `security-reviewer`, `build-error-resolver`, `tdd-guide`, revisores por lenguaje, `architect`, `manual-writer`...) |
| **Commands** | *Qué escribes tú*: `/prd`, `/plan`, `/tasks`, `/verify`, `/route`... El `AGENTS.md` global obliga a pasos verificables |
| **Skills** | *Conocimiento que se carga solo cuando hace falta*: patrones, checklists, marcos. No ocupan contexto permanente |
| **CLIs** | *La máquina que valida*: frontmatter, prosa, wiring, smoke, conteos, integridad, instalación, tokens y routing |
| **MCPs / plugins** | Conexiones externas: **Context7 activo por defecto**; 12 en opt-in (`playwright`, `anydoc`, `supabase`, `stripe`...) con `/mcp-on <name>` |
| **Oficina pixel art** | *Cómo se ve el trabajo*: app de escritorio opcional, read-only y cero tokens, que dibuja la actividad real de OpenCode como una oficina pixel art animada (Jefe sin avatar con órdenes por teléfono, jefes y agentes con nombre/cargo, pasantes que salen caminando, áreas con sillas, 3 modelos y close-up con manos en primera persona) |

## Oficina pixel art (opcional, cero tokens)

El pack incluye un visualizador de escritorio que **no se carga en el contexto del modelo**: vive en `.opencode/office/`, no toca agents/commands/skills/plugins ni `opencode.json`, y no suma tokens de arranque. Se conecta en solo lectura al servicio local de OpenCode (o corre en modo demo offline) y abre una ventana pixel art animada en Debian/Windows: 3 modelos con layout adaptativo, zonas detalladas e iluminadas, jefes IA con escritorio ejecutivo, laptops y telefonos en todos los escritorios, Jefe sin avatar ni escritorio, personajes con nombre, cargo y apariencia coherente, pasantes por lote que archivan documentos y visitan biblioteca/robot para write/read/shell, carrito archivador recorriendo la oficina, operador robot con escritorio-terminal y close-up robotico, boton reiniciar con nuevos nombres/aspecto, sillas, dialogos, close-up con PC y calculos al pensar, manos sobre objetos, acompanante/llamada al charlar, pasillo al caminar y fondos por zona; suma modo foto accesible, zoom/pan, busqueda, filtros, zonas, atajos con guarda, teclado en canvas, tema automatico, PNG, metricas/MEM, render cacheado en un rAF, close-up 30fps, Trusted Types/CSRF/redaccion de secretos, SSE deduplicado con tope, poda de sesiones y soak test.

```bash
node .opencode/office/office.js          # oficina en vivo
node .opencode/office/office.js --demo   # demo offline
```

Ver [`.opencode/office/README.md`](.opencode/office/README.md) para flags, acciones, privacidad y arquitectura.

## Cómo empezar

### 1. Instala el pack en tu proyecto

Requisito único: **Node.js 18+** en el PATH.

```bash
# Windows / Linux / macOS — en la carpeta del proyecto:
node init-opencode.js --project-path "C:\mi-proyecto"

# o en el directorio actual:
node init-opencode.js
```

El instalador **detecta el stack** del proyecto (`package.json` → node, `pyproject.toml` → python, `pubspec.yaml` → flutter...) y **descarta los agents de lenguajes que no aplican** (las skills se conservan todas). Es **idempotente**: repetirlo actualiza sin duplicar ni pisar tu config.

#### Actualizar un proyecto que ya tiene el pack

Volver a correr el instalador **reemplaza** los archivos del pack por la versión nueva y **conserva tus skills** (las propias del proyecto se detectan y se reportan). Además limpia los obsoletos de una versión vieja:

- **Con manifest** (`.opencode/.pack-manifest.json`, lo escribe cada instalación): el borrado de archivos obsoletos es automático.
- **Sin manifest** (una versión anterior a esta feature): una pasada con `--prune` limpia los obsoletos de `.opencode/` (agents/commands incluidos). Nunca toca `.opencode/skills/`, `docs/`, ni tu `opencode.json`/`.gitignore`.

```bash
node init-opencode.js --project-path "C:\mi-proyecto" --prune
```

#### Skills que quedaron en `.agents/skills` (instalaciones viejas)

Hasta la v0.4 el pack copiaba sus skills a `.agents/skills`. Desde v0.5 viven en `.opencode/skills` (ruta nativa de opencode V2), así que una copia vieja queda **tapada**: la nativa gana, pero ocupa disco y puede confundir al modelo. Al reinstalar:

| Qué encuentra | Qué hace |
|---|---|
| Skill registrada en el manifest como `.agents/skills/...` | La **borra** (prueba de que la instaló el pack) |
| Mismo nombre que una del pack, sin manifest | **Avisa**; con `--migrate-skills` la mueve a `.agents/.migrated-skills/<fecha>/` (recuperable) |
| Nombre que el pack no tiene | Es **tuya**: se conserva y se reporta (se anuncia y `/route` la puntúa) |

```bash
node init-opencode.js --project-path "C:\mi-proyecto" --migrate-skills
```

Si tu skill propia tiene el **mismo nombre** que una del pack, gana la del pack. Renombrala (`name:` del frontmatter) o movela a `.opencode/skills/` para que sea la tuya.

### 2. Arranca opencode

```bash
cd C:\mi-proyecto
opencode .
```

### 3. Empieza a trabajar

| Si... | Escribe |
|---|---|
| no sabes por dónde empezar | `/route "lo que quiero, en lenguaje normal"` |
| es una feature nueva | `/flow-feature "…"` |
| es un bug reproducible | `/flow-bugfix "pasos"` |
| es una pregunta normal | **nada** — se responde directo |

> **`/route` es read-only**: recomienda, no ejecuta. Te dice qué escribir y lo lanzas tú.

## El ciclo SDD (Spec-Driven Development)

```text
/prd ─► /threat-model ─► /spec-lint ─► /plan ─► /tasks ─► implementar
                                             │
   /definition-of-done ◄─ /trace ◄─ /audit-report ◄─ /verify
                                             ▲
                               /change-request (cambio de alcance)
```

1. **`/prd`** — requerimiento con criterios de aceptación (`AC-NN`).
2. **`/spec-lint`** — puntúa la especificación; si es débil, no pasa.
3. **`/plan`** — diseño técnico, fases y reversibilidad.
4. **`/tasks`** — desglose atado a los criterios.
5. **Implementar** — con `tdd-guide`, `code-reviewer`, `security-reviewer`.
6. **`/verify`** — corre tests, linters y builds reales.
7. **`/audit-report` → `/trace`** — evidencia: qué criterio cubre qué tarea y qué test.
8. **`/definition-of-done`** — cierre formal.

Complementos: `/orchestrate` (ciclo multi-agente completo), `/spec-to-tests`, `/quick-prd`.

## Verificación (9 gates, CI en Windows + Linux)

Córrelo desde la raíz del pack:

| Chequeo | Comando |
|---|---|
| Conteos exactos | `node .opencode/bin/counts.js --check` |
| Frontmatter de agents/skills/commands | `node .opencode/bin/validate-frontmatter.js` |
| Integridad de skills+agents (sha256) | `node .opencode/bin/verify-lockfile.js` |
| Cableado command → agent → skill | `node .opencode/bin/wiring-test.js` |
| Contrato de subagentes V2 + discovery | `node .opencode/bin/subagent-test.js` |
| Prosa: enlaces y encoding | `node .opencode/bin/lint-docs.js --dir .` |
| Salud general | `node .opencode/bin/smoke-test.js` |
| Invariantes de comportamiento | `node .opencode/bin/eval-static.js` |
| El instalador no rompe nada | `node .opencode/bin/installer-test.js` |

Y **`node .opencode/bin/measure-tokens.js`** para vigilar el coste de arranque (informativo).

## Router semántico

`/route` y `node .opencode/bin/route-match.js "tu request"` usan un motor de scoring léxico
(BM25) sobre el catálogo: devuelve el **agent/skill más probable + 2 alternativas + el comando exacto**.
Funciona sin red ni secretos; con `/route` como punto de entrada.

## Estructura

```text
.
├── init-opencode.js           Instalador (Windows / Linux / macOS)
├── init-opencode.ps1 / .sh     Lanzadores finos (llaman al instalador Node)
├── opencode.json              Configuración (plugins, MCPs)
├── skills-lock.json           Integridad de skills+agents (sha256)
├── .github/workflows/ci.yml   Gate de CI (Windows + Linux)
├── evals/                     Casos de regresión (invariantes + routing)
├── docs/                      PRDs, planes, reports, auditorías, sesiones
├── .opencode/skills/            Skills + el router (dispatcher)
└── .opencode/
    ├── AGENTS.md              Reglas globales de comportamiento (la "ley")
    ├── agents/                Agents
    ├── commands/              Slash commands
    ├── bin/                   CLIs de validación y utilidades
    ├── manual/                Documentación de referencia
    ├── office/                Oficina pixel art (launcher + bridge + frontend, cero tokens)
    ├── plugins/               Hooks V2 (stack-env, cost-ledger, memory, deps-guard)
    └── templates/             Plantillas
```

# open

Pack portable de opencode. Cópialo a cualquier proyecto, reinicia opencode y empieza a trabajar.

<!-- COUNTS-START -->
## Counts

> Auto-managed by `.opencode/bin/counts.js`. Do not edit by hand.
> Regenerate: `node .opencode/bin/counts.js --update <files...>`

- **68** agents (.opencode/agents)
- **73** commands (.opencode/commands)
- **103** skills (.opencode/skills)
- **27** native CLIs (.opencode/bin)
- **0** npm plugins + **4** local plugin(s)
- **1** active MCPs + **12** optional MCP(s)
<!-- COUNTS-END -->

> Las cifras exactas (agentes, commands, skills, plugins, MCPs, CLIs) están en el bloque `## Counts` de abajo. Se regenera con `node .opencode/bin/counts.js --update .opencode/README.md .opencode/manual/README.md .opencode/skills/INDEX.md`.

## Quick start

```bash
# copia las partes portables a tu proyecto
cp -r .opencode opencode.json /ruta/a/tu/proyecto/

# abre opencode en ese proyecto
cd /ruta/a/tu/proyecto && opencode .
```

> Windows PowerShell: `Copy-Item -Path ".opencode","opencode.json" -Destination "C:\ruta\a\tu\proyecto" -Recurse -Force`

> Si tu proyecto ya tiene un `README.md`, no se toca. Fusiona `.opencode/AGENTS.md` con tus reglas propias si quieres mantener ambos.

## Copiar a otro proyecto

Después de copiar el pack **no hay nada que instalar**: los 4 plugins locales son zero-dep y se auto-cargan desde `.opencode/plugins/`. No hay dependencias npm ni `node_modules`.

Si venís de una versión anterior con DCP: borrá `.opencode/node_modules`, eliminá `plugins` de `opencode.json` y no hace falta nada más. `install-plugins.js` y `deps-guard.js` siguen ahí como no-ops para quien agregue dependencias propias en el futuro.

### Si opencode se cuelga al boot o la UI no responde

1. `/pack-doctor` (o `node .opencode/bin/check-runtime.js`) — diagnostica runtime, config, plugins y deps sin volcar prompts.
2. `opencode debug agents` — verifica agents y sus permisos resueltos.
3. Node 20+ recomendado (Node 18 funciona con warnings `EBADENGINE`).
4. Context7 está activo por defecto. Un MCP opt-in (anydoc, playwright...) suma 10-30s en el primer boot del proyecto (npx descarga). Después es instant (versiones pineadas).
5. Si el proyecto destino tiene su propio `node_modules/` con +10K archivos, el file watcher se satura. Mover a `.gitignore` + `npm prune` ayuda.

## Oficina pixel art

Visualizador de escritorio opcional, read-only y cero tokens: `node .opencode/office/office.js` (o `--demo`, `--model moderna|loft`). Se conecta al servicio local de OpenCode, no toca agents, commands, skills, plugins ni `opencode.json`, y no suma tokens de arranque. Incluye 3 modelos de oficina con áreas distribuidas (reunión, descanso, comedor, juegos, baño, biblioteca, archivo, recepción), hasta 18 escritorios visibles con laptop y teléfono, jefes IA con escritorio ampliado, rutinas idle, guardado en archivador, pasantes que caminan y salen por la puerta lateral, personajes con nombre y cargo (`Joe - Builder`), Jefe sin avatar ni escritorio en escena, sillas y sillones en los puestos, diálogos aleatorios y close-up pixel art con manos proporcionadas, acompañante al hablar y pasillo al caminar. Detalle en [`office/README.md`](./office/README.md).

## Documentación

Toda la documentación del pack vive dentro de `.opencode/manual/`, así se copia junto con el resto al instalar:

- **[.opencode/manual/README.md](./manual/README.md)** — punto de entrada, instalación, comandos principales
- **[.opencode/manual/ROUTE.md](./manual/ROUTE.md)** — qué sub-agente usar según la intención
- **[.opencode/manual/COMMANDS.md](./manual/COMMANDS.md)** — los 73 slash commands por intención
- **[.opencode/manual/EXAMPLES.md](./manual/EXAMPLES.md)** — 5 flujos completos de proyectos reales
- **[.opencode/manual/ARCH.md](./manual/ARCH.md)** — 4 capas de memoria, flujo PRD, ciclo de instintos
- **[.opencode/manual/SURFACES.md](./manual/SURFACES.md)** — cuándo usar regla vs skill vs MCP vs agente vs CLI

# open

Pack portable de opencode. Cópialo a cualquier proyecto, reinicia opencode y empieza a trabajar.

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

Después de copiar el pack, **corré esto una vez** en el proyecto destino:

```bash
cd .opencode && npm install
```

Baja `@tarquinen/opencode-dcp` (compresión de contexto) y su peer `@opencode-ai/plugin`. **Los 4 plugins locales del pack no tienen dependencias**: sin `npm install` el pack funciona, pero dcp no carga. El script `install-plugins.js` es idempotente **y auto-reparable**: verifica cada dependencia declarada y reinstala si falta (no salta solo porque `node_modules/` exista). Además, el plugin `deps-guard.js` detecta deps faltantes al arrancar, lo registra (`[deps-guard] ...`) y lanza la instalación **en segundo plano**.

> **Peso**: `npm install` deja ~146 MB en `.opencode/node_modules` (dcp arrastra `effect`, `tiktoken`, `typescript`, `@babel`, `web-tree-sitter`). Si no querés ese peso, instalá con `--skip-install` y quitá `@tarquinen/opencode-dcp` de `plugins` en `opencode.json`; perdés la compresión automática, nada más.

### Si opencode se cuelga al boot o la UI no responde

1. `cd .opencode && npm install` — ¿lo corriste? Sin esto no carga dcp (los plugins del pack no necesitan deps). **El desktop embebido falla en silencio sin error visible**; el log sí lo dice: `~/.local/share/opencode/log/opencode.log`.
2. `/pack-doctor` (o `node .opencode/bin/check-runtime.js`) — diagnostica runtime, config, plugins y deps sin volcar prompts
3. `opencode debug agents` — verifica agents y sus permisos resueltos
4. Node 20+ recomendado (Node 18 funciona con warnings `EBADENGINE`)
5. Un MCP opt-in (context7, anydoc) suma 10-30s en el primer boot del proyecto (npx descarga). Después es instant (versiones pineadas).
6. Si el proyecto destino tiene su propio `node_modules/` con +10K archivos, el file watcher se satura. Mover a `.gitignore` + `npm prune` ayuda.

## Documentación

Toda la documentación del pack vive dentro de `.opencode/manual/`, así se copia junto con el resto al instalar:

- **[.opencode/manual/README.md](./manual/README.md)** — punto de entrada, instalación, comandos principales
- **[.opencode/manual/ROUTE.md](./manual/ROUTE.md)** — qué sub-agente usar según la intención
- **[.opencode/manual/COMMANDS.md](./manual/COMMANDS.md)** — los 62 slash commands por intención
- **[.opencode/manual/EXAMPLES.md](./manual/EXAMPLES.md)** — 5 flujos completos de proyectos reales
- **[.opencode/manual/ARCH.md](./manual/ARCH.md)** — 4 capas de memoria, flujo PRD, ciclo de instintos
- **[.opencode/manual/SURFACES.md](./manual/SURFACES.md)** — cuándo usar regla vs skill vs MCP vs agente vs CLI

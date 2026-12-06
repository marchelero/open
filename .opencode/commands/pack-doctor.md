---
description: "Valida la salud del pack completo. Detecta frontmatter invalido, agents duplicados, commands huerfanos, skills sin descripcion, permalinks rotos, archivos >800 lineas."
agent: build
---

# Pack Doctor Command

Diagnosticar la salud del pack: $ARGUMENTS

## Tu Task

Ejecutar checks de salud sobre `.opencode/` y reportar PASS/WARN/FAIL.

### Checks obligatorios

#### 1. Frontmatter de agents
- Cada `agents/*.md` debe tener frontmatter valido con: `description`, `mode`.
- Si `mode: subagent`, no requiere name explicito (se infiere del archivo).
- Si `mode: primary` o `all`, requiere `description` clara.

```bash
for f in .opencode/agents/*.md; do
  case "$(basename "$f")" in INDEX.md) continue ;; esac
  head -n 5 "$f" | grep -q "^---$" || echo "FAIL: $f no tiene frontmatter"
done
```

#### 2. Frontmatter de skills
- Cada `skills/*/SKILL.md` debe tener: `name`, `description`.
- `description` 1-1024 chars.
- `description` empieza con "Use when" (o similar tercera persona).

#### 3. Frontmatter de commands
- Cada `commands/*.md` debe tener frontmatter con: `description`, `agent`.
- El `agent` referenciado debe existir (built-in de opencode o archivo en `agents/`). Verificamos en check 5.

#### 4. Agents duplicados
- No debe haber 2+ agents con el mismo `description` (mismo rol).

```bash
grep -h "^description:" .opencode/agents/*.md | sort | uniq -c | sort -rn | head
```

#### 5. Commands huerfanos
- Cada `agent:` en un command debe corresponder a un agent existente.
- **Built-ins de opencode** (whitelist): `build`, `plan`, `general`, `explore`, `compaction`, `title`. Verificar lista con `opencode debug agents` si hay duda.
- Resto: archivo en `agents/`.

```bash
BUILTINS="build plan general explore compaction title"
for cmd in .opencode/commands/*.md; do
  agent=$(grep "^agent:" "$cmd" | awk -F': *' '{print $2}' | head -1)
  [ -z "$agent" ] && continue
  [ -f ".opencode/agents/${agent}.md" ] && continue
  echo " $BUILTINS " | grep -q " $agent " && continue
  echo "WARN: $cmd referencia agent inexistente: $agent"
done
```

#### 6. Permalinks rotos
- Cualquier path en `.opencode/AGENTS.md`, o `*.md` del pack que apunte a archivo inexistente.
- **Excluir** paths con placeholders (`{name}`, `{slug}`, `YYYY-MM-DD`, `HHMM`, etc).

```bash
grep -rohE '`[^`]+\.(md|ts|js|json|jsonc|yml|yaml)`' .opencode/commands/ .opencode/agents/ .opencode/skills/ .opencode/AGENTS.md 2>/dev/null | tr -d '`' | sort -u | while read p; do
  # Skip templates placeholders
  case "$p" in
    *"{name}"*|*"YYYY-MM-DD"*|*"HHMM"*|*"${ARGUMENTS}"*|*"YYYY"*|*"HHMM"*|*{slug}*) continue ;;
  esac
  [ ! -e "$p" ] && echo "WARN: path posiblemente roto: $p"
done
```

#### 7. Tamanio de archivos
- SKILL.md de skills no deben superar 800 lineas (regla del proyecto).
- Agents no deben superar 800 lineas.
- Commands no deben superar 400 lineas (son prompts).
- **Excluir**: archivos en `references/`, `themes/`, `rules/`, `scripts/` (referencias de skills, se cargan bajo demanda).

```bash
find .opencode/agents -name "*.md" -exec wc -l {} \; | awk '$1 > 800 {print "WARN:", $2, $1, "lineas"}'
find .opencode/skills -name "SKILL.md" -exec wc -l {} \; | awk '$1 > 800 {print "WARN:", $2, $1, "lineas"}'
find .opencode/commands -name "*.md" -exec wc -l {} \; | awk '$1 > 400 {print "WARN:", $2, $1, "lineas"}'
```

#### 8. Stats del pack
- Contar: agents, skills, commands, PRDs, reports, audits.

```bash
echo "Agents: $(ls .opencode/agents/*.md | wc -l)"
echo "Skills: $(ls -d .opencode/skills/*/ 2>/dev/null | wc -l)"
echo "Commands: $(ls .opencode/commands/*.md | wc -l)"
echo "PRDs: $(ls docs/prds/*.md 2>/dev/null | wc -l)"
echo "Reports: $(ls docs/reports/*.md 2>/dev/null | grep -v INDEX | wc -l)"
echo "Audits: $(ls docs/audits/*.md 2>/dev/null | wc -l)"
```

#### 9. PRDs y reports huerfanos
- PRDs en `DRAFT` mas de 7 dias sin movimiento.
- Reports con `## Auditoria` y veredicto FAIL mas de 14 dias sin accion.

```bash
find docs/prds -name "*.md" -mtime +7 -exec grep -l "Status.*DRAFT" {} \;
```

#### 10. Symlinks legacy (deben NO existir)
- `.opencode/agent` y `.opencode/skill` fueron removidos: opencode >=1.14 descubre nativamente `.opencode/agents/` y `.opencode/skills/`. Las junctions causaban doble registro de skills y en Windows se checkeaban como stubs de texto rotos por git.

```bash
[ -e .opencode/agent ] && echo "FAIL: .opencode/agent no deberia existir (legacy)"
[ -e .opencode/skill ] && echo "FAIL: .opencode/skill no deberia existir (legacy)"
```

#### 11. Runtime compatible
- El pack declara su rango en `.opencode/pack.json` (`opencode: ">=2.3.0 <3.0.0"`).
- Si `opencode --version` queda fuera del rango, avisar antes de que un campo V2 se ignore en silencio.

```bash
node .opencode/bin/check-runtime.js
```

#### 12. Secretos en el repo
- Scan determinístico de archivos trackeados (sin red): claves AWS/GitHub/OpenAI/Anthropic/Stripe/Slack/Google, private keys, JWT y asignaciones genéricas.
- Allowlist en `.opencode/secrets-allowlist.json`; una línea puede llevar `allowlist secret`.

```bash
node .opencode/bin/scan-secrets.js
```

#### 13. Memoria y grafo
- Memoria acotada: `docs/memory/DIGEST.md` debe existir y pesar menos de ~2 KB (400 tokens). El plugin `memory.js` lo refresca en `session.idle` y lo inyecta solo en la primera sesión primaria; verificar que `.opencode/plugins/memory.js` exista.
- Grafo: si existe `graphify-out/graph.json`, avisar si `docs/CODEMAP.md` no se regeneró.

```bash
[ -f docs/memory/DIGEST.md ] && wc -c docs/memory/DIGEST.md || echo "WARN: sin digest (corre /session-start)"
[ -f graphify-out/graph.json ] && [ ! -f docs/CODEMAP.md ] && echo "WARN: grafo sin CODEMAP (corre /graphify)"
```

### Salida

```
=== Pack Doctor ===

[1/13] Frontmatter agents    PASS (66 files)
[2/13] Frontmatter skills    PASS (11 skills)
[3/13] Frontmatter commands  PASS (55 commands)
[4/13] Agents duplicados     PASS
[5/13] Commands huerfanos    PASS
[6/13] Permalinks rotos      WARN: 2 paths posiblemente rotos
[7/13] Tamanio archivos      PASS
[8/13] Stats                 68 agents, 102 skills, 62 commands, 3 PRDs, 7 reports, 0 audits
[9/13] PRDs huerfanos        WARN: 1 PRD en DRAFT >7d (ex006-csv-import)
[10/13] Symlinks legacy      PASS (ausentes, como debe ser)
[11/13] Runtime              PASS (2.3.0 in >=2.3.0 <3.0.0)
[12/13] Secretos             PASS (974 files)
[13/13] Memoria y grafo      WARN: sin digest (corre /session-start)

Total: 8 PASS, 2 WARN, 0 FAIL

Accion recomendada:
- Resolver 2 permalinks rotos
- Cerrar o archivar 1 PRD en DRAFT >7d

Ejecutar `/pack-doctor --fix` para auto-resolver (con confirmacion por cambio).
```

### Flags

- `--fix`: auto-resuelve lo que se puede (re-genera INDEX, mueve PRDs viejos, etc). Pide confirmacion por cambio.
- `--json`: salida en JSON para CI.
- `--quiet`: solo muestra FAILs y resumen.

## Cuando correr

- Despues de agregar un nuevo agent o command.
- Antes de un release del pack.
- Si un flow se comporta raro (sospecha de config rota).
- En CI (con `--json`).

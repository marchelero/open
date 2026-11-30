---
name: router
description: "Use when the primary agent must dispatch a subagent and/or load a knowledge skill for any non-Q&A request (building, adding, fixing, reviewing"
triggers: [build, create, add, implement, fix, repair, patch, refactor, rewrite, modify, change, update, improve, optimize, review, audit, test, debug, document, deploy, ship, scaffold, setup, configure, install, migrate, design, plan, analyze, investigate, simplify, clean, verify, validate, check, explicar, explain, "show me", "muéstrame", "what is", "qué es", "how does", "cómo funciona", "what's in", "qué hay", list, lista, describe, estructura, structure, overview, resumen, summary, crear, agregar, añadir, hacer, implementar, arreglar, reparar, refactorizar, reescribir, cambiar, modificar, actualizar, mejorar, optimizar, revisar, auditar, probar, testear, debuggear, documentar, desplegar, configurar, instalar, migrar, diseñar, planear, analizar, investigar, simplificar, limpiar, verificar, validar, "I need to", "I want to", "can you", "could you", "this folder", "this project", "in this repo", "me ayudas", "podes ayudarme", "como puedo", "como hago", "le pedi", "en esta carpeta", "este proyecto", agent, agents, "which agent", "what agent", "que agente", subagent, dispatch, delegate, skill, skills, route, routing, "which skill", "what skill", load, knowledge]
---

# Router

Decide which **subagent** to invoke and/or which **knowledge skill** to load for a request.
This skill is the decision procedure. The catalogs live in the system prompt (agents + skills
with descriptions), in `.opencode/catalog-digest.json`, and in the two generated indexes — do not
duplicate them here.

> Merged `agent-router` + `skill-router`. One load instead of two.

## When to load

**Default**: any non-Q&A request, even if no agent or skill is named. The user should not need to
know what exists.

- Action verbs (EN/ES): build/crear, add/agregar, implement/implementar, fix/arreglar, refactor,
  review/revisar, audit/auditar, test/probar, debug, document, deploy, plan, analyze, optimize,
  migrate, configure, verify.
- Natural language: "I need to…", "can you…", "me ayudas con…", "como hago para…", or a project/
  folder mention plus "cambio" / "new feature" / "agregar algo".
- Meta-routing: "what agent/skill for X", "que agente/skill uso para…".

**Do not load** for: pure Q&A with no implementation intent; an explicitly named agent/skill
("run `code-reviewer`"); a one-line edit; or when the user says "skip routing" / "just do it".
Loading this skill is not free — answer greetings, definitions and single-file lookups directly.

## Anti-patterns that do NOT justify skipping routing

- "It's simple, I can answer directly" → if it needs >1 file read, route.
- "I'll write a meta-analysis of how the work would be done" → the user asked for the work.
- "The verb is analyze/explore/overview so it's Q&A" → those imply reading files; route to `explore`/`code-explorer`.
- In doubt → route, unless you are on a quota-limited plan.

## Free-tier override

On OpenCode Zen free / any quota-limited plan: default to **zero subagents**. Answer directly from
AGENTS.md + system prompt for greetings, definitions, single-file lookups and explicitly named
agents/skills. Dispatch only when the task is unmistakably implementation/fix/review/plan work
**and** needs >1 file. In doubt → answer directly; the user can re-ask with `/route` or `/prd`.

## Routing process

### Step 0 — Ambiguity check

If the request has multiple interpretations, vague scope, or no success criteria:

1. Ask which interpretation is meant, and offer:
   - **a) Específicas** — preguntas una por vez (más lento, más preciso) → load `grill-me`, clarify, then route.
   - **b) Tradicional** — supuestos mínimos documentados (más rápido) → document assumptions, then route.
2. Signals: vague verbs ("arreglar", "mejorar", "fix it"), no file/feature/error, conflicting requirements.

### Step 1 — Classify

Extract: **stage** (plan | implement | fix | review | test | refactor | audit | doc | ship),
**domain** (ui | api | db | security | auth | infra | ci | data | ml | perf),
**stack** (react | ts | python | go | rust | java | swift | flutter | csharp | cpp | php | kotlin),
**risk** (data loss | security | production | safe).

### Step 2 — Match

Primary mechanism — lexical scorers over the real catalog (BM25 on name + triggers + description):

```bash
node .opencode/bin/route-match.js "<verbatim request>"          # 1 recommendation + 2 alternatives
node .opencode/bin/route-match.js "<verbatim request>" --json   # { request, mode, degraded, recommended, alternatives }
node .opencode/bin/route-match.js --eval                        # runs evals/routing/cases.json
```

Fallbacks, in order: the agent/skill descriptions already in the system prompt → `/route` (covers
commands too) → `/list-agents <kw>` / `/list-skills` → `.opencode/AGENTS_INDEX.md` /
`.agents/skills/INDEX.md`.

Tie-break: specialist over generalist; stack-specific reviewer over `code-reviewer`; build
resolver for the exact language over the generic one.

### Step 3 — Invoke

Implementation work: `planner` → `tdd-guide` → stack reviewer. Never dispatch implementation
straight to a generic agent.

## Decision examples

| User says | Route |
|-----------|-------|
| "build a React form with validation" | `frontend-patterns` + `backend-patterns`, agent `planner` → `tdd-guide` → `react-reviewer` |
| "add JWT auth to my Express API" | `prd-agent` → `planner` → `backend-patterns` + `security-review` → `tdd-guide` → `security-reviewer` |
| "review this code" | stack reviewer (or `code-reviewer`) + `coding-standards` + `error-handling` |
| "fix build error in Go" | `go-build-resolver` (not the generic resolver) |
| "how do I use Prisma" | `documentation-lookup` (Context7) |
| "plan a DB migration" | `task-decomposition` + `migration-planner` |
| "fix this git conflict" | `git-workflow` + `/merge-conflict` |
| "is this endpoint secure" | `security-review` + `api-design` + `security-reviewer` |
| "agregar auth con JWT" | `prd-agent` → `planner` → `backend-patterns` + `security-review` → `tdd-guide` → `security-reviewer` |
| "como se hace X en React" | `frontend-patterns` + `docs-lookup` |

## Anti-patterns

- Don't dispatch implementation directly to a generic agent — `planner` + `tdd-guide` first.
- Don't load 5+ agents or 5+ skills per request. Top 1-3.
- Don't skip the planner for anything touching >1 file.
- Don't use `code-reviewer` for stack-specific code.
- Don't use `prd-agent` for small fixes — `/quick-prd` or skip PRD.
- Don't load a skill that only shares a generic trigger word.

## Integration

- `/route <request>` — routes across commands, agents AND skills.
- `/list-agents <keyword>` / `/list-skills` — browse the catalogs.
- `.opencode/AGENTS_INDEX.md`, `.agents/skills/INDEX.md` — generated full indexes.
- Counts: `node .opencode/bin/counts.js` (do not hardcode catalog sizes here).

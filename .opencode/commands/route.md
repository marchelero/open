---
description: "Match a user request to the right command, agent, or skill."
agent: build
---

# Route

Read-only. Route, don't execute. No file writes.

## 1 — Score with the CLI

```bash
node .opencode/bin/route-match.js "$ARGUMENTS"
node .opencode/bin/route-match.js "$ARGUMENTS" --json   # machine-readable
```

BM25 over `name` + `triggers` + `description` of all agents and skills. Zero-dep, no network.
Embeddings mode is opt-in (`OPEN_ROUTER_EMBEDDINGS*` env vars); on any failure it degrades to
`lexical(degraded)` and never prints the key.

If `$ARGUMENTS` is empty, ask one question: "¿Qué querés hacer?" — then run the CLI.

## 2 — Present 1 + 2

```text
[route] <request>

→ <recommended>  (<type>, score)
  why: <matched terms>
  path: <file>
  run: <exact invocation>

  alt 1: <name> (<type>, score)
  alt 2: <name> (<type>, score)
```

Rules: always show 1 + 2. On a tie prefer command > agent > skill. If the user already named
the tool ("run /prd"), skip routing and invoke it. If the request is multi-step, split it and
route each part.

## 3 — Map the winner to the entry point

| Winner type | Entry point |
|---|---|
| command | print it verbatim, e.g. `/flow-feature "…"` |
| agent | `@<agent>` |
| skill | `skill <name>` (works even for non-advertised skills; see `.opencode/skills/INDEX.md`) |

| Intent | Command |
|---|---|
| feature nueva / implementar X | `/prd "X"` (or `/quick-prd` if small) |
| bug reproducible | `/flow-bugfix "repro"` |
| refactor / dead code | `/flow-refactor` · `/refactor-clean` |
| review de código | `/code-review` · `/pr-review <n>` |
| seguridad | `/flow-security` · `/security` |
| verificar / validar | `/verify` |
| no sé por dónde empezar | `/help` · `/start-here` |
| documentar | `/update-docs` · `/update-codemaps` |
| coverage | `/test-coverage` |
| conflicto de merge | `/merge-conflict` |
| salud del pack | `/pack-doctor` |
| auditoría con evidencia | `/audit-report <name>` |
| "cómo se hace X en stack Y" | `skill <stack>-patterns` |

## 4 — No clear match

Print the 3 closest by domain, then 1-2 disambiguating questions. Do not guess.

## When not to use

Pure Q&A, one-liners, a named command, or "just do it" → answer/invoke directly.

---
description: "Plan monorepo structure or review one: package boundaries, build graph, caching, versioning."
agent: monorepo-architect
---

# /monorepo

Monorepo task: $ARGUMENTS

## What to check

- Package boundaries and allowed dependency direction.
- Build graph + remote/local cache hit path.
- Task orchestration (affected-only runs) and CI time.
- Versioning/release strategy per package.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

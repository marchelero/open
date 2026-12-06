---
description: "Generate deterministic test data and fixtures that match the real schema and edge cases."
agent: test-data-generator
---

# /test-data

Test data needed for: $ARGUMENTS

## What to check

- Derive fields and constraints from the schema/types.
- Deterministic seed; no random values that break snapshots.
- Cover edge cases: empty, max length, unicode, nulls, boundaries.
- Output ready to drop into the repo (fixtures/factories).

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

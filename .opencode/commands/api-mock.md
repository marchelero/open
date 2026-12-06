---
description: "Mock an API contract before the real one exists: routes, status codes, fixtures, and error shapes."
agent: api-mocker
---

# /api-mock

API contract to mock: $ARGUMENTS

## What to check

- Derive the shape from the OpenAPI/schema or the consumer code, not from memory.
- Cover happy path, 4xx, 5xx and empty results.
- Keep fixtures deterministic (fixed ids, frozen dates).
- State where the mock lives and how to point the app at it.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

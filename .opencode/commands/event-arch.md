---
description: "Design or review an event-driven flow: topics, schemas, ordering, idempotency, retries, DLQ."
agent: event-driven-architect
---

# /event-arch

Event flow to design or review: $ARGUMENTS

## What to check

- Event schema and versioning; consumer contract.
- Ordering guarantee per key and what breaks without it.
- Idempotency key + at-least-once handling.
- Retry/backoff, DLQ, replay strategy, observability.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

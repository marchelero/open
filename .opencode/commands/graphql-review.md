---
description: "Review a GraphQL schema and resolvers: nullability, N+1, authz per field, pagination, error shape."
agent: graphql-reviewer
---

# /graphql-review

GraphQL schema or resolvers to review: $ARGUMENTS

## What to check

- Nullability reflects reality; no blanket non-null.
- DataLoader/batching where resolvers fan out.
- Authz checked per field, not only per query.
- Cursor pagination, complexity/depth limits, error extensions.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

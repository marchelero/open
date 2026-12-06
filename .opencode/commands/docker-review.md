---
description: "Review Dockerfiles and compose files: layer caching, image size, non-root user, secrets, healthchecks."
agent: docker-reviewer
---

# /docker-review

Docker assets to review: $ARGUMENTS

## What to check

- Base image pinned by digest or minor tag; multi-stage build.
- Layer order: deps before source; .dockerignore present.
- Runs as non-root; no secrets in ARG/ENV or layers.
- HEALTHCHECK, signals, graceful shutdown, read-only rootfs where possible.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

---
description: "Review Django/DRF code: ORM correctness, N+1 queries, migrations, security settings, production readiness."
agent: django-reviewer
---

# /django-review

Django code to review: $ARGUMENTS

## What to check

- ORM: select_related/prefetch_related, queryset in loops, .count() vs len().
- Migrations: reversible, no data loss, no blocking locks on big tables.
- Settings: DEBUG, ALLOWED_HOSTS, SECRET_KEY from env, CSRF/SSL.
- DRF: serializers, permissions, throttling, pagination.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

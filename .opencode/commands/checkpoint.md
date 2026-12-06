---
description: "Checkpoint de progreso mid-sesión: corre git/tests/build, escribe docs/state/checkpoint-<ISO>.md y resume. Para cierre de sesión usar /session-end."
agent: build
---

# Checkpoint Command

Guardar una foto verificable del progreso: $ARGUMENTS

## Tu Task

1. **Recolectar** (read-only, no arreglar nada):
   - `git status --short`, `git diff --stat`, `git log --oneline -5`
   - Tests: si existe `$OPENCODE_STACK_TEST_RUNNER`, usalo; si no, detectá el runner (`package.json > scripts.test`, `pytest.ini`/`pyproject.toml`, `go.mod`, `Cargo.toml`). Sin runner → `not configured`.
   - Build/typecheck/lint: los scripts que el proyecto ya tenga. No instalar nada.
   - Coverage: solo si ya hay reporte (`coverage/coverage-summary.json`, `lcov.info`, `.coverage`). No generarlo.
2. **Escribir** `docs/state/checkpoint-<ISO8601>.md`:

```markdown
# Checkpoint <ISO8601>

## Checks
| check | command | result |
|---|---|---|
| tests | <cmd> | pass / fail / not configured |
| build | <cmd> | pass / fail / skipped |
| lint  | <cmd> | pass / fail / skipped |

## Git
- branch: <branch> · HEAD: <sha>
- diff: <N files, +X/-Y>

## Tasks
- [x] <done>
- [ ] <pending>

## Blocking
- <issue or "none">

## Next
1. <step>
```

3. **Responder en chat**: ruta del archivo + 3 bullets de estado + el siguiente paso. No pegar el archivo entero.

## Reglas

- Read-only sobre el código: no commit, no push, no formatters, no installs.
- Si un check tarda más de 2 minutos, cortalo y anotalo como `timeout`.
- Esto es una foto, no un veredicto: el PASS/FAIL formal lo da `/verify`.

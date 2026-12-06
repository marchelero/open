---
description: "Detect or set the package manager (npm/pnpm/yarn/bun) for this project."
agent: build
---

# Setup Package Manager

Request: $ARGUMENTS

## Detect (read-only, in this order)

1. `packageManager` field in `package.json` (standard; wins over everything).
2. Lock file: `package-lock.json` → npm · `pnpm-lock.yaml` → pnpm · `yarn.lock` → yarn ·
   `bun.lockb` / `bun.lock` → bun.
3. `OPENCODE_PACKAGE_MANAGER` env var (per-session override).
4. Fallback: `npm`.

The `stack-env` plugin already detects this and exports `OPENCODE_STACK_PACKAGE_MANAGER` to every
shell, so **do not re-implement detection** — read the env var first:

```bash
echo "$OPENCODE_STACK_PACKAGE_MANAGER"
```

## Set (only when the user asks)

- **Persistent (preferred)**: add `"packageManager": "<pm>@<version>"` to `package.json`.
  Corepack-compatible, works for the whole team, no extra file.
- **Session only**: `export OPENCODE_PACKAGE_MANAGER=<pm>`.

| Manager | Lock file | Install | Run |
|---|---|---|---|
| npm | `package-lock.json` | `npm install` | `npm run <script>` |
| pnpm | `pnpm-lock.yaml` | `pnpm install` | `pnpm run <script>` |
| yarn | `yarn.lock` | `yarn install` | `yarn <script>` |
| bun | `bun.lockb` | `bun install` | `bun run <script>` |

## Verify

```bash
node -e "console.log(require('./package.json').packageManager || 'not set')"
```

## Rules

- Never run an install just to "fix" detection.
- Never create `.claude/` or `CLAUDE_PACKAGE_MANAGER` — this pack is opencode-native.

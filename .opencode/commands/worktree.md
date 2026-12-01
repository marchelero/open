---
description: "Create, list or remove a git worktree to work on a feature in parallel without touching the current branch."
agent: build
---

# /worktree — parallel work without stashing

Use a worktree when a feature, a hotfix or a review must run beside the current
checkout. The session keeps its own directory and its own branch; nothing is
stashed and nothing is copied by hand.

## Create

1. Pick a slug from the task: lowercase, hyphens, max 40 chars (`fix-auth-race`).
2. Prefer the native worktree tools when available:
   - `worktree_create` with `name: "wt/<slug>"`.
   - It returns the directory; continue there.
3. Fallback (no tool): `git worktree add ../wt-<slug> -b wt/<slug>`.

Rules:

- One branch per worktree, named `wt/<slug>`.
- Never create a worktree inside the repo root; use a sibling directory.
- If the repo is dirty, leave the current checkout alone: the worktree starts
  from `HEAD`, which is the point.

## List and remove

- List: `worktree_list`, or `git worktree list`.
- Remove cleanly: `worktree_remove` with the exact directory, or
  `git worktree remove <dir>`.
- Remove with uncommitted work only after the user explicitly confirms; that is
  destructive and the tool requires `force`.

## Report

Return: directory, branch, base commit, and the next command to run there.

# Memory

Bounded, curated memory for the pack. It stores what was learned, not the whole
session: preferences, lessons from mistakes, project facts and decisions.

## Layers

| Layer | File | Written by | Read when |
|-------|------|-----------|-----------|
| Session snapshot | `docs/sessions/LATEST.md` | `/session-end` | `/session-start` |
| Instincts (project) | `docs/instincts/instincts.json` | `/session-end`, `instinct.js add` | `instinct.js digest` |
| Instincts (global) | `~/.config/opencode/instincts/` | `instinct.js promote` | `instinct.js digest` |
| Digest | `docs/memory/DIGEST.md` | `instinct.js digest` (plugin `memory.js`, on idle) | plugin `memory.js` (auto, once per session) |
| Project context | `docs/PROJECT.md` | `/project-init`, `/refresh-project` | every session |

`DIGEST.md` is generated and gitignored. It never exceeds ~400 tokens: the
ranking is confidence × usage (hits) × recency, so stale entries sink even when
they were written with high confidence.

## Automation

`memory.js` (auto-loaded from `.opencode/plugins/`) closes the loop:

1. On `session.idle` it runs `instinct.js digest`, so the file is current before
   the next session.
2. On the first message of a primary session (`build`/`plan`) it injects the
   digest once, wrapped in `<memory-digest>`. It is paid once per session, not
   on every request, and it is skipped for subagent sessions.

Opt out with `OPENCODE_MEMORY_AUTO=0` (or `false`/`off`). `/session-start` still
works and is useful to force a refresh; it is no longer required.

## Commands

```bash
node .opencode/bin/instinct.js add --trigger "..." --action "..." \
  --confidence 0.7 --category coding --type lesson --source auto-session

node .opencode/bin/instinct.js use <id>        # record that it was applied
node .opencode/bin/instinct.js search "lock"   # find before adding
node .opencode/bin/instinct.js status          # inspect confidence and hits
node .opencode/bin/instinct.js prune           # cap + decay
node .opencode/bin/instinct.js digest          # refresh DIGEST.md
```

## Limits

- 30 project instincts, 50 global. Over the cap, the weakest by score is dropped.
- Entries unused for 90+ days with confidence below 0.6 are pruned.
- Near-duplicates (similarity ≥ 0.75) are merged instead of appended.
- `add` rejects strings that look like credentials; secrets go in env vars.
- Every entry keeps `source` and `created`, so a wrong lesson can be traced and
  removed without touching the rest.

## Design rule

Memory is context, not instruction. When a stored entry conflicts with the
current request or with `AGENTS.md`, the current request wins. Never let the
digest grow into a second system prompt: if it needs more than ~400 tokens to be
useful, the entries are too verbose, not the budget too small.

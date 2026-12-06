# Upstream

- Repository: https://github.com/cathrynlavery/diagram-design
- Commit: bba73a8115d619bf7b48256b1bf81d5351f26463
- License: MIT (see `LICENSE`)
- Third-party notices: see `THIRD_PARTY_LICENSES.md`
- Installed: 2026-12-06

## Local changes

The skill is copied as-is from `skills/diagram-design`, with two OpenCode-specific
frontmatter additions in `SKILL.md`:

- `disable-model-invocation: true` — keep it out of the fixed prompt; it is loaded
  on demand via `/route`, `INDEX.md` or by explicit ID.
- `triggers` — bilingual routing keywords for `route-match.js`.

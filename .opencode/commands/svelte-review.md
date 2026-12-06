---
description: "Review Svelte 5 / SvelteKit code: runes, reactivity, load functions, SSR boundaries, a11y."
agent: svelte-reviewer
---

# /svelte-review

Svelte code to review: $ARGUMENTS

## What to check

- $state/$derived/$effect used where a plain value would do.
- No state mutation across component boundaries.
- +page.server vs +page load; no secrets leaked to the client.
- a11y: labels, focus, keyboard, motion.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

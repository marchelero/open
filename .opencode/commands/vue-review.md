---
description: "Review Vue 3 / Nuxt code: Composition API, reactivity, <script setup>, v-model, Suspense, Pinia."
agent: vue-reviewer
---

# /vue-review

Vue code to review: $ARGUMENTS

## What to check

- ref vs reactive vs shallowRef; no lost reactivity on destructure.
- watch vs watchEffect vs computed; cleanup on unmount.
- Props/emits typed; v-model contract explicit.
- Nuxt: SSR-safe access to window, useAsyncData keys, payload size.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.

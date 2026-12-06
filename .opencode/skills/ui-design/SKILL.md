---
name: ui-design
description: "Use when building, reviewing, or redesigning UI: design tokens, type scale, spacing, color, motion, polish, and distinctive visual direction."
triggers: [design system, design tokens, typography, type scale, color palette, spacing, visual consistency, dark mode, hover state, focus ring, ui polish, micro interaction, interface feel, distinctive design, layout, hierarchy, brand, css variables, tailwind tokens]
---

# UI Design — tokens, scales, polish, direction

Three layers, in order: **tokens** (this skill), **structure** (`frontend-patterns`), **compliance** (`accessibility`).
Skipping straight to components is why generated UI looks generic: same buttons, 47 different grays.

## When to activate

- New surface (landing, dashboard, modal flow) with no token set
- "The UI looks off" / flat / cramped / jumpy, with no pinpointable cause
- Adding dark mode or theming
- Auditing visual drift before a redesign, or reviewing a PR that touches styling
- Deciding how many variants a component actually needs

**Not for:** component architecture, state, hooks, server/client boundaries → `frontend-patterns`.
Keyboard/screen-reader/contrast **compliance** → `accessibility`. Backend or CLI surfaces.

## 1. Token stack (build in this order)

1. **Primitives** — raw values, never used by components: `gray-50…950`, `brand-500`, `space-0…16` (4px grid).
2. **Semantic aliases** — the only layer components touch:
   `surface:{base,raised,overlay}`, `text:{primary,secondary,muted,onAccent}`, `border:{subtle,strong}`,
   `accent:{default,hover,active}`, `state:{danger,warn,success}`.
3. **Component tokens** — only when 3+ components need the same number: `button-radius`, `card-shadow`.

Dark mode is then a pure alias swap (`[data-theme=dark] { --surface-base: … }`), zero `isDark` branches.
If a component reaches for a primitive (`text-gray-400`), the audit fails.

## 2. The four scales that make UI look designed

| Scale | Values | Rule |
|---|---|---|
| Space | 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 | gap inside a group < gap between groups |
| Type | 12 / 14 / 16 / 20 / 24 / 30 / 36 / 48 | ratio ≈ 1.25; body stays 16px (14 on dense dashboards) |
| Radius | 4 inputs / 8 cards+buttons / 16 sheets / full pills | one system, pick and keep |
| Elevation | none / sm (cards) / lg (popovers, modals) | max 2 visible levels |

Proximity is the whole game: a heading's `margin-bottom` (8) is smaller than the paragraph's `margin-top` (16).
Related things hug, unrelated things breathe. If "make it bigger" is the fix, it is usually hierarchy/spacing.

## 3. Interactive states — every element gets all six

`default → hover → focus-visible → active → disabled → loading`

- `:focus-visible`: 2px outline + 2px offset, in accent, verified against the page background (not assumed).
- Hover is a lie on touch: wrap hover styles in `@media (hover: hover)`.
- Disabled: reduced contrast but text still ≥4.5:1, `cursor-not-allowed`, no pointer events — never just `opacity-50`.
- Loading: skeleton of the **same height**, not a spinner that grows the layout.

## 4. Motion

- 120–200ms micro (hover/press), 240–320ms entrance, 400ms+ only for hero moments.
- `ease-out` entering, `ease-in` exiting; press = `scale(0.96)` for tactile buttons.
- Animate only `transform`/`opacity`/`filter`; never `width/height/margin` (jank + CLS).
- Never `transition: all` or `will-change: all`; list the properties.
- `prefers-reduced-motion`: replace movement with opacity fades, keep the fade.
- One orchestrated moment beats scattered per-section fades (the generic AI default).

## 5. Polish details that compound

- **Concentric radius**: `outer = inner + padding`. If padding is large, treat them as separate surfaces.
- **Optical alignment**: icons, play triangles, arrows, stars need a small offset; fix the SVG first.
- **Text wrapping**: `text-wrap: balance` on headings, `pretty` on short body/captions, neither on long prose or code.
- **Numbers**: `font-variant-numeric: tabular-nums` for counters, timers, prices, tables.
- **Image outlines**: 1px neutral alpha inset outline so edges don't bleed into the surface (never brand-tinted).
- **Hit areas**: ≥40×40px, ideally 44×44px; expand with a pseudo-element, never overlapping.
- **Font smoothing** on macOS at the root: `-webkit-font-smoothing: antialiased`.
- **CLS**: width+height (or `aspect-ratio`) on every image/embed; reserve async space with skeletons.

## 6. Variant API (cva-style, framework-agnostic)

```ts
const button = cva('rounded-lg font-medium transition-colors focus-visible:outline-2', {
  variants: {
    intent: { primary: 'bg-accent text-onAccent hover:bg-accent-hover',
              secondary: 'bg-surface text-primary border hover:border-strong',
              ghost: 'text-primary hover:bg-surface-raised' },
    size: { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-base', lg: 'h-12 px-6 text-lg' },
  },
  defaultVariants: { intent: 'primary', size: 'md' },
})
```

≤3 intents and ≤3 sizes per family. A 4th variant is a design smell — merge concepts.

## 7. Distinctive direction (when the brief asks for identity, not a system)

Ground every choice in the **subject matter**: a toy for 8–11 year olds and a trading dashboard must not share a
palette. If the brief is silent, propose a concrete subject/audience/job before designing.

Two passes: (1) a compact plan — 4–6 named hex values, typefaces and roles, a one-sentence layout concept plus
ASCII wireframes, and the principles that make this page specific; (2) critique that plan against the brief.
If any part reads like the default you would produce for any similar page, revise it and say why. Only then code.

Known tells of generated design — legitimate for some briefs, but they are defaults, not choices:
cream `#F4F1EA` + high-contrast serif + terracotta accent; near-black + one acid accent; broadsheet hairlines
with zero radius; the SaaS-card kit (identical rounded cards, one radius for every hierarchy level, the same
`rgba(0,0,0,.1)` shadow, gradient washes); template chrome (tracked-out ALL-CAPS eyebrow, `A · B · C` meta
strings, `WORD — fragment` labels, `#0B0B0B` standing in for black, monospace micro-labels, `→` appended to CTAs).
Also avoid: one word of a headline in italic/bold/another color, all-caps labels, decorative numbering that is
not actually a sequence, and section-by-section fade-up entrances.

**Restraint**: spend boldness in one place; keep the rest quiet. Build to a quality floor without announcing it
(responsive, visible focus, reduced motion, accessible contrast). Remove one accessory before shipping.

## 8. Copy is design content

Name things by what users understand, not how the system is built ("notifications", not "webhook config").
Active voice; a CTA says exactly what happens ("Save changes", not "Submit"); the action keeps its name through
the flow ("Publish" → toast "Published"). Errors explain what happened and how to fix it — no apologies, no
vagueness. An empty screen is an invitation to act. Sentence case, plain verbs, one job per element.

## 9. Audit routine

1. `rg "gray-|slate-|zinc-" -c` — 4+ shades of gray → collapse to semantic aliases.
2. Screenshot every surface into one grid — seams (gaps, sizes, radii) become obvious.
3. Toggle dark mode mid-flow — anything unreadable is an alias bug, not a color bug.
4. Tab through once — every interactive element needs a visible `:focus-visible`.
5. Score 0–10 and cite `file:line` for each: color consistency, type hierarchy, spacing rhythm, component
   consistency, responsive behavior, dark mode, motion, accessibility, density, polish (hover/loading/empty).

## Anti-patterns

- `isDark` threaded through props instead of CSS-variable theming.
- Three spacing systems in one file (margin + padding + gap + ad-hoc `mt-2`).
- Glassmorphism/gradient text as personality over clear hierarchy.
- Hover-only affordances (row actions invisible to keyboard and touch).
- One-off hex in a component; new colors must go through the semantic layer.
- Loading spinners that change layout height.

## Output

For a new system: `DESIGN.md` (decisions + rationale) and `design-tokens.json` (or CSS custom properties).
For an audit: a table of `dimension | score | evidence (file:line) | fix`.

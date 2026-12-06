---
name: accessibility
description: "Use when building or auditing UI for accessibility: WCAG 2.2, keyboard and focus, screen readers, forms, modals, ARIA."
triggers: [accessibility, a11y, wcag, aria, screen reader, contrast, target size, keyboard navigation, focus trap, skip link, landmark, accessible form, reduced motion, semantic html]
---

# Accessibility (WCAG 2.2) — spec + implementation

POUR: Perceivable, Operable, Understandable, Robust. Native semantics first; ARIA only when HTML cannot express it —
wrong ARIA is worse than no ARIA.

## When to use

- Component specs for Web, iOS, or Android; auditing for barriers or compliance gaps
- Forms, modals, menus, tabs, tooltips; any `<div onClick>`; any `aria-*` you are about to add
- Keyboard/focus work, or a11y findings from review tools (ESLint a11y, CodeRabbit)

## The five steps

1. **Role** — button, link, tab, or dialog? Use the native element before a custom role.
2. **Perceivable** — text contrast ≥4.5:1 (≥3:1 large/UI); text alternatives for non-text; reflow to 400% zoom.
3. **Operable** — target ≥24×24 CSS px (WCAG 2.2 SC 2.5.8), ≥44×44pt native; every control keyboard-reachable
   with a visible focus indicator (SC 2.4.11); single-pointer alternative for dragging (SC 2.5.7).
4. **Understandable** — consistent navigation; errors describe the fix (SC 3.3.3); never ask for the same data
   twice (SC 3.3.7).
5. **Robust** — correct Name/Role/Value; `aria-live` for updates that happen without navigation.

## Cross-platform mapping

| Feature | Web | iOS (SwiftUI) | Android (Compose) |
|---|---|---|---|
| Label | `aria-label` / `<label>` | `.accessibilityLabel()` | `contentDescription` |
| Hint | `aria-describedby` | `.accessibilityHint()` | `semantics { stateDescription }` |
| Role | `role="button"` | `.accessibilityAddTraits(.isButton)` | `semantics { role = Role.Button }` |
| Live | `aria-live="polite"` | `.accessibilityLiveRegion(.polite)` | `semantics { liveRegion = Polite }` |

## Forms (the most common review finding)

```tsx
// BAD: label not connected; error text not linked; visual-only asterisk
<label>Email *</label>
<input type="email" />
<span className="error">Invalid email</span>

// GOOD
<label htmlFor="email">Email <span aria-hidden="true">*</span></label>
<input id="email" type="email" required aria-required="true"
       aria-invalid={!!error} aria-describedby={error ? 'email-error' : undefined} />
{error && <span id="email-error" role="alert">{error}</span>}
```

Also: `autoComplete` on every identity/payment field; never use a placeholder as the label; validate on submit
with `noValidate` + your own messages, and move focus to the first invalid field.

## Semantic HTML

```tsx
<div onClick={f}>Submit</div>      →  <button type="button" onClick={f}>Submit</button>
<div onClick={() => go('/')}>Home</div>  →  <a href="/">Home</a>
<h1/> then <h4/>                  →  sequential h1 → h2 → h3
```

## ARIA, precisely

- `aria-label` — inline name when no visible text exists (icon-only buttons).
- `aria-labelledby` — points at existing visible text (sections, dialogs).
- `aria-describedby` — supplementary help/warning, not the name.
- `aria-live="polite"` for status; `"assertive"` only for urgent errors. `role="status"` + `aria-atomic="true"`.
- `aria-expanded` + `aria-controls` for disclosure widgets; `hidden` the content when collapsed.
- Never `aria-hidden` on a focusable element; never positive `tabIndex`; `role="button"` without key handlers is a lie.

## Keyboard and focus

- Dropdown/combobox: `ArrowUp/Down` move the active option, `Enter`/`Space` select, `Escape` closes, focus returns
  to the trigger on close. Use `role="combobox"` + `aria-haspopup="listbox"` + `role="option"`/`aria-selected`.
- Modal: `role="dialog"` + `aria-modal="true"` + `aria-labelledby`; save `document.activeElement`, focus the dialog,
  contain Tab/Shift+Tab (use `focus-trap-react` for edge cases), close on `Escape`, restore focus on close.
- Route change: move focus to the new `h1` or a skip-target, and announce the page change.
- Every page: skip link to main content; landmarks (`header/nav/main/footer`) with accessible names when repeated.

## Images, icons, motion

```tsx
<img src="/deco.png" alt="" aria-hidden="true" />              // decorative
<img src="/chart.png" alt="Revenue up 23% Jan–Mar" />          // meaningful, no "image of"
<button aria-label="Delete item"><TrashIcon aria-hidden="true" /></button>
```

`prefers-reduced-motion: reduce` → replace movement with opacity fades; never remove the state change entirely.
Animations must not flash more than 3 times/second.

## Anti-patterns

Div-buttons without role/tabIndex/key handlers · color as the only signal · modals that don't trap or don't release
focus · "Image of…" alt text · placeholder-only labels · `aria-label` on a roleless div · `opacity-50` on
clickable text · autoplay carousels with no pause.

## Checklist before review

- [ ] Every input/select/textarea has a connected `<label>` (`htmlFor`/`id`)
- [ ] Errors linked via `aria-describedby` + `role="alert"`; focus moves to the first invalid field
- [ ] No `onClick` on div/span without `role`, `tabIndex`, `onKeyDown`
- [ ] Icon-only buttons have `aria-label`; decorative images `alt="" aria-hidden`
- [ ] Modal traps focus, closes on `Escape`, restores focus to the trigger
- [ ] Dynamic updates use `aria-live`; route changes announce and move focus
- [ ] Contrast ≥4.5:1 text / ≥3:1 UI; targets ≥24×24 (44×44 native)
- [ ] `prefers-reduced-motion` respected

## References

WCAG 2.2 <https://www.w3.org/TR/WCAG22/> · WAI-ARIA APG <https://www.w3.org/TR/wai-aria-practices/> ·
iOS <https://developer.apple.com/documentation/accessibility> ·
Android <https://developer.android.com/guide/topics/ui/accessibility>

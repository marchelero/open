# Plan v12 — carritos unificados, variedad de empleados/oficinas y close-ups en primera persona

> Source PRD: `docs/prds/2026-12-29_0114-oficina-pixel-art-v12.prd.md` · timestamp `2026-12-29_0120`

## Scope & files
- `.opencode/office/public/js/sprites.js`: `drawPaperCart` scale `CART_SCALE = 0.8` for every cart; new hats/glasses/facial/accessory/shirt pattern drawing; `drawBigFace` support comes from `closeup.js`; new v12 props (`drawCoatRack`, `drawMopBucket`, `drawExtinguisher`, `drawPendantLamp`, `drawPennantBanner`, `drawPetCorner`, `drawPet`).
- `.opencode/office/public/js/office.js`: cart pusher offset `39`, flip by facing, no `CARRITO` badge, tooltip clarifies visual pasante resource; `computeLayout` capacity (maxRows 4, 2 columns for 4 bosses, rows 300/288→588, spacing margin 10); pet idle in `_drawZoneDynamics` (reduced-motion guarded).
- `.opencode/office/public/js/models.js`: `PETS` per model (cat/dog, anchors), kitchen water cooler/pendant/mop bucket, bathroom extinguisher, meeting pennants, reception coat rack, pet corner + static pet cached in `drawZones`.
- `.opencode/office/lib/appearance.js`: expanded `HAIR` (18), `SHIRTS` (26), `PANTS`, `SHOES`, `HAIR_STYLES` (17), `EMPLOYEE_HATS` (10), `GLASSES_STYLES` (6), `FACIAL_POOL` (7 non-none), `ACCESSORY_POOL` (8 non-none), `SHIRT_PATTERNS`, safe-hair-by-hat rules, `accessoryColor`.
- `.opencode/office/public/js/closeup.js`: full appearance in `drawBigFace`; v12 detail pass on all POV scenes (`bookPOV`, `eatPOV`, `coffeePOV`, `gamepadHands`, `phonePOV`, `washPOV`, `stretchPOV`, `gazePOV`, `chatPOV`, `deskPOV`, `meetPOV`, `napPOV`, `corridorPOV`), `zoneBackdrop` depth, `drawScene` backdrop, and task scenes (`write`, `read`, `shell/work/error/compact`, `plan/review`, `research/browse`, `skill`, `delegate`, archive, supreme).
- `.opencode/office/test/v12.test.js`: 13 new unit tests (83 total).
- `.opencode/office/test/browser-smoke.js`: 13 new smoke checks (137 total): carts/badges, female facial hair, layout capacity/overlaps, pet/static cache, closeup activities/actions/reduced-motion/big face, Node-side appearance catalog + 500-seed distribution.
- Docs: office README, `docs/PROJECT.md`, report, audit.

## Milestones
1. **Carts** — single 0.8 sprite; remove `CARRITO`; conditional `PAPELES N` / `ARCHIVANDO`; smoke assertions.
2. **Variety & capacity** — catalogs + deterministic distribution + full sprite/big-face rendering; layout capacity ≥25% in all layouts (16/12/8/8 per boss vs 12/9/6/4), unique positions/no overlaps.
3. **Office novelties** — 3 deterministic pets + 7 new/refreshed prop types across 3 models, static-cached, reduced-motion pet idle.
4. **First-person close-ups** — 3-tone, theme light/rim, depth backgrounds, foreground props, hands/objects aligned; companions/texts/30fps/reduced-motion preserved.
5. **QA & docs** — 83 unit / ≥137 smoke checks, soak PASS, gates/tokens ≤5200, docs updated, no commit/push.

## Verification
- `node --test .opencode/office/test/*.test.js` (≥83 pass)
- `node .opencode/office/test/browser-smoke.js` (≥137 checks)
- soak, `eval-static`, `smoke-test`, `measure-tokens --max=5200`, `counts --check`, `verify-lockfile`, `lint-docs`, `scan-secrets`, `validate-frontmatter`, installer/wiring/plugins.
- Visual captures: smoke day/night/director + crops per close-up.

## Risks
- Close-up rect density/perf → keep static cached backgrounds + light per-frame ops; soak/heap check.
- Dense 4-boss pods → 2 columns at 73px spacing, row gap 96–100px, smoke gap assertions.
- Appearance distribution caps (≤35%) → pool weights checked by 500-seed sampling.
- Tokens budget → no boot/skills changes.

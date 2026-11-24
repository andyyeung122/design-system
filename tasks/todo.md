# Todo: design tokens and the Index & Binder look

Source: tasks/plan.md, spec/SPEC-design-tokens.md. All commands run from the repo root.

## T1: tokens package

- Install `tailwindcss@3.4.19` (root devDependency).
- Create `packages/tokens` (publishable, `@design-system/tokens`): `src/tokens.ts`, `scripts/build.ts`, exports `./tokens.css`, `./preset`, `./host.css`; add it to `spec/capability-map.md` and the root tsconfig references (`nx sync`).

- [x] `nx build tokens` writes `dist/tokens.css`, `dist/preset.cjs`, `dist/host.css`
- [x] Every token appears in `tokens.css` for light, OS dark, `[data-theme="dark"]` and `[data-theme="light"]`
- [x] SC1: a throwaway Tailwind config using the preset builds `bg-surface`, `text-ink`, `bg-accent/10`, `rounded-ear`, `h-control`
- [x] SC6: the contrast check fails on a bad pair (probe, then reverted); all required pairs pass 4.5:1 in both themes
- Files: `packages/tokens/**`, root `package.json`, `tsconfig.json`, `spec/capability-map.md`
- Scope: M

## T2: Pipeline end to end on ds-button, host Storybook in both themes

- web-components: `tailwind.config.cjs`, `src/styles.css`, the `styles` target and its dependents; `shared/shadow.ts` builds `baseStyles` from `src/generated/styles.ts`.
- `ds-button`: restyled, new reflected `variant` (`primary`, `danger`), stories for each variant.
- Host Storybook: Light / Dark / OS toolbar toggle, `tokens.css` and Archivo in the preview, a dark-`colorScheme` Vitest instance.

- [x] SC3: no app CSS + dark OS flips the button; `data-theme="dark"` on a wrapper overrides a light OS
- [x] SC4: `--ds-color-accent` on a wrapper reaches the primary button and focus ring, and not a sibling outside it
- [x] Button stories pass axe in light and dark
- [x] All existing web-components tests still pass unchanged
- Files: `packages/web-components/{tailwind.config.cjs,src/styles.css,package.json,src/lib/shared/shadow.ts,src/lib/button/*}`, `packages/storybook-host/.storybook/*`, `packages/storybook-host/vitest.config.mts`
- Scope: L

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck -p tokens web-components storybook-host` exits 0
- [x] Screenshot of the button stories in both themes, reviewed
- [x] Commit

### Evidence, T1–Checkpoint A (2026-11-24)

| Item              | Proof                                                                                                                                                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1                | `nx build tokens` → `dist/{tokens,host}.css`, `dist/{preset,host-preset}.cjs`; `scripts/build.spec.ts` (11): every token in light / OS dark / forced dark, `data-accent`, host fallbacks, preset utilities through the Tailwind CLI                       |
| SC6               | The first build failed on a real pair (white on amber 3.85:1), fixed to dark ink; a spec test runs a copy of the build on a broken palette and expects the failure                                                                                        |
| SC3, SC4 (button) | `src/theme.browser.spec.ts`, 4 tests × light and dark OS Chromium: OS theme without app CSS, `data-theme` override, `data-accent` inside its region only, focus ring follows the accent. Probe: focus ring on `--_color-ink` → 2 failed, reverted (`cmp`) |
| Stories           | 71 stories × light and dark = 142 passed, 34 s. The dark run first caught two theme-blind colours (charts empty text `#555`, tabs on the native dark button face), fixed                                                                                  |
| Changed test      | `manifest.spec.ts`: `ds-button` attributes now include `variant` (the approved API addition)                                                                                                                                                              |
| Checkpoint A      | `nx run-many -t build test lint typecheck -p tokens web-components charts storybook-host` exit 0; react, react-charts, storybook-react, ngx tests green; button screenshots in both themes reviewed                                                       |

## T3: Form controls

- [x] `ds-input`, `ds-textarea`, `ds-select`/`ds-option`, `ds-checkbox`, `ds-switch`, `ds-radio-group`/`ds-radio` restyled; each state (hover, focus-visible, disabled, invalid, checked) has its own look
- [x] The radio-group inline `<style>` moves to the shared sheet
- [x] Their stories pass axe in both themes; existing tests unchanged
- Files: `packages/web-components/src/lib/{input,textarea,select,checkbox,switch,radio-group,shared}/*`, `src/styles.css`
- Scope: M

## T4: Tabs, table, dialog, tooltip

- [x] Tabs as divider ears (active ear raised, accent top edge, joins the panel)
- [x] Table: sunken uppercase header band, 40px rows, tabular figures, new optional `align: 'end'` on `DsTableColumn`
- [x] Dialog panel and backdrop; inverted tooltip
- [x] The table and tooltip inline styles move to the shared sheet; SC2: no colour literal or inline `<style>` left in any component file (grep)
- [x] Their stories pass axe in both themes; existing tests unchanged
- Files: `packages/web-components/src/lib/{tabs,table,dialog,tooltip}/*`, `src/styles.css`
- Scope: M

## T5: Charts

- [x] Same pipeline in `packages/charts` (`tailwind.config.cjs`, `src/styles.css`, `styles` target)
- [x] Axes, gridlines and tooltip from tokens; series in the fixed binder order starting from `--ds-color-accent`; tabular figures
- [x] SC4 for charts: `--ds-color-accent` on a wrapper changes the first series only inside it
- [x] Chart stories pass axe in both themes; existing chart tests unchanged
- Files: `packages/charts/**`
- Scope: M

## Checkpoint B

- [x] `npm run build && npm test && npm run lint` green
- [x] Commit

### Evidence, T3–Checkpoint B (2026-11-24)

| Item         | Proof                                                                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T3           | Form controls restyled. `theme.browser.spec.ts` adds a `:user-invalid` test (not red until the user leaves the field invalid). Probe: `:invalid` instead → 2 failed, reverted (`cmp`). A Preflight-style border reset was needed: Tailwind's `border` sets the width only                                             |
| T4           | Tabs as divider ears, table, dialog with a new `scrim` token, inverted tooltip. `align: 'end'` on `DsTableColumn` (an object field, not an element attribute: spec corrected). Probe: align branch removed → 2 failed, reverted                                                                                       |
| SC2          | `grep` finds no colour literal or `<style>` in any web-components or charts component file                                                                                                                                                                                                                            |
| T5           | Charts on the same pipeline; series = accent, neutral, green, amber, red, blue; `--ds-chart-color-N` still overrides. `charts/src/theme.browser.spec.ts` (3 tests × 2 themes): rendered fills (so `var()` in SVG fill attributes works), `data-accent` scoped, slice stroke. Probe: series 1 red → 4 failed, reverted |
| Checkpoint B | `nx run-many -t build lint typecheck` exit 0 (8 projects); `nx run-many -t test --parallel=1` exit 0: tokens 11, web-components 30, charts 13, host stories 142, react 24, react-charts 8, storybook-react 24, ngx 34. Screenshots of controls, data components and charts reviewed in both themes                    |
| Note         | Browser suites run one at a time (`--parallel=1`): four Chromium runs at once timed out connecting                                                                                                                                                                                                                    |

## T6: React side, example screen

- [x] SC8: regenerated wrappers carry `variant`, both props tables show it; `align` type-checks through `DsTableColumn`
- [x] storybook-react: theme toggle, `tokens.css`, dark Vitest instance; its stories pass in both themes
- [x] SC9: host story `Examples/Purchase orders` built from the components and the preset (rail, filters, tabs, table, alert, spend chart), screenshots at 1440×900 in both themes compared with `.impeccable/mocks/decision/assigned.html`
- Files: `packages/storybook-react/**`, `packages/storybook-host/{src or stories}/examples/*`
- Scope: M

## T7: Finish

- [x] `impeccable detect --json` on the changed targets; findings fixed or noted
- [x] Finish review against the direction contract; material fixes done
- [x] SC10: `DESIGN.md` written from the shipped system
- [x] READMEs: tokens usage (`tokens.css`, preset, `data-theme`, `--ds-color-accent`)
- [x] SC7: fresh clone, `npm ci`, `npm run build && npm test && npm run lint` green; web-components `dist` imports nothing outside itself
- Files: `DESIGN.md`, `README.md`, `packages/tokens/README.md`
- Scope: M

## Checkpoint C

- [x] Every SPEC-design-tokens criterion ticked with its proof; the spec is marked IMPLEMENTED
- [ ] Commit, then review with you

### Evidence, T6–Checkpoint C (2026-11-24)

| Item      | Proof                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SC8       | `variant` in `custom-elements.json`, `packages/react/src/generated/button.ts` and both props tables; `types.spec.tsx` compiles `variant="primary"` and `align: 'end'` and rejects `variant="loud"` and `align: 'middle'` (`@ts-expect-error`)                                                                                                                                                                            |
| SC9       | Theme toolbar (OS / Light / Dark) in both Storybooks; storybook-react runs every story in light and dark (48). `Examples/Purchase orders` in the host, axe in both themes; screenshots at 1440×900 in both themes compared with the chosen sketch                                                                                                                                                                        |
| T6 fix    | axe on the new screen caught `scrollable-region-focusable` on `ds-table`: the table now scrolls in a `scroller` part that becomes a labelled, focusable region only while it overflows (new theme test, both themes)                                                                                                                                                                                                     |
| T7 detect | `impeccable detect --json` flagged the invalid field's 3px side stripe; replaced with a red ring (the counterpart of the focus ring). Re-run: `[]`                                                                                                                                                                                                                                                                       |
| SC10      | `DESIGN.md` written from the shipped tokens and components. Finish review against the direction contract: every promise met; one gap left and recorded (chart band labels collide in narrow charts)                                                                                                                                                                                                                      |
| SC5       | Host stories 144 and React stories 48, each story once per theme, `a11y: { test: 'error' }`                                                                                                                                                                                                                                                                                                                              |
| SC7       | Fresh clone of `b3db4f3`: `npm ci`, `nx run-many -t build lint typecheck --skip-nx-cache` and `nx run-many -t test --parallel=1 --skip-nx-cache` exit 0 (tokens 11, web-components 32, charts 13, react 23, react-charts 8, host 144, storybook-react 48, ngx 34). web-components `dist` has no bare import. Existing test edits: the manifest test's pinned attribute list gained `variant` (the new API), nothing else |
| SC2       | Re-run after T6: no colour literal or `<style>` in any component file                                                                                                                                                                                                                                                                                                                                                    |

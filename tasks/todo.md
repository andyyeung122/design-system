# Todo: web-components

Source: tasks/plan.md, spec/SPEC-web-components.md. All commands run from the repo root.

## T1: Storybook 10 + addon-vitest + a11y + `ds-button`

Configure Storybook for `web-components` (`@nx/storybook`, framework `@storybook/web-components-vite`, port 4401), with addon-docs, addon-a11y (`test: 'error'`) and addon-vitest in headless Chromium. Delete the placeholder lib and spec. Add `shared/define.ts` and `button/button.ts` plus stories: `Default`, `Disabled`, `Keyboard` (Enter/Space), `SubmitsForm`, `ResetsForm`.

- [x] `npx nx storybook web-components` serves on 4401 and shows the button
- [x] `npx nx test web-components` runs the 5 button stories in Chromium and exits 0
- [x] A deliberately broken assertion makes `nx test` fail (checked once, then reverted)
- [x] Each new dev dependency is from the spec's list
- Files: `packages/web-components/{.storybook/main.ts,.storybook/preview.ts,vitest.config.mts,src/lib/shared/define.ts,src/lib/button/*}`
- Scope: M

## T2: Manifest target, wildcard exports, zero-deps check

Add the `cem` target (analyzer config), make `build` depend on it, git-ignore `custom-elements.json`, load it in `preview.ts`. In package.json: wildcard `./*` export, `customElements` field, `sideEffects: true`, remove `tslib`. Set `importHelpers: false`. Add `zero-deps.spec.ts`.

- [x] `npx nx build web-components` writes `dist/` and `custom-elements.json`. The manifest lists `ds-button` with its `disabled`/`type` attributes and its slot and part.
- [x] Storybook docs for `ds-button` show controls generated from the manifest
- [x] `zero-deps.spec.ts` passes; adding a fake `dependencies` entry makes it fail (checked once, then reverted)
- [x] `node -e "import('@design-system/web-components/button')"` resolves the path; it may throw on `document`, which is expected
- Files: `packages/web-components/{package.json,project config,custom-elements-manifest.config.mjs,tsconfig.lib.json,src/zero-deps.spec.ts}`, `.gitignore`
- Scope: M

## Checkpoint A

- [x] `npx nx run-many -t build test lint` exits 0
- [x] Commit

## T3: `DsFormControl` base + `ds-input`

Build the shared base class (see plan decisions) and `ds-input`. Stories: `Default`, `FormParticipation` (FormData, reset, required/validity, disabled), `Events` (`input`/`change` bubble + composed, value on target), `Types`.

- [x] SC2 (a)–(d) and SC4 pass for `ds-input`
- [x] The `label` attribute names the native input (no axe violation)
- Files: `src/lib/shared/form-control.ts`, `src/lib/input/{input.ts,input.stories.ts}`
- Scope: M

## T4: `ds-textarea` + `ds-checkbox`

Both extend `DsFormControl`. The checkbox adds `checked`/`indeterminate`; FormData gets `value` (default `"on"`) only when checked.

- [x] SC2 and SC4 pass for both
- [x] The checkbox story toggles with a click and with Space
- Files: `src/lib/textarea/*`, `src/lib/checkbox/*`
- Scope: M

## T5: `ds-switch`

Same contract as the checkbox, with `role="switch"` and `aria-checked`.

- [x] SC2 and SC4 pass; axe passes; the role is `switch`
- Files: `src/lib/switch/*`
- Scope: S

## Checkpoint B

- [x] `npx nx test web-components` exits 0
- [x] Commit

## T6: `ds-radio-group` + `ds-radio`

The group is the form control; radios are children. Roving tabindex, arrow keys plus Home/End move selection and focus, and the group fires `input`/`change`.

- [x] SC2 and SC4 pass for the group
- [x] SC5 radio keyboard: arrows wrap, Home/End jump, Tab leaves the group
- Files: `src/lib/radio-group/{radio-group.ts,radio-group.stories.ts}`
- Scope: M

## T7: `ds-select` + `ds-option`

`ds-option` is a data-only element. `ds-select` mirrors its children into a native `<select>` through a `MutationObserver` (children, `value`/`label`/`disabled`/`selected` attributes).

- [x] SC2 and SC4 pass
- [x] SC3: adding, removing or editing an option after render updates the native select; `selected` sets the initial value and reset goes back to it
- Files: `src/lib/select/{select.ts,select.stories.ts}`
- Scope: M

## Checkpoint C: form criteria

- [x] SC2, SC3 and SC4 covered by stories for all 6 form controls
- [x] `npx nx run-many -t build test lint` exits 0
- [x] Commit

## T8: `ds-dialog`

Wraps a native `<dialog>`. `open` attribute/property, `show()`/`close()`, modal, Esc closes, focus goes back to the element focused before opening, fires `ds-open`/`ds-close`.

- [x] SC5 dialog: Esc closes it and focus returns to the opener
- [x] `ds-open`/`ds-close` fire once each per cycle
- Files: `src/lib/dialog/*`
- Scope: S

## T9: `ds-tabs` + `ds-tab-panel`

Tabs builds `role=tablist` buttons from each panel's `label`; panels get `role=tabpanel`. It fires `ds-tab-change` `{ index }`. A `selected` index attribute/property.

- [x] SC5 tabs: arrows and Home/End move and activate; only the active panel is visible
- [x] `aria-selected`, `aria-controls` and `aria-labelledby` are correct (axe passes)
- Files: `src/lib/tabs/*`
- Scope: M

## T10: `ds-tooltip`

`<ds-tooltip text="…"><anchor-element></ds-tooltip>`. Shows on hover and focus-in, hides on leave, blur and Esc. `role=tooltip`, linked by `aria-describedby`.

- [ ] SC5 tooltip: shows on focus, hides on Esc
- Files: `src/lib/tooltip/*`
- Scope: S

## T11: `ds-table`

`columns: { key, header }[]` and `rows: Record<string, unknown>[]`, property-only, rendered as a native `<table>` with `<th scope="col">`. Values render as text only (never innerHTML).

- [ ] Changing `rows` re-renders
- [ ] A cell value containing `<img onerror>` renders as text (test included)
- Files: `src/lib/table/*`
- Scope: S

## T12: Root index, manifest completeness, full criteria pass

`src/index.ts` imports all 14. Add a manifest test asserting all 14 tags are present, each with its attributes, properties and events.

- [ ] SC1: all 14 tags render in Storybook on 4401
- [ ] SC6–SC10 pass
- Files: `src/index.ts`, `src/manifest.spec.ts`
- Scope: S

## Checkpoint D

- [ ] Every SPEC-web-components success criterion is ticked with the command that proves it
- [ ] Commit, then review with you before writing SPEC-charts.md

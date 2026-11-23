# Implementation Plan: web-components

Source spec: spec/SPEC-web-components.md (approved)
Previous plan (workspace, complete): see git history, commit 594f8cf.

## Overview

Build 14 zero-dependency custom elements in `packages/web-components`, with Storybook 10 on port 4401, story play-function tests in headless Chromium, axe checks, and a Custom Elements Manifest. The work is sliced vertically: each task delivers one or two components complete with stories and tests. The tooling is proven first on `ds-button`.

## Architecture Decisions

- **Tooling first, on a real component.** Storybook 10, Vitest 5 browser mode, Vite 8 and Nx 24 are all recent, so their compatibility is the biggest risk. T1 proves the whole chain (story → play → axe → `nx test`) on `ds-button` before any other component exists.
- **One shared `DsFormControl` base class** (in `shared/form-control.ts`) owns `ElementInternals`, `name`, `value`, `disabled`, `required`, `label`, reset (`formResetCallback`), `formDisabledCallback`, validity, and `input`/`change` re-dispatch. Each control subclass only renders its native element and maps value in and out. `ds-input` (T3) builds this base; T4–T7 reuse it.
- **One wildcard subpath export:** `"./*": "./dist/lib/*/*.js"` (plus the matching `types`). `@design-system/web-components/button` resolves to `dist/lib/button/button.js` with no per-component package.json edits. Paired tags share their parent's folder: `ds-radio` is in `radio-group/`, `ds-option` in `select/`, `ds-tab-panel` in `tabs/`.
- **Zero-deps check as a Vitest node test** (`zero-deps.spec.ts`). It reads package.json and scans `dist/**/*.js` for bare imports. The check needs its own build, so its test project gets a `dependsOn: ["build"]` override.
- **Manifest wiring:** an Nx `cem` target runs the analyzer; `build` depends on `cem`; Storybook's `preview.ts` imports the generated `custom-elements.json` (git-ignored).
- **Tests run in Chromium only.** The spec supports Safari and Firefox too, but V1 tests only Chromium, since a cross-browser test matrix wasn't asked for. Shared code avoids anything outside the `ElementInternals` support in Safari 16.4+.

## Dependency Graph

```
T1 tooling + ds-button
 └─ T2 manifest + exports + zero-deps check
     ├─ T3 DsFormControl base + ds-input
     │   ├─ T4 ds-textarea, ds-checkbox
     │   ├─ T5 ds-switch
     │   ├─ T6 ds-radio-group + ds-radio
     │   └─ T7 ds-select + ds-option
     ├─ T8  ds-dialog
     ├─ T9  ds-tabs + ds-tab-panel
     ├─ T10 ds-tooltip
     └─ T11 ds-table
T4–T11 ─ T12 final: index, manifest has 14 tags, all success criteria
```

T4–T7 are independent of each other, and so are T8–T11.

## Task List (details in tasks/todo.md)

### Phase 1: Tooling

- [x] T1: Storybook 10 + addon-vitest + a11y + `ds-button`
- [ ] T2: Manifest target, wildcard exports, zero-deps check

### Checkpoint A: the tooling chain works end to end

### Phase 2: Form controls

- [ ] T3: `DsFormControl` base + `ds-input`
- [ ] T4: `ds-textarea` + `ds-checkbox`
- [ ] T5: `ds-switch`

### Checkpoint B

- [ ] T6: `ds-radio-group` + `ds-radio`
- [ ] T7: `ds-select` + `ds-option`

### Checkpoint C: all form criteria (SC2–SC4)

### Phase 3: Non-form components

- [ ] T8: `ds-dialog`
- [ ] T9: `ds-tabs` + `ds-tab-panel`
- [ ] T10: `ds-tooltip`
- [ ] T11: `ds-table`

### Phase 4: Finish

- [ ] T12: Root index, manifest completeness, full success-criteria pass

### Checkpoint D: SPEC-web-components SC1–SC10, then review with you

## Risks and Mitigations

| Risk                                                                                            | Impact | Mitigation                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Storybook 10 / addon-vitest doesn't support Vitest 5 or Vite 8 yet                              | High   | T1 finds out first. If it's incompatible, stop and ask (options: pin Vitest/Vite to the versions Storybook supports for this package, or use the Storybook test-runner). Never downgrade the whole workspace silently. |
| Nx's `@nx/vitest` plugin infers conflicting `test` targets from `vite.config` + `vitest.config` | Med    | Keep one `vitest.config.mts` with two projects (storybook browser + node unit). Verify with `nx show project web-components`.                                                                                          |
| Playwright's Chromium download is blocked on this machine                                       | Med    | `npx playwright install chromium` in T1. If it fails, stop and ask.                                                                                                                                                    |
| axe flags shadow-DOM form controls as unlabeled                                                 | Med    | The `label` attribute convention (added to the spec). Every form-control story sets a label.                                                                                                                           |
| `formResetCallback` / `formDisabledCallback` behave differently across browsers                 | Low    | Only tested in Chromium for V1 (see decisions). Code uses only spec-standard callbacks.                                                                                                                                |
| Analyzer misses getter/setter properties or `@fires` on plain classes                           | Med    | T2 asserts on the manifest contents for `ds-button`. T12 asserts all 14 tags.                                                                                                                                          |

## Open Questions

None.

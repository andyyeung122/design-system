# Todo: ngx

Source: tasks/plan.md, spec/SPEC-ngx.md. All commands run from the repo root.

## T1: Angular library and DsCheckedAccessor

- Install `@nx/angular@24.0.0`, then check `nx g @nx/angular:library --help`.
- Remove the placeholder, then generate the library: publishable, `@design-system/ngx`, Vitest.
- Install Angular 22.3 and ng-packagr 22.3 if the generator didn't.
- Set peers `@angular/core` and `@angular/forms` to `>=22.0.0 <23.0.0`; dependency `@design-system/web-components`.
- Write `src/lib/elements.ts` (the six subpath imports), `src/lib/validity.ts` and `src/lib/checked-accessor.ts`, plus `DS_FORMS` in `src/index.ts`.

- [x] SC1: `npx nx build ngx` produces APF in `packages/ngx/dist` (`fesm2022`, `.d.ts`)
- [x] Tests run in Chromium, not jsdom (`ElementInternals` exists in a test)
- [x] SC2 (checkbox, switch): `[(ngModel)]` model → `checked`, and a click → model
- [x] SC3 (checkbox, switch): `formControl` `setValue`, `disable()`/`enable()`, touched on focusout
- [x] Writing before the first change detection still reaches the upgraded element
- [x] `validityErrors` unit test: `valueMissing` → `required`; other flags keep their names; valid → `null`
- Files: `packages/ngx/**`, root `package.json`, `nx.json` (generator plugin entry)
- Scope: M

## T2: DsValueAccessor, validation and reset

- [x] SC2 and SC3 for `ds-input`, `ds-textarea`, `ds-select` (pick an option) and `ds-radio-group` (click a radio)
- [x] `formControlName` inside a `formGroup`
- [x] SC4: `form.reset()` clears all six
- [x] SC5: a required `ds-input`, `ds-select` or `ds-checkbox` that's empty gives `{ required: true }`, and filled, valid; `type="email"` with `x` gives `{ typeMismatch: true }`
- [x] SC6: `ds-select` `[(ngModel)]="'b'"` with `@for` options that arrive later shows `b`
- [x] A probe: removing the `input` listener fails the value tests (checked once, then reverted)
- Files: `packages/ngx/src/lib/value-accessor.ts`, `*.spec.ts`, `src/index.ts`
- Scope: M

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck -p ngx` exits 0
- [x] Commit

## T3: Manifest coverage, dependencies, fresh clone

- [x] SC7: `src/manifest.spec.ts` covers every form-associated element in `custom-elements.json`; the probe (drop `ds-switch`) fails it, then is reverted
- [x] SC8: `src/deps.spec.ts`: peers, dependency, and `dist` imports only `@angular/*`, `rxjs` and `@design-system/web-components/*`
- [x] SC9: a fresh clone runs `npm ci` and `npx nx run-many -t build test lint typecheck -p ngx --skip-nx-cache`, and the whole workspace is green
- [x] README: a short ngx usage note (`imports: [DS_FORMS]`, `CUSTOM_ELEMENTS_SCHEMA`)
- Files: `packages/ngx/src/{manifest,deps}.spec.ts`, `README.md`, `tasks/todo.md`
- Scope: S

## Checkpoint B

- [x] Every SPEC-ngx criterion is ticked with its proof; the spec is marked IMPLEMENTED
- [ ] Commit, then review with you

### Evidence (2026-11-23)

| SC     | Proof                                                                                                                                                                                                                 |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | `nx build ngx` → `packages/ngx/dist`: `fesm2022/design-system-ngx.mjs`, `types/design-system-ngx.d.ts`, `package.json` (peers Angular 22, `sideEffects: true`)                                                        |
| 2      | `checked-accessor.spec.ts`, `value-accessor.spec.ts`: `[(ngModel)]` model → element and user edit → model, for all six (typing via `userEvent.fill`, `selectOptions`, clicking a radio, clicking the native checkbox) |
| 3      | Same files: `[formControl]` `setValue`, user edit, `disable()`/`enable()`, touched on focusout; `formControlName` in a `formGroup` with all six                                                                       |
| 4      | `form.reset()` → `value` `''` for the four value elements, `checked` false for checkbox and switch                                                                                                                    |
| 5      | Required, empty `ds-input`/`ds-select`/`ds-checkbox` → `{ required: true }`, filled → `null`; `type="email"` `x` → `{ typeMismatch: true }`                                                                           |
| 6      | `ds-select` `[(ngModel)]` `b` with `@for` options set 50 ms later → `value` `b`                                                                                                                                       |
| 7      | `manifest.spec.ts`: the six form tags from `custom-elements.json` each bind to `[formControl]`; probe: `ds-switch` dropped from the selector → 5 failed, reverted                                                     |
| 8      | `deps.spec.ts` (node): peers, the single dependency, published deps = web-components + ng-packagr's `tslib`, `dist` imports allow-listed                                                                              |
| 9      | Fresh clone + `npm ci` → `nx run-many -t build test lint typecheck -p ngx --skip-nx-cache` green (34 tests); workspace green (7 projects)                                                                             |
| Probes | No `change` listener → 4 failed; no `input` listener → 9 failed; no `valueMissing` → `required` mapping → 4 failed; all reverted (`cmp`)                                                                              |

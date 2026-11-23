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

- [ ] SC7: `src/manifest.spec.ts` covers every form-associated element in `custom-elements.json`; the probe (drop `ds-switch`) fails it, then is reverted
- [ ] SC8: `src/deps.spec.ts`: peers, dependency, and `dist` imports only `@angular/*`, `rxjs` and `@design-system/web-components/*`
- [ ] SC9: a fresh clone runs `npm ci` and `npx nx run-many -t build test lint typecheck -p ngx --skip-nx-cache`, and the whole workspace is green
- [ ] README: a short ngx usage note (`imports: [DS_FORMS]`, `CUSTOM_ELEMENTS_SCHEMA`)
- Files: `packages/ngx/src/{manifest,deps}.spec.ts`, `README.md`, `tasks/todo.md`
- Scope: S

## Checkpoint B

- [ ] Every SPEC-ngx criterion is ticked with its proof; the spec is marked IMPLEMENTED
- [ ] Commit, then review with you

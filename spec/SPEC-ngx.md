# Spec: ngx — V1 (Status: DRAFT)

Module: `ngx` (see spec/capability-map.md)

## Objective

`@design-system/ngx` makes the web components first-class in Angular forms. With it, an Angular 22 app can bind each of the six form elements with `[(ngModel)]`, `[formControl]` or `formControlName`, and the result behaves like a native input:

- **Values flow both ways.** Typing or picking updates the model, and setting the model updates the element.
- **Disabled:** `control.disable()` disables the element.
- **Touched:** leaving the element marks the control touched.
- **Validity:** the element's own validity (`required`, `type="email"`, …) shows up in the control's `errors`.
- **Reset:** `form.reset()` clears the element.

Angular already handles everything else about custom elements natively: property bindings like `[data]="rows"`, events like `(ds-tab-change)="…"`, and content projection. So V1 is the forms layer only.

## Decisions

1. **Two form directives, written by hand.** The six form elements fall into two shapes, and each shape gets one `ControlValueAccessor` directive:

   | Directive           | Elements                                                 | Reads / writes      | Model changes on |
   | ------------------- | -------------------------------------------------------- | ------------------- | ---------------- |
   | `DsValueAccessor`   | `ds-input`, `ds-textarea`, `ds-select`, `ds-radio-group` | `value` (string)    | `input`          |
   | `DsCheckedAccessor` | `ds-checkbox`, `ds-switch`                               | `checked` (boolean) | `change`         |
   - Each selector is `<tag>[ngModel], <tag>[formControl], <tag>[formControlName]`, so a directive only applies inside a form, like Angular's own accessors.
   - Both mark the control touched on `focusout`, which crosses the shadow boundary.
   - Both map `setDisabledState` to the element's `disabled`.
   - No generator: it would be two small classes either way. Instead, a test reads the manifest and fails if a form element exists that neither directive covers (SC7), which keeps the coverage honest when a new element is added.

2. **Validation comes from the element.** Each directive is also a validator (`NG_VALIDATORS`). It turns the element's own `ValidityState` into Angular errors:
   - `valueMissing` becomes `required`, matching Angular's key.
   - Any other failing flag keeps its name, for example `{ typeMismatch: true }`.

   So `required`, `type="email"` and anything the element checks itself show up in `control.errors` without duplicating rules in Angular.

3. **Exports.** `DS_FORMS` is a readonly array of the two directives, for a standalone component's `imports`. Both directives are standalone and also exported individually. There is no NgModule.
4. **Registration.** Importing `@design-system/ngx` registers the six form elements, by importing their subpaths. The directive can then never write to an element that hasn't upgraded yet. Other elements (tabs, dialog, the charts) are imported by the app, as without Angular.
5. **Angular still needs `CUSTOM_ELEMENTS_SCHEMA`** in components that use `ds-*` tags. Typed per-element Angular wrappers, which would remove the schema, are deferred (see Out of Scope).
6. **Build and package.** The library is built with ng-packagr in Angular Package Format, the standard for publishable Angular libraries. The current `packages/ngx` placeholder (a plain TS lib) is replaced by `nx g @nx/angular:library --publishable --importPath=@design-system/ngx`.
   - Peer dependencies: `@angular/core` and `@angular/forms` (range per Open Question 1).
   - Dependency: `@design-system/web-components`.
7. **New dev dependencies (covered by this spec's approval):**
   - `@nx/angular@24.0.0`
   - `@angular/{core,common,forms,compiler,compiler-cli,platform-browser,build}@22.3.0`
   - `ng-packagr@22.3.0`
   - `rxjs` (an Angular peer dependency)
   - whatever the generator adds for the Vitest Angular test runner

## Tech Stack

- Angular 22.3 (standalone, zoneless test bed), `@angular/forms`
- ng-packagr 22.3 (APF)
- Vitest browser mode in Playwright Chromium. The form elements use `ElementInternals`, which jsdom lacks, so a real browser is required, as for every other package here.

## Commands

```
Build:      npx nx build ngx          # ng-packagr → packages/ngx/dist (APF)
Test:       npx nx test ngx           # TestBed + real elements, headless Chromium
Lint:       npx nx lint ngx
Typecheck:  npx nx typecheck ngx
```

## Project Structure

```
packages/ngx/
  src/index.ts                      DS_FORMS, DsValueAccessor, DsCheckedAccessor
  src/lib/value-accessor.ts         DsValueAccessor (value + input)
  src/lib/checked-accessor.ts       DsCheckedAccessor (checked + change)
  src/lib/validity.ts               ValidityState → ValidationErrors (shared)
  src/lib/*.spec.ts                 TestBed tests per directive
  src/manifest.spec.ts              every form element in the manifest is covered (SC7)
  src/deps.spec.ts                  peers / deps / dist imports (SC8)
  ng-package.json, package.json     publishable APF; peers @angular/core, @angular/forms
```

## Code Style

```ts
// src/lib/checked-accessor.ts (shape, not final)
@Directive({
  selector:
    'ds-checkbox[ngModel],ds-checkbox[formControl],ds-checkbox[formControlName],' +
    'ds-switch[ngModel],ds-switch[formControl],ds-switch[formControlName]',
  host: {
    '(change)': 'onChange($any($event.target).checked)',
    '(focusout)': 'onTouched()',
  },
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: DsCheckedAccessor, multi: true },
    { provide: NG_VALIDATORS, useExisting: DsCheckedAccessor, multi: true },
  ],
})
export class DsCheckedAccessor implements ControlValueAccessor, Validator {
  private readonly el =
    inject<ElementRef<DsCheckbox>>(ElementRef).nativeElement;
  onChange: (checked: boolean) => void = () => {};
  onTouched: () => void = () => {};
  writeValue(checked: boolean | null) {
    this.el.checked = !!checked;
  }
  setDisabledState(disabled: boolean) {
    this.el.disabled = disabled;
  }
  validate() {
    return validityErrors(this.el.validity);
  }
  // registerOnChange / registerOnTouched …
}
```

## Testing Strategy

Tests use TestBed host components with `CUSTOM_ELEMENTS_SCHEMA` and real elements, in Chromium. For **each of the six elements**, they check:

- `ngModel` both ways: the model sets the element, and a user edit sets the model
- `formControl` both ways
- `disable()` and `enable()`
- touched on focusout
- `reset()`

Plus:

- `formControlName` inside a `formGroup`
- `required` and `type="email"` errors
- the manifest coverage test
- the dependency test

## Boundaries

- Always:
  - test against the real elements, in a real browser
  - keep the directive selectors scoped to form directives
  - cover every form element in the manifest
- Ask first:
  - typed wrappers for non-form elements
  - supporting Angular versions older than the peer range
  - an Angular Storybook
- Never:
  - re-implement element validation rules in Angular
  - modify `web-components` to suit Angular, beyond a bug fix (asked about first, as with `ds-select`)

## Success Criteria

1. `npx nx build ngx` produces an APF package in `packages/ngx/dist` with `fesm2022` and typings. `package.json` lists the two Angular peers and the web-components dependency.
2. **`ngModel`:** for each of the six elements, setting the model updates the element (`value`, or `checked`), and a user edit updates the model. Edits are typing, picking a select option, clicking a radio, or toggling a checkbox or switch.
3. **`formControl` and `formControlName`:** the same round-trip. `setValue` reaches the element, `control.disable()` sets `el.disabled` and `enable()` clears it, and focusout marks the control touched.
4. `form.reset()` clears every element: an empty `value`, and an unchecked `checked`.
5. **Validation:**
   - A `required` `ds-input`, `ds-select` or `ds-checkbox` left empty makes the control invalid with `{ required: true }`, and filling it makes the control valid.
   - `ds-input type="email"` with `x` gives `{ typeMismatch: true }`.
6. `ds-select` with `[(ngModel)]` and options rendered by `@for` from async data shows the model value once the options arrive. This is the case the earlier `ds-select` fix covers.
7. A test reads `custom-elements.json` and fails if any form-associated element is matched by neither directive's selector. A probe confirms it: dropping `ds-switch` from the selector fails it, then the change is reverted.
8. Peers are `@angular/core` and `@angular/forms` only, and the dependency is `@design-system/web-components` only. Built `dist` imports only `@angular/*`, `rxjs` and `@design-system/web-components/*`.
9. A fresh clone runs `npm ci` and `npx nx run-many -t build test lint typecheck -p ngx` successfully, and the whole workspace stays green.

## Out of Scope (Deferred)

- **Typed Angular wrappers for every element** (inputs and outputs checked in templates, no `CUSTOM_ELEMENTS_SCHEMA`): useful, but generator-sized work, and Angular already binds custom elements natively.
- **An Angular Storybook, or an Angular section in the host:** not requested, and the forms behaviour is covered by tests.
- **Angular wrappers for the charts:** they already bind natively with `[data]`, `[yKeys]` and `(ds-chart-click)`.
- **Re-validating when `required` is toggled at runtime without a value change:** the directive could call `registerOnValidatorChange`, but there's no need yet.

## Open Questions

1. **Angular version range.** Recommended: `>=22.0.0 <23.0.0`, the version it's built and tested with. Supporting older majors would mean building with the oldest one and testing each. Tell me if your apps use an older Angular.
2. **Scope.** Recommended: forms only, per decision 5. If you want the typed per-element wrappers in V1 as well, say so. They would be a generator like the React one, and roughly double this module.

If you approve without answering, I'll use the recommended answers.

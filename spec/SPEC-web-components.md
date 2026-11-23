# Spec: web-components — V1.1

Status: APPROVED

> **V1.1 (2026-11-23):** Storybook and the story tests moved to `storybook-host` (port 4400, `npm run storybook`, `npx nx test storybook-host`). See spec/SPEC-storybook-host.md. This package keeps its stories and its node unit tests.
> Module: `web-components` (see spec/capability-map.md). Depends on: `workspace` (done).

## Objective

A framework-agnostic library of basic, functional custom elements with **zero runtime dependencies**. They work in plain HTML and native `<form>`s, and styling is minimal. Success means each component works with mouse, keyboard and forms, every story's tests pass in a real browser, and the package emits a Custom Elements Manifest. `react` and `ngx` will generate or build their adapters from that manifest.

**Components (V1), 14 tags:**

| Tag                           | Kind         | Notes                                                                                                                                                                      |
| ----------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ds-button`                   | action       | `type=button\|submit\|reset` acts on its parent form                                                                                                                       |
| `ds-input`                    | form control | `type=text\|email\|password\|number\|search\|tel\|url`                                                                                                                     |
| `ds-textarea`                 | form control |                                                                                                                                                                            |
| `ds-checkbox`                 | form control | `checked`, `indeterminate`                                                                                                                                                 |
| `ds-radio-group` + `ds-radio` | form control | the group owns the value; arrow keys move the selection                                                                                                                    |
| `ds-select` + `ds-option`     | form control | `<ds-option value label disabled selected>` children are mirrored into a native `<select>` in the shadow root, so native keyboard and screen-reader behavior come for free |
| `ds-switch`                   | form control | `role="switch"`                                                                                                                                                            |
| `ds-dialog`                   | overlay      | wraps native `<dialog>`; modal; Esc closes; focus returns to the opener                                                                                                    |
| `ds-tabs` + `ds-tab-panel`    | navigation   | the tablist is built from each panel's `label`; arrow/Home/End keys                                                                                                        |
| `ds-tooltip`                  | overlay      | shows on hover and focus of its anchor; Esc hides it                                                                                                                       |
| `ds-table`                    | data         | `columns` + `rows` properties render a native `<table>`                                                                                                                    |

## Tech Stack

- **Plain custom elements** (`extends HTMLElement`). No Lit, no runtime dependencies: the published package.json has empty `dependencies` and no `peerDependencies`. `tslib` is removed, and this package sets `importHelpers: false`. The ES2022 target needs no helpers anyway.
- TypeScript, built by the existing Nx `tsc` target. Output is ESM only.
- **Form-associated custom elements** (`static formAssociated = true` + `ElementInternals`) for every form control. Native forms, `FormData`, reset and validity all work without a framework.
- **Browser support:** last 2 versions of Chrome, Edge, Firefox and Safari (Safari 16.4+ for `ElementInternals`). No polyfills.
- `@custom-elements-manifest/analyzer` (dev only) emits `custom-elements.json` from class members, `observedAttributes` and JSDoc.
- Storybook 10 (`@storybook/web-components-vite`), served by `storybook-host` on **port 4400**, with `@storybook/addon-docs` and `@storybook/addon-a11y`.
- Tests: `@storybook/addon-vitest` (Vitest browser mode with Playwright Chromium, headless).
- Nx: `@nx/storybook` for the Storybook targets.

New **dev** dependencies, which this spec's approval covers: `storybook`, `@storybook/web-components-vite`, `@storybook/addon-docs`, `@storybook/addon-a11y`, `@storybook/addon-vitest`, `@vitest/browser-playwright`, `playwright`, `@custom-elements-manifest/analyzer` and `@nx/storybook`. None of them ship to consumers. Versions are pinned by the lockfile.

## Commands

```
Storybook (dev):  npm run storybook                          # storybook-host, http://localhost:4400
Storybook build:  npx nx build-storybook web-components
Tests:            npx nx test storybook-host                 # story play functions + a11y, headless Chromium
                  npx nx test web-components                 # node unit tests (deps, manifest)
Manifest:         npx nx cem web-components                  # writes packages/web-components/custom-elements.json
Build:            npx nx build web-components                # runs cem first; dist/ + custom-elements.json
Lint:             npx nx lint web-components
One-time setup:   npx playwright install chromium
```

## Project Structure

```
packages/web-components/
  src/
    index.ts                      re-exports and registers every component
    lib/
      button/
        button.ts                 class DsButton + define('ds-button', …)
        button.stories.ts         stories + play-function tests
      input/ … table/             same shape per component
      shared/
        form-control.ts           base class: ElementInternals value, reset, validity, disabled
        define.ts                 define-once helper (skips if the tag is already registered)
  stories/helpers.ts              shared story helpers (not published)
  custom-elements-manifest.config.mjs
  custom-elements.json            generated, git-ignored, shipped in the npm package
  vitest.config.mts               node unit tests
```

Each component also has a subpath export: `@design-system/web-components/button` registers just that element. The root import registers all of them. package.json sets `"customElements": "custom-elements.json"` and `"sideEffects": true`.

## Code Style

```ts
import { define } from '../shared/define.js';

const template = document.createElement('template');
template.innerHTML = `<button part="button"><slot></slot></button>`;

/**
 * A basic button.
 * @tag ds-button
 * @slot - The button label.
 * @csspart button - The inner native button.
 */
export class DsButton extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ['disabled'];

  #internals = this.attachInternals();
  #button: HTMLButtonElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    root.append(template.content.cloneNode(true));
    this.#button = root.querySelector('button') as HTMLButtonElement;
    this.#button.addEventListener('click', () => this.#activate());
  }

  /** Disables the button. Reflects to the `disabled` attribute. */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value);
  }

  /** What the button does in a form. Reflects to the `type` attribute. */
  get type(): 'button' | 'submit' | 'reset' {
    const t = this.getAttribute('type');
    return t === 'submit' || t === 'reset' ? t : 'button';
  }
  set type(value: 'button' | 'submit' | 'reset') {
    this.setAttribute('type', value);
  }

  attributeChangedCallback(): void {
    this.#button.disabled = this.disabled;
  }

  #activate(): void {
    if (this.disabled) return;
    if (this.type === 'submit') this.#internals.form?.requestSubmit();
    else if (this.type === 'reset') this.#internals.form?.reset();
  }
}

define('ds-button', DsButton);
```

**Conventions:**

- Tags use the `ds-` prefix. Classes use `Ds<Name>`. File names are kebab-case.
- Every public property is a getter/setter pair that reflects to an attribute, except rich data (`ds-table` `columns`/`rows`), which is property-only. Every public property, event, slot and part has a JSDoc tag (`@fires`, `@slot`, `@csspart`). The manifest, and therefore the React and Angular adapters, come from these tags.
- **Events:** form controls fire native-style `input` (while editing) and `change` (on commit) events that bubble and are `composed`. The current value is on `event.target.value` (or `.checked`). The dialog fires `ds-open`/`ds-close`, and tabs fire `ds-tab-change` with `detail: { index }`. Event names never collide with React's synthetic names.
- Shadow DOM everywhere, built from a module-level `<template>`. Styling stays minimal: a few CSS custom properties (`--ds-*`) for focus ring and spacing, set through one shared constructable stylesheet.
- **Labels:** every form control has a `label` attribute that renders a `<label>` inside its shadow root, tied to the native control. An outside `<label for>` can't reach the native control inside shadow DOM, so axe would flag it as unnamed.

## Testing Strategy

- **Level:** Storybook interaction tests (play functions) run by `@storybook/addon-vitest` in headless Chromium. That is the "Storybook unit testing" you asked for. A pure-logic Vitest unit test is added only if a shared helper grows real logic.
- **Required stories per component:** `Default`, plus one story per behavior in the success criteria (for example `FormParticipation`, `Keyboard`, `Disabled`). Each one asserts with `expect` inside `play`.
- **Accessibility:** `addon-a11y` runs axe on every story during tests, set to fail on violations.
- **Placement:** `*.stories.ts` next to each component. The placeholder `web-components.spec.ts` is deleted.
- **No coverage % threshold.** The bar is one behavior story per success criterion.

## Boundaries

- Always: write the story test before or with the component; keep JSDoc complete so the manifest is complete; run `nx test web-components` and `nx test storybook-host` before each commit.
- Ask first: changing a tag name, event name or public property once a component is committed (the adapters depend on them); adding new components.
- Never: add a runtime dependency (`dependencies` or `peerDependencies`) to this package; depend on any framework (React, Angular); hand-edit `custom-elements.json`; disable an a11y rule to make a test pass without asking.

## Success Criteria

1. All 14 tags register and render in Storybook at `http://localhost:4400` (storybook-host).
2. **Forms:** inside a native `<form>`, `input`, `textarea`, `checkbox`, `radio-group`, `select` and `switch`:
   - (a) appear in `new FormData(form)` under their `name`
   - (b) go back to their initial value on `form.reset()`
   - (c) make `form.checkValidity()` false when `required` and empty
   - (d) are skipped by the form when `disabled`
3. **Select options:** adding, removing or changing a `ds-option` after the first render updates the native `<select>`, and `selected` on a `ds-option` sets the initial value.
4. **Events:** each form control fires bubbling, composed `input` and `change` events, with the new value readable from `event.target`.
5. **Keyboard:**
   - Button: Enter and Space activate it. `type="submit"` submits the form.
   - Radio group and tabs: arrow keys move the selection, and Home/End jump to the ends.
   - Dialog: Esc closes it and focus returns to the opener.
   - Tooltip: shows on focus and hides on Esc.
6. `npx nx test storybook-host` exits 0 with every story's `play` passing and zero axe violations.
7. `npx nx build web-components` emits `dist/` and a `custom-elements.json` that lists all 14 tags with their attributes, properties and events.
8. **Zero dependencies:** the package's `package.json` has no `dependencies` or `peerDependencies`, and the built `dist/` has no bare-module imports. A check in the test target asserts both.
9. A plain HTML page with `<script type="module">` importing the built package renders a working `ds-button` and `ds-input` with no framework. Storybook's web-components renderer is framework-free, so the `Default` stories count as this check.
10. `npx nx run-many -t build test lint` stays green for the whole workspace.

## Out of Scope (Deferred)

- Theming, design tokens and dark mode: you asked for functional, not fancy.
- Table sorting, pagination, selection and virtual scrolling: V1 is display only.
- Combobox/autocomplete, `ds-optgroup`, date picker, menu, toast and other components not on the list.
- SSR or declarative shadow DOM: the module-level `<template>` needs `document`.
- RTL and i18n strings.
- Visual-regression screenshots.
- Publishing to npm: it waits for the real scope; `nx release` is already wired.

## Open Questions

None. All four review questions are resolved: `ds-` prefix, zero runtime dependencies, last-2-versions browser support, `ds-option` children.

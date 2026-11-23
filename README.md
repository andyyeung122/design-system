# design-system

Nx monorepo for a framework-agnostic web component library and its framework adapters.

- Module map: [spec/capability-map.md](spec/capability-map.md)
- Specs: [spec/](spec/)
- Current plan: [tasks/plan.md](tasks/plan.md)

```
npm ci
npx nx run-many -t build test lint
npm run storybook                    # host (4400) with its React section; starts storybook-react (4403) first
npm run storybook:react              # React wrappers only, http://localhost:4403
npm run storybook:host               # web components + charts only, http://localhost:4400
                                     # (start storybook:react first to see the React section)
npx nx graph
npx nx release --dry-run
```

## Angular forms (`@design-system/ngx`)

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DS_FORMS } from '@design-system/ngx'; // also registers the six form elements

@Component({
  imports: [FormsModule, DS_FORMS],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<ds-input
    label="Email"
    type="email"
    required
    [(ngModel)]="email"
  ></ds-input>`,
})
export class Signup {
  email = '';
}
```

`ds-input`, `ds-textarea`, `ds-select`, `ds-radio-group`, `ds-checkbox` and `ds-switch` work
with `ngModel`, `formControl` and `formControlName`: values both ways, `disable()`, touched,
`reset()`, and the element's own validity as `errors` (`valueMissing` → `required`).
Angular 22.

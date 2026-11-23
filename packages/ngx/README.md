# @design-system/ngx

Angular 22 forms support for the `@design-system/web-components` form elements.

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

| Directive           | Elements                                                 | Model               |
| ------------------- | -------------------------------------------------------- | ------------------- |
| `DsValueAccessor`   | `ds-input`, `ds-textarea`, `ds-select`, `ds-radio-group` | `value` (string)    |
| `DsCheckedAccessor` | `ds-checkbox`, `ds-switch`                               | `checked` (boolean) |

Both work with `ngModel`, `formControl` and `formControlName`:

- values flow both ways
- `disable()` and `enable()` set the element's `disabled`
- leaving the element marks the control touched
- `reset()` clears the element

The element's own validity becomes the control's `errors`: `valueMissing` becomes `required`, and other failing flags keep their names, such as `typeMismatch`.

Other elements (tabs, dialog, the charts) need no adapter. Import them from `@design-system/web-components` and bind them with `[prop]` and `(event)`.

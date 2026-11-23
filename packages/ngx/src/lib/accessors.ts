import { Directive, ElementRef, forwardRef, inject } from '@angular/core';
import {
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  type ControlValueAccessor,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import type { DsCheckbox } from '@design-system/web-components';
import { validityErrors } from './validity';

/** What both accessors need from a form element (every DsFormControl has it). */
interface FormElement extends HTMLElement {
  disabled: boolean;
  readonly validity: ValidityState;
}

/** The shared ControlValueAccessor + Validator plumbing. Subclasses add value I/O. */
@Directive()
abstract class DsFormDirective<E extends FormElement, V>
  implements ControlValueAccessor, Validator
{
  protected readonly el: E = inject<ElementRef<E>>(ElementRef).nativeElement;
  protected onChange: (value: V) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  abstract writeValue(value: V | null): void;

  registerOnChange(fn: (value: V) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.el.disabled = disabled;
  }
  validate(): ValidationErrors | null {
    return validityErrors(this.el.validity);
  }
}

/**
 * Forms support for `ds-input`, `ds-textarea`, `ds-select` and `ds-radio-group`: the model
 * is `value` (string), updated on every `input`. Leaving the element marks it touched.
 */
@Directive({
  selector:
    'ds-input[ngModel],ds-input[formControl],ds-input[formControlName],' +
    'ds-textarea[ngModel],ds-textarea[formControl],ds-textarea[formControlName],' +
    'ds-select[ngModel],ds-select[formControl],ds-select[formControlName],' +
    'ds-radio-group[ngModel],ds-radio-group[formControl],ds-radio-group[formControlName]',
  host: { '(input)': 'onChange(el.value)', '(focusout)': 'onTouched()' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DsValueAccessor),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => DsValueAccessor),
      multi: true,
    },
  ],
})
export class DsValueAccessor extends DsFormDirective<
  FormElement & { value: string },
  string
> {
  writeValue(value: string | null): void {
    this.el.value = value ?? '';
  }
}

/**
 * Forms support for `ds-checkbox` and `ds-switch`: the model is `checked` (boolean),
 * updated on `change`. Leaving the element marks the control touched.
 */
@Directive({
  selector:
    'ds-checkbox[ngModel],ds-checkbox[formControl],ds-checkbox[formControlName],' +
    'ds-switch[ngModel],ds-switch[formControl],ds-switch[formControlName]',
  host: { '(change)': 'onChange(el.checked)', '(focusout)': 'onTouched()' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DsCheckedAccessor),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => DsCheckedAccessor),
      multi: true,
    },
  ],
})
export class DsCheckedAccessor extends DsFormDirective<DsCheckbox, boolean> {
  writeValue(checked: boolean | null): void {
    this.el.checked = !!checked;
  }
}

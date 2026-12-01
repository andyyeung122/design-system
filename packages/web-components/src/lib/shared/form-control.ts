import { attach } from './shadow.js';

type NativeControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const VALIDITY_FLAGS = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooLong',
  'tooShort',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
  'customError',
] as const;

/**
 * Shared base for form-associated controls that wrap one native control in shadow DOM.
 * Handles name, disabled, required, label, form value, validity, reset and `change` re-dispatch.
 * Subclasses render a template containing `<label for="control">` and the native `#control`.
 */
export abstract class DsFormControl extends HTMLElement {
  static formAssociated = true;

  protected readonly internals = this.attachInternals();
  protected readonly control: NativeControl;
  #label: HTMLElement | null;
  #formDisabled = false;

  constructor(template: HTMLTemplateElement, styles: CSSStyleSheet) {
    super();
    const root = attach(this, template, styles, { delegatesFocus: true });
    this.control = root.getElementById('control') as NativeControl;
    this.#label = root.querySelector('[part="label"]');
    // Native `input` is composed and already escapes the shadow root; `change` isn't.
    this.control.addEventListener('change', () =>
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      ),
    );
  }

  /** The value this control submits, or null to submit nothing. */
  protected abstract formValue(): string | null;
  /** Restore the initial value (called on form reset). */
  protected abstract resetValue(): void;

  /** Form field name. Reflects to the `name` attribute. */
  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(value: string) {
    this.setAttribute('name', value);
  }

  /** Disables the control and leaves it out of form submission. Reflects to `disabled`. */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value);
  }

  /** Makes the control invalid while it has no value. Reflects to `required`. */
  get required(): boolean {
    return this.hasAttribute('required');
  }
  set required(value: boolean) {
    this.toggleAttribute('required', value);
  }

  /** Visible label text, rendered inside the shadow root. Reflects to `label`. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }

  /** The parent form, if any. */
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }
  get validity(): ValidityState {
    return this.internals.validity;
  }
  get validationMessage(): string {
    return this.internals.validationMessage;
  }
  get willValidate(): boolean {
    return this.internals.willValidate;
  }
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }
  /** True when disabled directly or by a disabled `<fieldset>`. */
  protected get effectivelyDisabled(): boolean {
    return this.disabled || this.#formDisabled;
  }
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'label' && this.#label) this.#label.textContent = this.label;
    this.control.disabled = this.disabled || this.#formDisabled;
    this.control.required = this.required;
    this.sync();
  }

  connectedCallback(): void {
    this.sync();
  }

  formResetCallback(): void {
    this.resetValue();
    this.sync();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.control.disabled = this.disabled || disabled;
  }

  /** Push the current value and the native control's validity into the form. */
  protected sync(): void {
    this.internals.setFormValue(this.formValue());
    const v = this.control.validity;
    // A disabled native control is barred from validation and reports no message,
    // which setValidity() rejects; the host is barred too, so it counts as valid.
    if (v.valid || !this.control.willValidate) {
      this.internals.setValidity({});
      return;
    }
    const flags: ValidityStateFlags = {};
    for (const f of VALIDITY_FLAGS) if (v[f]) flags[f] = true;
    this.internals.setValidity(
      flags,
      this.control.validationMessage,
      this.control,
    );
  }
}

import { DsFormControl } from './form-control.js';

/** Shared value, initial-value and placeholder handling for ds-input and ds-textarea. */
export abstract class DsTextField extends DsFormControl {
  declare protected readonly control: HTMLInputElement | HTMLTextAreaElement;
  #dirty = false;

  constructor(template: HTMLTemplateElement, styles: CSSStyleSheet) {
    super(template, styles);
    this.control.addEventListener('input', () => {
      this.#dirty = true;
      this.sync();
    });
  }

  /** Current value. The `value` attribute is the initial value that reset restores. */
  get value(): string {
    return this.control.value;
  }
  set value(value: string) {
    this.control.value = value;
    this.sync();
  }

  /** Hint shown while empty. Reflects to the `placeholder` attribute. */
  get placeholder(): string {
    return this.getAttribute('placeholder') ?? '';
  }
  set placeholder(value: string) {
    this.setAttribute('placeholder', value);
  }

  override attributeChangedCallback(name: string): void {
    if (name === 'placeholder') this.control.placeholder = this.placeholder;
    // Like native fields, the attribute only moves the value until the user edits.
    if (name === 'value' && !this.#dirty)
      this.control.value = this.getAttribute('value') ?? '';
    super.attributeChangedCallback(name);
  }

  protected formValue(): string {
    return this.control.value;
  }

  protected resetValue(): void {
    this.#dirty = false;
    this.control.value = this.getAttribute('value') ?? '';
  }
}

import { styles } from '../../generated/checkbox.styles.js';
import { define } from '../shared/define.js';
import { DsFormControl } from '../shared/form-control.js';

const template = document.createElement('template');
template.innerHTML = `<input part="input" id="control" type="checkbox" class="check"><label part="label" for="control" class="check-label"></label>`;

/**
 * A checkbox that takes part in native forms. Submits `value` (default "on") only while checked.
 * @tag ds-checkbox
 * @fires input - When toggled. Read the new state from `event.target.checked`.
 * @fires change - When toggled.
 * @csspart input - The inner native checkbox.
 * @csspart label - The label.
 */
export class DsCheckbox extends DsFormControl {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = [
    'name',
    'disabled',
    'required',
    'label',
    'value',
    'checked',
    'indeterminate',
  ];

  declare protected readonly control: HTMLInputElement;
  #dirty = false;

  constructor(tpl: HTMLTemplateElement = template, sheet: CSSStyleSheet = styles) {
    super(tpl, sheet);
    this.control.addEventListener('input', () => {
      this.#dirty = true;
      this.removeAttribute('indeterminate');
      this.sync();
    });
  }

  /** Current checked state. The `checked` attribute is the initial state that reset restores. */
  get checked(): boolean {
    return this.control.checked;
  }
  set checked(value: boolean) {
    this.control.checked = value;
    this.sync();
  }

  /** Mixed state. Cleared when the user toggles. Reflects to the `indeterminate` attribute. */
  get indeterminate(): boolean {
    return this.hasAttribute('indeterminate');
  }
  set indeterminate(value: boolean) {
    this.toggleAttribute('indeterminate', value);
  }

  /** Value submitted while checked. Reflects to the `value` attribute. */
  get value(): string {
    return this.getAttribute('value') ?? 'on';
  }
  set value(value: string) {
    this.setAttribute('value', value);
  }

  override attributeChangedCallback(name: string): void {
    if (name === 'checked' && !this.#dirty)
      this.control.checked = this.hasAttribute('checked');
    if (name === 'indeterminate')
      this.control.indeterminate = this.indeterminate;
    super.attributeChangedCallback(name);
  }

  protected formValue(): string | null {
    return this.control.checked ? this.value : null;
  }

  protected resetValue(): void {
    this.#dirty = false;
    this.control.checked = this.hasAttribute('checked');
  }
}

define('ds-checkbox', DsCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    'ds-checkbox': DsCheckbox;
  }
}

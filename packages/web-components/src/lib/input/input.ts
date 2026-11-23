import { define } from '../shared/define.js';
import { DsFormControl } from '../shared/form-control.js';

const template = document.createElement('template');
template.innerHTML = `<label part="label" for="control"></label><input part="input" id="control">`;

const TYPES = [
  'text',
  'email',
  'password',
  'number',
  'search',
  'tel',
  'url',
] as const;
export type DsInputType = (typeof TYPES)[number];

/**
 * A single-line text field that takes part in native forms.
 * @tag ds-input
 * @fires input - On every edit. Read the new value from `event.target.value`.
 * @fires change - When an edit is committed (blur or Enter).
 * @csspart label - The label.
 * @csspart input - The inner native input.
 */
export class DsInput extends DsFormControl {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = [
    'name',
    'disabled',
    'required',
    'label',
    'value',
    'type',
    'placeholder',
  ];

  declare protected readonly control: HTMLInputElement;
  #dirty = false;

  constructor() {
    super(template);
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

  /** Input type. Reflects to the `type` attribute. */
  get type(): DsInputType {
    const t = this.getAttribute('type') as DsInputType | null;
    return t && TYPES.includes(t) ? t : 'text';
  }
  set type(value: DsInputType) {
    this.setAttribute('type', value);
  }

  /** Hint shown while empty. Reflects to the `placeholder` attribute. */
  get placeholder(): string {
    return this.getAttribute('placeholder') ?? '';
  }
  set placeholder(value: string) {
    this.setAttribute('placeholder', value);
  }

  override attributeChangedCallback(name: string): void {
    if (name === 'type') this.control.type = this.type;
    if (name === 'placeholder') this.control.placeholder = this.placeholder;
    // Like native inputs, the attribute only moves the value until the user edits.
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

define('ds-input', DsInput);

declare global {
  interface HTMLElementTagNameMap {
    'ds-input': DsInput;
  }
}

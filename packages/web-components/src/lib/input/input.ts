import { styles } from '../../generated/input.styles.js';
import { define } from '../shared/define.js';
import { DsTextField } from '../shared/text-field.js';

const template = document.createElement('template');
template.innerHTML = `<label part="label" for="control" class="field-label"></label><input part="input" id="control" class="field-control h-control">`;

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
export class DsInput extends DsTextField {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = [
    'name',
    'disabled',
    'required',
    'label',
    'value',
    'placeholder',
    'type',
  ];

  declare protected readonly control: HTMLInputElement;

  constructor() {
    super(template, styles);
  }

  /** Input type. Reflects to the `type` attribute. */
  get type(): DsInputType {
    const t = this.getAttribute('type') as DsInputType | null;
    return t && TYPES.includes(t) ? t : 'text';
  }
  set type(value: DsInputType) {
    this.setAttribute('type', value);
  }

  override attributeChangedCallback(name: string): void {
    if (name === 'type') this.control.type = this.type;
    super.attributeChangedCallback(name);
  }
}

define('ds-input', DsInput);

declare global {
  interface HTMLElementTagNameMap {
    'ds-input': DsInput;
  }
}

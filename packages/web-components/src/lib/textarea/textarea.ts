import { styles } from '../../generated/textarea.styles.js';
import { define } from '../shared/define.js';
import { DsTextField } from '../shared/text-field.js';

const template = document.createElement('template');
template.innerHTML = `<label part="label" for="control" class="field-label"></label><textarea part="textarea" id="control" class="field-control min-h-[4.5rem] resize-y py-1.5"></textarea>`;

/**
 * A multi-line text field that takes part in native forms.
 * @tag ds-textarea
 * @fires input - On every edit. Read the new value from `event.target.value`.
 * @fires change - When an edit is committed (blur).
 * @csspart label - The label.
 * @csspart textarea - The inner native textarea.
 */
export class DsTextarea extends DsTextField {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = [
    'name',
    'disabled',
    'required',
    'label',
    'value',
    'placeholder',
    'rows',
  ];

  declare protected readonly control: HTMLTextAreaElement;

  constructor() {
    super(template, styles);
  }

  /** Visible text lines. Reflects to the `rows` attribute. */
  get rows(): number {
    return Number(this.getAttribute('rows')) || 2;
  }
  set rows(value: number) {
    this.setAttribute('rows', String(value));
  }

  override attributeChangedCallback(name: string): void {
    if (name === 'rows') this.control.rows = this.rows;
    super.attributeChangedCallback(name);
  }
}

define('ds-textarea', DsTextarea);

declare global {
  interface HTMLElementTagNameMap {
    'ds-textarea': DsTextarea;
  }
}

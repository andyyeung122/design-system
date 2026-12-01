import { styles } from '../../generated/button.styles.js';
import { attach } from '../shared/shadow.js';
import { define } from '../shared/define.js';

const template = document.createElement('template');
template.innerHTML = `<button part="button" class="button inline-flex h-control cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm border px-3.5 text-sm font-semibold transition-colors duration-100"><slot></slot></button>`;

/**
 * A basic button. With `type="submit"` or `type="reset"` it acts on its parent form.
 * @tag ds-button
 * @slot - The button label.
 * @csspart button - The inner native button.
 */
export class DsButton extends HTMLElement {
  static formAssociated = true;
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['disabled', 'type', 'variant'];

  #internals = this.attachInternals();
  #button: HTMLButtonElement;

  constructor() {
    super();
    const root = attach(this, template, styles, { delegatesFocus: true });
    this.#button = root.querySelector('button') as HTMLButtonElement;
    // Native <button> already turns Enter/Space into click.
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

  /** How much the button stands out: `primary` for the main action, `danger` for destructive ones. Reflects to the `variant` attribute. */
  get variant(): 'neutral' | 'primary' | 'danger' {
    const v = this.getAttribute('variant');
    return v === 'primary' || v === 'danger' ? v : 'neutral';
  }
  set variant(value: 'neutral' | 'primary' | 'danger') {
    if (value === 'neutral') this.removeAttribute('variant');
    else this.setAttribute('variant', value);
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

declare global {
  interface HTMLElementTagNameMap {
    'ds-button': DsButton;
  }
}

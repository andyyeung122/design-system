import { define } from '../shared/define.js';

const template = document.createElement('template');
template.innerHTML = `<button part="button"><slot></slot></button>`;

/**
 * A basic button. With `type="submit"` or `type="reset"` it acts on its parent form.
 * @tag ds-button
 * @slot - The button label.
 * @csspart button - The inner native button.
 */
export class DsButton extends HTMLElement {
  static formAssociated = true;
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['disabled', 'type'];

  #internals = this.attachInternals();
  #button: HTMLButtonElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    root.append(template.content.cloneNode(true));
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

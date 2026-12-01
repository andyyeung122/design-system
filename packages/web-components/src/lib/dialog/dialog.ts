import { styles } from '../../generated/dialog.styles.js';
import { attach } from '../shared/shadow.js';
import { define } from '../shared/define.js';

const template = document.createElement('template');
template.innerHTML = `<dialog part="dialog" class="dialog"><slot></slot></dialog>`;

/**
 * A modal dialog built on native `<dialog>`. Esc closes it and focus returns to
 * whatever was focused when it opened.
 * @tag ds-dialog
 * @slot - Dialog content.
 * @fires ds-open - After the dialog opens.
 * @fires ds-close - After the dialog closes (Esc, close(), or removing `open`).
 * @csspart dialog - The inner native dialog.
 */
export class DsDialog extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['open', 'label'];

  #dialog: HTMLDialogElement;
  #opener: HTMLElement | null = null;

  constructor() {
    super();
    const root = attach(this, template, styles);
    this.#dialog = root.querySelector('dialog') as HTMLDialogElement;
    this.#dialog.addEventListener('close', () => this.#onClosed());
    // Handled here as well as natively, so Esc works for scripted keyboard input too.
    this.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !this.open) return;
      e.preventDefault();
      this.close();
    });
  }

  /** Whether the dialog is showing. Reflects to `open`. */
  get open(): boolean {
    return this.hasAttribute('open');
  }
  set open(value: boolean) {
    this.toggleAttribute('open', value);
  }

  /** Accessible name of the dialog. Reflects to `label`. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }

  /** Open as a modal. */
  show(): void {
    this.open = true;
  }

  /** Close and return focus to the opener. */
  close(): void {
    this.open = false;
  }

  connectedCallback(): void {
    if (this.open) this.#showModal();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'label') {
      if (this.label) this.#dialog.setAttribute('aria-label', this.label);
      else this.#dialog.removeAttribute('aria-label');
      return;
    }
    if (this.open) this.#showModal();
    else if (this.#dialog.open) this.#dialog.close();
  }

  #showModal(): void {
    if (this.#dialog.open || !this.isConnected) return;
    this.#opener = deepActiveElement();
    this.#dialog.showModal();
    this.dispatchEvent(new Event('ds-open', { bubbles: true, composed: true }));
  }

  #onClosed(): void {
    this.removeAttribute('open');
    this.#opener?.focus();
    this.#opener = null;
    this.dispatchEvent(
      new Event('ds-close', { bubbles: true, composed: true }),
    );
  }
}

function deepActiveElement(): HTMLElement | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el instanceof HTMLElement ? el : null;
}

define('ds-dialog', DsDialog);

declare global {
  interface HTMLElementTagNameMap {
    'ds-dialog': DsDialog;
  }
}

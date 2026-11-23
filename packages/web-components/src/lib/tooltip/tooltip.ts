import { define } from '../shared/define.js';

const template = document.createElement('template');
template.innerHTML = `<style>
  :host { position: relative; display: inline-block; }
  [part='tooltip'] {
    position: absolute; top: 100%; left: 0; margin-top: 4px; padding: 2px 6px;
    background: #222; color: #fff; font-size: 0.85em; white-space: nowrap; z-index: 1;
  }
  [part='tooltip'][hidden] { display: none; }
</style><slot></slot><div part="tooltip" hidden><slot name="tip"></slot></div>`;

let nextId = 0;

/**
 * Shows `text` while its child (the anchor) is hovered or focused. Esc hides it.
 * The anchor is linked to the tooltip with `aria-describedby`.
 * @tag ds-tooltip
 * @slot - The anchor element, e.g. a button.
 * @csspart tooltip - The tooltip bubble.
 */
export class DsTooltip extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['text'];

  #bubble: HTMLElement;
  #tip: HTMLSpanElement | null = null;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#bubble = root.querySelector('[part="tooltip"]') as HTMLElement;
    this.addEventListener('mouseenter', () => this.show());
    this.addEventListener('mouseleave', () => this.hide());
    this.addEventListener('focusin', () => this.show());
    this.addEventListener('focusout', () => this.hide());
    this.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.hide();
    });
  }

  /** Tooltip text. Reflects to `text`. */
  get text(): string {
    return this.getAttribute('text') ?? '';
  }
  set text(value: string) {
    this.setAttribute('text', value);
  }

  /** Whether the tooltip is showing. */
  get visible(): boolean {
    return !this.#bubble.hidden;
  }

  show(): void {
    if (this.text) this.#bubble.hidden = false;
  }

  hide(): void {
    this.#bubble.hidden = true;
  }

  connectedCallback(): void {
    if (!this.#tip) {
      // aria-describedby can't point into shadow DOM, so the described text is a
      // light-DOM child, slotted into the bubble.
      this.#tip = document.createElement('span');
      this.#tip.slot = 'tip';
      this.#tip.id = `ds-tooltip-${++nextId}`;
      this.#tip.setAttribute('role', 'tooltip');
      this.append(this.#tip);
    }
    this.#tip.textContent = this.text;
    const anchor = [...this.children].find((c) => c !== this.#tip);
    if (anchor) {
      const ids = new Set(
        (anchor.getAttribute('aria-describedby') ?? '').split(/\s+/),
      );
      ids.delete('');
      ids.add(this.#tip.id);
      anchor.setAttribute('aria-describedby', [...ids].join(' '));
    }
  }

  attributeChangedCallback(): void {
    if (this.#tip) this.#tip.textContent = this.text;
    if (!this.text) this.hide();
  }
}

define('ds-tooltip', DsTooltip);

declare global {
  interface HTMLElementTagNameMap {
    'ds-tooltip': DsTooltip;
  }
}

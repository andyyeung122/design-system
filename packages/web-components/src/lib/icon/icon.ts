import { styles } from '../../generated/icon.styles.js';
import { attach } from '../shared/shadow.js';
import { define } from '../shared/define.js';

/**
 * Where the host app serves its icons. Set `iconConfig.path` once at startup, before icons render:
 * `<ds-icon src="check">` then loads `${iconConfig.path}/check.svg`.
 */
// shortcut: icons already on the page don't re-resolve when path changes later; add a setter if apps need that.
export const iconConfig = { path: '' };

const template = document.createElement('template');
template.innerHTML = `<img part="icon" class="icon" alt="">`;

/**
 * An SVG icon loaded from `iconConfig.path`. Decorative unless it has a `label`.
 * @tag ds-icon
 * @csspart icon - The inner img.
 */
export class DsIcon extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['src', 'label'];

  #img: HTMLImageElement;

  constructor() {
    super();
    this.#img = attach(this, template, styles).querySelector('img') as HTMLImageElement;
  }

  /** Icon name, without the `.svg` extension. Reflects to `src`. */
  get src(): string {
    return this.getAttribute('src') ?? '';
  }
  set src(value: string) {
    this.setAttribute('src', value);
  }

  /** Accessible name. Leave empty for a decorative icon. Reflects to `label`. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  #render(): void {
    const base = iconConfig.path.replace(/\/+$/, '');
    if (this.src) this.#img.src = `${base}/${this.src}.svg`;
    else this.#img.removeAttribute('src');
    this.#img.alt = this.label;
  }
}

define('ds-icon', DsIcon);

declare global {
  interface HTMLElementTagNameMap {
    'ds-icon': DsIcon;
  }
}

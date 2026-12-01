import { styles } from '../../generated/tabs.styles.js';
import { attach } from '../shared/shadow.js';
import { define } from '../shared/define.js';

/**
 * One panel of a ds-tabs. Its `label` becomes the tab text. Only the active panel is shown.
 * @tag ds-tab-panel
 * @slot - Panel content.
 */
export class DsTabPanel extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['label'];

  /** Tab text. Reflects to `label`. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }
}

const template = document.createElement('template');
// ARIA id references can't cross shadow DOM, so the tabs and the single tabpanel wrapper
// both live here; manual slot assignment puts only the active ds-tab-panel in the wrapper.
template.innerHTML = `<div part="tablist" role="tablist" class="tablist"></div><div part="panel" role="tabpanel" id="panel" tabindex="0" class="tabpanel"><slot></slot></div>`;

/**
 * Tabs built from ds-tab-panel children. Arrow keys, Home and End move between tabs and
 * activate them.
 * @tag ds-tabs
 * @slot - ds-tab-panel elements.
 * @fires ds-tab-change - When the user activates a tab. `event.detail.index` is the new index.
 * @csspart tablist - The row of tabs.
 * @csspart tab - Each tab button.
 * @csspart panel - The active panel's container.
 */
export class DsTabs extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['selected', 'label'];

  #tablist: HTMLElement;
  #panel: HTMLElement;
  #slot: HTMLSlotElement;

  constructor() {
    super();
    const root = attach(this, template, styles, { slotAssignment: 'manual' });
    this.#tablist = root.querySelector('[role="tablist"]') as HTMLElement;
    this.#panel = root.querySelector('[role="tabpanel"]') as HTMLElement;
    this.#slot = root.querySelector('slot') as HTMLSlotElement;
    this.#tablist.addEventListener('click', (e) => {
      const tab = (e.target as Element).closest('[role="tab"]');
      if (tab) this.#activate([...this.#tablist.children].indexOf(tab), false);
    });
    this.#tablist.addEventListener('keydown', (e) => this.#onKeydown(e));
    new MutationObserver(() => this.#render()).observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['label'],
    });
  }

  connectedCallback(): void {
    this.#render();
  }

  /** Index of the active tab. Reflects to `selected`. */
  get selected(): number {
    const i = Number(this.getAttribute('selected'));
    return Number.isInteger(i) && i >= 0 ? i : 0;
  }
  set selected(value: number) {
    this.setAttribute('selected', String(value));
  }

  /** Accessible name for the tab list. Reflects to `label`. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  #panels(): DsTabPanel[] {
    const panels = [
      ...this.querySelectorAll(':scope > ds-tab-panel'),
    ] as DsTabPanel[];
    // Children upgrade after this parent connects; upgrade now so getters exist.
    for (const p of panels) customElements.upgrade(p);
    return panels;
  }

  #render(): void {
    const panels = this.#panels();
    const active = Math.min(this.selected, Math.max(panels.length - 1, 0));
    if (this.label) this.#tablist.setAttribute('aria-label', this.label);
    else this.#tablist.removeAttribute('aria-label');

    this.#tablist.replaceChildren(
      ...panels.map((p, i) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.id = `tab-${i}`;
        tab.part.add('tab');
        tab.className = 'tab';
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', String(i === active));
        tab.setAttribute('aria-controls', 'panel');
        tab.tabIndex = i === active ? 0 : -1;
        tab.textContent = p.label;
        return tab;
      }),
    );
    this.#panel.setAttribute('aria-labelledby', `tab-${active}`);
    this.#slot.assign(...(panels[active] ? [panels[active]] : []));
  }

  #activate(index: number, focus: boolean): void {
    if (index < 0) return;
    const changed = index !== this.selected;
    this.selected = index;
    if (focus)
      (this.#tablist.children[index] as HTMLElement | undefined)?.focus();
    if (changed) {
      this.dispatchEvent(
        new CustomEvent('ds-tab-change', {
          bubbles: true,
          composed: true,
          detail: { index },
        }),
      );
    }
  }

  #onKeydown(e: KeyboardEvent): void {
    const count = this.#tablist.children.length;
    const i = this.selected;
    const next: Record<string, number> = {
      ArrowRight: (i + 1) % count,
      ArrowLeft: (i - 1 + count) % count,
      Home: 0,
      End: count - 1,
    };
    if (!(e.key in next) || count === 0) return;
    e.preventDefault();
    this.#activate(next[e.key], true);
  }
}

define('ds-tab-panel', DsTabPanel);
define('ds-tabs', DsTabs);

declare global {
  interface HTMLElementTagNameMap {
    'ds-tab-panel': DsTabPanel;
    'ds-tabs': DsTabs;
  }
  interface HTMLElementEventMap {
    'ds-tab-change': CustomEvent<{ index: number }>;
  }
}

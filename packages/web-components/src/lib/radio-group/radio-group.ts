import { define } from '../shared/define.js';
import { DsFormControl } from '../shared/form-control.js';

const groupTemplate = document.createElement('template');
// The hidden native input carries value + `required` so validity comes from the browser.
groupTemplate.innerHTML = `<span part="label" aria-hidden="true"></span><slot></slot><input id="control" hidden tabindex="-1" aria-hidden="true">`;

const radioTemplate = document.createElement('template');
radioTemplate.innerHTML = `<style>
  :host { display: flex; gap: 0.25em; cursor: pointer; }
  :host([aria-disabled='true']) { cursor: default; opacity: 0.6; }
  [part='control']::before { content: '\\25CB'; }
  :host([aria-checked='true']) [part='control']::before { content: '\\25CF'; }
</style><span part="control" aria-hidden="true"></span><slot></slot>`;

/**
 * One option in a ds-radio-group. Its group owns selection, focus and form value.
 * @tag ds-radio
 * @slot - The option label.
 * @csspart control - The radio dot.
 */
export class DsRadio extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['value', 'checked', 'disabled'];

  #checked = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(
      radioTemplate.content.cloneNode(true),
    );
  }

  connectedCallback(): void {
    this.setAttribute('role', 'radio');
    this.#render();
  }

  /** Value the group submits while this radio is selected. Reflects to `value`. */
  get value(): string {
    return this.getAttribute('value') ?? 'on';
  }
  set value(value: string) {
    this.setAttribute('value', value);
  }

  /** Current selection. The `checked` attribute is the initial selection that reset restores. */
  get checked(): boolean {
    return this.#checked;
  }
  set checked(value: boolean) {
    this.#checked = value;
    this.#render();
  }

  /** Makes this option unselectable. Reflects to `disabled`. */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value);
  }

  attributeChangedCallback(name: string): void {
    if (name === 'checked') this.#checked = this.hasAttribute('checked');
    this.#render();
    // The group may not be upgraded yet; its connectedCallback refreshes then.
    this.closest('ds-radio-group')?.refresh?.();
  }

  #render(): void {
    this.setAttribute('aria-checked', String(this.#checked));
    this.setAttribute('aria-disabled', String(this.disabled));
  }
}

/**
 * A group of ds-radio options that takes part in native forms as one field.
 * Arrow keys move and select; Home/End jump to the ends; only one radio is in the tab order.
 * @tag ds-radio-group
 * @slot - ds-radio elements.
 * @fires input - When the user selects a radio. Read `event.target.value`.
 * @fires change - When the user selects a radio.
 * @csspart label - The group label.
 */
export class DsRadioGroup extends DsFormControl {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['name', 'disabled', 'required', 'label'];

  declare protected readonly control: HTMLInputElement;

  constructor() {
    super(groupTemplate);
    this.shadowRoot
      ?.querySelector('slot')
      ?.addEventListener('slotchange', () => this.refresh());
    this.addEventListener('click', (e) => {
      const radio = (e.target as Element).closest('ds-radio');
      if (radio) this.#select(radio, true);
    });
    this.addEventListener('keydown', (e) => this.#onKeydown(e));
  }

  override connectedCallback(): void {
    this.setAttribute('role', 'radiogroup');
    this.refresh();
    super.connectedCallback();
  }

  /** Value of the selected radio, or "" when none is selected. */
  get value(): string {
    return this.#radios().find((r) => r.checked)?.value ?? '';
  }
  set value(value: string) {
    const radio = this.#radios().find((r) => r.value === value);
    for (const r of this.#radios()) r.checked = r === radio;
    this.refresh();
  }

  override attributeChangedCallback(name: string): void {
    if (name === 'label') {
      if (this.label) this.setAttribute('aria-label', this.label);
      else this.removeAttribute('aria-label');
    }
    if (name === 'required')
      this.setAttribute('aria-required', String(this.required));
    super.attributeChangedCallback(name);
    this.refresh();
  }

  override formDisabledCallback(disabled: boolean): void {
    super.formDisabledCallback(disabled);
    this.refresh();
  }

  /** Re-sync tab order, disabled state and form value from the radios. Called by ds-radio. */
  refresh(): void {
    const radios = this.#radios();
    const tabStop =
      radios.find((r) => r.checked && !r.disabled) ??
      radios.find((r) => !r.disabled);
    for (const r of radios) {
      const off = this.effectivelyDisabled || r.disabled;
      r.setAttribute('aria-disabled', String(off));
      r.tabIndex = !off && r === tabStop ? 0 : -1;
    }
    this.toggleAttribute('aria-disabled', this.effectivelyDisabled);
    this.control.value = this.value;
    this.sync();
  }

  protected formValue(): string | null {
    return this.value || null;
  }

  protected resetValue(): void {
    for (const r of this.#radios()) r.checked = r.hasAttribute('checked');
    this.refresh();
  }

  #radios(): DsRadio[] {
    const radios = [...this.querySelectorAll('ds-radio')];
    // Children upgrade after this parent connects; upgrade now so getters exist.
    for (const r of radios) customElements.upgrade(r);
    return radios;
  }

  #select(radio: DsRadio, focus: boolean): void {
    if (this.effectivelyDisabled || radio.disabled || radio.checked) return;
    for (const r of this.#radios()) r.checked = r === radio;
    this.refresh();
    if (focus) radio.focus();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  #onKeydown(e: KeyboardEvent): void {
    const enabled = this.#radios().filter((r) => !r.disabled);
    const current = enabled.indexOf(
      (e.target as Element).closest('ds-radio') as DsRadio,
    );
    if (current < 0 || this.effectivelyDisabled) return;
    const last = enabled.length - 1;
    const next: Record<string, number> = {
      ArrowDown: current === last ? 0 : current + 1,
      ArrowRight: current === last ? 0 : current + 1,
      ArrowUp: current === 0 ? last : current - 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
      ' ': current,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    this.#select(enabled[next[e.key]], true);
  }
}

define('ds-radio', DsRadio);
define('ds-radio-group', DsRadioGroup);

declare global {
  interface HTMLElementTagNameMap {
    'ds-radio': DsRadio;
    'ds-radio-group': DsRadioGroup;
  }
}

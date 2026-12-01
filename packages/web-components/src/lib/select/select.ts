import { styles } from '../../generated/select.styles.js';
import { define } from '../shared/define.js';
import { DsFormControl } from '../shared/form-control.js';

/**
 * One option of a ds-select. Data only: ds-select mirrors it into a native `<option>`.
 * The label is the `label` attribute, or the text content when that is absent.
 * @tag ds-option
 */
export class DsOption extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['value', 'label', 'disabled', 'selected'];

  /** Submitted value. Defaults to the label. Reflects to `value`. */
  get value(): string {
    return this.getAttribute('value') ?? this.label;
  }
  set value(value: string) {
    this.setAttribute('value', value);
  }

  /** Visible text. Defaults to the text content. Reflects to `label`. */
  get label(): string {
    return this.getAttribute('label') ?? this.textContent?.trim() ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }

  /** Makes the option unselectable. Reflects to `disabled`. */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value);
  }

  /** Initial selection, restored on form reset. Reflects to `selected`. */
  get selected(): boolean {
    return this.hasAttribute('selected');
  }
  set selected(value: boolean) {
    this.toggleAttribute('selected', value);
  }
}

const template = document.createElement('template');
// No <slot>: ds-option children are never rendered, only mirrored into the native select.
template.innerHTML = `<label part="label" for="control" class="field-label"></label><select part="select" id="control" class="field-control select h-control"></select>`;

/**
 * A dropdown that takes part in native forms. Options come from ds-option children and
 * stay in sync when they are added, removed or edited.
 * @tag ds-select
 * @slot - ds-option elements (not rendered; mirrored into the native select).
 * @fires input - When the user picks an option. Read `event.target.value`.
 * @fires change - When the user picks an option.
 * @csspart label - The label.
 * @csspart select - The inner native select.
 */
export class DsSelect extends DsFormControl {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['name', 'disabled', 'required', 'label'];

  declare protected readonly control: HTMLSelectElement;
  /** The value last chosen by the user or set via `value`; null follows `selected`. */
  #picked: string | null = null;

  constructor() {
    super(template, styles);
    this.control.addEventListener('input', () => {
      this.#picked = this.control.value;
      this.sync();
    });
    new MutationObserver(() => this.#rebuild()).observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'label', 'disabled', 'selected'],
    });
  }

  override connectedCallback(): void {
    this.#rebuild();
    super.connectedCallback();
  }

  /** Value of the selected option. */
  get value(): string {
    return this.control.value;
  }
  set value(value: string) {
    // Remembered so it still applies if the matching option is added or rebuilt later
    // (options rebuild in a MutationObserver, after the code that set the value).
    this.#picked = value;
    this.control.value = value;
    this.sync();
  }

  protected formValue(): string {
    return this.control.value;
  }

  protected resetValue(): void {
    this.#picked = null;
    this.#applyDefault();
  }

  #rebuild(): void {
    this.control.replaceChildren(
      ...[...this.querySelectorAll('ds-option')].map((o) => {
        // Children upgrade after this parent connects; upgrade now so getters exist.
        customElements.upgrade(o);
        const opt = new Option(o.label, o.value, o.selected);
        opt.disabled = o.disabled;
        return opt;
      }),
    );
    // Keep the picked value if an option has it; otherwise follow `selected` attributes.
    const picked = this.#picked;
    if (
      picked !== null &&
      [...this.control.options].some((o) => o.value === picked)
    ) {
      this.control.value = picked;
    } else {
      this.#applyDefault();
    }
    this.sync();
  }

  #applyDefault(): void {
    const options = [...this.control.options];
    const initial =
      options.find((o) => o.defaultSelected) ??
      options.find((o) => !o.disabled);
    this.control.selectedIndex = initial ? initial.index : -1;
  }
}

define('ds-option', DsOption);
define('ds-select', DsSelect);

declare global {
  interface HTMLElementTagNameMap {
    'ds-option': DsOption;
    'ds-select': DsSelect;
  }
}

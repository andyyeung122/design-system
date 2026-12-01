import { styles } from '../../generated/switch.styles.js';
import { DsCheckbox } from '../checkbox/checkbox.js';
import { define } from '../shared/define.js';

const template = document.createElement('template');
// A native checkbox with role="switch" exposes on/off through its checked state.
template.innerHTML = `<input part="input" id="control" type="checkbox" role="switch" class="switch"><label part="label" for="control" class="check-label"></label>`;

/**
 * An on/off switch that takes part in native forms. Same API as ds-checkbox.
 * @tag ds-switch
 * @fires input - When toggled. Read the new state from `event.target.checked`.
 * @fires change - When toggled.
 * @csspart input - The inner native checkbox (role="switch").
 * @csspart label - The label.
 */
export class DsSwitch extends DsCheckbox {
  constructor() {
    super(template, styles);
  }
}

define('ds-switch', DsSwitch);

declare global {
  interface HTMLElementTagNameMap {
    'ds-switch': DsSwitch;
  }
}

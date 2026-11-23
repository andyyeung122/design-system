import { describe, expect, it } from 'vitest';
import * as runtime from './index.js';

// Each browser test file runs in its own iframe, so nothing else has registered elements here.
describe('@design-system/react/runtime', () => {
  it('exports createComponent and registers no custom elements', () => {
    expect(typeof runtime.createComponent).toBe('function');
    for (const tag of ['ds-input', 'ds-button', 'ds-select', 'ds-dialog']) {
      expect(customElements.get(tag)).toBeUndefined();
    }
  });
});

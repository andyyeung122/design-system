import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import type { DsCheckbox } from '@design-system/web-components';
import { describe, expect, it } from 'vitest';
import { DS_FORMS } from '../index';
import { mount } from '../test-helpers';

@Component({
  imports: [FormsModule, DS_FORMS],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: '',
})
class ModelHost {
  agreed = true;
}

@Component({
  imports: [ReactiveFormsModule, DS_FORMS],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: '',
})
class ControlHost {
  terms = new FormControl(false, { nonNullable: true });
}

const element = (root: HTMLElement) =>
  root.querySelector('ds-checkbox, ds-switch') as DsCheckbox;
/** A real user toggle: click the native checkbox inside the shadow root. */
const toggle = (el: DsCheckbox) =>
  (el.shadowRoot?.getElementById('control') as HTMLInputElement).click();

describe.each(['ds-checkbox', 'ds-switch'])(
  'DsCheckedAccessor on <%s>',
  (tag) => {
    it('runs against the real, upgraded element in a browser', () => {
      expect(customElements.get(tag)).toBeDefined();
      expect(typeof ElementInternals).toBe('function');
    });

    it('[(ngModel)]: the model sets checked, and a user toggle sets the model', async () => {
      const fixture = await mount(
        ModelHost,
        `<${tag} label="Terms" [(ngModel)]="agreed"></${tag}>`,
      );
      const el = element(fixture.nativeElement);
      expect(el.checked).toBe(true); // the initial model, written on first change detection

      fixture.componentInstance.agreed = false;
      fixture.detectChanges();
      await fixture.whenStable();
      expect(el.checked).toBe(false);

      toggle(el);
      expect(fixture.componentInstance.agreed).toBe(true);
    });

    it('[formControl]: setValue, disable/enable, touched on focusout', async () => {
      const fixture = await mount(
        ControlHost,
        `<${tag} label="Terms" [formControl]="terms"></${tag}>`,
      );
      const { terms } = fixture.componentInstance;
      const el = element(fixture.nativeElement);

      terms.setValue(true);
      expect(el.checked).toBe(true);
      toggle(el);
      expect(terms.value).toBe(false);

      terms.disable();
      expect(el.disabled).toBe(true);
      terms.enable();
      expect(el.disabled).toBe(false);

      expect(terms.touched).toBe(false);
      el.dispatchEvent(
        new FocusEvent('focusout', { bubbles: true, composed: true }),
      );
      expect(terms.touched).toBe(true);
    });
  },
);

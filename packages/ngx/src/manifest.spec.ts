import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import manifest from '@design-system/web-components/custom-elements.json';
import { describe, expect, it } from 'vitest';
import { DS_FORMS } from './index';
import { mount } from './test-helpers';

interface Declaration {
  tagName?: string;
  customElement?: boolean;
  members?: { name: string }[];
}

// Form-associated elements: every custom element with a `validity` (DsFormControl's API).
const FORM_TAGS = (
  manifest as { modules: { declarations?: Declaration[] }[] }
).modules
  .flatMap((m) => m.declarations ?? [])
  .filter(
    (d) =>
      d.customElement &&
      d.tagName &&
      d.members?.some((m) => m.name === 'validity'),
  )
  .map((d) => d.tagName as string)
  .sort();

@Component({
  imports: [ReactiveFormsModule, DS_FORMS],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: '',
})
class Host {
  ctl = new FormControl<unknown>(null);
}

describe('every form element in the manifest has an accessor', () => {
  it('finds the six form elements', () => {
    expect(FORM_TAGS).toEqual([
      'ds-checkbox',
      'ds-input',
      'ds-radio-group',
      'ds-select',
      'ds-switch',
      'ds-textarea',
    ]);
  });

  // Angular throws "No value accessor for form control" when no directive matches.
  it.each(FORM_TAGS)('<%s [formControl]> binds', async (tag) => {
    await expect(
      mount(Host, `<${tag} [formControl]="ctl"></${tag}>`),
    ).resolves.toBeTruthy();
  });
});

import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DS_FORMS } from '../index';
import { mount } from '../test-helpers';

type ValueElement = HTMLElement & { value: string; disabled: boolean };

@Component({
  imports: [FormsModule, DS_FORMS],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: '',
})
class ModelHost {
  model = 'a';
  options = signal<string[]>([]);
}

@Component({
  imports: [ReactiveFormsModule, DS_FORMS],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: '',
})
class ControlHost {
  ctl = new FormControl('a', { nonNullable: true });
  form = new FormGroup({
    name: new FormControl('Ada'),
    bio: new FormControl('Hi'),
    fruit: new FormControl('b'),
    size: new FormControl('m'),
    terms: new FormControl(true),
    notify: new FormControl(true),
  });
}

const control = (el: Element) =>
  el.shadowRoot?.getElementById('control') as HTMLInputElement &
    HTMLSelectElement;

/** Each value element: its markup (given the binding) and a real user edit to "c". */
const CASES = [
  {
    tag: 'ds-input',
    markup: (bind: string) => `<ds-input label="Name" ${bind}></ds-input>`,
    edit: (el: Element) => userEvent.fill(control(el), 'c'),
  },
  {
    tag: 'ds-textarea',
    markup: (bind: string) => `<ds-textarea label="Bio" ${bind}></ds-textarea>`,
    edit: (el: Element) => userEvent.fill(control(el), 'c'),
  },
  {
    tag: 'ds-select',
    markup: (bind: string) =>
      `<ds-select label="Fruit" ${bind}>` +
      '<ds-option value="a">A</ds-option><ds-option value="b">B</ds-option>' +
      '<ds-option value="c">C</ds-option></ds-select>',
    edit: (el: Element) => userEvent.selectOptions(control(el), 'c'),
  },
  {
    tag: 'ds-radio-group',
    markup: (bind: string) =>
      `<ds-radio-group label="Size" ${bind}>` +
      '<ds-radio value="a">A</ds-radio><ds-radio value="b">B</ds-radio>' +
      '<ds-radio value="c">C</ds-radio></ds-radio-group>',
    edit: async (el: Element) =>
      (el.querySelector('ds-radio[value="c"]') as HTMLElement).click(),
  },
];

describe.each(CASES)('DsValueAccessor on <$tag>', ({ tag, markup, edit }) => {
  it('[(ngModel)]: the model sets value, and a user edit sets the model', async () => {
    const fixture = await mount(ModelHost, markup('[(ngModel)]="model"'));
    const el = fixture.nativeElement.querySelector(tag) as ValueElement;
    await expect.poll(() => el.value).toBe('a');

    fixture.componentInstance.model = 'b';
    fixture.detectChanges();
    await fixture.whenStable();
    await expect.poll(() => el.value).toBe('b');

    await edit(el);
    expect(fixture.componentInstance.model).toBe('c');
  });

  it('[formControl]: setValue, user edit, disable/enable, touched', async () => {
    const fixture = await mount(ControlHost, markup('[formControl]="ctl"'));
    const { ctl } = fixture.componentInstance;
    const el = fixture.nativeElement.querySelector(tag) as ValueElement;

    // Before any edit: a later disable() moves focus out, which marks it touched too.
    expect(ctl.touched).toBe(false);
    el.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, composed: true }),
    );
    expect(ctl.touched).toBe(true);

    ctl.setValue('b');
    await expect.poll(() => el.value).toBe('b');
    await edit(el);
    expect(ctl.value).toBe('c');

    ctl.disable();
    expect(el.disabled).toBe(true);
    ctl.enable();
    expect(el.disabled).toBe(false);
  });
});

describe('a formGroup with all six elements', () => {
  const TEMPLATE = `
    <form [formGroup]="form">
      <ds-input label="Name" formControlName="name"></ds-input>
      <ds-textarea label="Bio" formControlName="bio"></ds-textarea>
      <ds-select label="Fruit" formControlName="fruit">
        <ds-option value="">None</ds-option><ds-option value="a">A</ds-option>
        <ds-option value="b">B</ds-option>
      </ds-select>
      <ds-radio-group label="Size" formControlName="size">
        <ds-radio value="s">S</ds-radio><ds-radio value="m">M</ds-radio>
      </ds-radio-group>
      <ds-checkbox label="Terms" formControlName="terms"></ds-checkbox>
      <ds-switch label="Notify" formControlName="notify"></ds-switch>
    </form>`;
  const get = (root: HTMLElement, tag: string) =>
    root.querySelector(tag) as ValueElement & { checked: boolean };

  it('formControlName binds each element to its control', async () => {
    const fixture = await mount(ControlHost, TEMPLATE);
    const root: HTMLElement = fixture.nativeElement;
    await expect.poll(() => get(root, 'ds-select').value).toBe('b');
    expect(get(root, 'ds-input').value).toBe('Ada');
    expect(get(root, 'ds-textarea').value).toBe('Hi');
    expect(get(root, 'ds-radio-group').value).toBe('m');
    expect(get(root, 'ds-checkbox').checked).toBe(true);
    expect(get(root, 'ds-switch').checked).toBe(true);

    await userEvent.fill(control(get(root, 'ds-input')), 'Grace');
    expect(fixture.componentInstance.form.value.name).toBe('Grace');
  });

  it('form.reset() clears every element', async () => {
    const fixture = await mount(ControlHost, TEMPLATE);
    const root: HTMLElement = fixture.nativeElement;
    await expect.poll(() => get(root, 'ds-select').value).toBe('b');

    fixture.componentInstance.form.reset();
    for (const tag of [
      'ds-input',
      'ds-textarea',
      'ds-select',
      'ds-radio-group',
    ]) {
      await expect.poll(() => get(root, tag).value, { message: tag }).toBe('');
    }
    expect(get(root, 'ds-checkbox').checked).toBe(false);
    expect(get(root, 'ds-switch').checked).toBe(false);
  });
});

describe('validation comes from the element', () => {
  it.each([
    [
      'ds-input',
      '<ds-input label="Name" required [formControl]="ctl"></ds-input>',
      'a',
    ],
    [
      'ds-select',
      '<ds-select label="Fruit" required [formControl]="ctl">' +
        '<ds-option value="">Choose</ds-option><ds-option value="a">A</ds-option></ds-select>',
      'a',
    ],
  ])(
    'a required, empty <%s> is { required: true }; filled, valid',
    async (_tag, tpl, filled) => {
      const fixture = await mount(ControlHost, tpl);
      const { ctl } = fixture.componentInstance;
      ctl.setValue('');
      expect(ctl.errors).toEqual({ required: true });
      ctl.setValue(filled);
      expect(ctl.errors).toBeNull();
    },
  );

  it('a required, unchecked <ds-checkbox> is { required: true }', async () => {
    // Angular's own Validators.required treats `false` as a value; this error is the element's.
    const fixture = await mount(
      ControlHost,
      '<form [formGroup]="form"><ds-checkbox label="Terms" required formControlName="terms"></ds-checkbox></form>',
    );
    const terms = fixture.componentInstance.form.controls.terms;
    terms.setValue(false);
    expect(terms.errors).toEqual({ required: true });
    terms.setValue(true);
    expect(terms.errors).toBeNull();
  });

  it('<ds-input type="email"> with "x" is { typeMismatch: true }', async () => {
    const fixture = await mount(
      ControlHost,
      '<ds-input label="Email" type="email" [formControl]="ctl"></ds-input>',
    );
    const { ctl } = fixture.componentInstance;
    ctl.setValue('x');
    expect(ctl.errors).toEqual({ typeMismatch: true });
    ctl.setValue('ada@example.com');
    expect(ctl.errors).toBeNull();
  });
});

describe('ds-select with options that arrive later', () => {
  it('shows the ngModel value once the @for options render', async () => {
    const fixture = await mount(
      ModelHost,
      `<ds-select label="Fruit" [(ngModel)]="model">
        @for (o of options(); track o) { <ds-option [value]="o">{{ o }}</ds-option> }
      </ds-select>`,
    );
    fixture.componentInstance.model = 'b';
    fixture.detectChanges();
    await fixture.whenStable();

    await new Promise((r) => setTimeout(r, 50)); // the "server" responds later
    fixture.componentInstance.options.set(['a', 'b', 'c']);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement.querySelector('ds-select') as ValueElement;
    await expect.poll(() => el.value).toBe('b');
    expect(fixture.componentInstance.model).toBe('b');
  });
});

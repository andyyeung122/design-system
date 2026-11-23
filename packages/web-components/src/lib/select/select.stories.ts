import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { formContract } from '../../../stories/helpers.js';
import type { DsSelect } from './select.js';
import './select.js';

const meta: Meta = {
  title: 'Components/Select',
  component: 'ds-select',
  subcomponents: { Option: 'ds-option' },
  render: () => `
    <ds-select label="Fruit" name="fruit">
      <ds-option value="apple">Apple</ds-option>
      <ds-option value="pear" selected>Pear</ds-option>
      <ds-option value="plum" disabled>Plum</ds-option>
    </ds-select>`,
};
export default meta;
type Story = StoryObj;

const host = (el: HTMLElement) => el.querySelector('ds-select') as DsSelect;
const native = (h: HTMLElement) =>
  h.shadowRoot?.querySelector('select') as HTMLSelectElement;
const labels = (h: HTMLElement) => [...native(h).options].map((o) => o.label);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const h = host(canvasElement);
    await expect(labels(h)).toEqual(['Apple', 'Pear', 'Plum']);
    await expect(h.value).toBe('pear');
    await expect(native(h).options[2].disabled).toBe(true);
    await userEvent.selectOptions(native(h), 'apple');
    await expect(h.value).toBe('apple');
  },
};

export const FormParticipation: Story = {
  render: () => `
    <form>
      <ds-select label="Size" name="size" required>
        <ds-option value="">Choose a size</ds-option>
        <ds-option value="m" selected>Medium</ds-option>
        <ds-option value="l">Large</ds-option>
      </ds-select>
    </form>`,
  play: formContract<DsSelect>({
    tag: 'ds-select',
    name: 'size',
    initial: 'm',
    edit: async (h) => userEvent.selectOptions(native(h), 'l'),
    edited: 'l',
    empty: async (h) => userEvent.selectOptions(native(h), ''),
  }),
};

export const DynamicOptions: Story = {
  play: async ({ canvasElement, step }) => {
    const h = host(canvasElement);
    await step('adding an option updates the native select', async () => {
      const added = document.createElement('ds-option');
      added.value = 'fig';
      added.textContent = 'Fig';
      h.append(added);
      await waitFor(() =>
        expect(labels(h)).toEqual(['Apple', 'Pear', 'Plum', 'Fig']),
      );
    });
    await step('editing a label or text updates it', async () => {
      h.querySelector('ds-option[value="apple"]')?.setAttribute(
        'label',
        'Green apple',
      );
      (h.querySelector('ds-option[value="fig"]') as HTMLElement).textContent =
        'Figs';
      await waitFor(() =>
        expect(labels(h)).toEqual(['Green apple', 'Pear', 'Plum', 'Figs']),
      );
    });
    await step('removing an option removes it', async () => {
      h.querySelector('ds-option[value="plum"]')?.remove();
      await waitFor(() =>
        expect(labels(h)).toEqual(['Green apple', 'Pear', 'Figs']),
      );
    });
    await step(
      'moving `selected` before any user pick moves the value',
      async () => {
        h.querySelector('ds-option[value="pear"]')?.removeAttribute('selected');
        h.querySelector('ds-option[value="fig"]')?.setAttribute('selected', '');
        await waitFor(() => expect(h.value).toBe('fig'));
      },
    );
    await step('a user pick survives later option changes', async () => {
      await userEvent.selectOptions(native(h), 'pear');
      h.append(
        Object.assign(document.createElement('ds-option'), {
          textContent: 'Kiwi',
        }),
      );
      await waitFor(() => expect(labels(h)).toContain('Kiwi'));
      await expect(h.value).toBe('pear');
    });
    await step(
      'a value set right after adding its option still applies',
      async () => {
        const added = document.createElement('ds-option');
        added.value = 'date';
        added.textContent = 'Date';
        h.append(added);
        h.value = 'date'; // before the options rebuild
        await waitFor(() => expect(labels(h)).toContain('Date'));
        await expect(h.value).toBe('date');
        await expect(native(h).value).toBe('date');
      },
    );
  },
};

export const Events: Story = {
  play: async ({ canvasElement }) => {
    const onInput = fn((e: Event) => {
      expect(e.bubbles && e.composed).toBe(true);
      expect((e.target as DsSelect).value).toBe('apple');
    });
    const onChange = fn((e: Event) =>
      expect(e.bubbles && e.composed).toBe(true),
    );
    canvasElement.addEventListener('input', onInput);
    canvasElement.addEventListener('change', onChange);
    await userEvent.selectOptions(native(host(canvasElement)), 'apple');
    await expect(onInput).toHaveBeenCalledTimes(1);
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};

import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import type { DsTable } from './table.js';
import './table.js';

const meta: Meta = {
  title: 'Components/Table',
  component: 'ds-table',
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Team';
    t.columns = [
      { key: 'name', header: 'Name' },
      { key: 'role', header: 'Role' },
    ];
    t.rows = [
      { name: 'Ada', role: 'Engineer' },
      { name: 'Grace', role: 'Admiral' },
    ];
    return t;
  },
};
export default meta;
type Story = StoryObj;

const table = (el: HTMLElement) => el.querySelector('ds-table') as DsTable;
const text = (t: DsTable, sel: string) =>
  [...(t.shadowRoot?.querySelectorAll(sel) ?? [])].map((c) => c.textContent);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    await expect(text(t, 'th')).toEqual(['Name', 'Role']);
    await expect(text(t, 'td')).toEqual([
      'Ada',
      'Engineer',
      'Grace',
      'Admiral',
    ]);
    await expect(t.shadowRoot?.querySelector('th')).toHaveAttribute(
      'scope',
      'col',
    );
    await expect(text(t, 'caption')).toEqual(['Team']);
  },
};

export const UpdatingRows: Story = {
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    t.rows = [...t.rows, { name: 'Linus' }];
    await expect(text(t, 'tbody tr')).toHaveLength(3);
    await expect(text(t, 'tbody tr:last-child td')).toEqual(['Linus', '']);
  },
};

export const CellsAreText: Story = {
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const payload = '<img src="x" onerror="window.__pwned = true">';
    t.rows = [{ name: payload, role: '<b>bold</b>' }];
    await expect(text(t, 'td')).toEqual([payload, '<b>bold</b>']);
    await expect(t.shadowRoot?.querySelector('td img, td b')).toBeNull();
    await expect((window as { __pwned?: boolean }).__pwned).toBeUndefined();
  },
};

export const PropertiesSetBeforeDefine: Story = {
  render: () => {
    // Simulates a framework that sets properties on a not-yet-upgraded element.
    const t = document.createElement('div');
    t.innerHTML = '<ds-table-late></ds-table-late>';
    const late = t.firstElementChild as HTMLElement & {
      rows?: unknown;
      columns?: unknown;
    };
    late.columns = [{ key: 'a', header: 'A' }];
    late.rows = [{ a: 'early' }];
    class Late extends (customElements.get('ds-table') as typeof DsTable) {}
    customElements.define('ds-table-late', Late);
    return t;
  },
  play: async ({ canvasElement }) => {
    const late = canvasElement.querySelector('ds-table-late') as DsTable;
    await expect(text(late, 'td')).toEqual(['early']);
  },
};

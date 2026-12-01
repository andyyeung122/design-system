import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { DsRecordManager } from '../records/records.js';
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

const cells = (t: DsTable) => [
  ...(t.shadowRoot?.querySelectorAll('tbody td') ?? []),
];
const focused = (t: DsTable) =>
  t.shadowRoot?.activeElement as HTMLElement | null;

export const Formatting: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.columns = [
      { key: 'id', header: 'Order' },
      {
        key: 'amount',
        header: 'Amount',
        align: 'end',
        valueFormatter: (v) =>
          `€${(v as number).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`,
      },
    ];
    t.rows = [
      { id: 'PO-1', amount: 42800 },
      { id: 'PO-2', amount: 9.5 },
    ];
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    await expect(text(t, 'td')).toEqual([
      'PO-1',
      '€42,800.00',
      'PO-2',
      '€9.50',
    ]);
    // Sorting uses the raw number, not the formatted text.
    t.manager.sort = [{ key: 'amount', dir: 'asc' }];
    await expect(text(t, 'td')).toEqual([
      'PO-2',
      '€9.50',
      'PO-1',
      '€42,800.00',
    ]);
  },
};

export const CustomCells: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.columns = [
      { key: 'id', header: 'Order' },
      {
        key: 'status',
        header: 'Status',
        cellRenderer: (v) => {
          const badge = document.createElement('strong');
          badge.className = 'badge';
          badge.textContent = String(v);
          return badge;
        },
      },
      { key: 'note', header: 'Note', cellRenderer: (v) => `<em>${v}</em>` },
    ];
    t.rows = [{ id: 'PO-1', status: 'Approved', note: 'rush' }];
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const [, status, note] = cells(t);
    await expect(status.querySelector('strong.badge')).toHaveTextContent(
      'Approved',
    );
    // A string from a renderer is text, never markup.
    await expect(note.textContent).toBe('<em>rush</em>');
    await expect(note.querySelector('em')).toBeNull();
  },
};

export const Manager: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Team';
    t.columns = [
      { key: 'name', header: 'Name' },
      { key: 'role', header: 'Role' },
    ];
    t.manager = new DsRecordManager({
      idKey: 'name',
      rows: [
        { name: 'Grace', role: 'Admiral' },
        { name: 'Ada', role: 'Engineer' },
        { name: 'Linus', role: 'Engineer' },
      ],
    });
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const m = t.manager;
    m.sort = [{ key: 'name', dir: 'asc' }];
    await expect(text(t, 'tbody td:first-child')).toEqual([
      'Ada',
      'Grace',
      'Linus',
    ]);
    m.filters = { role: { type: 'set', values: ['Engineer'] } };
    await expect(text(t, 'tbody td:first-child')).toEqual(['Ada', 'Linus']);
    m.update('Linus', { role: 'Kernel' });
    await expect(text(t, 'tbody td:first-child')).toEqual(['Ada']);
    await expect(t.rows).toHaveLength(3);
    await expect(t.shadowRoot?.querySelector('table')).toHaveAttribute(
      'aria-rowcount',
      '2',
    );
    // A new manager replaces the old one, which no longer drives the table.
    t.manager = new DsRecordManager({
      rows: [{ name: 'Barbara', role: 'Scientist' }],
    });
    m.filters = {};
    await expect(text(t, 'tbody td:first-child')).toEqual(['Barbara']);
  },
};

export const Keyboard: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Grid';
    t.style.height = '200px';
    t.columns = [
      { key: 'a', header: 'A' },
      { key: 'b', header: 'B' },
      { key: 'c', header: 'C' },
    ];
    t.rows = Array.from({ length: 30 }, (_, i) => ({
      a: `a${i}`,
      b: `b${i}`,
      c: `c${i}`,
    }));
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const grid = t.shadowRoot?.querySelector('table') as HTMLElement;
    await expect(grid).toHaveAttribute('role', 'grid');
    await expect(grid).toHaveAttribute('aria-rowcount', '31');
    // One tab stop: the first header cell.
    await expect(
      t.shadowRoot?.querySelectorAll('[tabindex="0"]:is(td, th)'),
    ).toHaveLength(1);
    // user-event's tab() doesn't see into shadow roots, so focus the one tab stop directly.
    (t.shadowRoot?.querySelector('[tabindex="0"]') as HTMLElement).focus();
    await expect(focused(t)).toHaveTextContent('A');

    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await expect(focused(t)).toHaveTextContent('b0');
    await expect(focused(t)).toHaveAttribute('aria-colindex', '2');
    await expect(focused(t)?.parentElement).toHaveAttribute(
      'aria-rowindex',
      '2',
    );
    await userEvent.keyboard('{End}');
    await expect(focused(t)).toHaveTextContent('c0');
    await userEvent.keyboard('{Home}');
    await expect(focused(t)).toHaveTextContent('a0');
    await userEvent.keyboard('{PageDown}');
    const paged = Number(focused(t)?.textContent?.slice(1));
    await expect(paged).toBeGreaterThan(1);
    await userEvent.keyboard('{Control>}{End}{/Control}');
    await expect(focused(t)).toHaveTextContent('c29');
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await expect(focused(t)).toHaveTextContent('c29');
    await userEvent.keyboard('{Control>}{Home}{/Control}');
    await expect(focused(t)).toHaveTextContent('A');
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    await expect(focused(t)).toHaveTextContent('A');

    // Clicking a cell moves the tab stop there.
    await userEvent.click(cells(t)[4]);
    await expect(focused(t)).toHaveTextContent('b1');
    await expect(
      t.shadowRoot?.querySelectorAll('[tabindex="0"]:is(td, th)'),
    ).toHaveLength(1);
    // A data change keeps focus on the same cell position.
    t.manager.sort = [{ key: 'a', dir: 'desc' }];
    await expect(focused(t)).toHaveTextContent('b28'); // natural sort: a29, a28, …
  },
};

const bigRows = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `PO-${i + 1}`,
    supplier: `Supplier ${i % 97}`,
    amount: (i * 7919) % 10007,
  }));
const bodyRows = (t: DsTable) => [
  ...(t.shadowRoot?.querySelectorAll('tbody tr:not(.spacer)') ?? []),
];
const scroller = (t: DsTable) =>
  t.shadowRoot?.querySelector('[part="scroller"]') as HTMLElement;

export const VirtualScroll: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.style.height = '400px';
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    let rendered = 0;
    t.columns = [
      { key: 'id', header: 'Order' },
      { key: 'supplier', header: 'Supplier' },
      {
        key: 'amount',
        header: 'Amount',
        align: 'end',
        cellRenderer: (v) => {
          rendered++;
          return String(v);
        },
      },
    ];
    const rows = bigRows(10_000);
    const start = performance.now();
    t.rows = rows;
    const firstRender = performance.now() - start;
    await waitFor(() =>
      expect(t.shadowRoot?.querySelector('tbody tr.spacer')).not.toBeNull(),
    );
    await expect(bodyRows(t).length).toBeLessThan(60);
    await expect(t.shadowRoot?.querySelector('table')).toHaveAttribute(
      'aria-rowcount',
      '10001',
    );

    // Focus a cell, then scroll far away: its row stays rendered and focused.
    const cell = bodyRows(t)[2].querySelector('td') as HTMLElement;
    cell.focus();
    const s = scroller(t);
    s.scrollTop = s.scrollHeight;
    await waitFor(() =>
      expect(bodyRows(t).at(-1)).toHaveAttribute('aria-rowindex', '10001'),
    );
    await expect(bodyRows(t).at(-1)?.querySelector('td')).toHaveTextContent(
      'PO-10000',
    );
    await expect(bodyRows(t).length).toBeLessThan(61);
    await expect(focused(t)).toBe(cell);
    await expect(cell.parentElement).toHaveAttribute('aria-rowindex', '4');
    // The header stays at the top of the scroller.
    const th = t.shadowRoot?.querySelector('th') as HTMLElement;
    await expect(
      Math.abs(th.getBoundingClientRect().top - s.getBoundingClientRect().top),
    ).toBeLessThan(2);

    // Back at the top, rows seen before are drawn again (the renderer re-runs).
    const before = rendered;
    s.scrollTop = 0;
    await waitFor(() =>
      expect(bodyRows(t)[0]).toHaveAttribute('aria-rowindex', '2'),
    );
    await expect(rendered).toBeGreaterThan(before);
    await expect(focused(t)).toBe(cell);

    // A scroll step: PageDown moves focus a screenful and re-renders synchronously.
    const steps: number[] = [];
    for (let i = 0; i < 20; i++) {
      const target = focused(t) as HTMLElement;
      const t0 = performance.now();
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'PageDown',
          bubbles: true,
          composed: true,
        }),
      );
      steps.push(performance.now() - t0);
    }
    const step = steps.reduce((a, b) => a + b) / steps.length;
    console.log(
      `ds-table 10,000 rows: first render ${firstRender.toFixed(1)} ms, PageDown step ${step.toFixed(2)} ms (mean of 20)`,
    );
    await expect(firstRender).toBeLessThan(100);
    await expect(step).toBeLessThan(8);
    await expect(bodyRows(t).length).toBeLessThan(61);
  },
};

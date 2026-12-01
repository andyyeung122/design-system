import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { DsRecordManager } from '../records/records.js';
import { clear } from '../../../stories/helpers.js';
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

export const CellControls: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.columns = [
      { key: 'id', header: 'Order' },
      {
        key: 'actions',
        header: 'Actions',
        sortable: false,
        filter: false,
        cellRenderer: (_, record) => {
          const wrap = document.createElement('span');
          const view = document.createElement('button');
          view.textContent = `View ${record.get('id')}`;
          const approve = document.createElement('ds-button');
          approve.textContent = 'Approve';
          wrap.append(view, ' ', approve);
          return wrap;
        },
      },
    ];
    t.rows = [{ id: 'PO-1' }, { id: 'PO-2' }];
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const [idCell, actions] = cells(t) as HTMLElement[];
    const [view, approve] = [
      actions.querySelector('button'),
      actions.querySelector('ds-button'),
    ] as HTMLElement[];
    // The controls are out of the Tab order; the grid keeps its single tab stop.
    await expect(view.tabIndex).toBe(-1);
    await expect(approve.tabIndex).toBe(-1);
    await expect(
      t.shadowRoot?.querySelector('table')?.getAttribute('aria-describedby'),
    ).toBe('keys');
    await expect(t.shadowRoot?.getElementById('keys')).toHaveTextContent(
      'Enter or F2 enters them',
    );

    // Enter on a plain cell does nothing; on a cell with controls it enters them.
    idCell.focus();
    await userEvent.keyboard('{Enter}');
    await expect(focused(t)).toBe(idCell);
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await expect(focused(t)).toBe(view);
    // Keys in a control are the control's: arrows don't move the grid.
    await userEvent.keyboard('{ArrowDown}');
    await expect(focused(t)).toBe(view);
    await userEvent.keyboard('{Escape}');
    await expect(focused(t)).toBe(actions);
    await userEvent.keyboard('{F2}');
    await expect(focused(t)).toBe(view);
    // A focus-delegating control (ds-button) leaves with Esc too.
    approve.focus();
    await expect(focused(t)).toBe(approve);
    await userEvent.keyboard('{Escape}');
    await expect(focused(t)).toBe(actions);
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

const ths = (t: DsTable) => [...(t.shadowRoot?.querySelectorAll('th') ?? [])];
const headerButton = (t: DsTable, i: number) =>
  ths(t)[i].querySelector('[part="header-button"]') as HTMLElement;
const status = (t: DsTable) =>
  t.shadowRoot?.querySelector('[role="status"]')?.textContent;
const column = (t: DsTable, i: number) =>
  text(t, `tbody td:nth-child(${i + 1})`);

export const Sort: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.columns = [
      { key: 'id', header: 'Order', sortable: false },
      { key: 'dept', header: 'Dept' },
      { key: 'amount', header: 'Amount', align: 'end' },
    ];
    t.rows = [
      { id: 'PO-1', dept: 'IT', amount: 30 },
      { id: 'PO-2', dept: 'HR', amount: 10 },
      { id: 'PO-3', dept: 'IT', amount: 20 },
      { id: 'PO-4', dept: 'HR', amount: 40 },
    ];
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    await expect(ths(t)[0].querySelector('[part="header-button"]')).toBeNull();

    // Click: ascending, descending, off.
    await userEvent.click(headerButton(t, 2));
    await expect(column(t, 2)).toEqual(['10', '20', '30', '40']);
    await expect(ths(t)[2]).toHaveAttribute('aria-sort', 'ascending');
    await expect(status(t)).toBe('Sorted by Amount, ascending');
    await expect(text(t, 'th')).toEqual(['Order', 'Dept', 'Amount']);
    await userEvent.click(headerButton(t, 2));
    await expect(column(t, 2)).toEqual(['40', '30', '20', '10']);
    await expect(ths(t)[2]).toHaveAttribute('aria-sort', 'descending');
    await expect(ths(t)[2]).toHaveAttribute('data-sort', 'desc');
    await userEvent.click(headerButton(t, 2));
    await expect(column(t, 0)).toEqual(['PO-1', 'PO-2', 'PO-3', 'PO-4']);
    await expect(ths(t)[2]).not.toHaveAttribute('aria-sort');
    await expect(status(t)).toBe('Sort cleared');

    // Shift+click adds a level; aria-sort stays on the first; levels are numbered.
    await userEvent.click(headerButton(t, 1));
    // One session, so the held Shift reaches the clicks.
    const user = userEvent.setup();
    await user.keyboard('{Shift>}');
    await user.click(headerButton(t, 2));
    await user.click(headerButton(t, 2));
    await user.keyboard('{/Shift}');
    await expect(t.manager.sort).toEqual([
      { key: 'dept', dir: 'asc' },
      { key: 'amount', dir: 'desc' },
    ]);
    await expect(column(t, 0)).toEqual(['PO-4', 'PO-2', 'PO-1', 'PO-3']);
    await expect(ths(t)[1]).toHaveAttribute('aria-sort', 'ascending');
    await expect(ths(t)[2]).not.toHaveAttribute('aria-sort');
    await expect(ths(t)[1].querySelector('.sort-mark')).toHaveTextContent('1');
    await expect(ths(t)[2].querySelector('.sort-mark')).toHaveTextContent('2');
    await expect(status(t)).toBe(
      'Sorted by Dept, ascending, then Amount, descending',
    );

    // Keyboard on the header: Enter sorts, Shift+Enter adds; not on an unsortable column.
    await expect(focused(t)).toBe(ths(t)[2]);
    await userEvent.keyboard('{Enter}'); // Amount was descending: the cycle turns it off
    await expect(t.manager.sort).toEqual([]);
    await userEvent.keyboard('{Enter}');
    await expect(t.manager.sort).toEqual([{ key: 'amount', dir: 'asc' }]);
    await userEvent.keyboard('{ArrowLeft}{Shift>}{Enter}{/Shift}');
    await expect(t.manager.sort).toEqual([
      { key: 'amount', dir: 'asc' },
      { key: 'dept', dir: 'asc' },
    ]);
    await userEvent.keyboard('{ArrowLeft}{Enter}');
    await expect(t.manager.sort).toHaveLength(2);
    // Shift on the first of two levels changes its direction and keeps it first.
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{Shift>}{Enter}{/Shift}');
    await expect(t.manager.sort).toEqual([
      { key: 'amount', dir: 'desc' },
      { key: 'dept', dir: 'asc' },
    ]);
  },
};

const filterButton = (t: DsTable, i: number) =>
  ths(t)[i].querySelector('[part="filter-button"]') as HTMLElement;
const popover = (t: DsTable, i: number) =>
  ths(t)[i].querySelector('[part="filter-popover"]') as HTMLElement;
const field = (pop: HTMLElement, label: string) =>
  [
    ...pop.querySelectorAll<HTMLElement & { label: string }>(
      'ds-input, ds-checkbox',
    ),
  ].find((f) => f.label === label) as unknown as HTMLElement & {
    value: string;
    checked: boolean;
  };
// Click a ds-checkbox's native input, as a person does (the host itself isn't the control).
const toggle = (box: HTMLElement) =>
  userEvent.click(box.shadowRoot?.querySelector('input') as HTMLInputElement);
const typeInto = async (el: HTMLElement, value: string) => {
  const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;
  await clear(input);
  if (value) await userEvent.type(input, value);
};

export const Filter: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.columns = [
      { key: 'id', header: 'Order', filter: false },
      { key: 'supplier', header: 'Supplier' },
      {
        key: 'status',
        header: 'Status',
        filter: 'set',
        valueFormatter: (v) => `● ${v}`,
      },
      { key: 'amount', header: 'Amount', align: 'end', filter: 'range' },
    ];
    t.rows = [
      { id: 'PO-1', supplier: 'Halden Steel', status: 'Approved', amount: 500 },
      { id: 'PO-2', supplier: 'Café Stéel', status: 'Draft', amount: 1500 },
      { id: 'PO-3', supplier: 'Timber Co', status: 'Rejected', amount: 2500 },
      { id: 'PO-4', supplier: 'Nordsteel', status: 'Approved', amount: 3500 },
    ];
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const ids = () => column(t, 0);
    await expect(filterButton(t, 0)).toBeNull();
    await expect(filterButton(t, 1)).toHaveAttribute(
      'aria-label',
      'Filter Supplier',
    );
    await expect(text(t, 'th')).toEqual([
      'Order',
      'Supplier',
      'Status',
      'Amount',
    ]);

    // Text: applied after typing stops; accent-insensitive; the count is announced.
    await userEvent.click(filterButton(t, 1));
    const textPop = popover(t, 1);
    await expect(textPop.matches(':popover-open')).toBe(true);
    await expect(textPop).toHaveAttribute('role', 'dialog');
    await typeInto(field(textPop, 'Contains'), 'steel');
    await waitFor(() => expect(ids()).toEqual(['PO-1', 'PO-2', 'PO-4']));
    await expect(status(t)).toBe('3 rows');
    await expect(ths(t)[1]).toHaveAttribute('data-filtered');
    await expect(filterButton(t, 1)).toHaveAttribute(
      'aria-label',
      'Filter Supplier, active',
    );
    // Esc closes it and focus goes back to the header cell.
    await userEvent.keyboard('{Escape}');
    await expect(textPop.matches(':popover-open')).toBe(false);
    await expect(focused(t)).toBe(ths(t)[1]);
    await expect(text(t, 'th')).toEqual([
      'Order',
      'Supplier',
      'Status',
      'Amount',
    ]);

    // Set: formatted labels, Select all, nothing checked hides every row.
    await userEvent.keyboard('{ArrowRight}{Alt>}{ArrowDown}{/Alt}');
    const setPop = popover(t, 2);
    await expect(setPop.matches(':popover-open')).toBe(true);
    await toggle(field(setPop, '● Approved'));
    await expect(ids()).toEqual(['PO-2']);
    await expect(t.manager.filters['status']).toEqual({
      type: 'set',
      values: ['Draft', 'Rejected'],
    });
    await toggle(field(setPop, 'Select all'));
    await expect(t.manager.filters['status']).toBeUndefined();
    await toggle(field(setPop, 'Select all'));
    await expect(ids()).toEqual([]);
    await expect(status(t)).toBe('0 rows');
    await userEvent.click(setPop.querySelector('ds-button') as HTMLElement); // Clear
    await expect(t.manager.filters['status']).toBeUndefined();
    await expect(field(setPop, 'Select all').checked).toBe(true);
    await userEvent.keyboard('{Escape}');

    // Range: min and max, inclusive; reopening shows the current bounds.
    await userEvent.click(filterButton(t, 3));
    const rangePop = popover(t, 3);
    await typeInto(field(rangePop, 'Min'), '1500');
    await typeInto(field(rangePop, 'Max'), '2500');
    await waitFor(() => expect(ids()).toEqual(['PO-2']));
    await userEvent.keyboard('{Escape}');
    await userEvent.click(filterButton(t, 3));
    await expect(field(popover(t, 3), 'Min').value).toBe('1500');
    // Closing flushes a pending edit instead of dropping it.
    await typeInto(field(popover(t, 3), 'Max'), '9000');
    await userEvent.keyboard('{Escape}');
    await expect(t.manager.filters['amount']).toEqual({
      type: 'range',
      min: 1500,
      max: 9000,
    });
    await expect(ids()).toEqual(['PO-2', 'PO-4']); // the Supplier "steel" filter still applies
  },
};

const pointer = (el: Element, type: string, clientX: number) =>
  el.dispatchEvent(
    new PointerEvent(type, {
      clientX,
      clientY: 0,
      button: 0,
      pointerId: 1,
      bubbles: true,
      composed: true,
    }),
  );
const centerX = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.left + r.width / 2;
};

export const Columns: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.style.width = '640px';
    t.columns = [
      { key: 'id', header: 'Order', width: 120, movable: false },
      { key: 'supplier', header: 'Supplier', minWidth: 80 },
      { key: 'amount', header: 'Amount', align: 'end', resizable: false },
    ];
    t.rows = [
      { id: 'PO-1', supplier: 'Halden Steel', amount: 500 },
      { id: 'PO-2', supplier: 'Timber Co', amount: 1500 },
    ];
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const resized: unknown[] = [];
    const moved: unknown[] = [];
    t.addEventListener('ds-column-resize', (e) =>
      resized.push((e as CustomEvent).detail),
    );
    t.addEventListener('ds-column-move', (e) =>
      moved.push((e as CustomEvent).detail),
    );
    const handle = (i: number) =>
      ths(t)[i].querySelector('[part="resize-handle"]') as HTMLElement | null;
    const aligned = () =>
      ths(t).every(
        (th, i) =>
          Math.abs(
            th.getBoundingClientRect().width -
              cells(t)[i].getBoundingClientRect().width,
          ) < 1,
      );
    await expect(handle(2)).toBeNull();
    await expect(handle(0)).toHaveAttribute('role', 'separator');
    await expect(handle(0)).toHaveAttribute('aria-valuenow', '120');

    // Keyboard resize: the focused header's handle is the next tab stop; ←/→ in 16 px steps, never under minWidth.
    ths(t)[1].focus();
    await expect(handle(1)).toHaveAttribute('tabindex', '0');
    await expect(handle(0)).toHaveAttribute('tabindex', '-1');
    handle(1)?.focus();
    const start = ths(t)[1].offsetWidth;
    await userEvent.keyboard('{ArrowRight}');
    await expect(resized.at(-1)).toEqual({
      key: 'supplier',
      width: start + 16,
    });
    await expect(handle(1)).toHaveAttribute(
      'aria-valuenow',
      String(start + 16),
    );
    for (let i = 0; i < 40; i++) await userEvent.keyboard('{ArrowLeft}');
    await expect(t.columns[1].width).toBe(80);
    await expect(ths(t)[1].getBoundingClientRect().width).toBeCloseTo(80, 0);
    await expect(aligned()).toBe(true);

    // Drag resize: the event fires once, on release.
    const before = resized.length;
    const h0 = handle(0) as HTMLElement;
    const x = h0.getBoundingClientRect().right - 2;
    pointer(h0, 'pointerdown', x);
    pointer(h0, 'pointermove', x + 30);
    pointer(h0, 'pointermove', x + 60);
    await expect(resized.length).toBe(before);
    pointer(h0, 'pointerup', x + 60);
    await expect(resized.at(-1)).toEqual({ key: 'id', width: 180 });
    await expect(ths(t)[0].getBoundingClientRect().width).toBeCloseTo(180, 0);
    await expect(aligned()).toBe(true);

    // Keyboard move: Ctrl+Shift+←/→ on a header; cells follow; focus stays on the moved header.
    ths(t)[1].focus();
    await userEvent.keyboard(
      '{Control>}{Shift>}{ArrowRight}{/Shift}{/Control}',
    );
    await expect(text(t, 'th')).toEqual(['Order', 'Amount', 'Supplier']);
    await expect(text(t, 'tbody tr:first-child td')).toEqual([
      'PO-1',
      '500',
      'Halden Steel',
    ]);
    await expect(moved.at(-1)).toEqual({ key: 'supplier', from: 1, to: 2 });
    await expect(focused(t)).toHaveTextContent('Supplier');
    await expect(status(t)).toBe('Moved Supplier to column 3 of 3');
    // An unmovable column stays put.
    ths(t)[0].focus();
    await userEvent.keyboard(
      '{Control>}{Shift>}{ArrowRight}{/Shift}{/Control}',
    );
    await expect(text(t, 'th')).toEqual(['Order', 'Amount', 'Supplier']);

    // Drag move: drop Supplier on Amount.
    const supplier = ths(t)[2];
    pointer(supplier, 'pointerdown', centerX(supplier));
    pointer(supplier, 'pointermove', centerX(ths(t)[1]));
    await expect(ths(t)[1]).toHaveAttribute('data-drop', 'before');
    pointer(supplier, 'pointerup', centerX(ths(t)[1]));
    await expect(text(t, 'th')).toEqual(['Order', 'Supplier', 'Amount']);
    await expect(moved.at(-1)).toEqual({ key: 'supplier', from: 2, to: 1 });
    await expect(
      t.shadowRoot?.querySelector('[data-drop], [data-dragging]'),
    ).toBeNull();
    await expect(aligned()).toBe(true);

    // A drag dropped where it began moves nothing, and the click that ends it doesn't sort.
    const back = ths(t)[1];
    const movesBefore = moved.length;
    pointer(back, 'pointerdown', centerX(back));
    pointer(back, 'pointermove', centerX(back) + 10);
    pointer(back, 'pointerup', centerX(back) + 10);
    back
      .querySelector('[part="header-button"]')
      ?.dispatchEvent(
        new MouseEvent('click', { bubbles: true, composed: true }),
      );
    await expect(moved.length).toBe(movesBefore);
    await expect(t.manager.sort).toEqual([]);
    // The next plain click sorts as usual.
    await userEvent.click(headerButton(t, 1));
    await expect(t.manager.sort).toEqual([{ key: 'supplier', dir: 'asc' }]);
  },
};

export const Groups: Story = {
  render: () => {
    const t = document.createElement('ds-table');
    t.caption = 'Orders by department and status';
    t.columns = [
      { key: 'id', header: 'Order' },
      { key: 'dept', header: 'Dept' },
      {
        key: 'status',
        header: 'Status',
        valueFormatter: (v) => (v === 'open' ? 'Open' : 'Closed'),
      },
    ];
    t.rows = [
      { id: 'PO-1', dept: 'IT', status: 'open' },
      { id: 'PO-2', dept: 'HR', status: 'closed' },
      { id: 'PO-3', dept: 'IT', status: 'closed' },
      { id: 'PO-4', dept: 'IT', status: 'open' },
    ];
    t.manager.groupBy = ['dept', 'status'];
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const grid = t.shadowRoot?.querySelector('table') as HTMLTableElement;
    const rowText = () =>
      bodyRows(t).map((r) => [
        r.getAttribute('aria-level'),
        r.getAttribute('aria-expanded'),
        r.textContent,
      ]);
    await expect(grid).toHaveAttribute('role', 'treegrid');
    // Groups sort ascending; group values are formatted; counts are after filtering.
    await expect(rowText()).toEqual([
      ['1', 'true', 'Dept: HR (1)'],
      ['2', 'true', 'Status: Closed (1)'],
      ['3', null, 'PO-2HRClosed'],
      ['1', 'true', 'Dept: IT (3)'],
      ['2', 'true', 'Status: Closed (1)'],
      ['3', null, 'PO-3ITClosed'],
      ['2', 'true', 'Status: Open (2)'],
      ['3', null, 'PO-1ITOpen'],
      ['3', null, 'PO-4ITOpen'],
    ]);
    await expect(grid).toHaveAttribute('aria-rowcount', '10');
    const group = (i: number) =>
      bodyRows(t)[i].querySelector('td') as HTMLElement;
    await expect(group(0)).toHaveAttribute('colspan', '3');

    // Click collapses through the manager; the row stays focused.
    await userEvent.click(group(0).querySelector('button') as HTMLElement);
    await expect(bodyRows(t)[0]).toHaveAttribute('aria-expanded', 'false');
    await expect(grid).toHaveAttribute('aria-rowcount', '8');
    await expect(focused(t)).toHaveTextContent('Dept: HR (1)');

    // Keyboard: → expands, ← collapses, Enter toggles; ↓ moves on as usual.
    await userEvent.keyboard('{ArrowRight}');
    await expect(bodyRows(t)[0]).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(bodyRows(t)[0]).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{Enter}');
    await expect(bodyRows(t)[0]).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect(focused(t)).toHaveTextContent('PO-2');
    await expect(focused(t)).toHaveAttribute('role', 'gridcell');

    // Filtering updates the counts; ungrouping makes it a plain grid again.
    t.manager.filters = { status: { type: 'set', values: ['open'] } };
    await expect(text(t, 'tbody tr[part="group-row"]')).toEqual([
      'Dept: IT (2)',
      'Status: Open (2)',
    ]);
    t.manager.groupBy = [];
    await expect(grid).toHaveAttribute('role', 'grid');
    await expect(
      t.shadowRoot?.querySelector(
        '[aria-level], [aria-expanded], [part="group-row"]',
      ),
    ).toBeNull();
    await expect(text(t, 'tbody tr:first-child td')).toEqual([
      'PO-1',
      'IT',
      'Open',
    ]);
  },
};

// A fake server over 500 orders. `delays` are taken one per query, then `delay`; `fail` is read when a query is asked.
type Order = { id: string; amount: number };
const orders: Order[] = Array.from({ length: 500 }, (_, i) => ({
  id: `PO-${i + 1}`,
  // 37 and 500 share no factor, so amounts are 0–499 in a shuffled order.
  amount: (i * 37) % 500,
}));
const server = { delays: [] as number[], delay: 20, fail: false };
const settle = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const Server: Story = {
  render: () => {
    Object.assign(server, { delays: [300], delay: 20, fail: false });
    const manager = new DsRecordManager<Order>({
      mode: 'server',
      idKey: 'id',
      blockSize: 50,
    });
    manager.addEventListener('query', (e) => {
      const q = e.detail;
      const fail = server.fail;
      setTimeout(() => {
        if (fail) return q.fail(new Error('offline'));
        let rows = orders.filter((o) =>
          Object.entries(q.filters).every(
            ([k, f]) =>
              f?.type !== 'text' ||
              String((o as Record<string, unknown>)[k]).includes(f.contains),
          ),
        );
        const s = q.sort[0];
        if (s) {
          const v = (o: Order) =>
            (o as Record<string, unknown>)[s.key] as number;
          rows = [...rows].sort(
            (a, b) => (v(a) - v(b)) * (s.dir === 'asc' ? 1 : -1),
          );
        }
        q.respond({
          total: rows.length,
          rows: rows
            .slice(q.offset, q.offset + q.limit)
            .map((data) => ({ kind: 'record' as const, data })),
        });
      }, server.delays.shift() ?? server.delay);
    });
    const t = document.createElement('ds-table');
    t.caption = 'Orders';
    t.style.height = '320px';
    t.columns = [
      { key: 'id', header: 'Order', sortable: false },
      { key: 'amount', header: 'Amount', align: 'end', filter: false },
    ];
    t.manager = manager;
    return t;
  },
  play: async ({ canvasElement }) => {
    const t = table(canvasElement);
    const grid = t.shadowRoot?.querySelector('table') as HTMLTableElement;
    const placeholders = () =>
      t.shadowRoot?.querySelectorAll('[part="placeholder-row"]').length ?? 0;
    const errorRow = () =>
      t.shadowRoot?.querySelector('[part="error-row"]') as HTMLElement | null;

    // The first answer is slow: busy until it arrives.
    await expect(grid).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(column(t, 0)[0]).toBe('PO-1'));
    // The first window reaches into the second block, which loads next.
    await waitFor(() => expect(grid).not.toHaveAttribute('aria-busy'));
    await expect(grid).toHaveAttribute('aria-rowcount', '501');

    // Scrolling far: placeholder rows until their blocks arrive.
    server.delay = 150;
    scroller(t).scrollTop = 300 * 40;
    await waitFor(() => expect(placeholders()).toBeGreaterThan(0));
    await expect(grid).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(placeholders()).toBe(0), { timeout: 2000 });
    await expect(grid).not.toHaveAttribute('aria-busy');

    // A sort while loading: the old query answers last and is ignored; the scroll position stays.
    const top = scroller(t).scrollTop;
    server.delay = 250;
    t.manager.refresh();
    server.delay = 20;
    await userEvent.click(headerButton(t, 1));
    await settle(400);
    const shown = bodyRows(t).map((r) => [
      Number(r.getAttribute('aria-rowindex')) - 2,
      Number(r.querySelectorAll('td')[1].textContent),
    ]);
    await expect(shown.length).toBeGreaterThan(0);
    // Sorted ascending, amount N is at view index N.
    await expect(shown.every(([index, amount]) => index === amount)).toBe(true);
    await expect(scroller(t).scrollTop).toBe(top);

    // A server filter announces its count once the answer arrives, not the old total.
    await userEvent.click(filterButton(t, 0));
    await typeInto(field(popover(t, 0), 'Contains'), 'PO-1');
    await waitFor(() => expect(status(t)).toBe('111 rows'));
    await userEvent.keyboard('{Escape}');
    t.manager.filters = {};

    // A failure: a message with Retry, announced; Retry reloads and focus returns to the grid.
    server.fail = true;
    t.manager.refresh();
    await waitFor(() =>
      expect(errorRow()).toHaveTextContent("Rows couldn't load."),
    );
    await waitFor(() => expect(grid).not.toHaveAttribute('aria-busy'));
    await expect(status(t)).toBe("Rows couldn't load");
    server.fail = false;
    await userEvent.click(
      errorRow()?.querySelector('ds-button') as HTMLElement,
    );
    await waitFor(() => expect(placeholders()).toBe(0));
    await expect(errorRow()).toBeNull();
    await expect(focused(t)?.matches('td, th')).toBe(true);
  },
};

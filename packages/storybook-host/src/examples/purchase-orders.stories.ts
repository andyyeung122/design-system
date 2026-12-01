import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, waitFor } from 'storybook/test';
import '@design-system/charts/bar-chart';
import '@design-system/web-components/button';
import '@design-system/web-components/input';
import '@design-system/web-components/select';
import '@design-system/web-components/switch';
import '@design-system/web-components/table';
import '@design-system/web-components/tabs';
import './app.css';

// A whole internal-app screen: the components plus app layout written with the Tailwind preset.
const meta: Meta = {
  title: 'Examples/Purchase orders',
  parameters: { layout: 'fullscreen' },
};
export default meta;
type Story = StoryObj;

const nav: Array<[string, string]> = [
  ['Overview', 'bg-ink-muted'],
  ['Purchase orders', 'bg-binder-blue'],
  ['Suppliers', 'bg-binder-green'],
  ['Invoices', 'bg-binder-red'],
  ['Budgets', 'bg-binder-amber'],
  ['Reports', 'bg-ink-muted'],
];

const orders = [
  [
    'PO-24-1187',
    'Halden Steel AB',
    'Production',
    new Date(2024, 10, 18),
    42_800.0,
    'Awaiting approval',
  ],
  [
    'PO-24-1186',
    'Brightline Logistics',
    'Operations',
    new Date(2024, 10, 18),
    6_120.5,
    'Approved',
  ],
  [
    'PO-24-1185',
    'Corvid Software Ltd',
    'IT',
    new Date(2024, 10, 17),
    12_000.0,
    'Over budget',
  ],
  [
    'PO-24-1184',
    'Meridian Office Supply',
    'Finance',
    new Date(2024, 10, 17),
    418.2,
    'Approved',
  ],
  [
    'PO-24-1183',
    'Tessaro Packaging',
    'Production',
    new Date(2024, 10, 16),
    9_354.0,
    'Awaiting approval',
  ],
  [
    'PO-24-1182',
    'Northgate Facilities',
    'Operations',
    new Date(2024, 10, 15),
    2_760.0,
    'Approved',
  ],
  [
    'PO-24-1181',
    'Aldis Data Services',
    'IT',
    new Date(2024, 10, 15),
    3_990.0,
    'Draft',
  ],
  [
    'PO-24-1180',
    'Kestrel Freight',
    'Operations',
    new Date(2024, 10, 14),
    15_205.75,
    'Approved',
  ],
  [
    'PO-24-1179',
    'Halden Steel AB',
    'Production',
    new Date(2024, 10, 13),
    38_100.0,
    'Approved',
  ],
] as const;

type Order = {
  id: string;
  supplier: string;
  department: string;
  requested: Date;
  amount: number;
  status: string;
};
const rows: Order[] = orders.map(
  ([id, supplier, department, requested, amount, status]) => ({
    id,
    supplier,
    department,
    requested,
    amount,
    status,
  }),
);
const money = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const day = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
});

const spend = [
  { department: 'Production', spend: 182 },
  { department: 'Operations', spend: 96 },
  { department: 'IT', spend: 64 },
  { department: 'Finance', spend: 21 },
];

const card = 'rounded-md border border-solid border-line bg-surface p-4';

function screen(): HTMLElement {
  const root = document.createElement('div');
  root.className =
    'grid min-h-screen grid-cols-[232px_1fr] bg-ground font-sans text-sm text-ink';
  root.innerHTML = `
  <nav aria-label="Main" class="flex flex-col gap-1 border-0 border-r border-solid border-line-soft bg-rail px-3.5 py-5 text-on-rail">
    <div class="px-2.5 pb-5 text-lg font-bold">Northwind Ops</div>
    ${nav
      .map(
        ([name, spine]) =>
          `<a href="#" class="flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-inherit no-underline ${
            name === 'Purchase orders'
              ? 'bg-surface font-semibold text-ink'
              : 'hover:bg-on-rail/10'
          }"${name === 'Purchase orders' ? ' aria-current="page"' : ''}><span aria-hidden="true" class="h-[18px] w-1 rounded-sm ${spine}"></span>${name}</a>`,
      )
      .join('')}
  </nav>
  <main class="grid min-w-0 grid-cols-[minmax(0,1fr)_340px] content-start gap-x-5 gap-y-4 px-7 py-6" data-accent="blue">
    <header class="col-span-2 flex items-center gap-3">
      <h1 class="m-0 mr-auto text-xl font-semibold tracking-tight">Purchase orders</h1>
      <ds-button>Export</ds-button>
      <ds-button variant="primary">New order</ds-button>
    </header>
    <div class="col-span-2 flex flex-wrap items-end gap-2.5">
      <ds-input label="Search" placeholder="Order or supplier"></ds-input>
      <ds-select label="Department"><ds-option value="">All departments</ds-option><ds-option>Production</ds-option><ds-option>Operations</ds-option><ds-option>IT</ds-option><ds-option>Finance</ds-option></ds-select>
      <ds-select label="Requested"><ds-option>Last 30 days</ds-option><ds-option>Last 90 days</ds-option></ds-select>
      <ds-switch label="Only my approvals" checked class="mb-2 ml-1"></ds-switch>
    </div>
    <ds-tabs label="Order status" selected="1" class="min-w-0">
      <ds-tab-panel label="Open (24)"><p class="m-0">24 open orders.</p></ds-tab-panel>
      <ds-tab-panel label="Awaiting approval (7)"><ds-table caption="Orders awaiting approval" class="h-72"></ds-table></ds-tab-panel>
      <ds-tab-panel label="Approved (112)"><p class="m-0">112 approved orders.</p></ds-tab-panel>
      <ds-tab-panel label="Rejected (3)"><p class="m-0">3 rejected orders.</p></ds-tab-panel>
    </ds-tabs>
    <div class="flex flex-col gap-4">
      <div role="status" class="rounded-md border border-solid border-bad/30 bg-bad-soft px-3.5 py-3 text-bad">
        <strong>Over budget:</strong> PO-24-1185 is €2,400 over the IT budget.
      </div>
      <section class="${card}" aria-labelledby="approval-title">
        <h2 id="approval-title" class="m-0 mb-2 text-sm font-semibold">Awaiting your approval</h2>
        <p class="m-0 text-2xl font-semibold tabular-nums tracking-tight">€51,154</p>
        <p class="m-0 text-xs text-ink-muted">7 orders · oldest 3 days</p>
      </section>
      <section class="${card}" aria-labelledby="spend-title">
        <h2 id="spend-title" class="m-0 mb-2 text-sm font-semibold">Spend by department, Q4</h2>
        <ds-bar-chart label="Spend by department, Q4, in thousands of euros" x-key="department" y-keys="spend" height="200"></ds-bar-chart>
      </section>
    </div>
  </main>`;
  const table = root.querySelector(
    'ds-table',
  ) as HTMLElementTagNameMap['ds-table'];
  table.columns = [
    { key: 'id', header: 'Order', width: 120 },
    { key: 'supplier', header: 'Supplier', minWidth: 140 },
    { key: 'department', header: 'Department', filter: 'set' },
    {
      key: 'requested',
      header: 'Requested',
      filter: false,
      valueFormatter: (v) => day.format(v as Date),
    },
    {
      key: 'amount',
      header: 'Amount (EUR)',
      align: 'end',
      filter: 'range',
      valueFormatter: (v) => money.format(v as number),
    },
    { key: 'status', header: 'Status', filter: 'set' },
  ];
  table.rows = rows;
  table.manager.sort = [{ key: 'amount', dir: 'desc' }];
  const chart = root.querySelector(
    'ds-bar-chart',
  ) as HTMLElementTagNameMap['ds-bar-chart'];
  chart.data = spend;
  return root;
}

export const Screen: Story = {
  render: screen,
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector(
      'ds-table',
    ) as HTMLElementTagNameMap['ds-table'];
    const firstColumn = () =>
      [
        ...(table.shadowRoot?.querySelectorAll('tbody td:first-child') ?? []),
      ].map((td) => td.textContent);
    // Largest amount first; amounts and dates formatted; the fixed height scrolls under a sticky header.
    await waitFor(() => expect(firstColumn()).toHaveLength(rows.length));
    await expect(firstColumn()[0]).toBe('PO-24-1187');
    await expect(
      table.shadowRoot?.querySelector('tbody tr td:nth-child(5)'),
    ).toHaveTextContent('42,800.00');
    await expect(
      table.shadowRoot?.querySelector('tbody tr td:nth-child(4)'),
    ).toHaveTextContent('18 Nov');
    await expect(
      table.shadowRoot?.querySelector('th[aria-sort]'),
    ).toHaveTextContent('Amount (EUR)');
    const scroller = table.shadowRoot?.querySelector(
      '[part="scroller"]',
    ) as HTMLElement;
    await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    // A status filter, then cleared again.
    table.manager.filters = {
      status: { type: 'set', values: ['Awaiting approval'] },
    };
    await expect(firstColumn()).toEqual(['PO-24-1187', 'PO-24-1183']);
    await expect(
      table.shadowRoot?.querySelector('th[data-filtered]'),
    ).toHaveTextContent('Status');
    table.manager.filters = {};
    await expect(firstColumn()).toHaveLength(rows.length);
    const chart = canvasElement.querySelector('ds-bar-chart') as HTMLElement;
    await waitFor(() =>
      expect(
        chart.shadowRoot?.querySelectorAll('[part="bars"] rect'),
      ).toHaveLength(spend.length),
    );
  },
};

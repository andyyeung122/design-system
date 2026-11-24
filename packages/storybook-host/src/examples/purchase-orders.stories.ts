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
    '18 Nov',
    '42,800.00',
    'Awaiting approval',
  ],
  [
    'PO-24-1186',
    'Brightline Logistics',
    'Operations',
    '18 Nov',
    '6,120.50',
    'Approved',
  ],
  [
    'PO-24-1185',
    'Corvid Software Ltd',
    'IT',
    '17 Nov',
    '12,000.00',
    'Over budget',
  ],
  [
    'PO-24-1184',
    'Meridian Office Supply',
    'Finance',
    '17 Nov',
    '418.20',
    'Approved',
  ],
  [
    'PO-24-1183',
    'Tessaro Packaging',
    'Production',
    '16 Nov',
    '9,354.00',
    'Awaiting approval',
  ],
  [
    'PO-24-1182',
    'Northgate Facilities',
    'Operations',
    '15 Nov',
    '2,760.00',
    'Approved',
  ],
  ['PO-24-1181', 'Aldis Data Services', 'IT', '15 Nov', '3,990.00', 'Draft'],
  [
    'PO-24-1180',
    'Kestrel Freight',
    'Operations',
    '14 Nov',
    '15,205.75',
    'Approved',
  ],
  [
    'PO-24-1179',
    'Halden Steel AB',
    'Production',
    '13 Nov',
    '38,100.00',
    'Approved',
  ],
].map(([id, supplier, department, requested, amount, status]) => ({
  id,
  supplier,
  department,
  requested,
  amount,
  status,
}));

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
      <ds-tab-panel label="Awaiting approval (7)"><ds-table caption="Orders awaiting approval"></ds-table></ds-tab-panel>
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
    { key: 'id', header: 'Order' },
    { key: 'supplier', header: 'Supplier' },
    { key: 'department', header: 'Department' },
    { key: 'requested', header: 'Requested' },
    { key: 'amount', header: 'Amount (EUR)', align: 'end' },
    { key: 'status', header: 'Status' },
  ];
  table.rows = orders;
  const chart = root.querySelector(
    'ds-bar-chart',
  ) as HTMLElementTagNameMap['ds-bar-chart'];
  chart.data = spend;
  return root;
}

export const Screen: Story = {
  render: screen,
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('ds-table') as HTMLElement;
    await waitFor(() =>
      expect(table.shadowRoot?.querySelectorAll('tbody tr')).toHaveLength(
        orders.length,
      ),
    );
    const chart = canvasElement.querySelector('ds-bar-chart') as HTMLElement;
    await waitFor(() =>
      expect(
        chart.shadowRoot?.querySelectorAll('[part="bars"] rect'),
      ).toHaveLength(spend.length),
    );
  },
};

# design-system

Nx monorepo for a framework-agnostic web component library and its framework adapters.

- Module map: [spec/capability-map.md](spec/capability-map.md)
- Specs: [spec/](spec/)
- Current plan: [tasks/plan.md](tasks/plan.md)

```
npm ci
npx nx run-many -t build test lint
npm run storybook                    # host (4400) with its React section; starts storybook-react (4403) first
npm run storybook:react              # React wrappers only, http://localhost:4403
npm run storybook:host               # web components + charts only, http://localhost:4400
                                     # (start storybook:react first to see the React section)
npx nx graph
npx nx release --dry-run
```

## Theming and tokens (`@design-system/tokens`)

Components look finished with no app CSS: they follow the OS light or dark setting. Load the
tokens to share them with your own pages and to control the theme:

```html
<!-- with a bundler: import '@design-system/tokens/tokens.css'; -->
<link
  rel="stylesheet"
  href="node_modules/@design-system/tokens/dist/tokens.css"
/>

<html data-theme="dark">
  <!-- force a theme; leave it out to follow the OS -->
  <section data-accent="green">…</section>
  <!-- give an area its binder colour -->
</html>
```

- Every token is a CSS variable named `--ds-<group>-<name>`. Colours hold RGB channels
  (`rgb(var(--ds-color-ink))`); there are also fonts, type sizes, control and row heights,
  radii and shadows.
- `data-accent` (`blue`, `green`, `red`, `amber`) recolours tabs, checked controls, focus rings
  and the first chart series inside that element. Setting any `--ds-*` variable on an ancestor
  overrides it the same way.
- Tailwind CSS v3 apps use the preset, so pages and components share one palette and scale:

  ```js
  // tailwind.config.js
  module.exports = {
    presets: [require('@design-system/tokens/preset')],
    content: ['./src/**/*.{html,ts,tsx}'],
  };
  // bg-surface, text-ink, border-line, bg-accent/10, h-control, h-row, rounded-ear, shadow-overlay
  ```

The tokens are defined once in `packages/tokens/src/tokens.ts`. `nx build tokens` generates the
CSS and presets, and fails if a text or control colour pair misses its WCAG contrast minimum.
The visual system is described in [DESIGN.md](DESIGN.md); `Examples/Purchase orders` in
Storybook shows it as a whole screen.

## Data table (`ds-table`)

`columns` and `rows` are enough; sorting, filtering, resizing and moving columns come on, each
column can opt out (`sortable`, `filter`, `resizable`, `movable: false`). The table's
`DsRecordManager` (`table.manager`) owns sort, filters and grouping:

```ts
import '@design-system/web-components/table';
import { DsRecordManager } from '@design-system/web-components';

const table = document.querySelector('ds-table')!;
table.style.height = '480px'; // a bounded height renders only the rows in view
table.columns = [
  { key: 'id', header: 'Order', width: 120 },
  { key: 'status', header: 'Status', filter: 'set' },
  {
    key: 'amount',
    header: 'Amount',
    align: 'end',
    filter: 'range',
    valueFormatter: (v) => money.format(v as number),
  },
];
table.rows = orders;
table.manager.groupBy = ['status']; // group rows; the table becomes a treegrid

// Server data: the manager asks for rows in blocks; answer each query.
const server = new DsRecordManager<Order>({ mode: 'server', idKey: 'id' });
server.addEventListener('query', async ({ detail: q }) => {
  try {
    const res = await fetch(`/orders?offset=${q.offset}&limit=${q.limit}`, {
      signal: q.signal,
    });
    q.respond(await res.json()); // { total, rows: [{ kind: 'record', data }] }
  } catch (error) {
    q.fail(error); // the table shows "Rows couldn't load" with Retry
  }
});
table.manager = server;
```

`cellRenderer` returns a Node or a string (always written as text). Columns fire
`ds-column-resize` `{ key, width }` and `ds-column-move` `{ key, from, to }`; React's `Table`
takes `manager`, `onDsColumnResize` and `onDsColumnMove`. The keyboard follows the ARIA grid
pattern; the table's hidden description lists the header shortcuts. Spec:
[spec/SPEC-data-table.md](spec/SPEC-data-table.md).

## Angular forms (`@design-system/ngx`)

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DS_FORMS } from '@design-system/ngx'; // also registers the six form elements

@Component({
  imports: [FormsModule, DS_FORMS],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<ds-input
    label="Email"
    type="email"
    required
    [(ngModel)]="email"
  ></ds-input>`,
})
export class Signup {
  email = '';
}
```

`ds-input`, `ds-textarea`, `ds-select`, `ds-radio-group`, `ds-checkbox` and `ds-switch` work
with `ngModel`, `formControl` and `formControlName`: values both ways, `disable()`, touched,
`reset()`, and the element's own validity as `errors` (`valueMissing` → `required`).
Angular 22.

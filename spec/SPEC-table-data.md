# Spec: table-data, records for the data table — V1 (Status: IMPLEMENTED 2026-12-01)

Module: `table-data` (see spec/capability-map.md). It lives in `packages/web-components` and is consumed next by `data-table` (the new `ds-table`) and then `react-table-cells`.

## Objective

Give the data table a data layer that apps can own and share. Rows become records with stable ids, and one manager decides which rows the table shows and in what order: sorted, filtered, grouped and, for big data, loaded from a server in windows.

- **Who uses it:** app developers building internal dashboards and admin screens. Most create a manager, hand it to `ds-table` and change data through it. Apps that only set `table.rows` never see it (the table builds one internally; that belongs to the data-table spec).
- **Two modes:**
  - **local:** the manager holds every record and sorts, filters and groups them itself, fast enough for 10,000+ rows.
  - **server:** the manager holds only the windows the table asked for. When it needs rows, it fires a `query` event with the sort, filters, grouping and range; the app fetches them from its API and answers.
- **One shape for the view:** in both modes the table reads the same flat list of view rows (group rows and record rows, collapsed groups' children left out), by index. That is what makes virtual scrolling possible in the data-table module.

## Decisions

1. **Names: `DsRecord` and `DsRecordManager`.** The request called them Record and RecordManager. A class named `Record` would hide TypeScript's built-in `Record<K, V>` type in every file that imports it (this package uses it, e.g. `DsTableRow = Record<string, unknown>`), and every other export here starts with `Ds`. So both take the prefix.
2. **Where:** `packages/web-components/src/lib/records/records.ts`, exported as `@design-system/web-components/records` and from the package index. Zero dependencies: only `EventTarget`, `CustomEvent`, `AbortController` and `Intl.Collator`, which browsers and Node have.
3. **`DsRecord<T>`:** one row.
   - `id: string | number`: from the field named by the manager's `idKey`, or a generated sequence number when there is no `idKey`. Unique within a manager; a duplicate id throws.
   - `data: Readonly<T>`: the row object. Updating a record gives it a new `data` object; the `DsRecord` instance keeps its identity.
   - `get(key)`: the field's value, through the manager's `fields[key].value` getter when one is set (so derived columns sort and filter on what they show).
4. **`DsRecordManager<T>` extends `EventTarget`:**

   ```ts
   const orders = new DsRecordManager<Order>({
     idKey: 'id',
     rows: data, // local mode only
     fields: { total: { value: (o) => o.qty * o.price } }, // optional per-field getter and compare
   });
   orders.sort = [{ key: 'amount', dir: 'desc' }]; // first entry sorts first
   orders.filters = {
     status: { type: 'set', values: ['Approved', 'Draft'] },
     amount: { type: 'range', min: 1000 },
     supplier: { type: 'text', contains: 'steel' },
   };
   orders.groupBy = ['department'];
   orders.rowCount; // rows in the view, group rows included
   orders.rowAt(0); // { kind: 'group', id, key: 'department', value: 'IT', depth: 0, count: 12, expanded: true }
   orders.rowAt(1); // { kind: 'record', record, depth: 1 }
   orders.addEventListener('change', (e) => e.detail.reason); // 'data' | 'query' | 'groups' | 'rows' | 'error'
   ```

   - **Query state:** `sort`, `filters` and `groupBy` are properties. Setting one recomputes the view (local) or drops the loaded windows and asks again (server), then fires `change`.
   - **Sorting:** a list of `{ key, dir: 'asc' | 'desc' }`, applied in order. The default compare: empty values (`null`, `undefined`, `''`) last in both directions; numbers and dates by value; booleans false first; everything else as text through `Intl.Collator` with `numeric: true` (so `PO-9` sorts before `PO-10`). `fields[key].compare` replaces it. The sort is stable.
   - **Filters:** one per field, all must pass. `text` (case- and accent-insensitive contains), `range` (`min` and/or `max`, inclusive, numbers or dates), `set` (the value is one of `values`; an empty list hides nothing), `custom` (`test(value, record)`). Setting a field's filter to `undefined` removes it.
   - **Grouping:** `groupBy` is a list of fields, outermost first. Group rows carry the field, value, depth and the number of records below them after filtering. Groups are ordered by that field's sort entry if it has one, otherwise ascending. Empty values (`null`, `undefined`, `''`) form one group with value `null`, sorted last. Group ids are stable strings built from the path of fields and values, so collapsed state survives re-sorting and data changes.
   - **Collapsing:** groups start expanded (`groupsExpanded: false` in the options starts them collapsed). `toggleGroup(id)`, `expandAll()`, `collapseAll()`. A collapsed group's rows are not in the view.
   - **Data changes (local):** `rows` setter (replace all), `add(...rows)`, `update(id, patch)`, `remove(...ids)`, `getById(id)`. Each recomputes the view and fires `change` with `reason: 'data'` and the affected ids (the `rows` setter sends no ids). `update` throws for an unknown id or a patch that changes the id; `remove` skips unknown ids. The `rows` getter returns every row in the order added.
   - **Distinct values:** `values(key)` returns the field's distinct non-empty values, ascending (for the set filter's list in the table). Local mode only.

5. **Server mode** (`new DsRecordManager({ mode: 'server', idKey: 'id', blockSize: 100 })`):
   - The table reads `rowAt(i)`; an index not loaded yet returns `undefined` and the manager fires one `query` event for that block. Blocks are `blockSize` rows (default 100). A block already being loaded isn't asked for twice.
   - The `query` event detail: `{ sort, filters, groupBy, collapsed, groupsExpanded, offset, limit, signal, respond, fail }`. `collapsed` lists the group ids toggled away from `groupsExpanded`: the collapsed groups when groups start expanded, the expanded ones otherwise.
     - `respond({ total, rows })` answers it: `total` is the view's full row count, and `rows` are the view rows from `offset` on, records as `{ kind: 'record', data, depth? }` and groups as `{ kind: 'group', id, key, value, count, depth, expanded? }`. The server does the grouping because only it has all the rows.
     - `fail(error)` sets `manager.error` and fires `change` with `reason: 'error'`.
     - `signal` aborts when the answer is no longer wanted (the query state changed, or `refresh()`), so the app can pass it to `fetch`. A late answer to an old query is ignored, never merged.
   - Changing `sort`, `filters`, `groupBy` or a group's collapsed state, or calling `refresh()`, drops every loaded block, keeps the last `rowCount` until the first answer arrives (so the scrollbar doesn't jump) and sets `loading`.
   - `update(id, patch)` changes a loaded record in place without moving it; `add` and `remove` throw (the app changes its server data, then calls `refresh()`); `values(key)` throws (the table gets filter values another way, in its spec).
6. **No DOM:** the module doesn't touch the DOM, so it is tested in Node and reusable outside the table.

## Tech Stack

TypeScript 6 (strict), ES2022 classes with `#private` fields, no dependencies. Vitest 5 (Node project of web-components).

## Commands

```
npx nx test web-components          # unit (Node, includes records) + theme (Chromium)
npx nx run-many -t build lint typecheck -p web-components
npx nx run-many -t build test lint typecheck --parallel=1   # everything, before the commit
```

## Project Structure

```
packages/web-components/src/lib/records/
  records.ts         DsRecord, DsRecordManager and their types
  records.spec.ts    unit tests (Node)
packages/web-components/src/index.ts   adds export * from './lib/records/records.js'
```

## Code Style

Matches the package: `#private` fields, JSDoc on every public member, `CustomEvent` details typed through a `DsRecordManagerEventMap`, no classes or helpers beyond the two the spec names (the compare, filter and grouping functions stay module-private).

```ts
/** Fired when the view changes. `ids` lists the records a data change touched. */
export type DsRecordChange = {
  reason: 'data' | 'query' | 'groups' | 'rows' | 'error';
  ids?: Array<string | number>;
};
```

## Testing Strategy

`records.spec.ts`, Node, through the public API only:

- **Sort:** multi-key order, stability, empty values last in both directions, numbers, dates, natural text (`PO-9` < `PO-10`), a custom `compare`, a derived `fields[key].value`.
- **Filter:** each type, combined filters, removing one, an empty set filter.
- **Group:** two levels, counts after filtering, group order following the sort, collapse and expand (by id, all), collapsed state kept across a re-sort and an `update`.
- **Data:** add, update (moves the record when its sort field changes), remove, duplicate id throws, `change` details.
- **Server:** a fake server answers `query` events: windowed loading, one query per block, ignoring a late answer, aborting the old `signal`, keeping `rowCount` while reloading, `fail`, `refresh`, and the mutation methods that throw.
- **Speed:** 10,000 records: changing sort, filters or groupBy recomputes the view in under 200 ms in Node (the target is about 50 ms; the 4× margin keeps the test from flaking on a busy machine).
- Every non-trivial branch gets a probe: break it, watch the test fail, revert (recorded in the evidence table).

## Boundaries

- **Always:** keep web-components at zero runtime dependencies; keep the existing `ds-table` API working unchanged (this module doesn't touch it); every public member documented.
- **Ask first:** any dependency; changing the server `query`/`respond` contract once data-table uses it; renaming the classes.
- **Never:** DOM access in this module; merging an answer to an old query into the current view.

## Success Criteria

1. `import { DsRecord, DsRecordManager } from '@design-system/web-components/records'` works from the built `dist` and from the package index, and web-components still has zero runtime dependencies.
2. Local mode: sort, filters, groupBy, collapse/expand and data changes produce the view described in decision 4, proven by `records.spec.ts`.
3. Server mode: the `query`/`respond`/`fail`/`signal` contract in decision 5 works against a fake server in tests, including late and aborted answers.
4. 10,000 local records re-sort, re-filter and re-group in under 200 ms in the Node test.
5. `nx run-many -t build test lint typecheck` is green; the manifest, React wrappers and existing tests are unchanged apart from the new classes appearing in the manifest as plain classes (not elements).

## Out of Scope (Deferred)

- Showing any of this in `ds-table`: the data-table spec (next).
- Group totals (sum, average): deferred with the rest of aggregation.
- Nested keys (`supplier.name`): use `fields[key].value` instead.
- Date filters with a calendar, OR between filters, a free-text search across all fields.
- Row selection, cell editing, undo, paging controls.
- Sorting or filtering in a Web Worker.

## Open Questions

None. Names approved as `DsRecord` / `DsRecordManager` (2026-12-01).

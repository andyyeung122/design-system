# Todo: table-data (DsRecord, DsRecordManager)

Source: tasks/plan.md, spec/SPEC-table-data.md. All commands run from the repo root.

## T1: Records, local sort and filter, data changes

- `src/lib/records/records.ts`: `DsRecord`, `DsRecordManager` (local), types, `change` event.

- [x] Sort: multi-key, stable, empty last both ways, numbers, dates, booleans, natural text, custom `compare`, derived `fields[key].value`
- [x] Filter: text, range, set (empty hides nothing), custom, combined, removing one
- [x] Data: `rows`, `add`, `update` (moves on sort field change, keeps identity), `remove`, `getById`, duplicate id throws, `change` details
- Files: `packages/web-components/src/lib/records/{records.ts,records.spec.ts}`
- Scope: M

## T2: Grouping and collapse

- [x] Two levels, counts after filtering, group order follows the sort, stable ids
- [x] `toggleGroup`, `expandAll`, `collapseAll`, `groupsExpanded: false`; collapsed state kept across a re-sort and an `update`
- [x] `values(key)` in sort order
- Scope: S

## T3: Server mode

- [x] Fake server: windowed loading, one query per block, `respond`, `fail` → `error`
- [x] Late answer ignored, old `signal` aborted, `rowCount` kept while reloading, `refresh()`
- [x] `update` in place; `add`, `remove`, `values` throw
- Scope: M

## T4: Speed, exports, full check

- [x] SC4: 10,000 records re-sort, re-filter, re-group under 200 ms in Node
- [x] SC1: exported from the package index and `@design-system/web-components/records` (built `dist`); zero runtime dependencies
- [x] Probes: each non-trivial branch broken once, test fails, reverted (evidence table)

## Checkpoint

- [x] SC5: `npx nx run-many -t build test lint typecheck --parallel=1` exits 0; manifest and React wrappers unchanged apart from the new plain classes
- [x] Spec marked IMPLEMENTED; commit

### Evidence, T1–T4 (2026-12-01)

| Item   | Proof                                                                                                                                                                                                                                                                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T1–T3  | `records.spec.ts`: 23 tests (Node), through the public API only                                                                                                                                                                                                                                                                                                                      |
| SC4    | 10,000 records: two-key text sort 44 ms, number sort 8 ms, text + set filter 8 ms, two-level group 7 ms (bound 200 ms, target about 50 ms)                                                                                                                                                                                                                                           |
| SC1    | Built `dist`: `import('@design-system/web-components/records')` gives `DsRecord`, `DsRecordManager` and sorts; `src/index.ts` exports them; `zero-deps.spec.ts` still passes                                                                                                                                                                                                         |
| Probes | 15 branches broken one at a time, each caught (failed tests): empty-last direction 2, numeric collation 1, accent folding 1, empty set 1, range empties 1, in-batch duplicate 1, group id by position 1, group order 1, late answer 1, failed block re-asked 1, first-block ask 6, abort 1, server `expanded` default 1, id change on update 1, derived value 1. Restored after each |
| Typing | Typed `addEventListener`/`removeEventListener` overloads instead of class–interface merging, so no `eslint-disable`                                                                                                                                                                                                                                                                  |
| SC5    | Manifest: `src/lib/records/records.ts` has `class:DsRecord`, `class:DsRecordManager`, neither an element; `packages/react/src/generated` unchanged (no wrapper)                                                                                                                                                                                                                      |
| Spec   | Pinned down where the spec was open (spec updated): empty values group as one `null` group; `collapsed` in a query means "toggled away from `groupsExpanded`"; `update` throws on an unknown id or an id change, `remove` skips unknown ids; `values` leaves out empties; a `rows` getter                                                                                            |
| Check  | `npx nx run-many -t build test lint typecheck --parallel=1` exit 0 for 8 projects; test files per project 1, 5, 4, 6, 3, 5, 32 (host stories), 36, all passed                                                                                                                                                                                                                        |

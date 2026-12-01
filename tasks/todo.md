# Todo: data-table (`ds-table` V2)

Source: tasks/plan.md, spec/SPEC-data-table.md. All commands run from the repo root. Every story runs in light and dark with axe.
Previous todo (table-data, complete): see git history, commit e55aadb.

## T1: Grid on the manager

- `manager` property; `rows` reads and writes the internal manager; redraw on `change`.
- `valueFormatter`, `cellRenderer` (Node, or string as text).
- `role="grid"`, `aria-rowcount`, `aria-rowindex`, `aria-colindex`; roving `tabindex`; arrows, Home/End, Ctrl+Home/End, PageUp/PageDown.

- [x] Existing `Default`, `UpdatingRows`, `CellsAreText`, `PropertiesSetBeforeDefine` and theme tests pass unedited
- [x] Stories: `Formatting`, `CustomCells`, `Manager`, `Keyboard`
- Scope: L

## T2: Virtual scrolling

- [x] 10,000 rows in a 400 px table: under 60 `tr`; scroll to the end shows the last row with the right `aria-rowindex`; sticky header
- [x] Focused row survives scrolling away and back; `cellRenderer` re-runs on reuse
- [x] Speed: first render under 100 ms, a scroll step under 8 ms (numbers in evidence)
- Scope: M

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck --parallel=1` exits 0
- [x] Screenshot of a 10,000-row table in both themes, reviewed; commit

## T3: Sort

- [x] Click cycle, Shift+click second level, `aria-sort`, direction and level markers, Enter / Shift+Enter, `sortable: false`, live announcement
- Scope: S

## T4: Filter

- [x] Popover per type (text debounced, set with Select all, range), Clear, active marker, Alt+↓ opens, Esc returns focus, `filter: false`, row count announced
- Scope: M

## T5: Resize and move

- [x] Drag and keyboard resize with `minWidth` held; `ds-column-resize` on release
- [x] Drag and Ctrl+Shift+←/→ move; `ds-column-move`; header and body stay aligned; `resizable: false`, `movable: false`
- Scope: M

## Checkpoint B

- [x] Full run green; screenshot of header controls in both themes, reviewed; commit

## T6: Group rows

- [x] Two levels, `treegrid`, `aria-level`/`aria-expanded`, toggle by click, Enter, →, ←; formatted group values and counts
- Scope: S

## T7: Server mode

- [x] Fake server with delay: placeholders and `aria-busy`, rows arrive, a sort while loading ignores the late answer, `fail` shows Retry, Retry reloads, scroll position kept
- Scope: M

## T8: Custom cells, React, example, docs

- [ ] Enter/F2 into a custom cell's controls, Esc back to the grid
- [ ] SC6: React `Table` regenerated with `manager`, `onDsColumnResize`, `onDsColumnMove`; type test; manifest lists the new parts and events
- [ ] Purchase-orders example: fixed height, sort and filter in use, passes in both themes
- [ ] README / DESIGN.md table section updated
- Scope: M

## Checkpoint C

- [ ] Every SPEC-data-table criterion ticked with its proof; probes recorded; spec marked IMPLEMENTED; commit

### Evidence, T1–T2 (2026-12-01)

| Item         | Proof                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1           | Existing `Default`, `UpdatingRows`, `CellsAreText`, `PropertiesSetBeforeDefine`, the purchase-orders `Screen` and the 7 theme tests pass unedited in both themes. New stories `Formatting`, `CustomCells`, `Manager`, `Keyboard` (arrows, Home/End, Ctrl+Home/End, PageDown, edges, click moves the tab stop, focus kept through a re-sort)                                                     |
| T1 note      | user-event's `tab()` doesn't enter shadow roots, so `Keyboard` focuses the single `tabindex="0"` cell directly after asserting there is exactly one                                                                                                                                                                                                                                             |
| T2           | `VirtualScroll`: 10,000 rows in a 400 px table render under 60 `tr`; the end shows `PO-10000` with `aria-rowindex="10001"`; the focused cell keeps its element and focus while scrolled away and back; the sticky header stays at the scroller top; `cellRenderer` re-runs for rows drawn again                                                                                                 |
| T2 speed     | Test runner (Chromium headless): first render 4.7–5.5 ms (bound 100), PageDown step 1.5 ms mean of 20 (bound 8). Storybook dev server: 22.9 ms and 4.6 ms                                                                                                                                                                                                                                       |
| Design       | One render path: the window plus the focused row, with spacer rows only when a gap is above 0, so unbounded tables render every row and no spacers, as before. Rows are reused by view index; a row only redraws when its view row or the data generation changed                                                                                                                               |
| Checkpoint A | Full run exit 0 (8 projects). The first attempt failed `web-components:typecheck`: a manager of specific rows wasn't assignable to `ds-table.manager`, because `DsField.value` and the custom filter's `test` were function properties (contravariant). Both are methods now, `manager` is `DsRecordManager<object>`, and a typing test in `records.spec.ts` pins it with an interface row type |
| Screenshots  | `VirtualScroll` at 900×560 in light and dark: sticky header over scrolled rows, inset focus ring on the focused cell, end-aligned amounts                                                                                                                                                                                                                                                       |

### Evidence, T3–T5 (2026-12-01)

| Item         | Proof                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T3           | `Sort`: click cycle asc → desc → off, Shift+click second level keeping its place, `aria-sort` only on the first level, numbered markers, Enter / Shift+Enter on the header, `sortable: false`, announcements ("Sorted by Dept, ascending, then Amount, descending", "Sort cleared"); header text unchanged                                                                                                                                                                                                                                                                    |
| T4           | `Filter`: text (accent-insensitive, applied after 200 ms), set (formatted labels, Select all, nothing checked hides every row, Clear), range (inclusive, reopening shows the bounds), Alt+↓ opens, Esc closes and returns focus to the header, closing flushes a pending edit, active marker and label, `filter: false`, row count announced                                                                                                                                                                                                                                  |
| T4 fixes     | A render after a filter change pulled focus out of the popover's input (it restored focus whenever focus was anywhere in the table): now only a focused cell is restored, which also protects custom-cell controls. Esc is handled on the popover because the browser only light-dismisses on trusted keys                                                                                                                                                                                                                                                                    |
| T5           | `Columns`: keyboard resize in 16 px steps from the handle (the focused header's handle is the next tab stop), `minWidth` held, drag resize firing `ds-column-resize` once on release, Ctrl+Shift+→ move with cells following and focus kept, unmovable column stays, drag move with a drop marker and no sort from the ending click, header and body widths equal after each change                                                                                                                                                                                           |
| T5 fix       | axe: a focusable `separator` needs `aria-valuenow`; it now carries the column's rendered width, refreshed on resize                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Split        | `table.ts` passed 600 lines (935), so the stateless header pieces (`headerCell`, `nextSort`, `sortAnnouncement`, `filterFields`) moved to `table/header.ts`; `table.ts` is 764 (render, focus, keys, drag). The styles script now scans every non-test module in a component's folder, so `header.ts` classes reach `table.styles`                                                                                                                                                                                                                                            |
| Spec note    | With every set value unchecked the table writes a custom "nothing" filter (an empty `set` list hides nothing by the manager's rule); a server can't evaluate it — recorded as a `shortcut:` in `header.ts`                                                                                                                                                                                                                                                                                                                                                                    |
| Screenshots  | `Sort` with two levels, an active range filter and the Order filter open, light and dark: markers, accent funnel, popover under its button                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Checkpoint B | `nx run-many -t build test lint typecheck --parallel=1`: 8 projects green. The first run caught the manifest test: a generic `#fire(type, …)` helper showed up as an event named `type`, so the events are now dispatched with literal names and `manifest.spec.ts` expects `ds-column-resize`, `ds-column-move` and the `manager` property                                                                                                                                                                                                                                   |
| T6           | `Groups`: two levels (Dept, then Status), `treegrid` while grouped and `grid` again when `groupBy` is cleared, `aria-level` on every row and `aria-expanded` on group rows, one full-width cell per group with the formatted value and count ("Status: Open (2)"), toggled by click, Enter, → and ← through `manager.toggleGroup`, counts follow filters, record rows indented by depth. Screenshots in light and dark reviewed                                                                                                                                               |
| T7           | `Server` (fake server over 500 orders, blocks of 50): `aria-busy` until the first answer, placeholder rows and `aria-busy` while far blocks load, a sort while a slower older query is out ignores its late answer (every row's amount equals its view index) and keeps `scrollTop`, a server filter announces "111 rows" once answered rather than the old total, `fail` shows "Rows couldn't load." with Retry and announces it, Retry reloads and returns focus to the grid. Probes: dropping the deferred count, the placeholder rows or `aria-busy` each fails the story |
| T7 fix       | A row not yet loaded used to keep whatever its reused `tr` drew last; it now draws a placeholder                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| T7 notes     | The error row goes first in the rendered window so it is in view; its Retry is an extra tab stop while it shows. Before the first answer the row count is 0, so a first load shows an empty body with `aria-busy`, not placeholders                                                                                                                                                                                                                                                                                                                                           |

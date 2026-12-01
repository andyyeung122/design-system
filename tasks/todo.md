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

- [ ] Click cycle, Shift+click second level, `aria-sort`, direction and level markers, Enter / Shift+Enter, `sortable: false`, live announcement
- Scope: S

## T4: Filter

- [ ] Popover per type (text debounced, set with Select all, range), Clear, active marker, Alt+↓ opens, Esc returns focus, `filter: false`, row count announced
- Scope: M

## T5: Resize and move

- [ ] Drag and keyboard resize with `minWidth` held; `ds-column-resize` on release
- [ ] Drag and Ctrl+Shift+←/→ move; `ds-column-move`; header and body stay aligned; `resizable: false`, `movable: false`
- Scope: M

## Checkpoint B

- [ ] Full run green; screenshot of header controls in both themes, reviewed; commit

## T6: Group rows

- [ ] Two levels, `treegrid`, `aria-level`/`aria-expanded`, toggle by click, Enter, →, ←; formatted group values and counts
- Scope: S

## T7: Server mode

- [ ] Fake server with delay: placeholders and `aria-busy`, rows arrive, a sort while loading ignores the late answer, `fail` shows Retry, Retry reloads, scroll position kept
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

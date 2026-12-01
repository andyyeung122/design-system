# Todo: data-table (`ds-table` V2)

Source: tasks/plan.md, spec/SPEC-data-table.md. All commands run from the repo root. Every story runs in light and dark with axe.
Previous todo (table-data, complete): see git history, commit e55aadb.

## T1: Grid on the manager

- `manager` property; `rows` reads and writes the internal manager; redraw on `change`.
- `valueFormatter`, `cellRenderer` (Node, or string as text).
- `role="grid"`, `aria-rowcount`, `aria-rowindex`, `aria-colindex`; roving `tabindex`; arrows, Home/End, Ctrl+Home/End, PageUp/PageDown.

- [ ] Existing `Default`, `UpdatingRows`, `CellsAreText`, `PropertiesSetBeforeDefine` and theme tests pass unedited
- [ ] Stories: `Formatting`, `CustomCells`, `Manager`, `Keyboard`
- Scope: L

## T2: Virtual scrolling

- [ ] 10,000 rows in a 400 px table: under 60 `tr`; scroll to the end shows the last row with the right `aria-rowindex`; sticky header
- [ ] Focused row survives scrolling away and back; `cellRenderer` re-runs on reuse
- [ ] Speed: first render under 100 ms, a scroll step under 8 ms (numbers in evidence)
- Scope: M

## Checkpoint A

- [ ] `npx nx run-many -t build test lint typecheck --parallel=1` exits 0
- [ ] Screenshot of a 10,000-row table in both themes, reviewed; commit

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

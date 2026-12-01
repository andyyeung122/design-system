# Spec: data-table, `ds-table` V2 — V1 (Status: IMPLEMENTED 2026-12-01)

Module: `data-table` (see spec/capability-map.md). It changes `ds-table` in `packages/web-components`, builds on `table-data` (`DsRecordManager`, spec/SPEC-table-data.md, implemented) and is consumed next by `react-table-cells`.

## Objective

Turn `ds-table` from a display-only table into a data grid for internal dashboards and admin screens: formatted and custom cells, sorting and filtering from the header, resizable and movable columns, group rows, and smooth scrolling through 10,000+ rows, all usable from the keyboard and a screen reader. Tables that only set `columns` and `rows` keep working with no code change and gain these features.

- **Who uses it:** app developers. Small tables set `columns` and `rows`. Big or server-backed tables hand the table a `DsRecordManager`. Either way the manager owns sort, filter and grouping, and the table is its view and its controls.

## Decisions

1. **Same tag, same parts.** Still `ds-table`, still a native `<table>` in the `scroller` part, with the `table`, `caption`, `head` and `body` parts, `th scope="col"` and cells written as text. Existing stories, the purchase-orders example and the React `Table` wrapper keep working unchanged.
2. **Data comes from a manager.**
   - `manager: DsRecordManager` (property only). Set it to use a local or server manager the app owns.
   - Without one, the table makes a local manager and exposes it as `manager`; `rows` reads and writes that manager's rows. So `table.manager.groupBy = ['dept']` works on a `rows` table too.
   - Setting `rows` on a table whose manager is in server mode throws (the manager's own rule).
3. **Columns** (`DsTableColumn`, property only, display order):

   ```ts
   interface DsTableColumn {
     key: string; // the manager field
     header: string;
     align?: 'start' | 'end';
     width?: number; // px; columns without one share the rest
     minWidth?: number; // px, default 64
     valueFormatter?: (value: unknown, record: DsRecord) => string;
     cellRenderer?: (value: unknown, record: DsRecord) => Node | string;
     sortable?: boolean; // default true
     filter?: 'text' | 'set' | 'range' | false; // default 'text'
     filterValues?: readonly unknown[]; // the set filter's list in server mode
     resizable?: boolean; // default true
     movable?: boolean; // default true
   }
   ```

   - **Interactive features are on by default** (approved 2026-12-01): every column sorts, has a text filter, resizes and moves unless it sets `sortable: false`, `filter: false` (or another filter type), `resizable: false` or `movable: false`. Existing tables gain these header controls.
   - `valueFormatter` gives the cell's text, the group row's label and the set filter's labels. Sorting and filtering still use the raw value.
   - `cellRenderer` returns a Node (inserted as is) or a string (written as text, never HTML). It runs each time the cell shows a record, including when a scrolled-out row is reused, so it must not keep state in the cell. It wins over `valueFormatter`.

4. **Sorting:** a `sortable` header is a button. Click: ascending → descending → off. Shift+click adds or changes a secondary level. It writes `manager.sort`. The first level's header gets `aria-sort`; every sorted header shows its direction and, with several levels, its position.
5. **Filtering:** a column with `filter` gets a filter button in its header that opens a popover (`popover` attribute, placed under the button):
   - `text`: one input, applied 200 ms after typing stops.
   - `set`: a checklist of `manager.values(key)` (local) or `filterValues` (server), labelled through `valueFormatter`, with "Select all".
   - `range`: min and max number inputs.
   - It writes that key in `manager.filters`. An active filter marks its button, and "Clear" removes it.
6. **Column sizing and moving:**
   - **Resize:** `resizable` columns have a handle on the header's end edge: drag it, or focus it (`role="separator"`, `aria-valuenow` is the width) and press ←/→ for 16 px steps. Widths never go under `minWidth`.
   - **Move:** `movable` headers can be dragged to a new position, or moved with Ctrl+Shift+←/→ while the header is focused.
   - **Who owns the state:** the table updates its own `columns` (a new array) and fires `ds-column-resize` (`{ key, width }`, on release) or `ds-column-move` (`{ key, from, to }`), so an app can persist them. An app that sets `columns` again wins.
   - `table-layout: fixed` with a `<colgroup>` keeps the header and body columns aligned while rows scroll.
7. **Group rows:** when `manager.groupBy` is set, each group row is one full-width cell: an expand/collapse button, the field's header, its formatted value and the record count, indented by depth. Click, Enter, → and ← expand and collapse through the manager. Record rows inside groups are indented to match.
8. **Virtual scrolling:**
   - The table renders only the rows in view plus a 10-row overscan. Spacer rows above and below (`aria-hidden`) keep the scrollbar the full height.
   - Every row is one height: the `--_size-row` token (40 px), measured once. Cell content that is taller is clipped.
   - Virtual scrolling needs a bounded height: set `height` or `max-height` on `ds-table`, and the scroller fills it with the header stuck to the top. Without one the table grows to fit and renders every row, which is fine for small tables and is what tables do today.
   - **Server mode:**
     - Rows not loaded yet render as placeholder rows, and the table has `aria-busy="true"` while `manager.loading`.
     - After `fail`, a row in the body says the rows couldn't load, with a Retry button (`manager.refresh()`).
     - A query change keeps the scroll position unless the row count shrinks below it.
9. **Keyboard (the ARIA grid pattern):**
   - The table is `role="grid"`, or `role="treegrid"` when grouped. One cell is tabbable at a time (roving `tabindex`), header cells included.
   - **Moving around:** arrows move cell by cell, Home/End go to the row's first or last cell, Ctrl+Home/End to the grid's first or last cell, and PageUp/PageDown move by a screenful. Moving focus scrolls the row into view and renders it first.
   - **On a header:** Enter sorts (Shift+Enter adds a level), Alt+↓ opens the filter, Ctrl+Shift+←/→ moves the column. Tab from a header with a resize handle reaches the handle.
   - **In the filter popover:** Esc closes it and focus returns to its header.
   - **Inside a custom cell:** focusable content from `cellRenderer` is reached with Enter or F2 and left with Esc (the grid pattern's "interaction mode").
   - **Scrolled-out focus:** the focused cell's row is kept rendered even when it scrolls out of view, so focus is never lost to recycling.
10. **Screen readers:**
    - `aria-rowcount` is the view's row count plus the header, `aria-rowindex` is on every rendered row and `aria-colindex` on every cell. Group rows have `aria-level` and `aria-expanded`, and record rows inside groups have `aria-level`.
    - A polite live region announces sort changes ("Sorted by Amount, descending"), filter results ("42 rows") and load failures.
    - A visually hidden description, referenced by `aria-describedby`, lists the header shortcuts.
11. **Events:** `ds-column-resize` and `ds-column-move` (bubbling, composed). Sort, filter and group changes are the manager's `change` event; the table fires nothing extra for them.
12. **Styling:** tokens only, in `table/table.css`, as for every component. New parts:
    - `header-button` (the sort button)
    - `filter-button`
    - `resize-handle`
    - `group-row`
    - `placeholder-row`
    - `filter-popover`

    The popover's inputs and checkboxes are `ds-input` and `ds-checkbox`, so they match the rest of the system.

## Tech Stack

TypeScript 6 (strict), no dependencies (Popover API, Pointer Events, `ResizeObserver`). Storybook 10 play tests in Chromium, light and dark, with axe; Vitest Node tests only for any pure helper that grows real logic.

## Commands

```
npx nx test storybook-host          # table stories: play + axe, light and dark
npx nx run-many -t build lint typecheck -p web-components react
npx nx run-many -t build test lint typecheck --parallel=1   # everything, before each commit
```

## Project Structure

```
packages/web-components/src/lib/table/
  table.ts            DsTable (grows; helpers stay module-private)
  table.css           grid, header controls, group and placeholder rows, popover
  table.stories.ts    existing stories unchanged + one story per behavior below
packages/storybook-host/src/examples/purchase-orders.stories.ts   uses sort, filter and a fixed height
```

If `table.ts` passes about 600 lines, the header controls (sort, filter popover, resize, move) move to `table/header.ts` as module functions, not new elements.

## Code Style

Matches the package: module-level `<template>`, `#private` fields, JSDoc with `@fires` and `@csspart` for everything public, cells written with `textContent`. Events:

```ts
/**
 * @fires ds-column-resize - A column was resized. `detail: { key: string; width: number }`.
 * @fires ds-column-move - A column was moved. `detail: { key: string; from: number; to: number }`.
 */
```

## Testing Strategy

Story play tests in storybook-host, each in light and dark with axe:

- **Unchanged:** `Default`, `UpdatingRows`, `CellsAreText`, `PropertiesSetBeforeDefine` and the theme tests pass without edits.
- **Cells:** `valueFormatter` text; `cellRenderer` with a Node and with a string containing markup (written as text); a renderer re-run after scrolling reuses a row.
- **Sort:** click cycle, Shift+click second level, `aria-sort`, Enter and Shift+Enter, the live announcement.
- **Filter:** each type through its popover, "Clear", Esc returns focus, the active marker, the row count announced.
- **Columns:** drag resize and keyboard resize (min width held), drag and keyboard move, both events' details, the header and body staying aligned.
- **Groups:** two levels, toggle by click and keyboard, `aria-level`/`aria-expanded`, treegrid role.
- **Virtual scrolling:** 10,000 rows in a 400 px table render under 60 `tr`; scrolling to the end shows the last row with the right `aria-rowindex`; the focused row survives scrolling away and back.
- **Server:** a fake server with a delay: placeholders and `aria-busy`, rows arrive, a sort while loading ignores the late answer, `fail` shows Retry and Retry reloads.
- **Keyboard:** every key in decision 9, including entering and leaving a custom cell.
- **Speed:** in Chromium, first render of a 10,000-row table under 100 ms, and re-rendering for a scroll step under 8 ms (measured in the story, with the numbers in the evidence).
- **Probes:** every non-trivial branch broken once, test fails, reverted (evidence table).

## Boundaries

- **Always:**
  - keep web-components at zero runtime dependencies
  - keep the `columns`/`rows`/`caption` API and the existing parts working
  - write cell text with `textContent`
  - pass axe in both themes
- **Ask first:**
  - changing the `DsRecordManager` API or its server `query` contract
  - a new element (for example a separate `ds-table-filter`)
- **Never:**
  - set `innerHTML` from data
  - disable an axe rule to pass a test
  - drop a scrolled-out focused cell

## Success Criteria

1. The existing table stories, the theme tests and the purchase-orders example pass unchanged; a `columns` + `rows` table shows the same cells, now with header controls.
2. Formatting, custom cells, sorting, filtering, resizing, moving and group rows behave as decisions 3–7 describe, proven by stories.
3. 10,000 local rows scroll with under 60 rendered rows; the speed bounds in the testing strategy hold.
4. Server mode shows placeholders, ignores late answers and recovers from `fail` with Retry.
5. Every behavior is reachable from the keyboard as decision 9 describes, and the grid passes axe in light and dark with the roles and ARIA in decision 10.
6. The React `Table` wrapper is regenerated with `manager` and the two events (`onDsColumnResize`, `onDsColumnMove`) and type-checks; the manifest lists the new parts and events.
7. `npx nx run-many -t build test lint typecheck --parallel=1` is green.

## Out of Scope (Deferred)

- JSX cell renderers in React: the `react-table-cells` spec (next).
- Row selection, cell editing, copy and paste, CSV export.
- Pinned (frozen) columns, column hiding UI, a grouping UI (drag a header to group); grouping is set on `manager.groupBy`.
- Variable row heights, row detail panels, infinite scrolling of the page itself (the table needs a bounded height).
- Group totals and other aggregation.
- RTL layout and translated strings (announcements are English, as elsewhere).

## Open Questions

None. Decided 2026-12-01: interactive features are on by default with per-column opt-out (decision 3), and every `ds-table` is a grid (decision 9).

# Implementation Plan: data-table (`ds-table` V2)

Source spec: spec/SPEC-data-table.md (approved 2026-12-01)
Previous plan (table-data, complete): see git history, commit e55aadb.

## Overview

Rebuild `ds-table`'s rendering on `DsRecordManager` first, as a keyboard-navigable grid that still passes every existing story. Then add virtual scrolling, because every later feature renders through it. Header features (sort, filter, resize, move) come next, then group rows and server mode, then custom-cell interaction, the React wrapper and the example screen. Each slice is a vertical cut proven by its own stories in both themes with axe.

## Architecture Decisions

- **One render path: the window.** `#render()` always draws view rows `[start, end)` from the manager, with a top and a bottom spacer `tr` only when their height is above 0. An unbounded table's window is every row, so small tables render as today with no spacers.
- **Rows are reused by position in the window.** A small pool of `tr` elements is kept; scrolling rewrites their cells. `cellRenderer` runs on every rewrite (the spec allows it). Text cells only touch `textContent` when it changed.
- **Row height is measured once** from the first rendered row (falls back to the `--_size-row` token), and the window is `scrollTop / rowHeight` ± 10 overscan. A `scroll` listener schedules one `requestAnimationFrame` render.
- **The manager's `change` event is the only redraw trigger for data.** The table subscribes on connect and when `manager` changes, and unsubscribes on disconnect.
- **Focus is model state, not DOM state.** `#focus = { row, col }` (row −1 is the header). Keys update it; render applies `tabindex="0"` to that cell and focuses it if the grid had focus. The focused row is always included in the window, so recycling never drops it.
- **Header controls stay module functions in `table.ts`** (or `table/header.ts` past about 600 lines), not new elements. The filter popover is one `popover` element in the shadow root, reused for every column.
- **Column state** (order, widths) lives in `#columns`; resize and move replace it with a new array and fire their event. `<colgroup>` plus `table-layout: fixed` gives widths.

## Dependency Graph

```
T1 grid on the manager (cells, formatter/renderer, roles, keyboard)
  └─ T2 virtual scrolling ── Checkpoint A
       ├─ T3 sort ─┐
       ├─ T4 filter ├─ Checkpoint B
       └─ T5 resize + move ┘
            ├─ T6 group rows
            └─ T7 server mode
                 └─ T8 custom-cell mode, React wrapper, example, docs ── Checkpoint C
```

## Risks

| Risk                                                                       | Mitigation                                                                                                                      |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Existing story selectors (`tbody tr`, `th`, `td`) break with grid markup   | No spacer rows unless needed; header controls carry no text nodes besides the header; run the 4 existing stories in every slice |
| Header controls on by default fail axe (nested interactive in `th`, names) | Sort is the `th`'s own button; filter button and resize handle labelled ("Filter Name", "Resize Name"); axe in both themes      |
| Scroll render too slow at 10,000 rows                                      | Pooled rows, text compared before writing, one render per frame; measured in T2 against the 8 ms bound                          |
| Drag interactions are flaky in play tests                                  | Drive them with dispatched Pointer Events at computed coordinates; keyboard paths tested separately                             |
| Popover placement inside a scrolling shadow root                           | Placed from the button's `getBoundingClientRect()` on open, closed on scroll                                                    |

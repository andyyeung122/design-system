# Implementation Plan: charts

Source spec: spec/SPEC-charts.md (approved)
Previous plan (web-components, complete): see git history, commit e235014.

## Overview

Build `ds-bar-chart`, `ds-line-chart` and `ds-pie-chart` in `packages/charts` on one shared `DsChart` base, with D3 as peer dependencies, Storybook on port 4402, and the same story-test and manifest setup as `web-components`. The bar chart is built first and drives every shared feature (empty state, table, legend, tooltip, click, resize, batching). Line and pie then only add their `draw()`.

## Architecture Decisions

- **Copy the web-components tooling, don't share it.** The `.storybook/` config, `vitest.config.mts`, the `cem` target and the deps/manifest tests are copied and adapted. Shared config would couple two packages the map keeps separate. It's about 80 lines, and the patterns are already proven.
- **`DsChart` owns the lifecycle; subclasses only `draw()`.** The base class handles:
  - `data` (property, including when it's set before the element is defined)
  - `label` / `height`
  - a `ResizeObserver` on the host (`display: block`, width taken from `clientWidth`)
  - one `requestAnimationFrame` render per batch of changes
  - the empty state
  - the hidden table
  - the legend
  - the tooltip
  - `ds-chart-click`
  - colors

  `draw(frame)` gets a cleared `<g>` inside the margins, the inner width and height, the data, the series keys and `color(i)`. It returns nothing. Marks get their hover and click wiring through one base helper, `this.interactive(selection, info)`, so tooltip and click behave the same in all three charts.

- **Colors are CSS custom properties.** `color(i)` returns `var(--ds-chart-color-N, <default>)`, which is set as the SVG `fill`/`stroke`. Consumers can override it without JavaScript, and there's no `d3-scale-chromatic` dependency.
- **Tooltip:** one absolutely positioned `<div part="tooltip">` in the shadow root, written with `textContent` and positioned from the pointer event. It's hidden on `pointerleave`.
- **Hidden table:** a visually hidden native `<table>` built from `data` and the series keys, with `textContent` only. axe checks it like any other table.
- **Scales:** bar uses `scaleBand` (categories) with an inner `scaleBand` for groups and `scaleLinear` for y. Line uses `scaleTime` when every x is a `Date`, otherwise `scalePoint`. Pie uses `pie()` + `arc()` with `innerRadius = inner-radius × outer radius`.
- **D3 as peer dependencies:** the five modules go into charts' `peerDependencies` (`^` the current majors) and into the root `devDependencies`. The root copy lets the workspace build, test and run Storybook without each package installing D3.
- **Donut check by geometry:** the test calls `elementFromPoint` at the chart's centre. With a donut it hits the SVG background, and with a plain pie it hits an arc. That tests real rendering, not an internal attribute.
- **Tests wait with `waitFor`,** because rendering happens in `requestAnimationFrame`. There's no `updateComplete` API: the spec doesn't include one, and adding it would widen the public API.

## Dependency Graph

```
T1 tooling + DsChart core + bar (single series, empty state)
 └─ T2 table + legend + colors + multi-series bar + safe text
     └─ T3 tooltip + click
         └─ T4 resize + update batching proven on bar
             ├─ T5 ds-line-chart
             └─ T6 ds-pie-chart
T5, T6 ─ T7 manifest test, index, npm script, full criteria pass
```

T5 and T6 are independent of each other.

## Task List (details in tasks/todo.md)

### Phase 1: Bar chart + shared base

- [x] T1: Tooling, peer deps, `DsChart` core, `ds-bar-chart` single series + empty state
- [x] T2: Hidden table, legend, colors, grouped bars, safe text

### Checkpoint A

- [x] T3: Tooltip and `ds-chart-click`
- [x] T4: Resize and render batching

### Checkpoint B: the bar chart meets every chart criterion

### Phase 2: Other charts

- [x] T5: `ds-line-chart`
- [ ] T6: `ds-pie-chart` (+ donut)

### Phase 3: Finish

- [ ] T7: Manifest test, root index, `storybook:charts` script, full criteria pass

### Checkpoint C: SPEC-charts SC1–SC12, then review with you

## Risks and Mitigations

| Risk                                                                                            | Impact | Mitigation                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A chart with a hidden `<table>` and an SVG fails axe (e.g. `svg-img-alt`, or duplicate content) | Med    | T1 gives the SVG `role="img"` + `aria-label`. T2 adds the table and checks axe in the same task. If axe objects, stop and adjust before more charts copy the pattern.                                                                                                             |
| `ResizeObserver` loops or never fires in headless Chromium                                      | Med    | T4 tests it by changing the wrapper's style width and waiting with `waitFor`. The observer only schedules a frame and never writes size synchronously.                                                                                                                            |
| Simulated pointer events don't reach SVG elements inside shadow DOM                             | Med    | Marks get `pointerenter`/`pointerleave`/`click` listeners directly, and tests target the mark elements (`shadowRoot.querySelectorAll('rect')`). If `userEvent.hover` can't reach them, dispatch the same pointer events the browser would, as `web-components` does for `change`. |
| Peer-only D3 breaks Vite's dependency pre-bundling in Storybook                                 | Low    | The root dev install gives Vite a resolvable copy. Checked in T1 when Storybook first starts.                                                                                                                                                                                     |
| Time-scale tick text varies by locale or timezone, so tests flake                               | Low    | Line tests assert the tick count and that the first/last ticks fall inside the data range, not exact strings.                                                                                                                                                                     |

## Open Questions

None.

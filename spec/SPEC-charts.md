# Spec: charts — V1.1

Status: APPROVED (review answers incorporated)

> **V1.1 (2026-11-23):** Storybook and the story tests moved to `storybook-host` (port 4400, `npm run storybook`, `npx nx test storybook-host`). See spec/SPEC-storybook-host.md. This package keeps its stories and its node unit tests.
> Module: `charts` (see spec/capability-map.md). Depends on: `workspace` (done). It does **not** depend on `web-components`: the two are built and published separately.

## Objective

Basic, functional D3 charts shipped as framework-agnostic custom elements in `@design-system/charts`. Consumers pass data as a property and get an SVG chart that resizes with its container, shows values on hover, fires a click event, and is readable by screen readers. Success means each chart renders and updates correctly from its data, every story's tests pass in a real browser, and the package emits a Custom Elements Manifest that `react-charts` will generate its wrappers from.

**Charts (V1), 3 tags:**

| Tag             | Data                                  | Notes                                                                                          |
| --------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `ds-bar-chart`  | `data` rows, `x-key`, `y-keys`        | Vertical bars. Several `y-keys` give grouped bars.                                             |
| `ds-line-chart` | `data` rows, `x-key`, `y-keys`        | One line per y-key. The x-axis is time when x values are `Date`s, otherwise points/categories. |
| `ds-pie-chart`  | `data` rows, `label-key`, `value-key` | `inner-radius` (0–1) turns it into a donut.                                                    |

**Shared behavior (all three):**

- `data` is a **property** (an array of plain objects). Keys are **attributes** (`x-key`, `y-keys` comma-separated, `label-key`, `value-key`).
- `label` attribute: the chart's accessible name (`role="img"` + `aria-label` on the SVG).
- `height` attribute (px, default 300). Width follows the container through a `ResizeObserver`.
- A legend whenever there are 2 or more series, or for any pie chart.
- **Hover tooltip** shows the series name and value. Text only.
- **`ds-chart-click`** event (bubbles, composed) with `detail: { datum, index, key }`.
- A **visually hidden `<table>`** with the same data, so screen-reader users get the values. Charts have no keyboard navigation in V1.
- **Empty state:** with no data, the chart shows the text "No data" instead of an empty SVG.
- **Colors** come from `--ds-chart-color-1` … `--ds-chart-color-8` CSS custom properties, with a default 8-color palette that meets 3:1 contrast against white.

## Tech Stack

- Plain custom elements (`extends HTMLElement`), the same pattern as `web-components`. Each chart extends one shared `DsChart` base class.
- **D3 as individual modules, not the `d3` bundle:** `d3-selection` 3, `d3-scale` 4, `d3-shape` 3, `d3-axis` 3 and `d3-array` 3. They are **`peerDependencies`** (`^` the major versions above), so an app that already uses D3 keeps a single copy. The package has **no `dependencies`**. The workspace installs the five modules as root dev dependencies for building, testing and Storybook. Consumers install them alongside the package, and `react-charts` will pass the same peer requirement on.
- TypeScript, built with Nx `tsc`. Output is ESM only. Types come from `@types/d3-*`, which are dev dependencies.
- **Browser support:** the same as `web-components` (last 2 versions of Chrome, Edge, Firefox and Safari).
- `@custom-elements-manifest/analyzer` emits `custom-elements.json`.
- Storybook 10 (`@storybook/web-components-vite`), served by `storybook-host` on **port 4400**, with addon-docs, addon-a11y (`test: 'error'`) and addon-vitest (headless Chromium). These are the same versions already in the workspace, so no new tooling is needed.

New dependencies, which this spec's approval covers:

- **Peer (and root dev, for the workspace):** `d3-selection`, `d3-scale`, `d3-shape`, `d3-axis`, `d3-array`.
- **Dev:** `@types/d3-selection`, `@types/d3-scale`, `@types/d3-shape`, `@types/d3-axis`, `@types/d3-array`.

## Commands

```
Storybook (dev):  npm run storybook                        # storybook-host, http://localhost:4400
Storybook build:  npx nx build-storybook charts
Tests:            npx nx test storybook-host               # story play functions + a11y
                  npx nx test charts                       # node unit tests (deps, manifest)
Manifest:         npx nx cem charts                        # writes packages/charts/custom-elements.json
Build:            npx nx build charts                      # runs cem first; dist/ + custom-elements.json
Lint:             npx nx lint charts
```

## Project Structure

```
packages/charts/
  src/
    index.ts                      re-exports and registers all charts
    lib/
      shared/
        chart.ts                  DsChart base: data/label/height, resize, empty state,
                                  a11y table, tooltip, click event, colors, render scheduling
        define.ts  shadow.ts      small copies of the web-components helpers (see below)
      bar-chart/
        bar-chart.ts              class DsBarChart + define('ds-bar-chart', …)
        bar-chart.stories.ts
      line-chart/ …  pie-chart/ … same shape
  stories/helpers.ts              shared story helpers (not published)
  custom-elements-manifest.config.mjs
  vitest.config.mts               node unit tests
```

The `define()` and `attach()` helpers are copied (about 15 lines) rather than imported from `web-components`. That keeps the two packages independent, as the capability map requires.

Exports work like `web-components`: the root import registers all charts, and `@design-system/charts/bar-chart` registers one. package.json has a `customElements` field and `sideEffects: true`.

## Code Style

```ts
import { scaleBand, scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { DsChart, type ChartFrame } from '../shared/chart.js';
import { define } from '../shared/define.js';

/**
 * Vertical bar chart. Several `y-keys` render grouped bars.
 * @tag ds-bar-chart
 * @fires ds-chart-click - A bar was clicked. `detail: { datum, index, key }`.
 * @csspart svg - The chart SVG.
 */
export class DsBarChart extends DsChart {
  static observedAttributes = ['label', 'height', 'x-key', 'y-keys'];

  protected draw({ svg, width, height, data, color }: ChartFrame): void {
    const x = scaleBand<string>()
      .domain(data.map((d) => String(d[this.xKey])))
      .range([0, width])
      .padding(0.2);
    // …y scale, axes, one <rect> per datum per y-key, all via select(svg)
  }
}

define('ds-bar-chart', DsBarChart);
```

**Conventions:**

- The same conventions as `web-components`: the `ds-` prefix, `Ds<Name>` class names, kebab-case files, JSDoc on every public member, every attribute listed in `observedAttributes`, and properties that mirror attributes.
- The base class owns the lifecycle. A subclass only implements `draw()`, which receives a cleared SVG and the measured size.
- Renders are batched into one `requestAnimationFrame` per change. Setting `data` and three attributes in a row renders once.
- **Text always goes through D3's `.text()`, never `.html()`.** Data labels are untrusted.
- Rich data (`data`) is property-only. Properties set before the element is defined are re-applied on connect, like `ds-table`.

## Testing Strategy

- **Storybook interaction tests** (play functions) via addon-vitest in headless Chromium, with axe set to fail on violations, the same as `web-components`.
- **Required stories per chart:**
  - `Default`
  - `MultiSeries` (bar and line), or `Donut` (pie)
  - `UpdatesWithData`
  - `Empty`
  - `Tooltip`
  - `ClickEvent`
  - `Resize`
  - `TextIsSafe`
- **Unit tests (node, Vitest):**
  - `deps.spec.ts`: `peerDependencies` are exactly the five `d3-*` modules, there are no `dependencies`, and `dist/` imports nothing else.
  - `manifest.spec.ts`: all 3 tags, with their attributes and events.
- Tests check DOM structure: the number of `<rect>`/`<path>` elements, axis tick text, `aria-*` attributes and table cells. There are no pixel or screenshot assertions.

## Boundaries

- Always: test with or before each chart; run `nx test charts` and `nx test storybook-host` before each commit; keep JSDoc complete.
- Ask first: adding any `dependencies` entry, or a peer dependency beyond the five D3 modules; changing a tag, attribute, event or `detail` shape once it's committed (`react-charts` depends on them); adding chart types.
- Never: import from `@design-system/web-components` or any framework; use `.html()` or `innerHTML` with data; hand-edit `custom-elements.json`.

## Success Criteria

1. `ds-bar-chart`, `ds-line-chart` and `ds-pie-chart` register and render in Storybook at `http://localhost:4400` (storybook-host).
2. **Rendering from data:**
   - (a) A bar chart with N rows and K y-keys renders N×K bars.
   - (b) A line chart renders K line paths, with x-axis ticks for its x values.
   - (c) A pie chart renders one arc per row, and `inner-radius="0.5"` leaves a hole of half the radius.
3. **Updates:** setting a new `data` array or changing a key attribute re-renders. Several changes in one task render only once.
4. **Resize:** changing the container's width re-renders at the new width, and the SVG width matches the container.
5. **Empty state:** `data = []` (or unset) shows "No data" and no SVG.
6. **Tooltip:** hovering a bar, point or arc shows the series and value as text, and moving the pointer away hides it.
7. **Click:** clicking a bar, point or arc fires one `ds-chart-click` (bubbles, composed) with the right `{ datum, index, key }`.
8. **Accessibility:**
   - The SVG has `role="img"` and `aria-label` set from `label`.
   - The hidden table holds the same values as `data`.
   - axe reports zero violations on every story.
9. **Safe text:** a label like `<img src=x onerror=…>` renders as text in axes, legend, tooltip and table, and no element is created from it.
10. **Dependencies:** `peerDependencies` are exactly the five `d3-*` modules, `dependencies` is empty, and `dist/` imports nothing else (checked by `deps.spec.ts`).
11. `npx nx build charts` emits `dist/` and a `custom-elements.json` that lists the 3 tags with their attributes, properties and events. `nx build charts` builds nothing from `web-components`.
12. `npx nx run-many -t build test lint` stays green for the whole workspace, and `npm run storybook` starts on port 4400.

## Out of Scope (Deferred)

- More chart types (area, scatter, stacked bar, horizontal bar, histogram, heatmap): add them after V1 if needed.
- Keyboard navigation between data points. V1 covers screen readers with the hidden table.
- Animations and transitions.
- Zoom, pan, brushing and crosshair.
- Axis formatting options (custom tick formats, log scales, dual axes). V1 uses D3's defaults.
- Server-side rendering or static SVG export.
- Themes and dark mode, beyond overriding the `--ds-chart-color-*` properties.
- Publishing to npm: it waits for the real scope.

## Open Questions

None. Review answers:

1. Bar, line and pie/donut are enough for V1. Area and scatter stay deferred.
2. D3 is a `peerDependencies` entry.
3. A hover tooltip plus the hidden data table is enough accessibility for V1.

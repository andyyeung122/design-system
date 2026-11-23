# Todo: charts

Source: tasks/plan.md, spec/SPEC-charts.md. All commands run from the repo root.

## T1: Tooling, peer deps, `DsChart` core, `ds-bar-chart` single series + empty state

- Install the five `d3-*` modules plus their `@types/d3-*` as root dev deps.
- Add the five modules to charts' `peerDependencies`; remove `tslib`; set `importHelpers: false` and the DOM libs.
- Generate the Storybook config (`@nx/storybook`, web-components-vite, port 4402) and copy the a11y, vitest, cem and exports setup from `web-components`.
- Add `deps.spec.ts`.
- Write `DsChart` (data/label/height, batched render, empty state, `role="img"`, the set-before-define fix) and a single-series `ds-bar-chart`.
- Stories: `Default`, `Empty`.

- [x] `npx nx test charts` exits 0 with the bar stories plus `deps.spec.ts`
- [x] N rows render N bars, and the axes show the x categories
- [x] `data = []` shows "No data" and no SVG
- [x] `deps.spec.ts` fails if `dependencies` gets an entry, or if `dist/` imports a non-d3 module (each checked once, then reverted)
- [x] `npx nx storybook charts` serves on 4402
- Files: `packages/charts/{package.json,tsconfig.lib.json,.storybook/*,vitest.config.mts,custom-elements-manifest.config.mjs,src/deps.spec.ts,src/lib/shared/*,src/lib/bar-chart/*}`, root `package.json`
- Scope: L (mostly copied config; the new logic is the base and one chart)

## T2: Hidden table, legend, colors, grouped bars, safe text

- [x] SC2a: N rows × K `y-keys` render N×K bars, each series coloured with `--ds-chart-color-<k>`
- [x] The legend appears for 2+ series and lists the y-keys
- [x] The hidden table has a header row plus one row per datum, and its values match `data`
- [x] SC9: an HTML-looking label renders as text in the axis, legend and table, and no element is created from it
- [x] axe passes with the SVG and the table both present
- Stories: `MultiSeries`, `TextIsSafe`
- Files: `src/lib/shared/chart.ts`, `src/lib/bar-chart/*`
- Scope: M

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck -p charts` exits 0
- [x] Commit

## T3: Tooltip and `ds-chart-click`

- [x] SC6: hovering a bar shows "<series>: <value>" as text, and leaving hides it
- [x] SC7: clicking a bar fires one `ds-chart-click` (bubbles, composed) with `{ datum, index, key }`
- Stories: `Tooltip`, `ClickEvent`
- Files: `src/lib/shared/chart.ts`, `src/lib/bar-chart/bar-chart.stories.ts`
- Scope: S

## T4: Resize and render batching

- [x] SC4: changing the wrapper's width re-renders, and the SVG width matches it
- [x] SC3: new `data` or a changed `y-keys` re-renders; setting data and 3 attributes in one task renders once (a counted render hook in the test, through a subclass)
- Stories: `Resize`, `UpdatesWithData`
- Files: `src/lib/shared/chart.ts`, `src/lib/bar-chart/bar-chart.stories.ts`
- Scope: S

## Checkpoint B: bar chart complete

- [x] The bar chart covers every chart criterion (SC2a, SC3–SC9)
- [x] `npx nx run-many -t build test lint typecheck -p charts` exits 0
- [x] Commit

## T5: `ds-line-chart`

- [x] SC2b: K y-keys render K `<path>`s; `Date` x values use a time axis, and other values a point axis
- [x] Points are hover and click targets (SC6, SC7), and the table, empty state, resize and safe text all work (reusing the base)
- Stories: all the required ones from the spec (`Default`, `MultiSeries`, `UpdatesWithData`, `Empty`, `Tooltip`, `ClickEvent`, `Resize`, `TextIsSafe`)
- Files: `src/lib/line-chart/*`
- Scope: M

## T6: `ds-pie-chart` (+ donut)

- [x] SC2c: one arc per row; `elementFromPoint` at the centre hits an arc for a pie and misses for `inner-radius="0.5"`
- [x] The legend always shows labels, and tooltip, click, table, empty state, resize and safe text all work
- Stories: `Default`, `Donut`, `UpdatesWithData`, `Empty`, `Tooltip`, `ClickEvent`, `Resize`, `TextIsSafe`
- Files: `src/lib/pie-chart/*`
- Scope: M

## T7: Manifest test, root index, `storybook:charts` script, full criteria pass

- [x] `manifest.spec.ts`: exactly 3 tags, each with its attributes and the `ds-chart-click` event
- [x] `src/index.ts` registers all 3 charts; `@design-system/charts/bar-chart` resolves
- [x] The root script `storybook:charts` starts on 4402
- [x] SC11: `nx build charts` doesn't build `web-components`
- [x] SC12: `npx nx run-many -t build test lint typecheck` exits 0 for the workspace
- Files: `src/manifest.spec.ts`, `src/index.ts`, root `package.json`
- Scope: S

## Checkpoint C

- [x] Every SPEC-charts success criterion is ticked with the command that proves it
- [ ] Commit, then review with you before writing SPEC-react.md

### Evidence (2026-11-23)

| SC   | Proof                                                                                                                                                            |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `npm run storybook:charts` → 4402 `index.json`: 3 chart titles, 24 stories                                                                                       |
| 2a–c | `MultiSeries` (bar 8 rects), line `Default`/`MultiSeries` (paths, ticks, time spacing), pie `Default`/`Donut` (hit-test at 0, 0.4r, 0.6r; fails when set to 0.3) |
| 3    | bar `UpdatesWithData` (counted `draw()`: data + 3 attrs → 1 render); line/pie `UpdatesWithData`                                                                  |
| 4    | `Resize` × 3                                                                                                                                                     |
| 5    | `Empty` × 3                                                                                                                                                      |
| 6, 7 | `Tooltip`, `ClickEvent` × 3                                                                                                                                      |
| 8    | `Default` (role/aria-label), `MultiSeries`/pie `Default` (table), a11y `test: 'error'` on all 24 stories                                                         |
| 9    | `TextIsSafe` × 3                                                                                                                                                 |
| 10   | `deps.spec.ts`; both failure modes checked once and reverted (T1)                                                                                                |
| 11   | `nx build charts` runs only `charts:cem`, `charts:build`; `manifest.spec.ts` pins 3 tags                                                                         |
| 12   | `npx nx run-many -t build test lint typecheck`: 6 projects green (charts 31, web-components 64)                                                                  |

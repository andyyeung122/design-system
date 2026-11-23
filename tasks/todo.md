# Todo: react-charts

Source: tasks/plan.md, spec/SPEC-react-charts.md. All commands run from the repo root.

## T1: `@design-system/react/runtime` subpath

- Add `packages/react/src/runtime/index.ts`, which re-exports `createComponent`, `EventFor`, `Wrapper` and `WrapperProps`.
- Add a `./runtime` export to `packages/react/package.json`, with the source, types, import and default conditions.

- [x] SC8: `src/runtime/index.spec.tsx` imports only the runtime and finds no `ds-*` element defined
- [x] `npx nx run-many -t build test lint typecheck -p react` exits 0, and `dist/runtime/index.js` exists
- Files: `packages/react/src/runtime/index.ts`, `packages/react/src/runtime/index.spec.tsx`, `packages/react/package.json`
- Scope: XS

## T2: react-charts package and chart behaviour

- Replace the placeholder lib.
- Set up `package.json`:
  - peers: react plus the 5 D3 modules
  - deps: charts and react
  - targets: `generate`, `build`, `typecheck`, `lint`, `test`
- Copy the tsconfig, vitest and eslint configs and `test/render.tsx` from react.
- Write `src/index.ts` and `src/charts.spec.tsx`.

- [x] SC1: `nx run react-charts:generate` writes 3 wrappers plus `index.ts`, importing `@design-system/charts/<chart>` and `@design-system/react/runtime`
- [x] SC2: `nx build react-charts --skip-nx-cache` runs `charts:cem` → `react-charts:generate` → `react-charts:build`, with `react:build` before it
- [x] SC3: BarChart with 2 `yKeys` × 4 rows draws 8 bars; new `data` re-renders; `PieChart innerRadius={0.5}` leaves the centre empty
- [x] SC4: clicking a bar calls `onDsChartClick` once with `detail` equal to `{ datum, index, key }`
- [x] SC5: `ref` gives the element; `className` lands as `class`; `style={{ width: 300 }}` leads to an SVG width of 300
- Files: `packages/react-charts/**`
- Scope: M

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck -p react react-charts` exits 0
- [x] Commit

## T3: Types, dependencies, script, full criteria pass

- [x] SC6: `src/types.spec.tsx` has expected-error lines for an unknown prop, `data="x"` and a wrong `detail` handler; removing one fails `typecheck` (checked once, then reverted)
- [x] SC7: `src/deps.spec.ts` checks the peer and dependency sets, and the `dist` import allow-list
- [x] The root script `generate:react-charts` runs `nx run react-charts:generate`
- [x] SC9: a fresh clone runs `npm ci && npx nx test react-charts --skip-nx-cache`; `npx nx run-many -t build test lint typecheck` is green
- Files: `packages/react-charts/src/{types.spec.tsx,deps.spec.ts}`, root `package.json`
- Scope: S

## Checkpoint B

- [x] Every SPEC-react-charts criterion is ticked with its proof
- [x] Commit, then review with you before writing SPEC-storybook-react.md

### Evidence (2026-11-23)

| SC  | Proof                                                                                                                                                                         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `nx run react-charts:generate` → `bar-chart.ts`, `line-chart.ts`, `pie-chart.ts`, `index.ts`; each imports `@design-system/charts/<chart>` and `@design-system/react/runtime` |
| 2   | `nx build react-charts --skip-nx-cache`: `charts:cem` → `react-charts:generate`, `react:build` → `react-charts:build`                                                         |
| 3   | `charts.spec.tsx`: 8 bars from `yKeys` × rows, re-render on new `data` (4 bars), LineChart 2 paths, donut centre empty                                                        |
| 4   | `charts.spec.tsx`: one `onDsChartClick` with `{ datum: sales[2], index: 2, key: 'online' }`                                                                                   |
| 5   | `ref` is the `DsBarChart`; `class="chart"`; `style={{ width: 300 }}` → SVG width 300                                                                                          |
| 6   | `types.spec.tsx`: unknown prop, `data="x"`, wrong `detail` handler; removing a directive fails `typecheck`                                                                    |
| 7   | `deps.spec.ts`: peers react + 5 D3, deps charts + react, `dist` imports only the allow-list                                                                                   |
| 8   | `react/src/runtime/index.spec.tsx`: the runtime import defines no `ds-*` element                                                                                              |
| 9   | Fresh clone + `npm ci` → `nx run-many -t test typecheck -p react react-charts --skip-nx-cache` green; workspace `build test lint typecheck` green (6 projects)                |

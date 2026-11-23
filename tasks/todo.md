# Todo: react-charts

Source: tasks/plan.md, spec/SPEC-react-charts.md. All commands run from the repo root.

## T1: `@design-system/react/runtime` subpath

- Add `packages/react/src/runtime/index.ts`, which re-exports `createComponent`, `EventFor`, `Wrapper` and `WrapperProps`.
- Add a `./runtime` export to `packages/react/package.json`, with the source, types, import and default conditions.

- [ ] SC8: `src/runtime/index.spec.tsx` imports only the runtime and finds no `ds-*` element defined
- [ ] `npx nx run-many -t build test lint typecheck -p react` exits 0, and `dist/runtime/index.js` exists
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

- [ ] SC1: `nx run react-charts:generate` writes 3 wrappers plus `index.ts`, importing `@design-system/charts/<chart>` and `@design-system/react/runtime`
- [ ] SC2: `nx build react-charts --skip-nx-cache` runs `charts:cem` → `react-charts:generate` → `react-charts:build`, with `react:build` before it
- [ ] SC3: BarChart with 2 `yKeys` × 4 rows draws 8 bars; new `data` re-renders; `PieChart innerRadius={0.5}` leaves the centre empty
- [ ] SC4: clicking a bar calls `onDsChartClick` once with `detail` equal to `{ datum, index, key }`
- [ ] SC5: `ref` gives the element; `className` lands as `class`; `style={{ width: 300 }}` leads to an SVG width of 300
- Files: `packages/react-charts/**`
- Scope: M

## Checkpoint A

- [ ] `npx nx run-many -t build test lint typecheck -p react react-charts` exits 0
- [ ] Commit

## T3: Types, dependencies, script, full criteria pass

- [ ] SC6: `src/types.spec.tsx` has expected-error lines for an unknown prop, `data="x"` and a wrong `detail` handler; removing one fails `typecheck` (checked once, then reverted)
- [ ] SC7: `src/deps.spec.ts` checks the peer and dependency sets, and the `dist` import allow-list
- [ ] The root script `generate:react-charts` runs `nx run react-charts:generate`
- [ ] SC9: a fresh clone runs `npm ci && npx nx test react-charts --skip-nx-cache`; `npx nx run-many -t build test lint typecheck` is green
- Files: `packages/react-charts/src/{types.spec.tsx,deps.spec.ts}`, root `package.json`
- Scope: S

## Checkpoint B

- [ ] Every SPEC-react-charts criterion is ticked with its proof
- [ ] Commit, then review with you before writing SPEC-storybook-react.md

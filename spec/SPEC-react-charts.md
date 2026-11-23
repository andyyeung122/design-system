# Spec: react-charts — V1 (Status: IMPLEMENTED)

Module: `react-charts` (see spec/capability-map.md)

## Objective

React 18 components for the three charts (`BarChart`, `LineChart`, `PieChart`), generated from the `charts` manifest by the **same** generator and runtime as `@design-system/react`. There's no second generator.

```tsx
import { BarChart } from '@design-system/react-charts';

<BarChart
  label="Sales by channel"
  xKey="month"
  yKeys={['online', 'store']}
  data={sales}
  onDsChartClick={(e) => setPicked(e.detail.datum)}
/>;
```

React 18 is why this package exists: it would turn `data` and `yKeys` into strings and never listen to `ds-chart-click`. The wrappers set both as properties and attach the listener.

## Decisions

1. **Reuse, as already approved.** react-charts runs `packages/react/scripts/generate.ts` with charts arguments, and its wrappers import `createComponent` from `@design-system/react`. Run against today's charts manifest, the generator emits these props with no changes:
   - `BarChart` / `LineChart`: `xKey`, `yKeys`, `data`, `label`, `height`, `onDsChartClick`
   - `PieChart`: `labelKey`, `valueKey`, `innerRadius`, `data`, `label`, `height`, `onDsChartClick`

   The protected `margin` is excluded by the existing rule.

2. **A small change to `react`: a `./runtime` subpath export.** `@design-system/react` itself re-exports all 14 wrappers, and each one registers its web component. If react-charts imported `createComponent` from the package root, chart users would load and register every form component. `@design-system/react/runtime` exports only `createComponent` and its types. The generator's `--runtime` option already supports this.
3. **Dependencies:**
   - peers: `react >=18` plus the five `d3-*` modules. Charts has D3 as peers, so consumers of react-charts install them too, as the capability map notes.
   - dependencies: `@design-system/charts` and `@design-system/react`.
4. **The same target pattern as react:**
   - `generate` depends on `charts:cem`
   - `build`, `typecheck` and `lint` depend on `generate`; `test` depends on `build`
   - `src/generated/` is git-ignored but visible to Nx (the existing `.nxignore` rule already covers `packages/*/src/generated/`)

## Tech Stack

The same as `react`: TypeScript, React 18.3.1 for dev and test, and Vitest browser mode (Chromium) plus node mode. There are **no new dependencies**, because everything needed is already in the workspace.

## Commands

```
Generate: npm run generate:react-charts   # = nx run react-charts:generate (runs charts:cem first)
Build:    npx nx build react-charts
Test:     npx nx test react-charts
```

## Project Structure

```
packages/react-charts/
  package.json             peers, deps, nx targets (generate runs ../react/scripts/generate.ts)
  src/generated/           git-ignored: bar-chart.ts, line-chart.ts, pie-chart.ts, index.ts
  src/index.ts             export * from './generated/index.js'
  src/charts.spec.tsx      wrapper behaviour (browser)
  src/types.spec.tsx       @ts-expect-error fixture
  src/deps.spec.ts         dependency rules (node)
  test/render.tsx          the same render helper as react (copied; it's about 25 lines of test code)
  tsconfig*.json, vitest.config.mts, eslint.config.mjs
packages/react/
  package.json             + "./runtime" export
  src/runtime/index.ts     (new) re-exports createComponent + types only
```

## Testing Strategy

The generator is already unit-tested in `react`, so react-charts tests only what's specific to charts, in a real browser:

- **Rendering:** charts draw in `requestAnimationFrame`, so tests wait with `vi.waitFor`.
- **Types:** a type fixture checks the chart props and the typed `ds-chart-click` detail.
- **Dependencies:** a node test checks the package's dependency rules.

## Boundaries

- Always: generate rather than hand-write; import the runtime only from `@design-system/react/runtime`.
- Ask first: chart-specific code in the generator or runtime; new dependencies.
- Never: commit `src/generated/`; copy the generator.

## Success Criteria

1. `npm run generate:react-charts` writes `bar-chart.ts`, `line-chart.ts`, `pie-chart.ts` and `index.ts`. Each wrapper imports `@design-system/charts/<chart>` and `createComponent` from `@design-system/react/runtime`.
2. `npx nx build react-charts --skip-nx-cache` runs `charts:cem` → `react-charts:generate` → `react-charts:build`, plus `react:build`, which builds the runtime it imports.
3. **`data` and `yKeys` arrive as properties:**
   - `<BarChart xKey="month" yKeys={['online','store']} data={4 rows}>` renders 8 bars.
   - New `data` re-renders.
   - `<PieChart innerRadius={0.5}>` draws a donut.
4. **Click events:** `onDsChartClick` fires once per bar click with `e.detail` equal to `{ datum, index, key }`, and it's typed as `CustomEvent<ChartClickDetail>`.
5. **Pass-through:** `ref` gives the chart element, `className` lands as `class`, and `style={{ width: 300 }}` sizes the chart, with the SVG width following.
6. **Types:** an unknown prop, `data="x"`, and a handler expecting the wrong `detail` are all TypeScript errors (`@ts-expect-error` fixture).
7. **Dependencies:**
   - `peerDependencies` = `react >=18` plus the five `d3-*` modules.
   - `dependencies` = `@design-system/charts` and `@design-system/react`.
   - `dist/` imports only `react`, `react/jsx-runtime`, `@design-system/charts/*` and `@design-system/react/runtime`.
8. **The runtime subpath:** importing `@design-system/react/runtime` registers no custom elements. A test imports it in the browser and checks that `customElements.get('ds-input')` is undefined.
9. A fresh clone runs `npm ci && npx nx test react-charts` successfully, and `npx nx run-many -t build test lint typecheck` stays green for the workspace.

## Out of Scope (Deferred)

- **React stories for the charts:** they belong to `storybook-react`, the next module.
- **Chart-specific React APIs (hooks, a declarative series API):** not requested. The wrappers mirror the element.
- **SSR:** charts need a DOM, as in charts V1.

## Open Questions

None. The one change outside this package, the `./runtime` export on `react`, follows from decision 2 and changes nothing for existing `react` users.

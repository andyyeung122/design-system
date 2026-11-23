# Todo: react

Source: tasks/plan.md, spec/SPEC-react.md. All commands run from the repo root.

## T1: Package setup and `createComponent` runtime

- Install `react@18.3.1`, `react-dom@18.3.1`, `@types/react@^18` and `@types/react-dom@^18` as root dev dependencies.
- Replace the placeholder lib.
- Set up `package.json`:
  - peer `react >=18`
  - dependency `@design-system/web-components`
  - drop `tslib`
- Configure TypeScript (`jsx: react-jsx`, DOM libs) and Vitest (projects `unit` for node and `browser` for Chromium).
- Write `src/runtime/create-component.ts` and `src/runtime/create-component.spec.tsx`, using hand-written calls for `ds-input` and `ds-dialog`.

- [x] Properties are written only when they change. A controlled `value` keeps up with typing and with outside state, and an unchanged re-render keeps the cursor where it was (SC6)
- [x] Events: one call per native event, the handler receives the native event, swapping the handler doesn't fire twice, and unmounting removes the listener (SC5, for `input`, `change`, `ds-open`, `ds-close`)
- [x] `ref` gives the element, and `id`, `className`, `aria-*` and `data-*` pass through to it (SC7, SC8 part)
- [x] `npx nx test react` passes
- Files: `packages/react/{package.json,tsconfig*.json,vitest.config.mts,src/runtime/*}`, root `package.json`
- Scope: M

## T2: Generator, `generate` target, build wiring

- Write `scripts/generate.ts` with a pure `render()`, a CLI `main()` and Prettier formatting.
- Add a fixture manifest to `scripts/generate.spec.ts`.
- Add the Nx target `generate` (depends on `web-components:cem`; cached; outputs `src/generated`), and make `build`, `typecheck`, `lint` and `test` depend on it.
- Git-ignore `packages/*/src/generated/`.

- [x] Fixture: only public, writable, non-static fields become props (including inherited ones, excluding read-only, static and `#private`), and `ds-tab-change` → `onDsTabChange`
- [x] SC1: 14 files plus `index.ts`; a second run gives identical bytes; a tag removed from the fixture has its stale file deleted
- [x] SC2: a missing manifest, or one with no custom elements, exits non-zero with a clear message
- [x] SC3: `npx nx build react --skip-nx-cache` shows `web-components:cem` → `react:generate` → `react:build`, and `dist/` has `.js` and `.d.ts` files
- Files: `packages/react/scripts/*`, `packages/react/package.json`, `packages/react/src/index.ts`, `.gitignore`
- Scope: M

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck -p react` exits 0
- [x] Commit

## T3: Behaviour across the generated components

- [x] SC4: `Table` columns and rows render cells; `Checkbox` `checked` toggles both ways; `<Select value="b">` selects b on first render (see the plan's risk if it doesn't)
- [x] SC5: `onDsTabChange` on `Tabs` receives `detail.index`
- [x] SC7: `<Button>Save</Button>` renders its text; `Select` with `Option` children works; React `onClick` fires
- [x] SC8: `<Input name="email">` inside a `<form>` appears in `FormData`, and `form.reset()` restores it
- Files: `packages/react/src/wrappers.spec.tsx`
- Scope: S

## T4: Types, dependencies, npm script, full criteria pass

- [x] SC9: `src/types.spec.tsx` has `@ts-expect-error` for an unknown prop, a wrong prop type and a wrong handler type; removing one makes `typecheck` fail (checked once, then reverted)
- [x] SC10: `src/deps.spec.ts` checks the peer and dependency sets, and that `dist/` imports only `react`, `react/jsx-runtime` and `@design-system/web-components/*`
- [x] The root script `generate:react` runs `nx run react:generate`
- [x] SC11: a fresh clone runs `npm ci && npx nx test react` with no manual step
- [x] SC12: `npx nx run-many -t build test lint typecheck` is green for the workspace
- Files: `src/types.spec.tsx`, `src/deps.spec.ts`, root `package.json`
- Scope: S

## Checkpoint B

- [x] Every SPEC-react criterion is ticked with its proof
- [ ] Commit, then review with you before writing SPEC-react-charts.md

### Evidence (2026-11-23)

| SC  | Proof                                                                                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `nx run react:generate` → 14 wrappers + `index.ts`; `generate.spec.ts`: byte-identical second run, LF only, stale file deleted                            |
| 2   | `generate.spec.ts`: missing manifest / no custom elements → clear error; CLI exits 1                                                                      |
| 3   | `nx build react --skip-nx-cache`: `web-components:cem` → `web-components:build` → `react:generate` → `react:build`; `dist/generated` has `.js` + `.d.ts`  |
| 4   | `wrappers.spec.tsx`: Table cells, Checkbox both ways, `<Select value="b">` on first render (needed the ds-select fix; fails on the old code)              |
| 5   | `create-component.spec.tsx`: one call per native event, latest handler, removed on unmount, ds-open/ds-close; `wrappers.spec.tsx`: `onDsTabChange` detail |
| 6   | Controlled input: typing → state, outside state → element, same-value re-render writes 0 times (fails without the guard)                                  |
| 7   | id / className→class / aria / data pass through; Button children; Select+Option; React `onClick`                                                          |
| 8   | `ref` is the `DsInput`; `FormData` and `form.reset()` inside `<form>`                                                                                     |
| 9   | `types.spec.tsx`: unknown prop, wrong prop type, wrong handler type; removing a directive fails `typecheck`                                               |
| 10  | `deps.spec.ts`: peer `{ react: '>=18' }`, one dependency, `dist` imports only react + web components                                                      |
| 11  | Fresh clone + `npm ci` + `nx test react --skip-nx-cache`: 22/22 (first attempt caught `test` not depending on `build`)                                    |
| 12  | `npx nx run-many -t build test lint typecheck`: 6 projects green                                                                                          |

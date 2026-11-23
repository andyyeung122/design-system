# Todo: storybook-host

Source: tasks/plan.md, spec/SPEC-storybook-host.md. All commands run from the repo root.

## T1: Host Storybook serving and testing all stories from both packages

- Replace the generated host lib: delete `src/`, `tsconfig.lib.json`, `tsconfig.spec.json` and `tslib`, then add `.storybook/{main,preview,vitest.setup}.ts`, `vitest.config.mts` and `tsconfig.storybook.json`.
- In `package.json`: set `implicitDependencies` and `dependsOn` both packages' `cem`, with port 4400.
- Move each package's `.storybook/helpers.ts` to `stories/helpers.ts` and update the 9 story imports.

- [x] `npx nx storybook storybook-host` serves on 4400; `index.json` has 84 entries; the sidebar groups are `Components` (11) and `Charts` (3)
- [x] The `ds-input` and `ds-bar-chart` docs pages both show attribute tables (merged manifest)
- [x] `npx nx test storybook-host` passes with exactly 70 story tests, including on a cold Vite cache
- [x] A broken assertion in a charts story fails `nx test storybook-host` (checked once, then reverted)
- [x] 4401 and 4402 still work (removed in T2)
- Files: `packages/storybook-host/**`, `packages/{web-components,charts}/stories/helpers.ts`, 9 `*.stories.ts` (import line only), both packages' `tsconfig.storybook.json`
- Scope: M

## T2: Remove the package Storybooks and their scripts

- Delete `packages/{web-components,charts}/.storybook/`, and remove the `storybook` Vitest project from their `vitest.config.mts` (keeping `unit`).
- Remove their `storybook` / `build-storybook` / `test-storybook` target overrides.
- In the root `package.json`: remove `storybook:wc` and `storybook:charts`, and add `"storybook": "nx storybook storybook-host"`.

- [x] SC5: `nx show project web-components` and `nx show project charts` list no Storybook targets, and their `test` targets pass (unit only)
- [x] A type error in a story still fails `nx typecheck charts` (checked once, then reverted)
- [x] `npm run storybook` serves on 4400
- Files: both packages' `.storybook/` (deleted), `vitest.config.mts`, `package.json`, `tsconfig.storybook.json`; root `package.json`
- Scope: S

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck` exits 0
- [x] Commit

## T3: Update the shipped specs and README; full criteria pass

- [ ] SPEC-web-components and SPEC-charts: replace the port 4401/4402 and story-test references with a pointer to the host
- [ ] README: the Storybook section now says `npm run storybook` → 4400
- [ ] SC6: a clean clone runs `npx nx build-storybook storybook-host` successfully
- [ ] SC7: `implicitDependencies` are listed; touching a charts story makes `storybook-host` affected; `nx release --dry-run` is skipped at your request, and the host is already excluded in `nx.json`
- Files: `spec/SPEC-web-components.md`, `spec/SPEC-charts.md`, `README.md`
- Scope: S

## Checkpoint B

- [ ] Every SPEC-storybook-host criterion is ticked with its proof
- [ ] Commit, then review with you before writing SPEC-react.md

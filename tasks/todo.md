# Todo: storybook-react

Source: tasks/plan.md, spec/SPEC-storybook-react.md. All commands run from the repo root.

## T1: Scaffold storybook-react with the Input stories

- Install `@storybook/react-vite@10.6.8` as a root dev dependency.
- Scaffold with `nx g @nx/js:library packages/storybook-react`, then `nx g @nx/storybook:configuration storybook-react --uiFramework=@storybook/react-vite`.
- Make the package private; dependencies `@design-system/react` and `@design-system/react-charts`; port 4403; Storybook and test targets depend on `^build`.
- Set up `.storybook/{main,preview,vitest.setup}.ts`, `vitest.config.mts` (project `storybook`, D3 pre-bundled) and `src/components/input.stories.tsx` (`Default`, `Controlled`).

- [x] `npx nx storybook storybook-react` serves on 4403, and `index.json` lists `Components/Input`
- [x] `npx nx test storybook-react` passes `Default` and `Controlled` (typing updates `<output>`), with zero axe violations
- [x] A broken assertion fails it (checked once, then reverted)
- Files: `packages/storybook-react/**`, root `package.json`
- Scope: M

## T2: All wrapper stories and the React-specific stories

- [x] SC2: one `Default` for each of the 17 wrappers (14 `Components/*`, 3 `Charts/*`), plus `Select/Controlled`, `Dialog/OpenWithState`, `Tabs/WithState`, `Table/FromState`, `BarChart/UpdatesWithState` and `BarChart/ClickToSelect`. That's 24 stories.
- [x] SC5: each React-specific story's `play` proves the state round-trip
- [x] SC6: the `Input` docs props table lists `value`, `label`, `name`, `onInput` and `onChange`, and none of React's inherited HTML attributes
- [x] `npx nx test storybook-react` passes all 24
- Files: `packages/storybook-react/src/{components,charts}/*.stories.tsx`, `.storybook/main.ts`
- Scope: M

## Checkpoint A

- [x] `npx nx run-many -t build test lint typecheck -p storybook-react` exits 0
- [x] Commit

## T3: Host composition and root scripts

- Give the host `main.ts` its `refs` function (DEVELOPMENT only).
- Root scripts: `storybook` runs both; `storybook:react` and `storybook:host` run one each.

- [x] SC1: each script serves its port(s)
- [x] SC3, your order: `storybook:react` starts first, then `storybook:host` separately. Playwright finds the host sidebar's React section with storybook-react's entries, and an opened React story renders
- [x] SC3, also: the same with `npm run storybook`. Host-first was tried: the React section stays empty until the host restarts (a reload is not enough)
- [x] SC3: the static host build (`nx build-storybook storybook-host`) contains no `localhost:4403`
- Files: `packages/storybook-host/.storybook/main.ts`, root `package.json`
- Scope: S

## T4: Fresh clone, workspace, criteria pass

- [x] SC7: a fresh clone runs `npm ci`, `npx nx build-storybook storybook-react` and `npx nx test storybook-react --skip-nx-cache`
- [x] `npx nx run-many -t build test lint typecheck` is green
- [x] README: the Storybook section lists the three scripts
- Files: `README.md`, `tasks/todo.md`
- Scope: S

## Checkpoint B

- [x] Every SPEC-storybook-react criterion is ticked with its proof
- [x] Commit, then review with you before the ngx spec

### Evidence (2026-11-23)

| SC            | Proof                                                                                                                                                                                                                                                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1             | `npm run storybook` → 4400 + 4403; `npm run storybook:react` → 4403 only (4400 refused); `npm run storybook:host` → 4400 only (4403 refused)                                                                                                                                                                            |
| 2             | 4403 `index.json`: 24 stories + 17 docs; 14 `Components/*`, 3 `Charts/*`; React-specific: Input/Select Controlled, Dialog OpenWithState, Tabs WithState, Table FromState, Bar Chart UpdatesWithState + ClickToSelect                                                                                                    |
| 3             | Playwright (`check-composition.mjs`, scratchpad): your order (`storybook:react`, then `storybook:host`) → React section with 19 entries, `react_components-input--controlled` renders from 4403; same with `npm run storybook` (ref `server-checked`). Static host build: `REFS = {}`, 0 files mention `localhost:4403` |
| 3, host first | React section stays empty, also after a reload: the startup ref check is `unknown`, and the credentialed fetch is refused by the `*` CORS header. Restarting the host fixes it. Spec decision 9                                                                                                                         |
| 4             | `nx test storybook-react`: 24 passed, axe `test: 'error'`; probes: `toBe('Wrong')` → 1 failed; Dialog without `onDsClose` + Tabs without `onDsTabChange` → 2 failed; all reverted (`cmp`)                                                                                                                               |
| 5             | The 7 stories' `play` functions assert each round-trip (`<output>` text, bar counts, table rows, `dialog.open`)                                                                                                                                                                                                         |
| 6             | Input docs table: props `label name placeholder type value disabled required`, events `onInput onChange`; no React HTML attributes (manifest enhancer, spec decision 8)                                                                                                                                                 |
| 7             | Fresh clone + `npm ci` → `nx run-many -t build-storybook test typecheck -p storybook-react --skip-nx-cache` green; workspace `build test lint typecheck` green (7 projects)                                                                                                                                             |

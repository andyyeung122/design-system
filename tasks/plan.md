# Implementation Plan: storybook-host

Source spec: spec/SPEC-storybook-host.md (approved)
Previous plan (charts, complete): see git history, commit 758d29f.

## Overview

Turn the placeholder `packages/storybook-host` into the only Storybook for `web-components` and `charts`: one sidebar with **Components** and **Charts** groups on port 4400, running all 70 story tests. Then remove the two package Storybooks. The host comes up first, alongside the existing ones, so story testing never breaks between the two steps.

## Architecture Decisions

- **Add the host first, then remove the package Storybooks.** T1 makes the host run all 70 stories while 4401 and 4402 still work. T2 deletes the package configs only after the host has proven it covers them. If T1 hits a blocker, nothing that already works is broken.
- **The host config is the union of the two package configs, which are nearly identical already:**
  - `main.ts`: two story globs and the same addons
  - `preview.ts`: the merged manifest and `a11y: { test: 'error' }`
  - `vitest.config.mts`: one browser project named `storybook`, with D3 pre-bundled
- **Shared story helpers move to `packages/<pkg>/stories/helpers.ts`.** That's outside `src/`, so `tsconfig.lib.json` never builds or publishes them. The package's `tsconfig.storybook.json` adds `stories/*.ts`, so the stories and helpers are still typechecked where they live. Nine story files change one import line each.
- **The host depends on the packages through `implicitDependencies`**, plus `dependsOn` for both packages' `cem` targets on `storybook`, `build-storybook` and `test`. There's no `package.json` dependency, because the host reads source and manifests by path, not `dist`.
- **Vite file access:** the stories sit outside the host's root. Vite allows files anywhere in the workspace (npm workspaces root) by default, so no `server.fs.allow` is needed. T1 confirms this the first time Storybook serves.

## Dependency Graph

```
T1 host Storybook + tests (runs beside 4401/4402)
 └─ T2 remove package Storybooks, scripts → host only
     └─ T3 fold changes into shipped specs/README, full criteria pass
```

The order is strictly sequential, because each task depends on the previous one being green.

## Task List (details in tasks/todo.md)

- [x] T1: Host Storybook serving and testing all stories from both packages
- [ ] T2: Remove the package Storybooks and their scripts

### Checkpoint A

- [ ] T3: Update the shipped specs and README; full criteria pass

### Checkpoint B: SPEC-storybook-host SC1–SC8, then review with you

## Risks and Mitigations

| Risk                                                                  | Impact | Mitigation                                                                                                                                                                                 |
| --------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `addon-vitest` doesn't pick up story files outside the host directory | High   | T1 checks that the test count is exactly 70 before anything is deleted. Fallback: list explicit `include` globs in the Vitest project.                                                     |
| Charts stories reload Vite on a cold cache (seen in charts T5)        | Med    | Copy `optimizeDeps.include` for D3 into the host config. T1 checks a run with an empty cache.                                                                                              |
| Duplicate story ids (`components-…` vs `charts-…`)                    | Low    | The titles already differ by group, so there are no collisions. Storybook fails at startup if there are any, so it can't go unnoticed.                                                     |
| Nx stops typechecking stories after `.storybook/` is removed          | Med    | The package `typecheck` target follows `tsconfig.json` references, which still include `tsconfig.storybook.json`. T2 introduces a type error once to confirm it's caught, then reverts it. |
| A typo in `implicitDependencies` leaves `nx affected` silently blind  | Low    | T3 runs `nx show projects --affected` after touching a charts story and expects `storybook-host`.                                                                                          |

## Open Questions

None.

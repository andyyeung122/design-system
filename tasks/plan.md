# Implementation Plan: storybook-react

Source spec: spec/SPEC-storybook-react.md (approved)
Previous plan (react-charts, complete): see git history, commit 8b9ff0f.

## Overview

Scaffold `packages/storybook-react` as a private React Storybook on 4403 that imports the wrappers by package name, then write its 24 stories. After that, point the host's dev-only `refs` at 4403 and add the three root scripts. The last step is to check the composition in a real browser, in your order: React first, then the host.

## Architecture Decisions

- **Scaffold with Nx, then align with the host.** `@nx/js:library` (no bundler) creates the project and wires it into the TS references and the graph. `@nx/storybook:configuration` with `--uiFramework=@storybook/react-vite` adds `.storybook/`. I then replace the generated lib files and align the config with the host's: addons, a11y `test: 'error'`, and Vitest project `storybook`. `@nx/react` isn't installed and isn't needed, because react-vite brings the React plugin.
- **Wrappers resolve to `dist`, exactly as for a consumer.** `storybook`, `build-storybook` and `test` depend on `^build`. Through the package dependencies, that builds `react` and `react-charts`, and their `generate` and the elements before them.
- **The props table uses `react-docgen-typescript`,** with a `propFilter` that drops props declared under `node_modules/@types/react`. The wrappers' own props come from the element classes in the workspace, so they stay. The 250 inherited HTML attributes go.
- **Host refs use a function:** `refs: (_, { configType }) => configType === 'DEVELOPMENT' ? { react: { title: 'React', url: 'http://localhost:4403' } } : {}`. This is the documented Storybook 10 pattern, and it keeps the static host build free of any localhost link.
- **Composition is checked in the browser.** A Playwright script, kept in the scratchpad and not committed, opens `http://localhost:4400`. It expects a sidebar section titled "React" with storybook-react's entries, then opens one React story and checks that its iframe rendered the element. It runs for both start orders, with the result reported, and for `npm run storybook`.

## Dependency Graph

```
T1 scaffold + config + Input stories (test, 4403)
 └─ T2 remaining Default stories + React-specific stories + props table
     └─ T3 host refs (dev only) + root scripts + composition check
         └─ T4 fresh clone, workspace, evidence
```

## Task List (details in tasks/todo.md)

- [x] T1: Scaffold storybook-react with the Input stories
- [ ] T2: All wrapper stories and the React-specific stories

### Checkpoint A

- [ ] T3: Host composition and root scripts
- [ ] T4: Fresh clone, workspace, criteria pass

### Checkpoint B: SPEC-storybook-react SC1–SC7, then review with you

## Risks and Mitigations

| Risk                                                                                                                                                                  | Impact | Mitigation                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `react-docgen-typescript` can't read props through the generic `createComponent` / `forwardRef` types, so the table is empty                                          | Med    | T2 checks the `Input` docs page right away. The fallback is explicit `argTypes` generated from the custom-elements manifest in `preview.ts`: a small loop, the same data the wrappers come from. If that's needed, I'll tell you before adding it. |
| Starting the host **before** the React Storybook: Storybook checks refs when the host starts, so the React section may show as unavailable until the page is reloaded | Low    | Your order (React first) is the success criterion. T3 also tests host-first and reports exactly what happens, whether it works directly or needs a reload.                                                                                         |
| Two Storybooks in one `run-many` compete for Vite's dependency pre-bundling on first start                                                                            | Low    | Each project has its own `cacheDir`. T3 checks a cold `npm run storybook`.                                                                                                                                                                         |
| Charts stories reload Vite mid-test on a cold cache, as seen before                                                                                                   | Med    | Copy `optimizeDeps.include` for D3 into this Vitest config, the same as the host.                                                                                                                                                                  |
| Hooks inside story `render` functions trip `react-hooks` lint rules                                                                                                   | Low    | Each story's stateful demo is a small named component (`function ControlledInput()`), which is valid hooks usage.                                                                                                                                  |

## Open Questions

None.

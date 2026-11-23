# Implementation Plan: react-charts

Source spec: spec/SPEC-react-charts.md (approved)
Previous plan (react, complete): see git history, commit 9a9ac7f.

## Overview

The generator and runtime already exist and already emit the right chart props, so this module is mostly wiring. There are three parts:

- a `./runtime` subpath on `@design-system/react`
- the `react-charts` package, with its `generate` target pointed at the charts manifest
- browser tests for what's specific to charts: array props, `requestAnimationFrame` rendering and the typed click detail

## Architecture Decisions

- **The runtime subpath comes first, in `react`.** `src/runtime/index.ts` re-exports `createComponent` and its types, and `package.json` gets a `./runtime` export with the same conditions as `.`. The react generated files keep importing `../runtime/create-component.js` directly, so nothing changes for react.
- **react-charts calls the generator by path:** `node ../react/scripts/generate.ts --manifest ../charts/custom-elements.json --package @design-system/charts --out src/generated --runtime @design-system/react/runtime`. The `generate` target's inputs include `{workspaceRoot}/packages/react/scripts/generate.ts`, so a generator change regenerates the chart wrappers too.
- **Configs are copied from `react`** (tsconfigs, vitest config, eslint config, `test/render.tsx`). They're small, and the copies keep each package self-contained, the same choice made for charts vs web-components.
- **The "registers nothing" check** lives in `react`. A browser spec file imports only `./runtime/index.js` and checks `customElements.get('ds-input')` is undefined. Vitest browser mode runs each test file in its own iframe, so other spec files' imports don't leak into it.

## Dependency Graph

```
T1 react ./runtime subpath (+ registers-nothing test)
 └─ T2 react-charts package, generate target, behaviour tests
     └─ T3 types, deps, npm script, fresh clone, workspace
```

## Task List (details in tasks/todo.md)

- [x] T1: `@design-system/react/runtime` subpath
- [x] T2: react-charts package and chart behaviour

### Checkpoint A

- [x] T3: Types, dependencies, script, full criteria pass

### Checkpoint B: SPEC-react-charts SC1–SC9, then review with you

## Risks and Mitigations

| Risk                                                                                                                                              | Impact | Mitigation                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| The `@design-system/react/runtime` import resolves to `src` in tests but `dist` in builds, and one of them breaks                                 | Med    | T1 adds the export with both the `@design-system/source` condition and `dist`. T2's build plus T3's fresh clone exercise both paths. |
| Charts render in `requestAnimationFrame` and size from `ResizeObserver`, so assertions right after `render()` see nothing                         | Med    | Every chart assertion uses `vi.waitFor`, the same as the chart stories.                                                              |
| `style={{ width: 300 }}` on a custom element: React 18 sets inline styles on custom elements normally, but the chart may read width before layout | Low    | SC5 waits for the SVG width to equal 300, the same pattern as the `Resize` story.                                                    |
| An Nx dependency check flags `@design-system/react` (imported only by generated files)                                                            | Low    | `.nxignore` already makes Nx see `src/generated/`, which fixed the same issue in react.                                              |

## Open Questions

None.

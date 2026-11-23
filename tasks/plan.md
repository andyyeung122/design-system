# Implementation Plan: react

Source spec: spec/SPEC-react.md (approved)
Previous plan (storybook-host, complete): see git history, commit 6dfe626.

## Overview

Build `@design-system/react`: a hand-written runtime helper, `createComponent`, plus a TypeScript generator that reads `web-components/custom-elements.json` and writes one wrapper per tag into a git-ignored `src/generated/`. An Nx `generate` target sits between `web-components:cem` and `react:build`, `test`, `typecheck` and `lint`.

The riskiest part comes first: the React 18 ↔ custom element runtime behaviour (properties, events, controlled value). It's proven against a hand-written `createComponent` call before any generator exists. The generator then only has to emit data the runtime already handles.

## Architecture Decisions

- **The runtime is tested first, through `createComponent` directly.** Once T1 proves the runtime against hand-written calls, a generator bug can only mean "wrong data emitted", which the node tests catch cheaply.
- **The generator is a pure function plus a thin CLI.** `render(manifest, { packageName }) → Map<filename, source>` is unit-tested with a fixture manifest. `main()` adds the file I/O on top: it parses `--manifest`, `--package` and `--out`, writes the files, deletes stale ones, and runs Prettier. `react-charts` will call the same CLI with its own arguments.
- **Prop selection rule, applied straight from the manifest:** fields with `kind: 'field'` that are not `static`, not `readonly`, have no `privacy` of `private` or `protected`, and whose names don't start with `#`. Inherited members are already flattened into each declaration by the analyzer. Events come from `declaration.events`.
- **Subpath import:** each wrapper registers its element with `@design-system/<pkg>/<dir>`, where `<dir>` is the folder in the declaration's `path` (`src/lib/input/input.ts` → `input`). This matches the existing `./*` export map.
- **Controlled-value rule:** a property is written only when `element[prop] !== value`, so re-renders never re-run setters (validation, rendering) for values the element already has. The cursor stays put either way, because browsers keep it when a native input gets its own value again. The T1 test counts writes so the rule is checked directly.
- **Event listeners use the "latest handler" pattern.** One listener per event is attached on mount and calls whatever handler is current, through a ref. Swapping handlers then never adds or removes listeners, so nothing can fire twice.
- **Tests run in Vitest browser mode with `react-dom/client` `createRoot`.** No Testing Library is added: `act()` plus direct DOM queries are enough, and they keep the dev dependencies to the four the spec approved.

## Dependency Graph

```
T1 package setup + createComponent runtime (tested via hand-written calls)
 └─ T2 generator (node tests) + generate target + build wiring
     └─ T3 generated wrappers across components (props, events, children, forms)
         └─ T4 types fixture, deps check, npm script, criteria pass
```

## Task List (details in tasks/todo.md)

### Phase 1: Runtime + generator

- [x] T1: Package setup and `createComponent` runtime
- [x] T2: Generator, `generate` target, build wiring

### Checkpoint A

### Phase 2: Generated wrappers end to end

- [ ] T3: Behaviour across the generated components
- [ ] T4: Types, dependencies, npm script, full criteria pass

### Checkpoint B: SPEC-react SC1–SC12, then review with you

## Risks and Mitigations

| Risk                                                                                                                                                     | Impact | Mitigation                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ds-select` rebuilds its options in a MutationObserver (a microtask), so a `value` set by the parent's layout effect may arrive before the options exist | Med    | T3 tests `<Select value="b">` on first render. If it fails, the fix belongs in `ds-select` (keep a pending value until the options exist), because plain HTML has the same race. It's a web-components fix plus a story, and I'll flag it to you before making it. |
| React 18 handling of `className` and boolean pass-through attributes on custom elements                                                                  | Low    | SC7 tests check `className` → `class` on the element. Booleans the manifest knows about are properties, so they never pass through.                                                                                                                                |
| Type-heavy generic `createComponent` signatures slow down or confuse `tsc`                                                                               | Low    | Props are `Partial<Pick<El, K>>` plus the event handlers plus `HTMLAttributes<HTMLElement>`. These are simple mapped types, and T4's `@ts-expect-error` fixture checks they're tight.                                                                              |
| The generator's output differs by OS (CRLF, path separators)                                                                                             | Low    | Prettier with `endOfLine: 'lf'` and POSIX path joins in emitted imports. The node test compares the bytes of two runs.                                                                                                                                             |
| `nx sync` adds a TS reference from react to web-components                                                                                               | Low    | Run `nx sync` in T1 and commit it, the same as for the host.                                                                                                                                                                                                       |

## Open Questions

None.

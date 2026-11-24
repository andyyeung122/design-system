# Implementation Plan: design tokens and the Index & Binder look

Source spec: spec/SPEC-design-tokens.md (approved 2026-11-24)
Direction contract: packages/web-components/.impeccable/surfaces/src-lib-shared-shadow-ts.md
Previous plan (ngx, complete): see git history, commit 3d3cf9b.

## Overview

Build the token source and its generated outputs first, then prove the whole pipeline end to end on one component: tokens → Tailwind → shadow stylesheet → `ds-button` → Storybook in both themes, with the theme tests and axe in light and dark. Once that slice is green, restyle the remaining components in two groups, then charts, then the React side, the example screen and the design finish.

## Architecture Decisions

- **`packages/tokens` is a plain Node package** with a TS build script run by Node 26, like the React generator. `nx build tokens` writes `dist/tokens.css`, `dist/preset.cjs` and `dist/host.css`. Exports: `./tokens.css`, `./preset` (CJS, because Tailwind v3 configs `require` presets) and `./host.css`.
- **The contrast check lives in the build script**, so a bad token fails `nx build tokens` (SC6). The same function is unit-tested with a known-bad pair.
- **One shared stylesheet per package.** The `styles` target runs `tailwindcss -c tailwind.config.cjs -i src/styles.css --minify`, prepends `host.css`, and writes `src/generated/styles.ts`. `src/generated/` is already gitignored, and `.nxignore` already un-ignores it.
- **`styles` becomes a dependency** of `build`, `test`, `typecheck`, `lint` and `cem`, and of the Storybook targets that read source (the host's `storybook`, `build-storybook`, `test-storybook`). It is cached with inputs `src/lib/**/*.ts`, `src/styles.css`, `tailwind.config.cjs` and `^build` (for the tokens).
- **Components keep their structure.** Only template `class` attributes, the shared sheet and the two new attributes change. `::part()` names, events and behaviour stay the same, so existing tests stay green unchanged (SC7).
- **Theme tests use real browser features.** Dark OS: a Vitest browser instance with Playwright `contextOptions: { colorScheme: 'dark' }`. Forced theme: `data-theme` on a wrapper. Computed colours are compared to the generated token values, never to literals in the test.
- **Stories run in both themes.** Storybook's Vitest config gets a second browser instance with dark `colorScheme` and the same stories, so axe checks contrast in both themes (SC5).

## Dependency Graph

```
tokens (T1)
  └─ web-components styles pipeline + button (T2) ── host Storybook theme toggle (T2)
       ├─ form controls (T3)
       ├─ tabs, table, dialog, tooltip (T4)
       └─ charts pipeline + charts (T5)
            └─ React regen, storybook-react toggle, example screen (T6)
                 └─ detect, finish review, DESIGN.md, fresh clone (T7)
```

## Risks

| Risk                                                                           | Mitigation                                                                                                                  |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Tailwind's content scan misses classes built in TS (e.g. `cell.className = …`) | Classes are written as whole literal strings only; the theme test checks one class from each component file renders a style |
| Two Chromium instances double the Storybook test time                          | Accept for V1; measure in T2 and note the time in the evidence                                                              |
| `::slotted` and `:host` selectors aren't Tailwind utilities                    | Write them as `@layer components` rules in `src/styles.css`, still using `theme()` and the token variables                  |
| Archivo isn't loaded in apps                                                   | System fallback is in the stack; Storybook loads Archivo so the reference matches the sketch                                |
| Dark-theme contrast fails axe on existing stories                              | The token build checks pairs first; any remaining axe failure is a token fix, never a disabled rule                         |

## Tasks

See tasks/todo.md. Seven tasks, three checkpoints; each task ends with its package's build, test and lint green.

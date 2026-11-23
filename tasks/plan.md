# Implementation Plan: workspace (Nx monorepo foundation)

Source spec: spec/SPEC-workspace.md (approved)
Module map: spec/capability-map.md

## Overview

Scaffold an Nx "TypeScript Packages" workspace in this existing folder, add six placeholder projects named after the module ids, and wire `nx release` for the five publishable ones. No real component code. Each later module spec replaces its placeholder.

## Architecture Decisions

- **Scaffold in a temp folder, then copy in.** `create-nx-workspace` expects to create a fresh folder, and this one already holds `spec/`. Scaffolding into the scratchpad and copying the result here keeps `spec/` untouched.
- **Project names = module ids.** In the new Nx TS setup the project name defaults to the package.json `name` (scoped). Each package.json sets `"nx": { "name": "<module-id>" }` so `nx build charts` works and the graph matches the map.
- **Placeholder npm scope `@design-system`.** It is used only until you pick the real scope (open question). Changing it later is a find-and-replace in six package.json files. `nx release --dry-run` never publishes, so the placeholder is safe.
- **Vitest for the placeholder `test` targets.** Storybook's test addon also runs on Vitest, so later modules reuse it rather than adding a second runner.
- **Plain TS placeholders for `react`, `ngx` and `storybook-host`.** Their module specs regenerate them with the React and Angular Nx plugins. Converting an empty placeholder costs nothing, and adding those plugins now would pull in dependencies no V1 criterion needs.
- **Local environment:** Node v26.13.0, npm 11.20.0, git 2.56. The folder is not a git repo yet. Task 1 runs `git init`.

## Dependency Graph

```
T1 scaffold + git
 └─ T2 shared lint/format/strict TS
     └─ T3 first publishable placeholder (web-components): proves the recipe
         ├─ T4 remaining publishable placeholders (charts, react, react-charts, ngx)
         └─ T5 private placeholder (storybook-host)
             └─ T6 nx release config (5 publishable, host excluded)
```

T4 and T5 are independent of each other. Everything else is sequential.

## Task List

See tasks/todo.md for acceptance criteria and verification.

### Phase 1: Foundation

- [x] T1: Scaffold the Nx workspace into this folder and run git init
- [x] T2: Shared ESLint, Prettier and strict tsconfig

### Checkpoint A (after T1-T2)

### Phase 2: Projects

- [x] T3: `web-components` publishable placeholder (the recipe)
- [x] T4: `charts`, `react`, `react-charts`, `ngx` placeholders (same recipe)
- [x] T5: `storybook-host` private placeholder

### Checkpoint B (after T3-T5)

### Phase 3: Release

- [x] T6: `nx release` config and a dry run

### Checkpoint C: all SPEC-workspace success criteria

## Risks and Mitigations

| Risk                                                           | Impact | Mitigation                                                                                                         |
| -------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------ |
| Template output differs from the docs (Nx version drift)       | Med    | Pin the `create-nx-workspace` version used in T1 and record it in the plan. Re-check the Nx docs before T3 and T6. |
| Node 26 is too new for some Nx or Angular tooling              | Med    | If T1 or the checkpoint fails on the engine version, stop and ask before installing another Node version.          |
| Copying the scaffold clobbers `spec/` or `tasks/`              | High   | The scaffold has neither folder. Copy without overwrite and diff the file list before copying.                     |
| Windows path or symlink quirks with npm workspaces             | Low    | Run every verification from PowerShell and from Git Bash once at Checkpoint C.                                     |
| Project name ≠ module id breaks later `nx build <id>` commands | Med    | Checkpoint B asserts `nx show projects` equals the six ids exactly.                                                |

## Open Questions (carried from the spec; none block this plan)

1. Real npm scope (it replaces `@design-system` before the first real publish).
2. Whether you have an npm account or org already (needed only for a real publish, which this module doesn't do).
3. Windows-only dev, or also macOS/Linux?

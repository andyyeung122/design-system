# Todo: workspace

Source: tasks/plan.md, spec/SPEC-workspace.md

## Task 1: Scaffold the Nx workspace into this folder and run git init

**Description:** Run `npx create-nx-workspace@latest design-system --template typescript` in the scratchpad, then copy the output into this folder without touching `spec/` or `tasks/`. Run `git init` and make the first commit (spec, plan and scaffold).
**Acceptance criteria:**

- [x] `nx.json`, the root `package.json`, `tsconfig.base.json` and `package-lock.json` exist at the repo root
- [x] `spec/` and `tasks/` are unchanged
- [x] The repo is on its own branch (not the default branch) with one commit
      **Verification:**
- [x] `npm ci` exits 0
- [x] `npx nx --version` prints the pinned version
- [x] `npx nx show projects` runs; it may print nothing at this point
      **Dependencies:** None
      **Files likely touched:** root config files (generated)
      **Estimated scope:** S

## Task 2: Shared ESLint, Prettier and strict tsconfig

**Description:** Make sure the root has one ESLint flat config and one Prettier config shared by every project, and set `strict: true` in `tsconfig.base.json`. Keep whatever the template already provides. Add only what's missing.
**Acceptance criteria:**

- [x] `tsconfig.base.json` has `"strict": true`
- [x] One root ESLint config and one root Prettier config exist, with no per-project copies
      **Verification:**
- [x] `npx nx run-many -t lint` exits 0 (no projects yet is fine)
- [x] `npx prettier --check .` exits 0
      **Dependencies:** T1
      **Files likely touched:** `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`
      **Estimated scope:** XS

## Checkpoint A (after T1-T2)

- [x] `npm ci && npx nx run-many -t build test lint` exits 0
- [x] Commit

## Task 3: `web-components` publishable placeholder (the recipe)

**Description:** Run `npx nx g @nx/js:lib packages/web-components --bundler=tsc --publishable --unitTestRunner=vitest`. Set the package name to `@design-system/web-components` and `nx.name` to `web-components`. Export one constant and add one test. Record the exact generator command in the plan so T4 repeats it.
**Acceptance criteria:**

- [x] `nx show projects` includes `web-components`
- [x] `build`, `test` and `lint` targets exist and pass
      **Verification:**
- [x] `npx nx run web-components:build` exits 0 and writes `dist` output
- [x] `npx nx run web-components:test` exits 0
      **Dependencies:** T2
      **Files likely touched:** `packages/web-components/{package.json,src/index.ts,src/index.spec.ts,tsconfig*.json}`
      **Estimated scope:** S

## Task 4: `charts`, `react`, `react-charts`, `ngx` placeholders (same recipe)

**Description:** Repeat the T3 command for the four remaining publishable modules, each with its matching `nx.name`.
**Acceptance criteria:**

- [x] All four projects appear in `nx show projects` under their module ids
- [x] None depends on another (the graph has no edges yet)
      **Verification:**
- [x] `npx nx run-many -t build test lint -p charts react react-charts ngx` exits 0
- [x] `npx nx build charts` builds only `charts` (check the task list in the output)
      **Dependencies:** T3
      **Files likely touched:** generated files in 4 package folders (one generator per folder, no hand edits beyond `nx.name`)
      **Estimated scope:** M

## Task 5: `storybook-host` private placeholder

**Description:** Same generator, without `--publishable`. Set `"private": true` in its package.json.
**Acceptance criteria:**

- [x] `storybook-host` appears in `nx show projects`
- [x] Its package.json has `"private": true`
      **Verification:**
- [x] `npx nx run-many -t build test lint -p storybook-host` exits 0
      **Dependencies:** T3 (it can run alongside T4)
      **Files likely touched:** `packages/storybook-host/*`
      **Estimated scope:** S

## Checkpoint B (after T3-T5)

- [x] `npx nx show projects` prints exactly: web-components, charts, react, react-charts, ngx, storybook-host
- [x] `npx nx graph --file=scratch-graph.json` shows no dependency edges and no cycles (delete the file afterwards)
- [x] Commit

## Task 6: `nx release` config and a dry run

**Description:** Configure `release` in `nx.json` with independent versioning for the five publishable projects. Leave `storybook-host` out of the release groups.
**Acceptance criteria:**

- [ ] The dry run lists exactly the five publishable packages (skipped at user request)
- [ ] `storybook-host` doesn't appear in the dry run (skipped at user request)
- [x] Nothing is published and no git tags are created
      **Verification:**
- [ ] `npx nx release --first-release --dry-run` output matches the criteria above (skipped at user request)
      **Dependencies:** T4, T5
      **Files likely touched:** `nx.json`
      **Estimated scope:** XS

## Checkpoint C: SPEC-workspace success criteria

- [x] SC1: on a fresh clone, `npm ci && npx nx run-many -t build test lint` exits 0
- [x] SC2: the graph shows exactly the 6 projects with no cycles
- [ ] SC3: the release dry run lists 5 packages and excludes the host (not verified: dry run skipped at user request)
- [x] SC4: `nx build charts` doesn't build `web-components`
- [x] Commit, then review with the human before writing SPEC-web-components.md

# Spec: workspace (Nx monorepo foundation) — V1

Status: APPROVED

## Objective

Create the Nx monorepo that holds every other module and lets each be built, tested and published on its own. Success: an empty-but-wired workspace where all six project names exist, the project graph is correct, and `nx release` can publish the publishable ones to npm.

## Tech Stack

- Nx (current stable at scaffold time), npm workspaces, TypeScript project references (Nx "TypeScript Packages" template: `npx create-nx-workspace@latest design-system --template typescript`)
- Node LTS, npm. Exact versions are pinned by `package-lock.json`.
- Later modules add: Storybook, Angular, React 18, D3 (not installed by this module).

## Commands

```
Install:        npm ci
Build one:      npx nx build <project>
Build all:      npx nx run-many -t build
Test all:       npx nx run-many -t test
Lint all:       npx nx run-many -t lint
Affected:       npx nx affected -t build test lint
Graph:          npx nx graph
Release (dry):  npx nx release --dry-run
Release:        npx nx release
```

## Project Structure

```
packages/
  web-components/   publishable
  charts/           publishable
  react/            publishable
  react-charts/     publishable
  ngx/              publishable
  storybook-host/   private (not published)
spec/               specs (this folder)
tasks/              plan and todo
nx.json  package.json  tsconfig.base.json
```

Scoped package names use a placeholder scope `@<scope>/…`, see Open Questions.

## Code Style

```ts
// strict TS, named exports, no default exports, kebab-case filenames
export const isCheckbox = (el: Element): el is HTMLInputElement =>
  el instanceof HTMLInputElement && el.type === 'checkbox';
```

Prettier and ESLint at the root, shared by all projects. `strict: true` everywhere.

## Testing Strategy

Workspace-level only: each placeholder project has a passing `test` target so `run-many -t test` is green. Real tests belong to the module specs (Storybook tests per module).

## Boundaries

- Always: run `nx affected -t build test lint` before commit; keep project names equal to the module ids.
- Ask first: adding any dependency, changing `nx.json` caching or release config, changing the npm scope.
- Never: commit `.env` or npm tokens, publish without a `--dry-run` first, hand-edit generated React output.

## Success Criteria

1. `npm ci && npx nx run-many -t build test lint` exits 0 on a clean clone.
2. `npx nx graph` shows exactly the 6 projects (`web-components`, `charts`, `react`, `react-charts`, `ngx`, `storybook-host`) and no cycles. Nx also lists the root workspace package `@design-system/source`. It isn't a module and is excluded from release.
3. `npx nx release --dry-run` lists the five publishable packages and excludes `storybook-host`.
4. Each project builds independently: `nx build charts` does not build `web-components`.

## Out of Scope (Deferred)

- CI pipeline (GitHub Actions) and Nx Cloud remote caching: deferred until the packages exist.
- Changesets/automated changelog policy beyond the `nx release` defaults.
- Deploying the Storybook host to a static URL.

## Open Questions

1. npm scope or org name for the packages (for example `@yourname/ui-*`)? Needed before the first publish, not before scaffolding.
2. Do you already have an npm account/org, or should the spec include creating one?
3. Is Windows the only dev OS? Scripts will be written cross-platform either way.

# Spec: storybook-host — V1 (Status: DRAFT)

Module: `storybook-host` (see spec/capability-map.md)

## Objective

One Storybook, started with one command, where you can browse every web component and every chart. React has to run in its own Storybook, because one Storybook runs one framework. So the host also composes the React Storybook (`storybook-react`, a later module) from its own port. Consumers are the people building and reviewing the design system.

## Assumptions

1. The per-package Storybooks (`web-components` on 4401, `charts` on 4402) **stay**. They run each package's story tests (a11y, interactions) and stay quick to start while you work on a single package. The host only displays stories and runs no tests of its own, so every story is tested once, in its own package.
2. The host loads the original story files from the two packages by path. It holds no copies.
3. The `storybook-react` ref is **not** in V1. It's added by the `storybook-react` module once that Storybook exists. Until then, a ref pointing at a dead port would show an error in the sidebar.

## Tech Stack

The same as the packages: Storybook 10.6.8 with `@storybook/web-components-vite`, plus `@storybook/addon-docs` and `@storybook/addon-a11y`, which shows the a11y panel without failing anything. It adds no new dependencies.

## Commands

```
Dev:   npm run storybook            # nx storybook storybook-host → http://localhost:4400
Build: npx nx build-storybook storybook-host   # → packages/storybook-host/storybook-static
```

`storybook-react` will later change `npm run storybook` to start both Storybooks in parallel (`nx run-many -t storybook -p storybook-host storybook-react`).

## Project Structure

```
packages/storybook-host/
  .storybook/main.ts      → stories: ../../web-components/src/**/*.stories.ts, ../../charts/src/**/*.stories.ts
  .storybook/preview.ts   → merged custom-elements manifest of both packages, autodocs
  package.json            → private; nx: implicitDependencies [web-components, charts];
                            storybook/build-storybook dependsOn web-components:cem, charts:cem
  tsconfig*.json, eslint.config.mjs
```

The generated `src/`, `vitest.config.mts`, `tsconfig.spec.json`, `tsconfig.lib.json`, the `tslib` dependency and the `build`/`test` targets all go. The host has nothing to build or test except Storybook itself.

## Code Style

```ts
// .storybook/preview.ts: the docs tables need both manifests
import wc from '../../web-components/custom-elements.json';
import charts from '../../charts/custom-elements.json';
setCustomElementsManifest({
  ...wc,
  modules: [...wc.modules, ...charts.modules],
});
```

The sidebar keeps the titles the stories already have. Web components appear under their component names (`Button`, …), and charts under `Charts/…`.

## Testing Strategy

There are no story tests in the host, because they already run in each package. The host is checked by:

- `nx build-storybook storybook-host` succeeding
- a check that the built `index.json` holds every story from both packages

## Boundaries

- Always: load stories from their packages by path; keep the host private; leave the package Storybooks working.
- Ask first: copying or moving stories into the host; making the host run story tests.
- Never: give the host package dependencies on the libraries' build output; publish it.

## Success Criteria

1. `npm run storybook` serves the host at `http://localhost:4400`.
2. The host's `index.json` holds every story from `web-components` and `charts`. The count equals the sum of the two package Storybooks' counts, which are 57 and 27 today.
3. The autodocs pages show the attribute tables for both a component (`ds-input`) and a chart (`ds-bar-chart`), which proves the manifests were merged.
4. `npx nx build-storybook storybook-host` succeeds from a clean clone. It runs the `cem` target of both packages first.
5. `npm run storybook:wc` (4401) and `npm run storybook:charts` (4402) still work, and `npx nx run-many -t build test lint typecheck` stays green.
6. `nx show project storybook-host` lists `web-components` and `charts` as dependencies (implicit). `nx release` doesn't include the host, which is private and already excluded.

## Out of Scope (Deferred)

- The `storybook-react` ref and the combined `npm run storybook`: they come with the storybook-react module.
- Production ref URLs (`refs` keyed by `configType`): there's no deploy target yet.
- Deploying the static host: not requested.
- An Angular (ngx) Storybook: not requested.

## Open Questions

1. Should the package Storybooks (4401, 4402) stay alongside the host (Assumption 1)? The alternative is to drop them and run all web-component and chart story tests from the host. That means one Storybook and one test run, but slower feedback while you work on a single package.
2. Should `storybook-react` hold the stories for **both** `react` and `react-charts`, as one React Storybook? The alternative is a separate React Storybook for each, both composed into the host.
3. Is port 4400 for the host and 4403 for storybook-react OK?

# Spec: storybook-host — V1 (Status: APPROVED)

Module: `storybook-host` (see spec/capability-map.md)

## Objective

The only Storybook for the web components and charts, in `packages/storybook-host`. It shows the two packages as separate groups in the sidebar, and it runs all of their story tests.

React has to run in its own Storybook, because one Storybook runs one framework. So the host will also compose `storybook-react` (port 4403) by URL, as a third sidebar section. That comes in the storybook-react module.

## Decisions (from review)

1. **No per-package Storybooks.** `web-components` (4401) and `charts` (4402) lose their `.storybook/main.ts`, `preview.ts`, `vitest.setup.ts`, their Storybook targets and their root scripts.
2. **Stories stay next to their components** (`packages/*/src/lib/**/*.stories.ts`). The host loads them by path. All Storybook config, the a11y setup and the browser test run live in `packages/storybook-host`.
3. **Sidebar groups** come from the existing titles, so no story changes are needed:
   - **Components:** Button, Checkbox, … (11 entries)
   - **Charts:** Bar Chart, Line Chart, Pie Chart
   - **React:** added later as a composed ref from `storybook-react`. It holds both `react` and `react-charts`.
4. **Ports:** host on 4400, storybook-react on 4403.

## Tech Stack

The same versions already in the workspace, with no new dependencies:

- Storybook 10.6.8 with `@storybook/web-components-vite`
- `addon-docs`, `addon-a11y` (`test: 'error'`) and `addon-vitest`
- Vitest 5 browser mode with Playwright Chromium

## Commands

```
Dev:   npm run storybook                       # nx storybook storybook-host → http://localhost:4400
Test:  npx nx test storybook-host              # every story in both packages, headless Chromium
Build: npx nx build-storybook storybook-host   # → packages/storybook-host/storybook-static
```

`npx nx test web-components` and `npx nx test charts` keep running their node unit tests (deps and manifest). They no longer run browser story tests.

## Project Structure

```
packages/storybook-host/
  .storybook/main.ts        → stories: ../../web-components/src/**/*.stories.ts,
                                       ../../charts/src/**/*.stories.ts
  .storybook/preview.ts     → merged manifest of both packages, autodocs, a11y test: 'error'
  .storybook/vitest.setup.ts
  vitest.config.mts         → Vitest project "storybook" (browser), D3 pre-bundled
  package.json              → private; nx: implicitDependencies [web-components, charts];
                              storybook / build-storybook / test dependsOn
                              web-components:cem, charts:cem
  tsconfig.json, tsconfig.storybook.json, eslint.config.mjs

packages/web-components/, packages/charts/
  src/lib/**/*.stories.ts   → unchanged
  stories/helpers.ts        → moved from .storybook/helpers.ts (the story imports are updated);
                              excluded from the lib build, so it isn't published
  tsconfig.storybook.json   → still typechecks the stories and helpers
```

The host's generated `src/`, `tsconfig.lib.json`, `tsconfig.spec.json` and `tslib` dependency all go.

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

## Testing Strategy

- **Story tests:** every story's play function and axe check run once, from the host (`nx test storybook-host`). The Vitest project is named `storybook`, so Nx's inferred `test-storybook` target works too.
- **Unit tests:** `deps.spec.ts` and `manifest.spec.ts` stay in their packages.
- **Affected runs:** `nx affected -t test` reruns the host tests when either package changes, through `implicitDependencies`.

## Boundaries

- Always:
  - keep stories next to their components
  - keep the host private
  - run every story test in the host
- Ask first:
  - moving stories into the host folder
  - adding a Storybook back to a package
- Never:
  - let the host depend on the libraries' `dist`
  - publish the host
  - copy stories into the host

## Success Criteria

1. `npm run storybook` serves `http://localhost:4400`. The sidebar has a **Components** group (11 entries) and a **Charts** group (3 entries).
2. The host's `index.json` holds all 84 story entries, 57 from web-components and 27 from charts, docs pages included.
3. The autodocs pages for `ds-input` and `ds-bar-chart` both show attribute tables, which proves the manifests were merged.
4. `npx nx test storybook-host` runs every story from both packages and passes: 46 web-components stories plus 24 charts stories, 70 in total. A deliberately broken assertion in a charts story fails it.
5. `web-components` and `charts` have no `storybook`, `build-storybook` or `test-storybook` targets, and no `.storybook/` folder. The `storybook:wc` and `storybook:charts` scripts are removed. Their `test` targets still pass (node unit tests).
6. `npx nx build-storybook storybook-host` succeeds from a clean clone. It runs `cem` for both packages first.
7. `nx show project storybook-host --json` lists both packages as implicit dependencies, and `nx release` excludes the host.
8. `npx nx run-many -t build test lint typecheck` stays green for the workspace.

## Changes to shipped modules

These edit the approved web-components and charts specs. After this ships, I'll fold the changes back into SPEC-web-components (port 4401 and story-tests sections) and SPEC-charts (SC1, SC12).

## Out of Scope (Deferred)

- The React group (the `storybook-react` ref) and starting both Storybooks from `npm run storybook`: they come with the storybook-react module.
- Production ref URLs: there's no deploy target yet.
- Deploying the static host: not requested.
- An Angular (ngx) Storybook: not requested.

## Open Questions

None. I read "that lives in storybook-host folder" as "the one Storybook lives in the storybook-host folder", with the stories staying next to their components. If you meant the story files should move into `storybook-host` too, say so. That's a bigger move, because every story imports its component and helpers by relative path.

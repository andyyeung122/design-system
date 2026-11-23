# Spec: storybook-react — V1 (Status: IMPLEMENTED)

Module: `storybook-react` (see spec/capability-map.md)

## Objective

A React Storybook (port 4403) that shows the `@design-system/react` and `@design-system/react-charts` wrappers being used the way a React 18 app uses them, with state, handlers and refs. The host (4400) composes it as a **React** section of its sidebar, and `npm run storybook` starts both. Readers can compare a web component with its React wrapper side by side in one Storybook UI.

## Decisions

1. **A new private project, `packages/storybook-react`.** It's scaffolded with an Nx generator, the same as the other packages, and is never published. The stories live here, not in the wrapper packages: the wrappers are generated, and their packages stay free of story files, which also keeps them out of the published libraries. That's what the capability map says.
2. **The stories use the packages the way a consumer does:** `import { Input } from '@design-system/react'`, resolved to the built `dist`. The Storybook and test targets depend on `^build`, so the wrappers are generated and built first.
3. **Sidebar:** the titles match the host: `Components/<Name>` and `Charts/<Name>`. In the host they appear under the ref, as **React › Components › Input** and so on.
4. **Story scope.** Behaviour is already tested in the wrapper packages (31 tests) and the elements (70 stories). These stories are demos and smoke tests of React usage, not a copy of the web-component stories:
   - one `Default` story for each of the 17 wrappers (14 components and 3 charts)
   - 7 React-specific stories, where state round-trips through React:
     - `Input/Controlled`
     - `Select/Controlled`
     - `Dialog/OpenWithState`
     - `Tabs/WithState`
     - `Table/FromState`
     - `BarChart/UpdatesWithState`
     - `BarChart/ClickToSelect`
5. **The composition is development-only.** In dev, the host's `refs` point at `http://localhost:4403`. A static `build-storybook` of the host has no React ref, because there's still no deploy URL. That's the same deferral as in the host spec.
6. **Separate scripts (from review).** Each Storybook can run on its own:
   - `npm run storybook:react` starts the React Storybook (4403).
   - `npm run storybook:host` starts the host (4400).
   - `npm run storybook` starts both.

   Starting `storybook:react` first and then `storybook:host` in another terminal shows the React section in the host.

7. **Props tables come from the manifest (from review, T2).** react-docgen can't read the wrappers, because they are imported from `dist`. A preview `argTypesEnhancer` builds each table from `custom-elements.json`, using the generator's prop rule, with props and events in separate groups.
8. **New dev dependency:** `@storybook/react-vite@10.6.8`, the same version as the rest of Storybook. This spec's approval covers it.

## Tech Stack

- Storybook 10.6.8 with `@storybook/react-vite`, addon-docs, addon-a11y (`test: 'error'`) and addon-vitest
- React 18.3.1
- Vitest browser mode with Playwright Chromium, the same as the host

## Commands

```
Dev (both):  npm run storybook              # host 4400 + storybook-react 4403, in parallel
Dev (React): npm run storybook:react        # = nx storybook storybook-react, 4403 only
Dev (host):  npm run storybook:host         # = nx storybook storybook-host, 4400 only
Test:        npx nx test storybook-react    # every React story's play + axe, headless Chromium
Build:       npx nx build-storybook storybook-react
```

## Project Structure

```
packages/storybook-react/
  .storybook/main.ts          react-vite; stories: ../src/**/*.stories.tsx; reactDocgen off
  .storybook/manifest-arg-types.ts  props tables from the custom-elements manifests (from review)
  .storybook/preview.ts       autodocs, a11y test: 'error'
  .storybook/vitest.setup.ts
  src/components/<name>.stories.tsx    14 files (+ Controlled / WithState stories)
  src/charts/<name>.stories.tsx        3 files
  vitest.config.mts           Vitest project "storybook" (browser), D3 pre-bundled
  package.json                private; dependencies @design-system/react, @design-system/react-charts
packages/storybook-host/.storybook/main.ts
                              + refs (DEVELOPMENT only): { react: { title: 'React', url: 'http://localhost:4403' } }
package.json (root)           "storybook": nx run storybook-host:storybook-with-react   (host waits for storybook-react to be ready)
                              "storybook:react": nx storybook storybook-react
                              "storybook:host": nx storybook storybook-host
```

## Code Style

```tsx
// src/components/input.stories.tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from '@design-system/react';
import { useState } from 'react';
import { expect, waitFor } from 'storybook/test';

const meta = { title: 'Components/Input', component: Input } satisfies Meta<
  typeof Input
>;
export default meta;

export const Controlled: StoryObj<typeof meta> = {
  render: () => {
    const [email, setEmail] = useState('');
    return (
      <>
        <Input
          label="Email"
          value={email}
          onInput={(e) => setEmail(e.currentTarget.value)}
        />
        <output>{email}</output>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    /* type → <output> mirrors it */
  },
};
```

## Testing Strategy

- **Story tests:** every story's `play` and axe check run with `nx test storybook-react`, with the Vitest project named `storybook` so Nx infers `test-storybook`.
- **Composition:** checked once with Playwright against the running host. The sidebar must show a React section with that Storybook's entries.

## Boundaries

- Always:
  - import the wrappers by package name
  - keep `Components/` and `Charts/` titles
  - add a story for each new wrapper the generator emits
- Ask first:
  - porting all 70 web-component stories to React
  - production ref URLs or deployment
- Never:
  - hand-edit generated wrappers to make a story work
  - publish this package

## Success Criteria

1. `npm run storybook` serves the host on 4400 and storybook-react on 4403. `npm run storybook:react` serves 4403 alone, and `npm run storybook:host` serves 4400 alone.
2. The storybook-react `index.json` has a story for each of the 17 wrappers: 14 `Components/*` and 3 `Charts/*`, plus the 7 React-specific stories. That's 24 stories, plus their docs pages.
3. **Composition in your order:**
   - Start `npm run storybook:react`, then `npm run storybook:host` as a separate process.
   - The host UI at 4400 shows a **React** section in its sidebar with storybook-react's entries, and opening a React story renders it. Both are checked with Playwright.
   - The same holds with `npm run storybook`.
   - A static host build doesn't reference 4403.
4. `npx nx test storybook-react` passes every story, with zero axe violations. A deliberately broken assertion fails it, which is checked once and reverted.
5. **The React-specific stories prove state round-trips:**
   - typing into `Input` updates the `<output>`
   - picking in `Select` updates state
   - a button opens `Dialog`, and Esc closes it and resets the state through `onDsClose`
   - clicking a tab updates the text that shows the active tab
   - adding a row to the state grows `Table`
   - a button swaps the `BarChart` data, and the bar count changes
   - clicking a bar shows its datum
6. The `Input` docs page's props table lists the wrapper's own props (`value`, `label`, `name`, `onInput`, `onChange`, …) and not React's ~250 inherited HTML attributes.
7. A fresh clone runs `npx nx build-storybook storybook-react` and `npx nx test storybook-react` successfully, and `npx nx run-many -t build test lint typecheck` stays green.

## Out of Scope (Deferred)

- **Porting every web-component story (keyboard, forms, a11y edge cases) to React:** they test the elements, which already pass, and the wrappers add nothing to them.
- **A React section in the static host build:** there's no deploy target yet.
- **An Angular (ngx) Storybook:** not requested.

## Open Questions

None. If you want every web-component story mirrored in React, rather than one `Default` per wrapper plus the 7 React-specific stories (decision 4), say so. That would be about 70 more stories.

# design-system

Nx monorepo for a framework-agnostic web component library and its framework adapters.

- Module map: [spec/capability-map.md](spec/capability-map.md)
- Specs: [spec/](spec/)
- Current plan: [tasks/plan.md](tasks/plan.md)

```
npm ci
npx nx run-many -t build test lint
npm run storybook                    # host (4400) with its React section; starts storybook-react (4403) first
npm run storybook:react              # React wrappers only, http://localhost:4403
npm run storybook:host               # web components + charts only, http://localhost:4400
                                     # (start storybook:react first to see the React section)
npx nx graph
npx nx release --dry-run
```

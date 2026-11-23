# design-system

Nx monorepo for a framework-agnostic web component library and its framework adapters.

- Module map: [spec/capability-map.md](spec/capability-map.md)
- Specs: [spec/](spec/)
- Current plan: [tasks/plan.md](tasks/plan.md)

```
npm ci
npx nx run-many -t build test lint
npx nx graph
npx nx release --dry-run
```

import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach } from 'vitest';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLElement | undefined;

/** Render into a fresh container with React 18 `createRoot`; cleaned up after each test. */
export function render(ui: ReactNode) {
  host = document.createElement('div');
  document.body.append(host);
  const r = createRoot(host);
  root = r;
  act(() => r.render(ui));
  return {
    container: host,
    rerender: (next: ReactNode) => act(() => r.render(next)),
    unmount: () => act(() => r.unmount()),
  };
}

afterEach(() => {
  const r = root;
  if (r) act(() => r.unmount());
  host?.remove();
  root = undefined;
});

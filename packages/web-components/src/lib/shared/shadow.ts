/** Shared look for every component: a focus ring and spacing, overridable via `--ds-*`. */
export const baseStyles = new CSSStyleSheet();
baseStyles.replaceSync(`
  :host {
    --ds-space: 0.5rem;
    --ds-focus-ring: 2px solid #2563eb;
  }
  :host(:focus-visible),
  :focus-visible {
    outline: var(--ds-focus-ring);
    outline-offset: 2px;
  }
  label, [part='label'] {
    margin-inline-end: var(--ds-space);
  }
`);

/** Attach an open shadow root with the shared styles and the component's template. */
export function attach(
  host: HTMLElement,
  template: HTMLTemplateElement,
  init: Omit<ShadowRootInit, 'mode'> = {},
): ShadowRoot {
  const root = host.attachShadow({ mode: 'open', ...init });
  root.adoptedStyleSheets = [baseStyles];
  root.append(template.content.cloneNode(true));
  return root;
}

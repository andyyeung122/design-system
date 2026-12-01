import { css } from '../../generated/styles.js';

/**
 * The base stylesheet every component adopts first: token defaults (`--_*`, overridable with
 * `--ds-*`) plus the Tailwind build of src/styles.css.
 */
export const baseStyles = new CSSStyleSheet();
baseStyles.replaceSync(css);

/** Attach an open shadow root with the base styles, the component's own sheet and its template. */
export function attach(
  host: HTMLElement,
  template: HTMLTemplateElement,
  styles: CSSStyleSheet,
  init: Omit<ShadowRootInit, 'mode'> = {},
): ShadowRoot {
  const root = host.attachShadow({ mode: 'open', ...init });
  root.adoptedStyleSheets = [baseStyles, styles];
  root.append(template.content.cloneNode(true));
  return root;
}

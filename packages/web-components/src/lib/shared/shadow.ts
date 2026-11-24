import { css } from '../../generated/styles.js';

/**
 * The one stylesheet every component adopts: token defaults (`--_*`, overridable with `--ds-*`)
 * plus the Tailwind build of src/styles.css.
 */
export const baseStyles = new CSSStyleSheet();
baseStyles.replaceSync(css);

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

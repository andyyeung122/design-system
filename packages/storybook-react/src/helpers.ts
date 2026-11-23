import { expect, waitFor } from 'storybook/test';

/** Play step: the wrapper rendered its custom element and the element upgraded. */
export const upgraded =
  (tag: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const el = canvasElement.querySelector(tag);
    await expect(el).toBeInstanceOf(
      customElements.get(tag) as CustomElementConstructor,
    );
  };

/** Elements matching `sel` inside the shadow root of the first `tag` in the canvas. */
export const inShadow = <E extends Element = HTMLElement>(
  canvas: HTMLElement,
  tag: string,
  sel: string,
) => [
  ...(canvas.querySelector(tag)?.shadowRoot?.querySelectorAll<E>(sel) ?? []),
];

/** Waits until `<output>` shows `text`: the React state round-trip finished. */
export const outputShows = (canvas: HTMLElement, text: string) =>
  waitFor(() => expect(canvas.querySelector('output')).toHaveTextContent(text));

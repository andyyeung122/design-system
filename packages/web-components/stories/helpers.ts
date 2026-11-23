import { expect } from 'storybook/test';

// Simulated userEvent can't clear or blur inside shadow DOM, so these fire the
// same events the browser does: composed `input` on edit, non-composed `change` on commit.

/** Empty a native control the way a user edit would. */
export const clear = async (
  control: HTMLInputElement | HTMLTextAreaElement,
) => {
  control.value = '';
  control.dispatchEvent(
    new InputEvent('input', { bubbles: true, composed: true }),
  );
};

/** Fire the native, non-composed `change` a browser fires when an edit is committed. */
export const commit = async (control: HTMLElement) => {
  control.dispatchEvent(new Event('change', { bubbles: true }));
};

type FormHost = HTMLElement & { disabled: boolean; validity: ValidityState };

/**
 * Spec SC2 for one form control, which must be the only control in a `<form>`:
 * FormData, user edit, reset, required + empty, disabled.
 */
export function formContract<T extends FormHost>(opts: {
  tag: string;
  name: string;
  /** FormData value before any edit. */
  initial: string | null;
  /** A user edit, and the FormData value it produces. */
  edit: (host: T) => Promise<void>;
  edited: string | null;
  /** Put the control into its empty (valueMissing) state the way a user would. */
  empty: (host: T) => Promise<void>;
}) {
  return async ({
    canvasElement,
    step,
  }: {
    canvasElement: HTMLElement;
    step: (name: string, fn: () => Promise<void>) => Promise<void> | void;
  }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    const host = canvasElement.querySelector(opts.tag) as T;
    const data = () => new FormData(form).get(opts.name);

    await step('initial value is in FormData', async () => {
      await expect(data()).toBe(opts.initial);
    });
    await step('a user edit updates FormData', async () => {
      await opts.edit(host);
      await expect(data()).toBe(opts.edited);
    });
    await step('reset restores the initial value', async () => {
      form.reset();
      await expect(data()).toBe(opts.initial);
    });
    await step('required + empty makes the form invalid', async () => {
      await opts.empty(host);
      await expect(form.checkValidity()).toBe(false);
      await expect(host.validity.valueMissing).toBe(true);
    });
    await step('disabled is left out of the form', async () => {
      form.reset();
      host.disabled = true;
      await expect(new FormData(form).has(opts.name)).toBe(false);
    });
  };
}

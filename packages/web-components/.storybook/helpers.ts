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

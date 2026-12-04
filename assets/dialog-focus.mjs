// Keep native modal dialogs in the document tab sequence at both boundaries.
export function cycleDialogFocus(event) {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const dialog = event.currentTarget;
  const controls = [...dialog.querySelectorAll(
    'a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]')]
    .filter(node => node.tabIndex >= 0 && !node.matches(':disabled') &&
      !node.closest('[hidden], [inert]') && node.getClientRects().length &&
      getComputedStyle(node).visibility === 'visible');
  const first = controls[0], last = controls.at(-1);
  if (!first) return;
  if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

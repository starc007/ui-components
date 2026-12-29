/**
 * Focuses an element in a panel that has just stopped being
 * `visibility: hidden`. An app stylesheet that puts a transition on every
 * element (`transition: all`, or the usual reduced-motion reset with its
 * 0.01ms duration) also delays `visibility`, and the browser ignores focus()
 * until that ends. If focus is refused, try again when it has.
 *
 * Gives up once focus moves anywhere else. Returns a cleanup for the effect
 * that calls it.
 */
export function focusWhenVisible(element: HTMLElement, options?: FocusOptions) {
  const from = document.activeElement;
  element.focus(options);
  if (document.activeElement === element) return;
  const stop = () => element.removeEventListener("transitionend", retry);
  const retry = (event: TransitionEvent) => {
    if (event.target !== element || event.propertyName !== "visibility") return;
    stop();
    if (document.activeElement === from) element.focus(options);
  };
  element.addEventListener("transitionend", retry);
  return stop;
}

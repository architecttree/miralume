/* What the tags share. */

/** On a server there are no elements to extend: the tags can be imported
 * there, and do nothing. */
export const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement;

/** In a canvas narrower than this the tags are a phone's. */
export const NARROW = 600;

/** The box that what is placed in `el` is placed in. */
export function positioned(el: Element): HTMLElement {
  let at = el.parentElement;
  while (at && getComputedStyle(at).position === "static")
    at = at.parentElement;
  return at ?? document.documentElement;
}

export function tell<T>(from: Element, type: string, detail: T) {
  from.dispatchEvent(
    new CustomEvent<T>(type, { bubbles: true, composed: true, detail }),
  );
}

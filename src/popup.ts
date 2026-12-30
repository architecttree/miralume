import { panelPlace, type SightGeometry, type SightSlot } from "./geometry.ts";
import { motionAllowed, SIGHT_MENU_LEAVE_MS } from "./motion.ts";

const FIRST = "[autofocus], input, select, textarea, button, a[href]";

/** The timers of the elements that are leaving. */
const leaving = new WeakMap<HTMLElement, number>();

/** An element of the app's own, opened from a button of the sight. It is
 * never moved on the page, as what drew it (React, say) would lose it: it is
 * placed where it is, and on a phone put in the browser's top layer. */
export class SightPopupPanel {
  readonly el: HTMLElement;
  readonly narrow: boolean;
  private readonly observer: ResizeObserver | null = null;

  /** `redraw` is called as the element changes its size. */
  constructor(
    el: HTMLElement,
    label: string,
    narrow: boolean,
    redraw: () => void,
  ) {
    this.el = el;
    this.narrow = narrow;
    window.clearTimeout(leaving.get(el));
    leaving.delete(el);
    if (!el.hasAttribute("role")) {
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", label);
    }
    el.hidden = false;
    el.classList.remove("leaving");
    el.classList.add("sight-popup");
    el.classList.toggle("sight-popup-sheet", narrow);
    if (narrow && typeof el.showPopover === "function") {
      el.popover = "manual";
      el.showPopover();
      this.fit();
      window.visualViewport?.addEventListener("resize", this.fit);
      window.visualViewport?.addEventListener("scroll", this.fit);
    }
    if (!narrow && typeof ResizeObserver === "function") {
      this.observer = new ResizeObserver(redraw);
      this.observer.observe(el);
    }
  }

  /** Above the keyboard and Safari's bottom bar. */
  private fit = () => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const under = window.innerHeight - viewport.offsetTop - viewport.height;
    this.el.style.setProperty("--under", `${Math.max(0, under)}px`);
  };

  /** Puts it by the ring; the wire to it. On a phone there is none. */
  place(
    g: SightGeometry,
    view: { w: number; h: number },
    from: SightSlot,
  ): string | null {
    if (this.narrow) return null;
    const { offsetWidth: w, offsetHeight: h, style } = this.el;
    const { x, y, wire } = panelPlace(g, { w, h }, view, from);
    style.left = `${x}px`;
    style.top = `${y}px`;
    return wire;
  }

  /** On a phone the keyboard would cover it before it is seen. */
  focus() {
    if (!this.narrow)
      this.el.querySelector<HTMLElement>(FIRST)?.focus({ preventScroll: true });
  }

  /** Hides it, with its closing animation. */
  close() {
    const { el } = this;
    this.observer?.disconnect();
    window.visualViewport?.removeEventListener("resize", this.fit);
    window.visualViewport?.removeEventListener("scroll", this.fit);
    const hide = () => {
      leaving.delete(el);
      if (el.popover) {
        el.hidePopover();
        el.popover = null;
      }
      el.hidden = true;
      el.classList.remove("sight-popup", "sight-popup-sheet", "leaving");
    };
    if (!motionAllowed() || !el.isConnected) return hide();
    el.classList.add("leaving");
    leaving.set(el, window.setTimeout(hide, SIGHT_MENU_LEAVE_MS));
  }
}

/** Hides one that is not open, unless it is still leaving. */
export function hidePopup(el: HTMLElement) {
  if (!leaving.has(el)) el.hidden = true;
}

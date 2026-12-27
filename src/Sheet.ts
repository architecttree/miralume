import { HudFrame } from "./HudFrame.ts";
import { leaveGhost, motionAllowed, SIGHT_MENU_LEAVE_MS } from "./motion.ts";

export type SheetOptions = {
  /** Tapped beside it. It does not close by itself: call `destroy`. */
  onClose: () => void;
  /** The canvas above it is not dimmed (a panel that draws on it). */
  clear?: boolean;
};

/** On a phone, a menu comes up from the bottom over the whole screen (the
 * canvas's own buttons and the + button stay under it); tapping beside it
 * folds it. */
export class Sheet {
  /** The whole screen, the sheet at its bottom. */
  readonly el: HTMLElement;
  /** The sheet: what it shows is put in here. */
  readonly panel: HTMLElement;
  private readonly frame: HudFrame;
  private readonly unfit: () => void;

  constructor(content: Node | null, options: SheetOptions) {
    this.el = document.createElement("div");
    this.el.className = sheetClass(pageHasColors(), options.clear);
    this.el.onpointerdown = (event) => event.stopPropagation();
    this.el.onclick = (event) => {
      if (event.target === this.el) options.onClose();
    };
    this.panel = document.createElement("div");
    this.panel.className = "hud-sheet";
    this.el.append(this.panel);
    document.body.append(this.el);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.panel.append(svg);
    this.frame = new HudFrame(svg, { side: "bottom", open: true });
    if (content) this.panel.append(content);
    this.unfit = fitVisualViewport(this.el);
  }

  /** Closed, it slides back down. */
  destroy() {
    if (motionAllowed()) leaveGhost(this.el, SIGHT_MENU_LEAVE_MS);
    this.el.remove();
    this.unfit();
    this.frame.destroy();
  }
}

export function sheetClass(themed: boolean, clear = false): string {
  return `sight-sheet-backdrop${themed ? " sight-sheet-backdrop-themed" : ""}${clear ? " sight-sheet-backdrop-clear" : ""}`;
}

/** Whether the page itself, not only a canvas on it, has miralume's colors:
 * its own future look, or an app's that sets the same variables. */
export function pageHasColors(): boolean {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--neon")
      .trim() !== ""
  );
}

/** Keeps an element over the part of the page the browser shows: iPhone
 * Safari's bottom bar lies over the bottom of a fixed `inset: 0` box, which
 * hid all but the top of a sheet. Follows the bars and the keyboard
 * as they come and go, until the function it returns is called. */
export function fitVisualViewport(el: HTMLElement): () => void {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  const fit = () => {
    el.style.top = `${viewport.offsetTop}px`;
    el.style.height = `${viewport.height}px`;
  };
  fit();
  viewport.addEventListener("resize", fit);
  viewport.addEventListener("scroll", fit);
  return () => {
    viewport.removeEventListener("resize", fit);
    viewport.removeEventListener("scroll", fit);
  };
}

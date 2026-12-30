import { h, Root } from "./dom.ts";
import { Base, NARROW, positioned, tell } from "./element.ts";
import { HudFrame } from "./HudFrame.ts";
import { DOCK_FOLD_MS, motionAllowed } from "./motion.ts";

export type MiralumeOpenChangeDetail = {
  /** The slot whose menu or form it is, or the name of a panel's tab. */
  slot?: string;
  tab?: string;
  open: boolean;
};

const CLOSE_ICON = "M6 6l12 12M18 6L6 18";

/** `<miralume-dock side="left">`: a panel floating at a side of the canvas,
 * closed to the strip of its tabs. What is in its `<miralume-tab name>`s
 * stays the app's, where it is, and is only shown and hidden. */
export class MiralumeDock extends Base {
  static observedAttributes = ["open", "side", "label", "close-label"];

  private head: Root<HTMLElement> | null = null;
  private frame: HudFrame | null = null;
  private canvas: HTMLElement | null = null;
  private parts: MutationObserver | null = null;
  private size: ResizeObserver | null = null;
  private timer = 0;
  /** The tab last told to be open. */
  private was: Element | null = null;
  private told = false;

  /** The name of the tab that is open; null, closed to the strip. */
  get open(): string | null {
    return this.current()?.getAttribute("name") ?? null;
  }

  set open(name: string | null) {
    if (name === null) this.removeAttribute("open");
    else this.setAttribute("open", name);
  }

  connectedCallback() {
    this.canvas = positioned(this);
    const head = document.createElement("div");
    this.prepend(head);
    this.head = new Root(head);
    this.frame = new HudFrame(this, { side: this.side(), open: false });
    this.parts = new MutationObserver(() => this.watch());
    this.addEventListener("keydown", this.onKey);
    document.addEventListener("pointerdown", this.onDown);
    if (typeof ResizeObserver === "function") {
      this.size = new ResizeObserver(() => this.fit());
      this.size.observe(this.canvas);
    }
    this.fit();
    this.watch();
  }

  disconnectedCallback() {
    window.clearTimeout(this.timer);
    this.parts?.disconnect();
    this.size?.disconnect();
    this.frame?.destroy();
    this.head?.el.remove();
    this.head = null;
    this.removeEventListener("keydown", this.onKey);
    document.removeEventListener("pointerdown", this.onDown);
  }

  attributeChangedCallback() {
    this.draw();
  }

  private side() {
    return this.getAttribute("side") === "left" ? "left" : "right";
  }

  private tabs() {
    return [...this.children].filter((c) => c.localName === "miralume-tab");
  }

  private current(): Element | null {
    const open = this.getAttribute("open");
    return open === null
      ? null
      : (this.tabs().find((t) => t.getAttribute("name") === open) ?? null);
  }

  private fit() {
    const width = this.canvas?.clientWidth ?? 0;
    this.toggleAttribute("data-narrow", width > 0 && width < NARROW);
  }

  private watch() {
    this.parts?.disconnect();
    this.parts?.observe(this, { childList: true });
    for (const tab of this.tabs())
      this.parts?.observe(tab, { attributeFilter: ["name", "label", "count"] });
    this.draw();
  }

  private onKey = (event: KeyboardEvent) => {
    const target = event.target as Element;
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (!target.closest("input, textarea, select")) this.close();
  };

  /** On a phone it is a drawer over the canvas: pressed beside, it goes. */
  private onDown = (event: PointerEvent) => {
    if (this.hasAttribute("data-narrow") && !event.composedPath().includes(this))
      this.open = null;
  };

  private close() {
    const at = this.tabs().indexOf(this.current()!);
    const focused = this.contains(document.activeElement);
    this.open = null;
    // What had the focus is hidden now.
    if (at >= 0 && focused) this.button(at);
  }

  private button(at: number) {
    this.head?.el.querySelectorAll<HTMLElement>("[role=tab]")[at]?.focus();
  }

  private draw() {
    if (!this.head) return;
    const tabs = this.tabs();
    const open = this.current();
    this.fold(open);
    for (const tab of tabs) {
      tab.setAttribute("role", "tabpanel");
      tab.setAttribute("aria-label", tab.getAttribute("label") ?? "");
      // Folding, the last one is still seen.
      if (open || this.dataset.state === "closed")
        tab.toggleAttribute("data-shown", tab === open);
    }
    this.head.render({ class: "dock-head" }, [
      h(
        "div",
        {
          class: "dock-tabs",
          role: "tablist",
          "aria-label": this.getAttribute("label"),
          onkeydown: (event: KeyboardEvent) => {
            const step =
              event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            event.preventDefault();
            const buttons = [...(event.currentTarget as Element).children];
            const at = buttons.indexOf(document.activeElement!);
            this.button((at + step + buttons.length) % buttons.length);
          },
        },
        tabs.map((tab, i) => {
          const count = tab.getAttribute("count");
          return h(
            "button",
            {
              type: "button",
              role: "tab",
              class: "dock-tab",
              "aria-selected": tab === open,
              tabindex: tab === open || (!open && i === 0) ? 0 : -1,
              onclick: () => {
                this.open =
                  tab === this.current() ? null : tab.getAttribute("name");
              },
            },
            [
              tab.getAttribute("label") ?? "",
              count && h("span", { class: "dock-count" }, [count]),
            ],
          );
        }),
      ),
      open &&
        h(
          "button",
          {
            type: "button",
            class: "dock-close",
            "aria-label": this.getAttribute("close-label") ?? "Close",
            onclick: () => this.close(),
          },
          [
            h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, [
              h("path", { d: CLOSE_ICON }),
            ]),
          ],
        ),
    ]);
    this.tell(open);
  }

  /** Closed, it folds up to its strip first. */
  private fold(open: Element | null) {
    const { state } = this.dataset;
    const to = (now: string) => {
      this.dataset.state = now;
      this.frame?.update({ side: this.side(), open: now !== "closed" });
    };
    if (open) {
      window.clearTimeout(this.timer);
      to("open");
    } else if (state === "open" && motionAllowed()) {
      to("closing");
      this.timer = window.setTimeout(() => {
        to("closed");
        this.draw();
      }, DOCK_FOLD_MS);
    } else if (state !== "closing") to("closed");
  }

  private tell(open: Element | null) {
    const { was, told } = this;
    this.was = open;
    this.told = true;
    // As it is put on the page, nothing has changed yet.
    if (!told || was === open) return;
    for (const tab of [was, open])
      if (tab)
        tell<MiralumeOpenChangeDetail>(
          tab.isConnected ? tab : this,
          "miralume-open-change",
          { tab: tab.getAttribute("name") ?? "", open: tab === open },
        );
  }
}

/** The panel with a tab of that name: in the sight's own canvas, else
 * elsewhere on the page. */
export function dockWith(name: string, canvas: Element): MiralumeDock | null {
  const tab = `miralume-dock > miralume-tab[name="${CSS.escape(name)}"]`;
  const found = canvas.querySelector(tab) ?? document.querySelector(tab);
  return (found?.parentElement as MiralumeDock | undefined) ?? null;
}

import { h, Root, type Child } from "./dom.ts";

/* The frame of a floating side panel: corners cut on a slant, a thin line
 * all round (the slants too, which a CSS border would lose to the
 * clip-path), and a thick glowing line on the side of the screen's edge. */

/** How far a corner is cut: the same open and closed, so that a corner
 * keeps its shape as the panel opens. */
const CUT = 10;
/** The height of the tabs' strip, under which the open panel's line runs. */
const HEAD = 40;

export type HudFrameOptions = {
  /** The side of the screen's edge; "bottom" for a phone's sheet. */
  side: "left" | "right" | "bottom";
  open: boolean;
};

/** Draws a panel's frame, and draws it again as the panel changes size. */
export class HudFrame {
  private options: HudFrameOptions;
  private readonly root: Root<SVGSVGElement>;
  private readonly made: boolean;
  private readonly observer: ResizeObserver | null = null;

  /** `target` is the panel, or an `<svg>` in it to draw in. */
  constructor(target: HTMLElement | SVGSVGElement, options: HudFrameOptions) {
    this.options = options;
    this.made = !(target instanceof SVGSVGElement);
    const svg = this.made
      ? document.createElementNS("http://www.w3.org/2000/svg", "svg")
      : (target as SVGSVGElement);
    if (this.made) target.append(svg);
    else svg.replaceChildren();
    this.root = new Root(svg);
    this.draw();
    const panel = svg.parentElement;
    if (panel && typeof ResizeObserver === "function") {
      this.observer = new ResizeObserver(() => this.draw());
      this.observer.observe(panel);
    }
  }

  /** Call it as the panel opens or closes, before the paint: the observer
   * tells a frame later, and the frame of the open panel would be drawn
   * once more over the closed one. */
  update(options: Partial<HudFrameOptions>) {
    this.options = { ...this.options, ...options };
    this.draw();
  }

  /** Stops following the panel's size, and takes off the `<svg>` it made
   * (one it was given stays as it is, for a panel that is closing). */
  destroy() {
    this.observer?.disconnect();
    if (this.made) this.root.el.remove();
  }

  private draw() {
    const { side, open } = this.options;
    const panel = this.root.el.parentElement;
    const w = panel?.clientWidth ?? 0;
    const height = panel?.clientHeight ?? 0;
    this.root.render(
      {
        class: "hud-frame",
        width: w,
        height,
        "aria-hidden": "true",
        focusable: "false",
      },
      w > 0 && height > 0 ? lines(side, open, w, height) : [],
    );
  }
}

function lines(
  side: HudFrameOptions["side"],
  open: boolean,
  w: number,
  height: number,
): Child[] {
  const c = CUT;
  // Drawn for the left panel; the right one is its mirror image. A sheet
  // has the left panel's corners, its thick line along the bottom.
  const x = (v: number) => (side === "right" ? w - v : v);
  const points = (list: [number, number][]) =>
    list.map(([px, py]) => `${x(px)},${py}`).join(" ");
  const gradient = `hud-fade-${side}`;
  return [
    h("defs", {}, [
      h(
        "linearGradient",
        {
          id: gradient,
          x1: side === "right" ? 1 : 0,
          x2: side === "right" ? 0 : 1,
        },
        [
          h("stop", { offset: "0", style: { "stop-color": "var(--neon)" } }),
          h("stop", {
            offset: "1",
            style: { "stop-color": "var(--neon)", "stop-opacity": "0" },
          }),
        ],
      ),
    ]),
    h("polygon", {
      class: "hud-outline",
      points: points([
        [c, 0],
        [w, 0],
        [w, height - c],
        [w - c, height],
        [0, height],
        [0, c],
      ]),
    }),
    open &&
      side !== "bottom" &&
      h("line", {
        x1: 0,
        y1: HEAD,
        x2: w,
        y2: HEAD,
        stroke: `url(#${gradient})`,
      }),
    h("polyline", {
      class: "hud-bracket",
      points: points([
        [w - 22, 6],
        [w - 6, 6],
        [w - 6, 22],
      ]),
    }),
    h("polyline", {
      class: "hud-edge",
      points: points(
        side === "bottom"
          ? [
              [0, height],
              [w - c, height],
              [w, height - c],
              [w, height - c - 28],
            ]
          : [
              [c + 28, 0],
              [c, 0],
              [0, c],
              [0, height],
            ],
      ),
    }),
  ];
}

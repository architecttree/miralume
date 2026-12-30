import { h, Root, type Child } from "./dom.ts";
import {
  DOC_LINE,
  LEADER_DOT_MS,
  NAME_HEIGHT,
  docShown,
  leaderGeometry,
  writing,
  type SightTitle,
  type Writing,
} from "./leader.ts";
import type { SightGeometry } from "./geometry.ts";
import { motionAllowed } from "./motion.ts";
import type { Box } from "./types.ts";

/** The button to the properties: like the sight's, a little smaller; on
 * a phone big enough for a finger. */
const BUTTON = 30;
const BUTTON_NARROW = 40;
/** Three lines, as the panel's rows. */
const DETAILS_ICON = "M5 7h14M5 12h9M5 17h12";

export type LeaderOptions = {
  g: SightGeometry;
  view: { w: number; h: number };
  title: SightTitle;
  narrow: boolean;
  avoid: Box[];
  /** How far above the ring's middle it folds back at least. */
  clear?: number;
  /** The name of the button to the details. */
  detailsLabel?: string;
  /** Opens the element's details, from a button past the line's end;
   * none, no button. */
  onDetails?: () => void;
};

/** The leader line of the sight: drawn out after the sight, the name and
 * the description written along it a character at a time; let go of, the
 * text is taken back from its end and the line draws back into the sight.
 * On another node it is another leader. */
export class SightLeader {
  private options: LeaderOptions;
  private readonly root: Root;
  /** How long it waits for the sight: its drawing, or its glide. */
  private readonly wait: number;
  private readonly made = performance.now();
  /** As wide as the longer of the two, as the browser sets them. */
  private width = 0;
  /** What is written now; null, all of it. */
  private now: Writing | null;
  private frame = 0;

  constructor(el: Element, options: LeaderOptions, wait: number) {
    this.options = options;
    this.wait = wait;
    this.root = new Root(el);
    const { name, doc } = this.texts();
    this.now = motionAllowed() ? writing(-wait, name, doc) : null;
    this.draw();
    this.measure();
    // Only the first writing waits for the sight; a changed text is written
    // again at once.
    this.write(wait);
  }

  /** Whether any of it has shown yet: if not, there is nothing to take
   * back as it goes. */
  get shown(): boolean {
    return performance.now() - this.made >= this.wait;
  }

  update(options: LeaderOptions) {
    const was = this.texts();
    const { narrow } = this.options;
    this.options = options;
    const { name, doc } = this.texts();
    const changed = was.name !== name || was.doc !== doc;
    this.draw();
    if (changed || narrow !== options.narrow) this.measure();
    if (changed) this.write(0);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
  }

  private texts() {
    const { title, narrow } = this.options;
    return { name: title.name, doc: docShown(title.doc, narrow) };
  }

  private measure() {
    const texts = this.root.el.firstElementChild?.children ?? [];
    const width = Math.max(
      0,
      ...[...texts].map((text) => text.getBoundingClientRect().width),
    );
    if (width === this.width) return;
    this.width = width;
    this.draw();
  }

  /** Writes the texts, a frame at a time; all at once where motion is to
   * be reduced. */
  private write(delay: number) {
    cancelAnimationFrame(this.frame);
    if (!motionAllowed()) return;
    const { name, doc } = this.texts();
    let started: number | null = null;
    const tick = (time: number) => {
      started ??= time;
      this.now = writing(time - started - delay, name, doc);
      this.draw();
      if (!this.now.done) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private draw() {
    const { g, view, narrow, avoid, clear, detailsLabel, onDetails } =
       this.options;
    const { name, doc } = this.texts();
    const written: Writing = this.now ?? {
      name,
      doc,
      cursor: null,
      glyph: false,
      done: true,
    };
    const lines = doc ? (narrow ? 1 : 2) : 0;
    const button = onDetails ? (narrow ? BUTTON_NARROW : BUTTON) : 0;
    const label = { w: this.width, lines };
    const l = leaderGeometry(g, view, label, narrow, avoid, button, clear);
    const icon = l?.button ? Math.round(l.button.size * 0.55) : 0;
    this.root.render(
      {
        class: `sight-leader sight-leader-${l?.side ?? "right"}${l?.fold ? " sight-leader-fold" : ""}${narrow ? " sight-leader-narrow" : ""}`,
        role: "note",
        "aria-label": doc ? `${name}: ${doc}` : name,
        style: {
          "--leader-delay": `${this.wait}ms`,
          "--leader-line-delay": `${this.wait + LEADER_DOT_MS}ms`,
        },
      },
      [
        h("div", { class: "sight-leader-measure", "aria-hidden": "true" }, [
          h("span", { class: "sight-leader-name" }, [name]),
          doc !== "" && h("span", { class: "sight-leader-text" }, [doc]),
        ]),
        l &&
          h("svg", { class: "sight-leader-wire", "aria-hidden": "true" }, [
            h("polyline", {
              class: "sight-leader-line",
              points: `${l.start.x},${l.start.y} ${l.knee.x},${l.knee.y} ${l.end.x},${l.end.y}`,
              pathLength: 1,
            }),
            h("circle", {
              class: "sight-leader-dot",
              cx: l.start.x,
              cy: l.start.y,
              r: 3,
              style: { "transform-origin": `${l.start.x}px ${l.start.y}px` },
            }),
            h("line", {
              class: "sight-leader-tick",
              x1: l.end.x,
              y1: l.end.y - 4,
              x2: l.end.x,
              y2: l.end.y + 4,
            }),
          ]),
        l &&
          h(
            "div",
            {
              class: "sight-leader-name",
              "aria-hidden": "true",
              style: {
                left: l.text.x,
                top: l.knee.y - NAME_HEIGHT,
                width: l.text.width,
                height: NAME_HEIGHT,
              },
            },
            writtenText(written.name, written, "name"),
          ),
        l &&
          doc !== "" &&
          h(
            "div",
            {
              class: "sight-leader-doc",
              "aria-hidden": "true",
              style: {
                left: l.text.x,
                top: l.knee.y + 5,
                width: l.text.width,
                "max-height": lines * DOC_LINE,
              },
            },
            writtenText(written.doc, written, "doc"),
          ),
        l?.button &&
          h(
            "button",
            {
              type: "button",
              class: "sight-leader-button",
              "aria-label": detailsLabel,
              title: detailsLabel,
              style: {
                left: l.button.x - l.button.size / 2,
                top: l.button.y - l.button.size / 2,
                width: l.button.size,
                height: l.button.size,
              },
              // Not the canvas's: no long press, no panning.
              onpointerdown: (event: Event) => event.stopPropagation(),
              onclick: () => this.options.onDetails?.(),
            },
            [
              h(
                "svg",
                {
                  viewBox: "0 0 24 24",
                  width: icon,
                  height: icon,
                  "aria-hidden": "true",
                  focusable: "false",
                },
                [h("path", { d: DETAILS_ICON })],
              ),
            ],
          ),
      ],
    );
  }
}

/** A text as far as it is written: the head glows while it is written,
 * the cursor after it. */
function writtenText(
  text: string,
  at: Writing,
  which: "name" | "doc",
): Child[] {
  const writingHere = at.cursor === which && !at.done;
  const chars = [...text];
  const head = writingHere ? chars.pop() : undefined;
  return [
    chars.join(""),
    head !== undefined &&
      h(
        "span",
        { class: at.glyph ? "sight-leader-glyph" : "sight-leader-hot" },
        [head],
      ),
    at.cursor === which && h("span", { class: "sight-leader-cursor" }),
  ];
}

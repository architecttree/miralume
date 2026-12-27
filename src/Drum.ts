import { h, Root } from "./dom.ts";

/** The height of one place on the drum, in pixels (styles.css). */
const ITEM = 30;

let drums = 0;

export type DrumItem = { key: string; label: string; bad?: boolean };

export type DrumOptions = {
  label: string;
  /** A place marked `bad` is red, and so is the window while it is chosen. */
  items: DrumItem[];
  index: number;
  onChange?: (index: number) => void;
  /** Whether it waits for `update({ index })` to take a choice, as a React
   * component does; else it takes it at once. */
  controlled?: boolean;
};

/** A reel like a slot machine's (of types, or of the ends of a
 * connection): wheel, swipe and the arrow keys turn it one place at a time
 * (scroll snapping); the place in the window is the one chosen. */
export class Drum {
  private options: DrumOptions;
  private readonly root: Root;
  private readonly id = `miralume-drum-${++drums}`;
  private reel!: HTMLElement;
  /** Where the reel is, in places, as it turns. */
  private pos: number;
  /** Whether the reel itself, turned by hand, made the choice. */
  private turning = false;
  /** The place the reel is gliding to after a key or a tap: the places it
   * passes on the way are not chosen (they undid quick key presses). */
  private aiming: number | null = null;

  /** Turns `el`, an empty element on the page, into a drum. */
  constructor(el: HTMLElement, options: DrumOptions) {
    this.options = options;
    this.pos = options.index;
    el.replaceChildren();
    this.root = new Root(el);
    this.draw();
    this.reel.scrollTop = options.index * ITEM;
  }

  get index(): number {
    return this.options.index;
  }

  update(options: Partial<DrumOptions>) {
    const was = this.options.index;
    this.options = { ...this.options, ...options };
    if (this.options.index !== was) this.turn();
    this.draw();
  }

  /** Brings the reel to the place chosen, unless it is there already. */
  private turn() {
    const { index } = this.options;
    if (this.turning) {
      this.turning = false;
    } else if (typeof this.reel.scrollTo === "function") {
      this.aiming = index;
      this.reel.scrollTo({ top: index * ITEM, behavior: "smooth" });
    } else this.pos = index;
  }

  private choose(index: number) {
    const { controlled, onChange } = this.options;
    if (!controlled) this.update({ index });
    onChange?.(index);
  }

  private clamp(index: number) {
    return Math.min(Math.max(index, 0), this.options.items.length - 1);
  }

  private onKeyDown = (event: KeyboardEvent) => {
    const step =
      event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    this.choose(this.clamp(this.options.index + step));
  };

  private onScroll = () => {
    // Taken off the page, the reel is back at the top: nobody chose that.
    // The scroll to its first place can come this late (in React's
    // StrictMode, which makes a drum twice).
    if (!this.reel.isConnected) return;
    this.pos = this.reel.scrollTop / ITEM;
    if (this.aiming !== null) {
      if (Math.abs(this.pos - this.aiming) < 0.05) this.aiming = null;
    } else {
      const at = this.clamp(Math.round(this.pos));
      if (at !== this.options.index) {
        this.turning = true;
        this.choose(at);
      }
    }
    this.draw();
  };

  private draw() {
    const { label, items, index } = this.options;
    // A finger or the wheel takes the reel over.
    const take = () => {
      this.aiming = null;
    };
    this.root.render(
      {
        role: "listbox",
        "aria-label": label,
        "aria-activedescendant": `${this.id}-${index}`,
        tabindex: 0,
        class: `sight-drum${items[index]?.bad ? " sight-drum-bad" : ""}`,
        onkeydown: this.onKeyDown,
      },
      [
        h("div", { class: "sight-drum-window", "aria-hidden": "true" }),
        h(
          "div",
          {
            class: "sight-drum-reel",
            mount: (el) => {
              this.reel = el as HTMLElement;
            },
            onpointerdown: take,
            ontouchstart: take,
            onwheel: take,
            onscroll: this.onScroll,
          },
          items.map((item, i) =>
            h(
              "div",
              {
                key: item.key,
                id: `${this.id}-${i}`,
                role: "option",
                "aria-selected": i === index,
                class: `sight-drum-item${item.bad ? " sight-drum-item-bad" : ""}`,
                style: { "--k": Math.max(-3, Math.min(3, i - this.pos)) },
                onclick: () => this.choose(i),
              },
              [item.label],
            ),
          ),
        ),
      ],
    );
  }
}

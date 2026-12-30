import { dockWith, MiralumeDock, type MiralumeOpenChangeDetail } from "./dock.ts";
import { Base, NARROW, positioned, tell } from "./element.ts";
import { Sight, type SightOpen, type SightOptions, type SightSlot } from "./Sight.ts";
import type {
  Box,
  DataAttributes,
  SightBadge,
  SightButton,
  SightFormLabels,
  SightGauge,
  SightState,
} from "./types.ts";

/* The sight written in HTML: `<miralume-sight for="id">`, with its parts
 * inside, each in the slot its `slot` names. The parts are only read, never
 * shown; `Sight` draws them. What is done with them comes as events, from
 * the part, that bubble. */

/** The slots there are, and the parts each takes. */
const BUTTONS = [
  "miralume-button",
  "miralume-toggle",
  "miralume-menu",
  "miralume-form",
  "miralume-popup",
];
const SLOTS: Record<string, string[]> = {
  left: BUTTONS,
  right: BUTTONS,
  top: BUTTONS,
  bottom: BUTTONS,
  leader: ["miralume-title"],
  corner: ["miralume-badge"],
  ring: ["miralume-gauge"],
};

const ICONS = {
  button: "M5 12h14M13 6l6 6-6 6",
  menu: "M5 7h14M5 12h14M5 17h14",
  form: "M12 5v14M5 12h14",
  popup: "M5 5h14v14H5zM5 9h14",
};

export { MiralumeDock, type MiralumeOpenChangeDetail };

export type MiralumePickDetail = {
  slot: string;
  /** The `value` of what was pressed; "details" for the leader's button. */
  value: string;
  /** What a toggle is now. */
  pressed?: boolean;
  /** What the sight is on. */
  target: Element;
};

export type MiralumeAddDetail = {
  slot: string;
  name: string;
  /** The `value` of the type chosen, "" for none; null with `typed` the
   * name typed for "other…". */
  type: string | null;
  typed: string;
  /** The `value` of the button chosen, in a form that has some. */
  mode?: string;
  target: Element;
};

export type MiralumeTargetDetail = {
  /** What the sight is on now, and what it was on; null, nothing. */
  target: Element | null;
  previous: Element | null;
};

declare global {
  interface HTMLElementTagNameMap {
    "miralume-sight": MiralumeSight;
    "miralume-dock": MiralumeDock;
  }
  interface HTMLElementEventMap {
    "miralume-pick": CustomEvent<MiralumePickDetail>;
    "miralume-add": CustomEvent<MiralumeAddDetail>;
    "miralume-target": CustomEvent<MiralumeTargetDetail>;
    "miralume-open-change": CustomEvent<MiralumeOpenChangeDetail>;
  }
}

/** What the parts say, but for where the sight goes. */
type Said = Pick<
  SightOptions,
  
  | "left"
  | "right"
  | "top"
  | "bottom"
  | "badge"
  | "gauge"
  | "title"
  | "onOpenDetails"
  | "labels"

>;

/** `Sight` round the element whose id is `for`, followed as it moves. Put it
 * in the canvas, a positioned box, outside what zooms. */
export class MiralumeSight extends Base {
  /** Draws more round the ring; see `SightOptions`. */
  decorate: SightOptions["decorate"];

  private given: Element | null = null;
  /** What the sight is drawn in, an element of its own in this one. */
  private box: HTMLElement | null = null;
  private sight: Sight | null = null;
  private on: Element | null = null;
  private open: SightOpen = null;
  /** The part of each slot. */
  private parts = new Map<string, Element>();
  private said: Said | null = null;
  /** Where everything was when last drawn. */
  private drawn = "";
  private canvas: HTMLElement | null = null;
  private home: Node | null = null;
  private observer: MutationObserver | null = null;
  private frame = 0;

  /** The element it is on, for one without an id; it goes before `for`. */
  get target(): Element | null {
    if (this.given) return this.given;
    const id = this.getAttribute("for");
    const root = this.getRootNode() as Document | ShadowRoot;
    return id ? (root.getElementById?.(id) ?? null) : null;
  }

  set target(target: Element | null) {
    this.given = target;
    this.follow();
  }

  /** Closes the menu, the form or the popup that is open. */
  close() {
    this.sight?.close();
  }

  connectedCallback() {
    // Set before this was defined, it is the element's own: over the setter.
    if (Object.hasOwn(this, "target")) {
      const { target } = this;
      delete (this as { target?: unknown }).target;
      this.given = target;
    }
    this.home = this.parentNode;
    this.canvas = positioned(this);
    this.box = document.createElement("div");
    this.box.style.display = "contents";
    this.append(this.box);
    this.observer = new MutationObserver(() => this.changed());
    this.changed();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.observer?.disconnect();
    // This is off the page already: the sight fades where this was.
    if (this.sight && this.box && this.home?.isConnected) {
      this.home.appendChild(this.box);
      this.leave(this.box);
    } else this.leave();
    this.box?.remove();
    this.box = null;
  }

  /** The parts, or this one's attributes, are not what they were. */
  private changed() {
    this.said = null;
    // Each part and not this: the sight itself is drawn in here.
    this.observer?.disconnect();
    this.observer?.observe(this, { childList: true, attributes: true });
    for (const part of this.children)
      if (part !== this.box)
        this.observer?.observe(
          part,
          // What is in a popup is the app's, and the sight shows it.
          part.localName === "miralume-popup"
            ? { attributeFilter: ["slot", "label", "icon"] }
            : {
                attributes: true,
                characterData: true,
                childList: true,
                subtree: true,
              },
        );
    this.follow();
  }

  /** Looks each frame where the target is, as no event tells that it has
   * moved; with nothing to be on, it does not look. */
  private follow() {
    if (this.frame || !this.box) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
      if (this.given || this.getAttribute("for")) this.follow();
    });
  }

  private draw() {
    const { target, canvas } = this;
    const at = target?.isConnected ? target.getBoundingClientRect() : null;
    // Not on the page, or not shown.
    if (!target || !canvas || !at || (!at.width && !at.height)) {
      this.leave();
      return;
    }
    const c = canvas.getBoundingClientRect();
    const place = (b: DOMRect): Box => ({
      x: b.left - c.left - canvas.clientLeft,
      y: b.top - c.top - canvas.clientTop,
      w: b.width,
      h: b.height,
    });
    const boxes = (name: string) => {
      const selector = this.getAttribute(name);
      return selector
        ? [...document.querySelectorAll(selector)].map((el) =>
            place(el.getBoundingClientRect()),
          )
        : [];
    };
    // The leader line keeps off the panels, and its button goes while the
    // tab it opens shows.
    const docks = [...canvas.querySelectorAll("miralume-dock")];
    const opens = this.querySelector("miralume-title")?.getAttribute("opens");
    const shows = !!opens && dockWith(opens, canvas)?.open === opens;
    const view = { w: canvas.clientWidth, h: canvas.clientHeight };
    const where = {
      rect: place(at),
      view,
      avoid: boxes("avoid"),
      covers: [
        ...boxes("covers"),
        ...docks.map((dock) => place(dock.getBoundingClientRect())),
      ],
    };
    const drawn = JSON.stringify([where, shows]);
    if (this.said && target === this.on && drawn === this.drawn) return;
    this.drawn = drawn;
    this.said ??= this.read();
    const id = target.id || nameOf(target);
    const narrow = this.getAttribute("narrow");
    const options: SightOptions = {
      ...where,
      ...this.said,
      onOpenDetails: shows ? undefined : this.said.onOpenDetails,
      id,
      port: this.hasAttribute("small") ? id : null,
      narrow: narrow === null ? view.w < NARROW : narrow !== "false",
      decorate: this.decorate && ((...all) => this.decorate?.(...all)),
      onOpenChange: (open) => this.opened(open),
    };
    if (this.sight) this.sight.update(options);
    else this.sight = new Sight(this.box!, options);
    this.goes(target);
  }

  private leave(within?: Element) {
    const { sight } = this;
    this.sight = null;
    sight?.close();
    sight?.destroy(within);
    this.goes(null);
  }

  private goes(target: Element | null) {
    const previous = this.on;
    this.on = target;
    if (target !== previous)
      tell<MiralumeTargetDetail>(this, "miralume-target", { target, previous });
  }

  private read(): Said {
    this.parts.clear();
    for (const part of this.children) {
      if (part === this.box) continue;
      const slot = part.getAttribute("slot") ?? "";
      if (!SLOTS[slot]?.includes(part.localName))
        console.warn(
          `miralume: <${part.localName}> does not go in the slot "${slot}"`,
        );
      else if (this.parts.has(slot))
        console.warn(`miralume: the slot "${slot}" takes one part`);
      else this.parts.set(slot, part);
    }
    const title = this.parts.get("leader");
    const name = title?.getAttribute("name") ?? "";
    const details = title?.getAttribute("details");
    return {
      left: this.button("left"),
      right: this.button("right"),
      top: this.button("top"),
      bottom: this.button("bottom"),
      badge: badgeOf(this.parts.get("corner")),
      gauge: gaugeOf(this.parts.get("ring")),
      title: title ? { name, doc: textOf(title) } : null,
      onOpenDetails: details
        ? () => this.picked("leader", "details", title!)
        : undefined,
      labels: {
        sight: this.getAttribute("label") ?? name,
        details: details ?? undefined,
      },
    };
  }

  private button(slot: SightSlot): SightButton | null {
    const part = this.parts.get(slot);
    if (!part) return null;
    const label = part.getAttribute("label") ?? "";
    const icon = part.getAttribute("icon");
    const data = dataOf(part);
    if (part.localName === "miralume-button")
      return {
        kind: "action",
        label: label || textOf(part),
        icon: icon ?? ICONS.button,
        data,
        onClick: () => 
          this.picked(slot, part.getAttribute("value") ?? "", part),
      };
    if (part.localName === "miralume-toggle")
      return {
        kind: "toggle",
        label,
        icon: icon ?? ICONS.button,
        data,
        pressed: part.hasAttribute("pressed"),
        onToggle: (pressed) => {
          part.toggleAttribute("pressed", pressed);
          this.picked(slot, part.getAttribute("value") ?? "", part, pressed);
        },
      };
    if (part.localName === "miralume-popup")
      return {
        kind: "popup",
        label,
        icon: icon ?? ICONS.popup,
        data,
        el: part as HTMLElement,
      };
    const buttons = [...part.querySelectorAll("button")];
    if (part.localName === "miralume-menu")
      return {
        kind: "menu",
        label,
        title: part.getAttribute("heading") ?? label,
        icon: icon ?? ICONS.menu,
        data,
        items: buttons.map((button) => {
          const { count, countLabel } = button.dataset;
          return {
            key: button.value,
            label: textOf(button),
            count: count ? Number(count) : undefined,
            countLabel,
            disabled: button.disabled,
            danger: button.hasAttribute("data-danger"),
            data: dataOf(button),
          };
        }),
        onPick: (value) =>
          this.picked(
            slot,
            value,
            buttons.find((button) => button.value === value) ?? part,
          ),
      };
    const types = [...part.querySelectorAll("option")];
    return {
      kind: "form",
      label,
      icon: icon ?? ICONS.form,
      data,
      types: types.map((o) => ({ key: o.value, label: textOf(o) })),
      initial: types.find((o) => o.defaultSelected)?.value ?? "",
      other: part.hasAttribute("other-label"),
      labels: formLabels(part),
      modes: buttons.length
        ? buttons.map((button) => ({
            key: button.value,
            label: textOf(button),
            suffix: button.dataset.suffix,
          }))
        : undefined,
      onAdd: (name, type, typed, mode) =>
        tell<MiralumeAddDetail>(part, "miralume-add", {
          slot,
          name,
          type,
          typed,
          mode,
          target: this.on!,
        }),
    };
  }

  /** `by` is the part, or the menu's item, that was pressed. */
  private picked(
    slot: string,
    value: string,
    by: Element,
    pressed?: boolean,
  ) {
    const target = this.on;
    if (!target) return;
    tell<MiralumePickDetail>(this.parts.get(slot) ?? this, "miralume-pick", {
      slot,
      value,
      ...(pressed !== undefined && { pressed }),
      target,
    });
    const opens = by.getAttribute("opens") ?? by.getAttribute("data-opens");
    const dock = opens && this.canvas && dockWith(opens, this.canvas);
    if (dock) dock.open = opens;
  }

  private opened(open: SightOpen) {
    const was = this.open;
    this.open = open;
    for (const slot of [was, open])
      if (slot)
        tell<MiralumeOpenChangeDetail>(
          this.parts.get(slot) ?? this,
          "miralume-open-change",
          { slot, open: slot === open },
        );
  }
}

/** Names for targets without an id, to tell one from another. */
const names = new WeakMap<Element, string>();
let named = 0;

function nameOf(target: Element): string {
  const name = names.get(target) ?? `miralume-target-${++named}`;
  names.set(target, name);
  return name;
}

const textOf = (el: Element) =>
  (el.textContent ?? "").replace(/\s+/g, " ").trim();

/** The part's `data-*` attributes, for the button drawn for it. */
function dataOf(el: Element): DataAttributes {
  return Object.fromEntries(
    [...el.attributes]
      .filter((a) => a.name.startsWith("data-"))
      .map((a) => [a.name, a.value]),
  );
}

function stateOf(part: Element): SightState | undefined {
  const state = part.getAttribute("state");
  return state === "ok" || state === "warn" || state === "error"
    ? state
    : undefined;
}

function badgeOf(part: Element | undefined): SightBadge | null {
  const text = part && textOf(part);
  return part && text
    ? {
        text,
        label: part.getAttribute("label") ?? undefined,
        state: stateOf(part),
      }
    : null;
}

function gaugeOf(part: Element | undefined): SightGauge | null {
  const value = parseFloat(part?.getAttribute("value") ?? "");
  return part && !Number.isNaN(value)
    ? { value, label: part.getAttribute("label") ?? "", state: stateOf(part) }
    : null;
}

function formLabels(form: Element): SightFormLabels {
  const label = (name: string, otherwise: string) =>
    form.getAttribute(`${name}-label`) ?? otherwise;
  return {
    name: label("name", "Name"),
    type: label("type", "Type"),
    none: label("none", "None"),
    other: label("other", ""),
    typeName: label("type-name", "Type name"),
    typeNameHint: form.getAttribute("type-name-hint") ?? undefined,
    add: label("add", "Add"),
    modes: label("modes", "Kind"),
  };
}

if (globalThis.customElements && !customElements.get("miralume-sight")) {
  // The panels first: the sight reads which tab is open.
  customElements.define("miralume-dock", MiralumeDock);
  customElements.define("miralume-sight", MiralumeSight);
}

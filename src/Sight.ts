import { h, Root, type Child, type VNode } from "./dom.ts";
import {
  arcPath,
  BADGE_HEIGHT,
  badgePlace,
  railColumn,
  railLayout,
  sightGeometry,
  type SightGeometry,
  type SightSlot,
} from "./geometry.ts";
import type { SightTitle } from "./leader.ts";
import {
  LEADER_LEAVE_MS,
  motionAllowed,
  SIGHT_LEADER_WAIT_MS,
  SIGHT_LEAVE_MS,
  SIGHT_MENU_LEAVE_MS,
} from "./motion.ts";
import { hidePopup, SightPopupPanel } from "./popup.ts";
import { Sheet } from "./Sheet.ts";
import { SightFormPanel } from "./SightForm.ts";
import { SightLeader, type LeaderOptions } from "./SightLeader.ts";
import type {
  Box,
  SightBadge,
  SightButton,
  SightGauge,
  SightLabels,
  SightMenu,
} from "./types.ts";

/** How long the leader line waits for the sight: to be drawn (styles.css
 * `.sight-arc`), or to glide to another node. */
const LEADER_AFTER_DRAW_MS = 440;
const LEADER_AFTER_GLIDE_MS = 220;

export type { SightSlot };

const SLOTS: SightSlot[] = ["right", "left", "top", "bottom"];

/** The slot whose menu, form or popup is open, if one is. */
export type SightOpen = SightSlot | null;

export type SightOptions = {
  /** What it is on (data-sight-node). */
  id: string;
  /** The part of it the sight is on, if it is on one, such as a port:
   * drawn small round it (data-sight-port). */
  port?: string | null;
  /** The place it is round. */
  rect: Box;
  /** The canvas's size on the screen. */
  view: { w: number; h: number };
  left?: SightButton | null;
  right?: SightButton | null;
  /** Above and below the ring; not on a port. */
  top?: SightButton | null;
  bottom?: SightButton | null;
  /** At the arc's opening; not on a port. */
  badge?: SightBadge | null;
  /** Outside the arc. */
  gauge?: SightGauge | null;
  /** Its name and description, written along the leader line; none
   * without a name. */
  title?: SightTitle | null;
  /** Opens its details, from a button at the leader line's end. */
  onOpenDetails?: () => void;
  /** What the buttons keep off (a button floating over the canvas). */
  avoid?: Box[];
  /** What else the leader line keeps off (panels over the canvas). */
  covers?: Box[];
  /** On a phone: buttons for a finger, and menus as sheets. */
  narrow?: boolean;
  labels: SightLabels;
  /** Draws more round the ring, in an SVG over the canvas, each time the
   * sight is drawn; not while the ring is not drawn (zoomed in past the
   * canvas). What it put in `svg` before is still there. */
  decorate?: (svg: SVGSVGElement, g: SightGeometry, open: SightOpen) => void;
  /** Told as a menu or a form opens or closes. */
  onOpenChange?: (open: SightOpen) => void;
};

/** The sight round `rect`: a ring with a 270-degree arc, a button on each
 * side and a leader line. It goes in `canvas`, a positioned box over the
 * canvas and of its size, outside what zooms, so that it keeps its size at
 * any zoom. */
export class Sight {
  private options: SightOptions;
  private readonly root: Root;
  private g!: SightGeometry;
  private open: SightOpen = null;
  private el: HTMLElement | null = null;
  private decoration: SVGSVGElement | null = null;
  private leader: SightLeader | null = null;
  private form: SightFormPanel | null = null;
  private popup: SightPopupPanel | null = null;
  /** A phone's sheet, put over the whole screen outside the canvas. */
  private sheet: { of: Sheet; root: Root } | null = null;
  /** Where the sight was last drawn, and on which node. */
  private drawn: { on: string; cx: number; cy: number } | null = null;

  constructor(canvas: Element, options: SightOptions) {
    this.options = options;
    this.root = new Root(canvas);
    this.draw();
  }

  /** Changes what is given and keeps the rest: call it with `rect` as the
   * canvas is panned, with `id` as well to glide to another node. */
  update(options: Partial<SightOptions>) {
    const was = this.on();
    this.options = { ...this.options, ...options };
    this.draw();
    // A new node, a new sight.
    if (this.on() !== was) this.close();
  }

  /** Closes what is open. */
  close() {
    this.setOpen(null);
  }

  /** Takes the sight off: it grows and fades. When the element it is in is
   * itself taken off, pass that as `within`: it fades in its place. */
  destroy(within?: Element) {
    this.listen(false);
    this.popup?.close();
    this.popup = null;
    this.root.clear(within);
    this.sheet?.of.destroy();
    this.sheet = null;
  }

  private on() {
    return `${this.options.id}|${this.options.port ?? ""}`;
  }

  private setOpen(open: SightOpen) {
    const was = this.open;
    if (open === was) return;
    // What had the focus is hidden now.
    const back = !open && this.popup?.el.contains(document.activeElement);
    this.open = open;
    this.form = null;
    this.listen(open !== null);
    this.draw();
    this.popup?.focus();
    if (back)
      this.el
        ?.querySelector<HTMLElement>(`[data-sight-slot=${was}]`)
        ?.focus({ preventScroll: true });
    this.options.onOpenChange?.(open);
  }

  private listen(on: boolean) {
    // Adding again what is there does nothing.
    const change = on ? "addEventListener" : "removeEventListener";
    window[change]("keydown", this.onKey as EventListener);
    document[change]("pointerdown", this.onDown as EventListener);
  }

  private onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") this.close();
  };

  private onDown = (event: PointerEvent) => {
    const target = event.target as Node;
    const own = [this.el, this.sheet?.of.el, this.popup?.el];
    if (!own.some((el) => el?.contains(target))) this.close();
  };

  private draw() {
    const {
      id,
      port,
      rect,
      view,
      badge,
      gauge,
      title,
      onOpenDetails,
      avoid = [],
      covers = [],
      narrow = false,
      labels,
      decorate,
    } = this.options;
    const { open } = this;
    const g = sightGeometry(rect, view, narrow, avoid, Boolean(port));
    this.g = g;
    const on = this.on();

    const buttons = this.buttons();
    const menu = open && buttons[open];
    let opened: Child[] = [];
    if (open && menu?.kind === "menu")
      opened = [this.menuView(menu, open, narrow, view)];
    const words = menu?.kind === "form" && (menu.labels ?? labels.form);
    if (open && menu?.kind === "form" && words) {
      const options = { g, view, narrow, labels: words, form: menu, from: open };
      this.form ??= new SightFormPanel(options, () => this.draw());
      opened = this.form.view(options);
    }
    const wire = this.showPopup(buttons, g, view, narrow);
    if (wire)
      opened = [
        h(
          "svg",
          {
            key: "popup-wire",
            class: "sight-wires",
            "aria-hidden": "true",
            leave: SIGHT_MENU_LEAVE_MS,
          },
          [
            h("path", {
              class: "sight-wire",
              d: wire,
              style: { "--len": 600, "--d": "0ms" },
            }),
          ],
        ),
      ];

    const mark = g.ring && !port && badge ? badgePlace(g) : null;

    const written: LeaderOptions | null =
      title?.name && !port && !open
        ? {
            g,
            view,
            title,
            narrow,
            avoid: [
              ...avoid,
              ...covers,
              // About as wide as it is; its text is not measured.
              ...(mark && badge
                ? [
                    {
                      x: mark.x,
                      y: mark.y - BADGE_HEIGHT / 2,
                      w: Math.min(20 + 12 * badge.text.length, 140),
                      h: BADGE_HEIGHT,
                    },
                  ]
                : []),
            ],
            clear: Math.max(
              buttons.top ? g.r + g.size / 2 + 2 : 0,
              gauge ? g.arc + GAUGE_OUT + 6 : 0,
            ),
            detailsLabel: labels.details,
            onDetails: onOpenDetails,
          }
        : null;
    const wait = this.drawn ? LEADER_AFTER_GLIDE_MS : LEADER_AFTER_DRAW_MS;
    // Another node's leader is made below; the last one leaves as it was.
    if (written && this.drawn?.on === on) this.leader?.update(written);

    this.root.render({}, [
      h(
        "div",
        {
          key: "sight",
          class: `target-sight${port ? " target-sight-port" : ""}${written ? " with-leader" : ""}`,
          style: { "--cx": `${g.cx}px`, "--cy": `${g.cy}px` },
          role: "group",
          "aria-label": labels.sight,
          "data-sight-node": id,
          "data-sight-port": port,
          // With a leader line, it waits for the line's text to go.
          leave: SIGHT_LEAVE_MS + SIGHT_LEADER_WAIT_MS,
          // Not the canvas's: no long press, no panning.
          onpointerdown: (event: Event) => event.stopPropagation(),
          mount: (el) => {
            this.el = el as HTMLElement;
          },
        },
        [
          g.ring && ringView(g),
          g.ring &&
            decorate &&
            h(
              "svg",
              {
                class: "sight-decoration",
                mount: (el) => {
                  this.decoration = el as SVGSVGElement;
                  return () => {
                    this.decoration = null;
                  };
                },
              },
              null,
            ),
          g.ring && gauge && gaugeView(g, gauge),
          mark &&
            badge &&
            h(
              "div",
              {
                key: "badge",
                class: `sight-badge${badge.state ? ` sight-${badge.state}` : ""}`,
                role: badge.label ? "img" : null,
                "aria-label": badge.label,
                title: badge.label,
                style: { left: mark.x, top: mark.y - BADGE_HEIGHT / 2 },
              },
              [badge.text],
            ),
          ...SLOTS.map((slot) => {
            const button = buttons[slot];
            return button && this.buttonView(button, slot);
          }),
          ...(narrow ? [] : opened),
        ],
      ),
      written &&
        h(
          "div",
          {
            key: `leader:${on}`,
            leave: () => (this.leader?.shown ? LEADER_LEAVE_MS : 0),
            mount: (el) => {
              const leader = new SightLeader(el, written, wait);
              this.leader = leader;
              return () => leader.destroy();
            },
          },
          null,
        ),
    ]);
    if (!written) this.leader = null;

    this.drawSheet(narrow ? opened : []);
    this.glide(on, g);
    if (this.decoration) decorate?.(this.decoration, g, open);
  }

  /** The buttons there are; a port's ring has room for two. */
  private buttons(): Partial<Record<SightSlot, SightButton | null>> {
    const { left, right, top, bottom, port } = this.options;
    return port ? { left, right } : { left, right, top, bottom };
  }

  /** Shows the popup that is open, and no other; its wire, if it has one. */
  private showPopup(
    buttons: Partial<Record<SightSlot, SightButton | null>>,
    g: SightGeometry,
    view: { w: number; h: number },
    narrow: boolean,
  ): string | null {
    const { open } = this;
    const on = open && buttons[open];
    const el = on?.kind === "popup" ? on.el : null;
    if (this.popup && (this.popup.el !== el || this.popup.narrow !== narrow)) {
      this.popup.close();
      this.popup = null;
    }
    for (const button of Object.values(buttons))
      if (button?.kind === "popup" && button.el !== el) hidePopup(button.el);
    if (!open || !el) return null;
    this.popup ??= new SightPopupPanel(el, on!.label, narrow, () =>
      this.draw(),
    );
    return this.popup.place(g, view, open);
  }

  private drawSheet(content: Child[]) {
    if (content.length > 0 && !this.sheet) {
      const of = new Sheet(null, { onClose: () => this.close() });
      this.sheet = { of, root: new Root(of.panel) };
    }
    if (content.length > 0)
      this.sheet?.root.render({ class: "hud-sheet" }, content);
    else {
      this.sheet?.of.destroy();
      this.sheet = null;
    }
  }

  /** Moved to another node, the sight glides there from the last one;
   * panning and zooming move it at once. */
  private glide(on: string, { cx, cy }: SightGeometry) {
    const from = this.drawn;
    this.drawn = { on, cx, cy };
    if (!from || from.on === on || !this.el) return;
    if (!motionAllowed() || typeof this.el.animate !== "function") return;
    this.el.animate(
      [
        { translate: `${from.cx - cx}px ${from.cy - cy}px` },
        { translate: "0 0" },
      ],
      { duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }

  private buttonView(button: SightButton, side: SightSlot): VNode {
    const { size } = this.g;
    const at = this.g[side];
    const open = this.open === side;
    const icon = Math.round(size * 0.6);
    const on = button.kind === "toggle" && button.pressed;
    return h(
      "button",
      {
        ...button.data,
        key: side,
        type: "button",
        "data-sight-slot": side,
        class: `sight-button${open ? " sight-button-open" : ""}${on ? " sight-button-on" : ""}`,
        "aria-label": button.label,
        title: button.label,
        ...(button.kind === "toggle"
          ? { "aria-pressed": on }
          : {
              "aria-haspopup": button.kind === "popup" ? "dialog" : "true",
              "aria-expanded": open,
            }),
        style: {
          left: at.x - size / 2,
          top: at.y - size / 2,
          width: size,
          height: size,
        },
        onclick:
          button.kind === "action"
            ? () => button.onClick()
            : button.kind === "toggle"
              ? () => button.onToggle(!button.pressed)
              : () => this.setOpen(this.open === side ? null : side),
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
          [h("path", { d: open ? "M6 6l12 12M18 6L6 18" : button.icon })],
        ),
      ],
    );
  }

  /** A menu wired to its button (on a phone, in a sheet from the bottom). */
  private menuView(
    menu: SightMenu,
    side: SightSlot,
    narrow: boolean,
    view: { w: number; h: number },
  ): VNode {
    const { title: label, items } = menu;
    const { g } = this;
    const pick = (key: string) => {
      this.close();
      menu.onPick(key);
    };
    const common = {
      key: `menu:${side}`,
      role: "menu",
      "aria-label": label,
      onkeydown: moveInMenu,
      mount: (el: Element) =>
        el
          .querySelector<HTMLElement>("[role=menuitem]:enabled")
          ?.focus({ preventScroll: true }),
    };
    if (narrow)
      return h("div", { ...common, class: "sight-sheet" }, [
        h("div", { class: "sight-sheet-title" }, [label]),
        ...items.map((item) =>
          h(
            "button",
            {
              ...item.data,
              key: item.key,
              type: "button",
              role: "menuitem",
              "aria-label": item.label,
              class: `sight-sheet-item${item.danger ? " sight-danger" : ""}`,
              disabled: item.disabled,
              onclick: () => pick(item.key),
            },
            [
              item.label,
              item.count !== undefined &&
                h("span", { class: "sight-count" }, [
                  item.countLabel ?? String(item.count),
                ]),
            ],
          ),
        ),
      ]);

    const rail =
      side === "top" || side === "bottom"
        ? railColumn(g, side, items.length, view)
        : railLayout(g.right, g.left, g.size, items.length, view, side);
    return h(
      "div",
      // Closed, it goes as it came, backwards.
      { ...common, class: "sight-rail", leave: SIGHT_MENU_LEAVE_MS },
      [
        h(
          "svg",
          { class: "sight-wires", "aria-hidden": "true" },
          rail.items.map((item, i) =>
            h("path", {
              class: "sight-wire",
              d: item.path,
              style: { "--len": item.length, "--d": `${i * 18}ms` },
            }),
          ),
        ),
        ...items.map((item, i) => {
          const spot = rail.items[i]!;
          return h(
            "button",
            {
              ...item.data,
              key: item.key,
              type: "button",
              role: "menuitem",
              "aria-label": item.label,
              title: item.countLabel,
              class: `sight-chip${rail.side === "left" ? " sight-chip-left" : ""}${item.danger ? " sight-danger" : ""}`,
              disabled: item.disabled,
              style: { left: spot.x, top: spot.y, "--d": `${80 + i * 18}ms` },
              onclick: () => pick(item.key),
            },
            [
              h("span", { class: "sight-terminal", "aria-hidden": "true" }),
              h("span", { class: "sight-chip-label" }, [item.label]),
              item.count !== undefined &&
                h("span", { class: "sight-count" }, [String(item.count)]),
            ],
          );
        }),
      ],
    );
  }
}

/** The arrow keys go round a menu's items. */
function moveInMenu(event: KeyboardEvent) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  const buttons = [
    ...(event.currentTarget as Element).querySelectorAll<HTMLElement>(
      "[role=menuitem]:enabled",
    ),
  ];
  const at = buttons.indexOf(document.activeElement as HTMLElement);
  const next =
    (at + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) %
    buttons.length;
  buttons[next]?.focus();
}

/** The gauge goes along the arc, outside it, from where the arc starts. */
const GAUGE_OUT = 13;

function gaugeView(g: SightGeometry, { value, label, state }: SightGauge) {
  const v = Math.min(Math.max(value, 0), 1);
  const d = arcPath(g.cx, g.cy, g.arc + GAUGE_OUT);
  return h(
    "svg",
    {
      key: "gauge",
      class: `sight-gauge${state ? ` sight-${state}` : ""}`,
      role: "meter",
      "aria-label": label,
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": Math.round(v * 100),
    },
    [
      h("path", { class: "sight-gauge-track", d }),
      h("path", {
        class: "sight-gauge-value",
        d,
        pathLength: 1,
        style: { "stroke-dasharray": `${v} 1` },
      }),
    ],
  );
}

function ringView(g: SightGeometry): VNode {
  /** A line across a circle of `radius`, from `inner` in to `outer` out. */
  const tick = (
    name: string,
    deg: number,
    radius: number,
    inner: number,
    outer: number,
    more = {},
  ) => {
    const a = (deg * Math.PI) / 180;
    return h("line", {
      ...more,
      class: name,
      x1: g.cx + Math.cos(a) * (radius - inner),
      y1: g.cy + Math.sin(a) * (radius - inner),
      x2: g.cx + Math.cos(a) * (radius + outer),
      y2: g.cy + Math.sin(a) * (radius + outer),
    });
  };
  const middle = { cx: g.cx, cy: g.cy };
  // `pathLength` draws them out in CSS, however long they are.
  const drawn = { pathLength: 1 };
  return h("svg", { class: "sight-ring", "aria-hidden": "true" }, [
    h("circle", { class: "sight-circle", ...middle, r: g.r, ...drawn }),
    h("circle", {
      class: "sight-dashes",
      ...middle,
      r: g.r + 7,
      style: { "transform-origin": `${g.cx}px ${g.cy}px` },
    }),
    tick("sight-tick", 90, g.r, 9, 11, drawn),
    tick("sight-tick", 270, g.r, 9, 11, drawn),
    h("path", { class: "sight-arc", d: arcPath(g.cx, g.cy, g.arc), ...drawn }),
    tick("sight-arc-end", 100, g.arc, 7, 7),
    tick("sight-arc-end", 10, g.arc, 7, 7),
  ]);
}

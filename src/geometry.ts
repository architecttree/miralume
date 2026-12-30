/** Where the sight on something goes, in pixels of the canvas. Pure. */

export type SightGeometry = {
  cx: number;
  cy: number;
  /** The ring's radius. */
  r: number;
  /** The radius of the 270-degree arc outside the ring: draw more round
   * the sight outside this. */
  arc: number;
  /** Whether the ring (and its arc) is drawn: not when it is bigger than
   * the canvas, zoomed in on the node. */
  ring: boolean;
  /** The size of the two buttons. */
  size: number;
  /** The middle of the button that adds relationships. */
  right: { x: number; y: number };
  /** The middle of the button that adds attributes. */
  left: { x: number; y: number };
  /** The middles of the buttons above and below. */
  top: { x: number; y: number };
  bottom: { x: number; y: number };
};

/** The slots of the sight's buttons. */
export type SightSlot = "left" | "right" | "top" | "bottom";

/** The ring is never smaller than this, so that the buttons on it stay
 * clear of a small node. */
export const MIN_RADIUS = 52;
/** The ring round a port's handle: about 56 px across. */
export const PORT_RADIUS = 28;
/** How far the ring stands off the corners of the node. */
const MARGIN = 14;
/** How far the 270-degree arc is outside the ring. */
export const ARC_GAP = 16;
const EDGE = 8;

/** The sight around `rect` (on screen, relative to the canvas) on a canvas
 * of `view`: its ring circles the node's corners, its buttons sit on the
 * ring at 3 and 9 o'clock. When the ring would not fit on the canvas it is
 * left out and the buttons are brought onto the canvas. A button that
 * would lie on one of `avoid` moves up off it. */
export function sightGeometry(
  rect: { x: number; y: number; w: number; h: number },
  view: { w: number; h: number },
  narrow = false,
  avoid: { x: number; y: number; w: number; h: number }[] = [],
  port = false,
): SightGeometry {
  const g = placeSight(rect, view, narrow, port);
  // Off what lies over the canvas (the + button), straight up.
  const clear = (p: { x: number; y: number }) => {
    const half = g.size / 2;
    let { y } = p;
    for (const a of avoid)
      if (
        p.x + half > a.x &&
        p.x - half < a.x + a.w &&
        y + half > a.y &&
        y - half < a.y + a.h
      )
        y = a.y - half - EDGE;
    return { x: p.x, y };
  };
  return {
    ...g,
    right: clear(g.right),
    left: clear(g.left),
    top: clear(g.top),
    bottom: clear(g.bottom),
  };
}

function placeSight(
  rect: { x: number; y: number; w: number; h: number },
  view: { w: number; h: number },
  narrow: boolean,
  port: boolean,
): SightGeometry {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const r = port
    ? Math.max(Math.hypot(rect.w, rect.h) / 2 + 6, PORT_RADIUS)
    : Math.max(Math.hypot(rect.w, rect.h) / 2 + MARGIN, MIN_RADIUS);
  const size = narrow ? 44 : 34;
  const arc = r + ARC_GAP;
  const ring =
    view.w <= 0 || view.h <= 0 || (2 * arc <= view.w && 2 * arc <= view.h);
  const half = size / 2 + EDGE;
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(Math.max(v, lo), Math.max(lo, hi));
  // By the canvas's upper or lower edge, the button there comes onto it.
  const reach = (y: number) =>
    view.h > 0 && cy >= 0 && cy <= view.h ? clamp(y, half, view.h - half) : y;
  if (ring)
    return {
      cx,
      cy,
      r,
      arc,
      ring,
      size,
      right: { x: cx + r, y: cy },
      left: { x: cx - r, y: cy },
      top: { x: cx, y: reach(cy - r) },
      bottom: { x: cx, y: reach(cy + r) },
    };
  const y = clamp(cy, half, view.h - half);
  const x = clamp(cx, half, view.w - half);
  return {
    cx,
    cy,
    r,
    arc,
    ring,
    size,
    right: { x: clamp(cx + r, half, view.w - half), y },
    left: { x: clamp(cx - r, half, view.w - half), y },
    top: { x, y: clamp(cy - r, half, view.h - half) },
    bottom: { x, y: clamp(cy + r, half, view.h - half) },
  };
}

/** The 270-degree arc outside the ring, as an SVG path: open at the bottom
 * right, from 10 to 100 degrees clockwise from 3 o'clock (the user's
 * choice), so it runs from 100 degrees round to 370. */
export function arcPath(cx: number, cy: number, radius: number): string {
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${round(cx + Math.cos(a) * radius)} ${round(cy + Math.sin(a) * radius)}`;
  };
  return `M${at(100)}A${round(radius)} ${round(radius)} 0 1 1 ${at(370)}`;
}

const round = (v: number) => Math.round(v * 10) / 10;

/** One item of the menu wired to a button. */
export type RailItem = {
  /** Where the item's terminal is: its chip starts there. */
  x: number;
  y: number;
  /** The wire from the button to the terminal, with right angles. */
  path: string;
  /** The wire's length, for drawing it out. */
  length: number;
};

/** How far apart the items are. */
export const RAIL_STEP = 44;
/** From the button's edge to the bus, and from the bus to the terminals. */
const TRUNK = 46;
const BRANCH = 38;
/** Room kept for a chip beside its terminal. */
const CHIP = 150;

/** Lays out `count` items wired to the button at `right` (of `size`): a
 * trunk out of the button, a bus across, and a branch to each item, all
 * at right angles. When the canvas has no
 * room on the side it should go (`prefer`), they come out of the ring's
 * other side instead, away from the node. */
export function railLayout(
  right: { x: number; y: number },
  left: { x: number; y: number },
  size: number,
  count: number,
  view: { w: number; h: number },
  prefer: "right" | "left" = "right",
): { side: "right" | "left"; items: RailItem[] } {
  const reach = size / 2 + TRUNK + BRANCH + CHIP;
  const fitsRight = view.w <= 0 || right.x + reach <= view.w;
  const fitsLeft = view.w <= 0 || left.x - reach >= 0;
  const chosen =
    prefer === "right"
      ? fitsRight || !fitsLeft
        ? "right"
        : "left"
      : fitsLeft || !fitsRight
        ? "left"
        : "right";
  const button = chosen === "right" ? right : left;
  const dir = chosen === "right" ? 1 : -1;
  const start = button.x + (dir * size) / 2;
  const bus = start + dir * TRUNK;
  const end = bus + dir * BRANCH;
  let top = button.y - ((count - 1) * RAIL_STEP) / 2;
  if (view.h > 0) {
    const span = (count - 1) * RAIL_STEP;
    top = Math.min(Math.max(top, 24), Math.max(24, view.h - 24 - span));
  }
  const items = Array.from({ length: count }, (_, i) => {
    const y = top + i * RAIL_STEP;
    return {
      x: round(end),
      y: round(y),
      path: `M${round(start)} ${round(button.y)}H${round(bus)}V${round(y)}H${round(end)}`,
      length: Math.round(TRUNK + Math.abs(y - button.y) + BRANCH),
    };
  });
  return { side: chosen, items };
}

/** As `railLayout`, for the button above or below the ring: the bus goes on
 * straight out of it, the items on its right, or its left. With no room for
 * them there, they are beside the ring, wired round it. */
export function railColumn(
  g: SightGeometry,
  slot: "top" | "bottom",
  count: number,
  view: { w: number; h: number },
): { side: "right" | "left"; items: RailItem[] } {
  const up = slot === "top";
  const v = up ? -1 : 1;
  const button = g[slot];
  const start = button.y + (v * g.size) / 2;
  const first = start + v * TRUNK;
  const last = first + v * (count - 1) * RAIL_STEP;
  const known = view.w > 0 && view.h > 0;
  const fits = !known || (last >= 24 && last <= view.h - 24);
  const reach = BRANCH + CHIP;
  if (!fits) {
    const rail = railLayout(g.right, g.left, g.size, count, view);
    const beside = g[rail.side];
    const dir = rail.side === "right" ? 1 : -1;
    const bus = beside.x + dir * (g.size / 2 + TRUNK);
    // Out of the arc, but not off the canvas.
    const around = Math.min(
      Math.max(g.cy + v * (g.arc + 12), 4),
      Math.max(4, view.h - 4),
    );
    return {
      side: rail.side,
      items: rail.items.map(({ x, y }) => ({
        x,
        y,
        path: `M${round(button.x)} ${round(start)}V${round(around)}H${round(bus)}V${y}H${x}`,
        length: Math.round(
          Math.abs(around - start) +
            Math.abs(bus - button.x) +
            Math.abs(y - around) +
            BRANCH,
        ),
      })),
    };
  }
  const side =
    !known || button.x + reach <= view.w || button.x - reach < 0
      ? "right"
      : "left";
  const end = button.x + (side === "right" ? BRANCH : -BRANCH);
  return {
    side,
    // Read down, whichever way the bus goes.
    items: Array.from({ length: count }, (_, i) => {
      const y = up ? last + i * RAIL_STEP : first + i * RAIL_STEP;
      return {
        x: round(end),
        y: round(y),
        path: `M${round(button.x)} ${round(start)}V${round(y)}H${round(end)}`,
        length: Math.round(Math.abs(y - start) + BRANCH),
      };
    }),
  };
}

type PanelSide = "left" | "right" | "below" | "above";

/** Where a panel goes first, by the button it is wired to. */
const PANEL_SIDES: Record<SightSlot, PanelSide[]> = {
  left: ["left", "right", "below", "above"],
  right: ["right", "left", "below", "above"],
  top: ["above", "right", "left", "below"],
  bottom: ["below", "right", "left", "above"],
};

/** Where a panel of `size` wired to the button at `from` goes: on that side
 * of the ring, else on another where it fits, else wherever it is
 * most on the canvas. `x`, `y` are its top left; `wire` runs from the
 * button to the panel at right angles. */
export function panelPlace(
  g: SightGeometry,
  size: { w: number; h: number },
  view: { w: number; h: number },
  from: SightSlot = "left",
): { side: PanelSide; x: number; y: number; wire: string } {
  const gap = 30;
  const half = g.size / 2;
  const known = view.w > 0 && view.h > 0;
  const within = (v: number, size: number, room: number) =>
    known ? Math.min(Math.max(v, EDGE), Math.max(EDGE, room - size - EDGE)) : v;
  const fits = (v: number, size: number, room: number) =>
    !known || (v >= EDGE && v + size <= room - EDGE);
  const outer = g.arc + 12;
  const at = {
    left: g.left.x - half - gap - size.w,
    right: g.right.x + half + gap,
    below: g.cy + outer,
    above: g.cy - outer - size.h,
  };
  const beside = (side: PanelSide) => side === "left" || side === "right";
  const level = beside(from as PanelSide) ? g[from].y : g.cy;
  const y = within(level - size.h / 2, size.h, view.h);
  const x = within(g.cx - size.w / 2, size.w, view.w);
  const side =
    PANEL_SIDES[from].find((s) =>
      beside(s) ? fits(at[s], size.w, view.w) : fits(at[s], size.h, view.h),
    ) ?? (from === "top" ? "above" : "below");
  const r = round;
  const button = g[from];
  if (side === "left" || side === "right") {
    const s = side === "left" ? -1 : 1;
    const left = at[side];
    /** The panel's edge toward the ring. */
    const edge = side === "left" ? left + size.w : left;
    const mid = y + size.h / 2;
    const turn = edge - (s * gap) / 2;
    if (from === "left" || from === "right") {
      // Wired out of the button on the panel's own side.
      const out = g[side];
      return {
        side,
        x: r(left),
        y: r(y),
        wire: `M${r(out.x + s * half)} ${r(out.y)}H${r(turn)}V${r(mid)}H${r(edge)}`,
      };
    }
    const v = from === "top" ? -1 : 1;
    return {
      side,
      x: r(left),
      y: r(y),
      wire: `M${r(button.x)} ${r(button.y + v * half)}V${r(g.cy + v * outer)}H${r(turn)}V${r(mid)}H${r(edge)}`,
    };
  }
  const down = side === "below";
  const top = within(at[side], size.h, view.h);
  const edge = down ? top : top + size.h;
  if (from === "top" || from === "bottom") {
    const v = from === "top" ? -1 : 1;
    const start = `M${r(button.x)} ${r(button.y + v * half)}`;
    const straight = (from === "bottom") === down;
    return {
      side,
      x: r(x),
      y: r(top),
      wire: straight
        ? `${start}V${r(edge)}`
        : // To the other side, round the ring.
          `${start}V${r(g.cy + v * outer)}H${r(g.left.x - half - 12)}V${r(top + size.h / 2)}H${r(x)}`,
    };
  }
  // Out of the button, round the ring, into the panel's edge.
  const s = from === "left" ? -1 : 1;
  const turn =
    from === "left"
      ? Math.min(button.x - half - 12, x + 20)
      : Math.max(button.x + half + 12, x + size.w - 20);
  return {
    side,
    x: r(x),
    y: r(top),
    wire: `M${r(button.x + s * half)} ${r(button.y)}H${r(turn)}V${r(edge)}`,
  };
}

/** Where the badge starts, at the arc's opening (from 10 to 100 degrees):
 * clear of the buttons beside it and below. */
const BADGE_AT = (50 * Math.PI) / 180;
export const BADGE_HEIGHT = 24;

export function badgePlace(g: SightGeometry): { x: number; y: number } {
  return {
    x: round(g.cx + Math.cos(BADGE_AT) * g.arc - BADGE_HEIGHT / 2),
    y: round(g.cy + Math.sin(BADGE_AT) * g.arc),
  };
}

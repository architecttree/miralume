import {
  ARC_GAP,
  MIN_RADIUS,
  RAIL_STEP,
  arcPath,
  panelPlace,
  railColumn,
  railLayout,
  sightGeometry,
} from "./geometry.ts";

const VIEW = { w: 1000, h: 800 };

test("the ring circles the node's corners, with a button on each side", () => {
  const g = sightGeometry({ x: 100, y: 100, w: 160, h: 120 }, VIEW);
  expect(g.cx).toBe(180);
  expect(g.cy).toBe(160);
  expect(g.r).toBe(100 + 14);
  expect(g.arc).toBe(g.r + ARC_GAP);
  expect(g.ring).toBe(true);
  expect(g.right).toEqual({ x: 180 + 114, y: 160 });
  expect(g.left).toEqual({ x: 180 - 114, y: 160 });
  expect(g.size).toBe(34);
});

test("a small node still gets a ring the buttons clear", () => {
  const g = sightGeometry({ x: 0, y: 0, w: 20, h: 10 }, VIEW);
  expect(g.r).toBe(MIN_RADIUS);
});

test("on a phone the buttons are big enough for a finger", () => {
  expect(sightGeometry({ x: 0, y: 0, w: 20, h: 10 }, VIEW, true).size).toBe(44);
});

test("zoomed in past the canvas, the ring goes and the buttons stay on it", () => {
  const g = sightGeometry({ x: -400, y: -300, w: 1800, h: 1400 }, VIEW);
  expect(g.ring).toBe(false);
  expect(g.right.x).toBeLessThanOrEqual(VIEW.w - 17);
  expect(g.left.x).toBeGreaterThanOrEqual(17);
  expect(g.right.y).toBe(g.cy);
  expect(g.r).toBeGreaterThan(VIEW.w / 2 - ARC_GAP);
});

test("the arc is open at the bottom right, from 10 to 100 degrees", () => {
  // From 100 degrees (below, a little left) clockwise round to 10.
  const d = arcPath(0, 0, 100);
  const [start, end] = d
    .slice(1)
    .split("A")
    .map((part) => part.split(" ").slice(-2).map(Number));
  expect(start![0]).toBeCloseTo(Math.cos((100 * Math.PI) / 180) * 100, 0);
  expect(start![1]).toBeCloseTo(Math.sin((100 * Math.PI) / 180) * 100, 0);
  expect(end![0]).toBeCloseTo(Math.cos((10 * Math.PI) / 180) * 100, 0);
  expect(end![1]).toBeCloseTo(Math.sin((10 * Math.PI) / 180) * 100, 0);
  expect(d).toContain(" 0 1 1 ");
});

test("the menu's items are wired to the button at right angles", () => {
  const { side, items } = railLayout(
    { x: 300, y: 400 },
    { x: 100, y: 400 },
    34,
    3,
    VIEW,
  );
  expect(side).toBe("right");
  expect(items.map((i) => i.y)).toEqual([
    400 - RAIL_STEP,
    400,
    400 + RAIL_STEP,
  ]);
  expect(items[0]!.path).toBe(`M317 400H363V${400 - RAIL_STEP}H401`);
  expect(items[0]!.x).toBe(401);
  expect(items[1]!.length).toBe(46 + 38);
});

test("near the canvas's right edge the menu comes out of the ring's left", () => {
  const { side, items } = railLayout(
    { x: 900, y: 400 },
    { x: 700, y: 400 },
    34,
    2,
    VIEW,
  );
  expect(side).toBe("left");
  expect(items[0]!.x).toBe(700 - 17 - 46 - 38);
  expect(items[0]!.path.startsWith("M683 400H637")).toBe(true);
});

test("the menu stays on the canvas near its top", () => {
  const { items } = railLayout(
    { x: 300, y: 10 },
    { x: 100, y: 10 },
    34,
    4,
    VIEW,
  );
  expect(items[0]!.y).toBeGreaterThanOrEqual(24);
});

test("the attribute panel goes left of the ring, else right, else below", () => {
  const size = { w: 330, h: 170 };
  const g = sightGeometry({ x: 500, y: 300, w: 160, h: 80 }, VIEW);
  expect(panelPlace(g, size, VIEW).side).toBe("left");
  const right = sightGeometry({ x: 150, y: 300, w: 160, h: 80 }, VIEW);
  expect(panelPlace(right, size, VIEW).side).toBe("right");
  const narrow = { w: 700, h: 800 };
  const below = sightGeometry({ x: 270, y: 200, w: 160, h: 80 }, narrow);
  const place = panelPlace(below, size, narrow);
  expect(place.side).toBe("below");
  expect(place.y).toBeGreaterThan(below.cy + below.r);
  expect(place.x).toBeGreaterThanOrEqual(8);
  expect(place.x + size.w).toBeLessThanOrEqual(narrow.w - 8);
  const above = sightGeometry({ x: 270, y: 620, w: 160, h: 80 }, narrow);
  expect(panelPlace(above, size, narrow).side).toBe("above");
});

test("a button clears what it is told to avoid", () => {
  const fan = { x: 930, y: 700, w: 52, h: 52 };
  // A frame filling the canvas: its buttons come to the canvas's edges,
  // the right one level with the +.
  const g = sightGeometry({ x: -100, y: 330, w: 1400, h: 800 }, VIEW, false, [
    fan,
  ]);
  const hit = (p: { x: number; y: number }) =>
    p.x + g.size / 2 > fan.x &&
    p.x - g.size / 2 < fan.x + fan.w &&
    p.y + g.size / 2 > fan.y &&
    p.y - g.size / 2 < fan.y + fan.h;
  expect(hit(g.right)).toBe(false);
  expect(hit(g.left)).toBe(false);
  expect(g.right.y).toBeLessThan(fan.y);
});

test("a menu on the left goes left, unless only the right has room", () => {
  const at = (x: number) =>
    railLayout({ x: x + 60, y: 400 }, { x: x - 60, y: 400 }, 34, 3, VIEW, "left")
      .side;
  expect(at(500)).toBe("left");
  expect(at(100)).toBe("right");
});

test("a panel goes first to the side of its button", () => {
  const g = sightGeometry({ x: 420, y: 360, w: 160, h: 80 }, VIEW);
  const size = { w: 200, h: 120 };
  expect(panelPlace(g, size, VIEW, "right").side).toBe("right");
  const above = panelPlace(g, size, VIEW, "top");
  expect(above.side).toBe("above");
  expect(above.y + size.h).toBeLessThan(g.cy - g.arc);
  // Straight up out of the button.
  expect(above.wire).toMatch(/^M500 [\d.]+V[\d.]+$/);
  expect(panelPlace(g, size, VIEW, "bottom").side).toBe("below");
  const high = sightGeometry({ x: 420, y: 60, w: 160, h: 80 }, VIEW);
  expect(panelPlace(high, size, VIEW, "top").side).toBe("right");
});

test("a menu above goes up, or beside the ring without room", () => {
  const g = sightGeometry({ x: 420, y: 360, w: 160, h: 80 }, VIEW);
  const up = railColumn(g, "top", 3, VIEW).items;
  expect(up.map((i) => i.y)).toEqual([...up.map((i) => i.y)].sort((a, b) => a - b));
  expect(up[2]!.y).toBeLessThan(g.cy - g.arc);
  const down = railColumn(g, "bottom", 3, VIEW).items;
  expect(down[0]!.y).toBeGreaterThan(g.cy + g.arc);
  const high = sightGeometry({ x: 420, y: 60, w: 160, h: 80 }, VIEW);
  const beside = railColumn(high, "top", 3, VIEW).items;
  expect(beside[0]!.x).toBeGreaterThan(high.cx + high.arc);
});

test("by the canvas's edge, the button above comes onto it", () => {
  const at = (y: number) => sightGeometry({ x: 420, y, w: 160, h: 80 }, VIEW);
  expect(at(20).top.y).toBe(25);
  expect(at(20).bottom.y).toBe(at(20).cy + at(20).r);
  // Not with the node itself off the canvas.
  expect(at(-100).top.y).toBeLessThan(0);
});

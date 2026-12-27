import {
  LEADER_ANGLE,
  docShown,
  leaderGeometry,
  writing,
  writingTimes,
} from "./leader.ts";
import { ARC_GAP, sightGeometry } from "./geometry.ts";

const VIEW = { w: 1000, h: 800 };
const sight = (x: number, y: number, narrow = false) =>
  sightGeometry({ x, y, w: 160, h: 80 }, VIEW, narrow);

describe("leaderGeometry", () => {
  test("goes up to the right from outside the arc, at 30 degrees, then flat", () => {
    const g = sight(200, 400);
    const l = leaderGeometry(g, VIEW, { w: 200, lines: 2 })!;
    expect(l.side).toBe("right");
    expect(l.up).toBe(true);
    // The start is on a circle just outside the arc, up and to the right.
    const d = Math.hypot(l.start.x - g.cx, l.start.y - g.cy);
    expect(d).toBeGreaterThan(g.r + ARC_GAP);
    expect(l.start.x).toBeGreaterThan(g.cx);
    expect(l.start.y).toBeLessThan(g.cy);
    // The diagonal rises at about 30 degrees.
    const slope = (l.start.y - l.knee.y) / (l.knee.x - l.start.x);
    expect(slope).toBeCloseTo(Math.tan((LEADER_ANGLE * Math.PI) / 180), 2);
    // Then it runs flat, as long as the label.
    expect(l.end.y).toBe(l.knee.y);
    expect(l.end.x - l.knee.x).toBeCloseTo(200);
    // The text starts beside the knee.
    expect(l.text.x).toBeGreaterThan(l.knee.x);
    expect(l.text.width).toBe(200);
  });

  test("the flat part is never shorter than a short name needs to look like a line", () => {
    const l = leaderGeometry(sight(200, 400), VIEW, { w: 10, lines: 0 })!;
    expect(l.end.x - l.knee.x).toBeGreaterThanOrEqual(80);
  });

  test("turns to the left where the right has no room", () => {
    const g = sight(780, 400);
    const l = leaderGeometry(g, VIEW, { w: 240, lines: 2 })!;
    expect(l.side).toBe("left");
    expect(l.up).toBe(true);
    expect(l.start.x).toBeLessThan(g.cx);
    expect(l.end.x).toBeLessThan(l.knee.x);
    expect(l.end.x).toBeGreaterThanOrEqual(0);
    // The text still reads from its left end, the end of the line.
    expect(l.text.x).toBeGreaterThanOrEqual(l.end.x);
  });

  test("goes down where there is no room above", () => {
    const l = leaderGeometry(sight(200, 20), VIEW, { w: 200, lines: 2 })!;
    expect(l.up).toBe(false);
    expect(l.knee.y).toBeGreaterThan(l.start.y);
  });

  test("keeps off what covers the canvas, as a floating panel", () => {
    const g = sight(500, 400);
    const free = leaderGeometry(g, VIEW, { w: 200, lines: 2 })!;
    expect(free.side).toBe("right");
    const panel = { x: free.knee.x, y: 0, w: 1000, h: 800 };
    const l = leaderGeometry(g, VIEW, { w: 200, lines: 2 }, false, [panel])!;
    expect(l.side).toBe("left");
  });

  test("is left out where it fits nowhere, or without the ring", () => {
    expect(
      leaderGeometry(sight(200, 400), { w: 300, h: 200 }, { w: 200, lines: 2 }),
    ).toBeNull();
    const zoomed = sightGeometry({ x: -400, y: -300, w: 1800, h: 1400 }, VIEW);
    expect(leaderGeometry(zoomed, VIEW, { w: 200, lines: 2 })).toBeNull();
  });

  test("narrows the label where the room is short, but not below a line's worth", () => {
    const view = { w: 390, h: 664 };
    const g = sightGeometry({ x: 160, y: 300, w: 60, h: 24 }, view, true);
    const l = leaderGeometry(g, view, { w: 180, lines: 1 }, true)!;
    expect(l).not.toBeNull();
    expect(Math.abs(l.end.x - l.knee.x)).toBeLessThan(180);
    expect(Math.abs(l.end.x - l.knee.x)).toBeGreaterThanOrEqual(80);
    expect(Math.min(l.end.x, l.text.x)).toBeGreaterThanOrEqual(8);
    expect(Math.max(l.end.x, l.text.x + l.text.width)).toBeLessThanOrEqual(
      390 - 8,
    );
  });

  describe("folds back over the sight where neither side has room", () => {
    // A UML class in the middle of a phone: its ring leaves no room for
    // the label on either side.
    const view = { w: 390, h: 664 };
    const g = sightGeometry({ x: 85, y: 280, w: 220, h: 120 }, view, true);
    const arcTop = g.cy - (g.r + ARC_GAP);

    test("rises steeply from 1 o'clock, then runs back to the left above the arc", () => {
      const l = leaderGeometry(g, view, { w: 180, lines: 1 }, true, [], 40)!;
      expect(l).not.toBeNull();
      expect(l.fold).toBe(true);
      expect(l.side).toBe("left");
      expect(l.up).toBe(true);
      // Starts outside the arc, up and to the right of the middle, nearer
      // the top than a corner.
      expect(Math.hypot(l.start.x - g.cx, l.start.y - g.cy)).toBeGreaterThan(
        g.r + ARC_GAP,
      );
      expect(l.start.x).toBeGreaterThan(g.cx);
      expect(g.cy - l.start.y).toBeGreaterThan(l.start.x - g.cx);
      // The rise is about 60 degrees.
      const slope = (l.start.y - l.knee.y) / (l.knee.x - l.start.x);
      expect(slope).toBeCloseTo(Math.tan(Math.PI / 3), 1);
      // Then back to the left, flat, over the sight.
      expect(l.end.y).toBe(l.knee.y);
      expect(l.end.x).toBeLessThan(g.cx);
      // The name, the description (one line on a phone) and the button
      // stay clear of the arc and on the canvas.
      expect(l.knee.y + 5 + 17).toBeLessThanOrEqual(arcTop);
      expect(l.button!.x + 20).toBeLessThan(l.end.x);
      expect(l.button!.x - 20).toBeGreaterThanOrEqual(8);
      expect(l.text.x).toBeGreaterThanOrEqual(l.end.x);
    });

    test("keeps the text clear of the rising part", () => {
      const l = leaderGeometry(g, view, { w: 180, lines: 1 }, true, [], 40)!;
      // Where the description's bottom is, the rising line is right of the
      // text.
      const bottom = l.knee.y + 5 + 17;
      const rising =
        l.knee.x -
        (bottom - l.knee.y) * ((l.knee.x - l.start.x) / (l.start.y - l.knee.y));
      expect(l.text.x + l.text.width).toBeLessThan(rising);
    });

    test("is mirrored where the left has no room either", () => {
      // A small node near the left edge with a panel on the right: no
      // room up-right, up-left, or to run back left.
      const small = sightGeometry({ x: 40, y: 290, w: 60, h: 24 }, view, true);
      const panel = { x: 170, y: 0, w: 220, h: 664 };
      const l = leaderGeometry(
        small,
        view,
        { w: 100, lines: 1 },
        true,
        [panel],
        40,
      )!;
      expect(l).not.toBeNull();
      expect(l.fold).toBe(true);
      expect(l.side).toBe("right");
      expect(l.start.x).toBeLessThan(small.cx);
      expect(l.knee.x).toBeLessThan(l.start.x);
      expect(l.end.x).toBeGreaterThan(small.cx);
      expect(l.knee.x).toBeGreaterThanOrEqual(8);
      expect(l.button!.x + 20).toBeLessThanOrEqual(panel.x);
    });

    test("has room for the whole label, short of the button", () => {
      const left = leaderGeometry(g, view, { w: 90, lines: 1 }, true, [], 40)!;
      expect(left.side).toBe("left");
      expect(left.text.width).toBe(90);
      // Room only to run back to the right.
      const small = sightGeometry({ x: 40, y: 290, w: 60, h: 24 }, view, true);
      const panel = { x: 190, y: 0, w: 200, h: 664 };
      const right = leaderGeometry(
        small,
        view,
        { w: 90, lines: 1 },
        true,
        [panel],
        40,
      )!;
      expect(right.fold).toBe(true);
      expect(right.side).toBe("right");
      expect(right.text.x + right.text.width).toBeLessThanOrEqual(right.end.x);
    });

    test("the usual placements come first", () => {
      const l = leaderGeometry(sight(200, 400), VIEW, { w: 200, lines: 2 })!;
      expect(l.fold).toBe(false);
    });
  });

  test("is shorter on a phone", () => {
    const desk = leaderGeometry(sight(200, 400), VIEW, { w: 120, lines: 1 })!;
    const phone = leaderGeometry(
      sight(200, 400, true),
      VIEW,
      { w: 120, lines: 1 },
      true,
    )!;
    expect(phone.knee.x - phone.start.x).toBeLessThan(
      desk.knee.x - desk.start.x,
    );
  });
});

describe("the button to the properties", () => {
  test("sits just past the line's end, on the line", () => {
    const l = leaderGeometry(
      sight(200, 400),
      VIEW,
      { w: 200, lines: 2 },
      false,
      [],
      30,
    )!;
    expect(l.button).toBeDefined();
    expect(l.button!.y).toBe(l.end.y);
    expect(l.button!.x - 15).toBeGreaterThan(l.end.x);
    expect(l.button!.size).toBe(30);
  });

  test("on the left end when the line goes left", () => {
    const l = leaderGeometry(
      sight(780, 400),
      VIEW,
      { w: 200, lines: 2 },
      false,
      [],
      30,
    )!;
    expect(l.side).toBe("left");
    expect(l.button!.x + 15).toBeLessThan(l.end.x);
  });

  test("is kept on the canvas: its room turns the line", () => {
    // Without the button the line just fits to the right.
    const g = sight(580, 400);
    const bare = leaderGeometry(g, VIEW, { w: 200, lines: 2 })!;
    const room =
      VIEW.w - 8 - Math.max(bare.end.x, bare.text.x + bare.text.width);
    expect(room).toBeGreaterThanOrEqual(0);
    expect(room).toBeLessThan(40);
    const l = leaderGeometry(g, VIEW, { w: 200, lines: 2 }, false, [], 40)!;
    expect(l.button!.x + 20).toBeLessThanOrEqual(VIEW.w - 8);
  });

  test("none without its size", () => {
    expect(
      leaderGeometry(sight(200, 400), VIEW, { w: 200, lines: 2 })!.button,
    ).toBeUndefined();
  });
});

describe("docShown", () => {
  test("a phone gets one line of it, a desktop two", () => {
    const long = "あ".repeat(200);
    expect([...docShown(long, true)].length).toBeLessThan(
      [...docShown(long, false)].length,
    );
    expect(docShown(long, true).endsWith("…")).toBe(true);
    expect(docShown("a\nb", true)).toBe("a b");
    expect(docShown("  short  ", false)).toBe("short");
    expect(docShown(undefined, false)).toBe("");
  });
});

describe("writing", () => {
  const name = "RobotArm";
  const doc = "Six joints.";
  const times = writingTimes(name, doc);

  test("nothing is written before the line is drawn", () => {
    const w = writing(0, name, doc);
    expect(w.name).toBe("");
    expect(w.doc).toBe("");
    expect(w.cursor).toBe(null);
  });

  test("the name is written first, with the cursor at its head", () => {
    const w = writing((times.name + times.doc) / 2, name, doc);
    expect(name.startsWith(w.name.replace(/.$/, ""))).toBe(true);
    expect(w.name.length).toBeGreaterThan(0);
    expect(w.name.length).toBeLessThanOrEqual(name.length);
    expect(w.doc).toBe("");
    expect(w.cursor).toBe("name");
  });

  test("the head flickers through a glyph before it settles", () => {
    // Just into the second character's turn.
    const step = (times.doc - times.name) / [...name].length;
    const w = writing(times.name + step + 1, name, doc);
    expect(w.name.slice(0, 1)).toBe("R");
    expect(w.glyph).toBe(true);
    expect(w.name.slice(1)).not.toBe("o");
  });

  test("then the description, and the cursor goes out at the end", () => {
    const mid = writing((times.doc + times.done) / 2, name, doc);
    expect(mid.name).toBe(name);
    expect(mid.doc.length).toBeGreaterThan(0);
    expect(mid.cursor).toBe("doc");
    const done = writing(times.done + 2000, name, doc);
    expect(done).toEqual({
      name,
      doc,
      cursor: null,
      glyph: false,
      done: true,
    });
  });

  test("a long description is written faster, not longer", () => {
    const long = writingTimes(name, "x".repeat(500));
    expect(long.done - long.doc).toBeLessThanOrEqual(700);
  });

  test("without a description the cursor stays on the name", () => {
    const t = writingTimes(name, "");
    expect(t.done).toBe(t.doc);
    expect(writing(t.done + 10, name, "").cursor).toBe("name");
  });
});

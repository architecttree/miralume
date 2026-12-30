import type { SightGeometry } from "./geometry.ts";

/** The leader line of the target sight: a
 * short diagonal from just outside the sight's arc, then a flat run with
 * the element's name above it and its description below, written out as
 * if by the sight. Pure: where it goes and what is written when. */

/** The diagonal's rise from horizontal, in degrees. */
export const LEADER_ANGLE = 30;
/** How far outside the arc the line starts. */
const OFF_ARC = 6;
/** The diagonal's length (on a phone shorter). */
const DIAGONAL = 56;
const DIAGONAL_NARROW = 36;
/** The flat run is as long as the label, between these. */
const MIN_RUN = 80;
const MAX_RUN = 260;
const MAX_RUN_NARROW = 180;
/** Room for the name above the line, and for a line of the description
 * below it (styles.css). */
export const NAME_HEIGHT = 24;
export const DOC_LINE = 17;
const DOC_GAP = 5;
/** Kept clear of the canvas's edges. */
const EDGE = 8;
/** The text starts this far past the knee. */
const TEXT_INSET = 6;
/** Folded back over the sight: the rise from horizontal, where it starts
 * on the ring (degrees up from 3 o'clock), the least rise, and how far
 * the description stays above the arc. */
const FOLD_ANGLE = 60;
const FOLD_FROM = 60;
const FOLD_MIN_RISE = 12;
const FOLD_CLEAR = 4;

/** What the leader line says: the element's name and its description. */
export type SightTitle = { name: string; doc?: string };

type Point = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };

export type LeaderGeometry = {
  /** Which way the flat run goes from the knee. */
  side: "right" | "left";
  up: boolean;
  /** Folded back over the sight: it rises steeply from the ring's top and
   * runs back the other way, above the arc. */
  fold: boolean;
  start: Point;
  knee: Point;
  end: Point;
  /** Where the name and the description go: the name's bottom and the
   * description's top are at the knee's height. */
  text: { x: number; width: number };
  /** The button to the properties, past the line's end, if it is drawn:
   * its middle and its size. */
  button?: { x: number; y: number; size: number };
};

/** Between the line's end and the button to the properties. */
const BUTTON_GAP = 6;

/** Where the leader line of the sight `g` goes on a canvas of `view`, for
 * a label `w` wide with `lines` lines of description: up and to the right
 * if it fits, else up and to the left, else folded back over the sight
 * (from 1 o'clock running left, else from 11 o'clock running right), else
 * down. Kept off `avoid` (the +
 * button, the floating panels). Null where it fits nowhere, or where the
 * ring is not drawn (zoomed in on the node). Folded, it stays `clear` above
 * the ring's middle, off a button there. */
export function leaderGeometry(
  g: SightGeometry,
  view: { w: number; h: number },
  label: { w: number; lines: number },
  narrow = false,
  avoid: Box[] = [],
  button = 0,
  clear = 0,
): LeaderGeometry | null {
  if (!g.ring) return null;
  const want = Math.min(
    Math.max(Math.ceil(label.w), MIN_RUN),
    narrow ? MAX_RUN_NARROW : MAX_RUN,
  );
  const diagonal = narrow ? DIAGONAL_NARROW : DIAGONAL;
  const from = g.arc + OFF_ARC;
  const rise = (LEADER_ANGLE * Math.PI) / 180;
  const below = Math.max(
    label.lines > 0 ? DOC_GAP + label.lines * DOC_LINE : 0,
    button / 2,
  );
  const above = Math.max(NAME_HEIGHT, button / 2);
  /** Room kept past the line's end for the button. */
  const reserve = button > 0 ? BUTTON_GAP + button : 0;
  const tries: [LeaderGeometry["side"], boolean, boolean][] = [
    ["right", true, false],
    ["left", true, false],
    ["left", true, true],
    ["right", true, true],
    ["right", false, false],
    ["left", false, false],
  ];
  for (const [side, up, fold] of tries) {
    const s = side === "right" ? 1 : -1;
    const v = up ? -1 : 1;
    let start: Point;
    let knee: Point;
    let inset = TEXT_INSET;
    if (fold) {
      // Starts on the side the run comes back from, high on the ring,
      // and rises until the description clears the arc.
      const at = (FOLD_FROM * Math.PI) / 180;
      const steep = (FOLD_ANGLE * Math.PI) / 180;
      start = {
        x: round(g.cx - s * Math.cos(at) * from),
        y: round(g.cy - Math.sin(at) * from),
      };
      const kneeY = Math.min(
        g.cy - Math.max(g.arc + FOLD_CLEAR, clear) - below,
        start.y - FOLD_MIN_RISE,
      );
      knee = {
        x: round(start.x - s * ((start.y - kneeY) / Math.tan(steep))),
        y: round(kneeY),
      };
      // The text keeps clear of the rising part under the run.
      inset = TEXT_INSET + Math.ceil(below / Math.tan(steep));
    } else {
      start = {
        x: round(g.cx + s * Math.SQRT1_2 * from),
        y: round(g.cy + v * Math.SQRT1_2 * from),
      };
      knee = {
        x: round(start.x + s * Math.cos(rise) * diagonal),
        y: round(start.y + v * Math.sin(rise) * diagonal),
      };
    }
    // The text stands off the knee: the run is longer by as much, so that
    // the text is not cut, nor runs on into the button; where that is too
    // long, the text is narrowed instead. (Up or down to the right, it may
    // go past the line's end by that little.)
    const within = fold || side === "left";
    for (const extra of within ? [inset, 0] : [0]) {
      let run = want + extra;
      // Short of room, the label is narrowed (its text wraps or is cut).
      const room =
        side === "right"
          ? view.w - EDGE - knee.x - (within ? 0 : inset) - reserve
          : knee.x - EDGE - reserve;
      if (room < run) run = Math.max(Math.floor(room), MIN_RUN);
      const end = { x: knee.x + s * run, y: knee.y };
      const text =
        side === "right"
          ? { x: knee.x + inset, width: within ? run - inset : run }
          : { x: end.x, width: run - inset };
      const pressed =
        button > 0
          ? { x: end.x + s * (BUTTON_GAP + button / 2), y: end.y, size: button }
          : undefined;
      const left = Math.min(
        start.x,
        knee.x,
        text.x,
        pressed ? pressed.x - button / 2 : Infinity,
      );
      const right = Math.max(
        start.x,
        knee.x,
        text.x + text.width,
        pressed ? pressed.x + button / 2 : -Infinity,
      );
      const box = {
        x: left,
        y: Math.min(start.y, knee.y - above),
        w: right - left,
        h: Math.max(start.y, knee.y + below) - Math.min(start.y, knee.y - above),
      };
      const inside =
        box.x >= EDGE &&
        box.y >= EDGE &&
        box.x + box.w <= view.w - EDGE &&
        box.y + box.h <= view.h - EDGE;
      if (inside && !avoid.some((a) => overlaps(a, box)))
        return pressed
          ? { side, up, fold, start, knee, end, text, button: pressed }
          : { side, up, fold, start, knee, end, text };
    }
  }
  return null;
}

const round = (v: number) => Math.round(v * 10) / 10;

function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  );
}

/** How much of a description is written: on one line on a phone, two
 * on a larger screen, cut with "…". */
export function docShown(doc: string | undefined, narrow: boolean): string {
  const flat = (doc ?? "").replace(/\s+/g, " ").trim();
  const max = narrow ? 28 : 90;
  const chars = [...flat];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : flat;
}

/** From the leader's start: the dot lights, then the line draws. */
export const LEADER_DOT_MS = 50;
export const LEADER_LINE_MS = 220;
/** A character of the name, and the most the name takes. */
const NAME_CHAR_MS = 45;
const NAME_MAX_MS = 450;
/** A character of the description, and the most it takes: a long one is
 * written faster. */
const DOC_CHAR_MS = 18;
const DOC_MAX_MS = 700;
/** The cursor blinks twice when all is written, then goes out. */
const BLINK_MS = 125;
const BLINKS_MS = 4 * BLINK_MS;
/** The glyphs a character flickers through before it settles. */
const GLYPHS = "01<>/\\|#*+=ｱｲｳｴｵｶｷｸ";

/** When the name starts, the description starts, and all is written, in
 * ms from the leader's start. */
export function writingTimes(name: string, doc: string) {
  const start = LEADER_DOT_MS + LEADER_LINE_MS;
  const n = [...name].length;
  const d = [...doc].length;
  const docAt = start + Math.min(n * NAME_CHAR_MS, NAME_MAX_MS);
  return {
    name: start,
    doc: docAt,
    done: docAt + Math.min(d * DOC_CHAR_MS, DOC_MAX_MS),
  };
}

export type Writing = {
  name: string;
  doc: string;
  /** Which text the cursor is at the end of, if it shows. */
  cursor: "name" | "doc" | null;
  /** Whether the last character written is still a flickering glyph. */
  glyph: boolean;
  done: boolean;
};

/** What is written `t` ms after the leader's start: a character at a
 * time, the head flickering through a glyph for the first half of its
 * turn. */
export function writing(t: number, name: string, doc: string): Writing {
  const times = writingTimes(name, doc);
  if (t >= times.done) {
    const since = t - times.done;
    const on = since < BLINKS_MS && Math.floor(since / BLINK_MS) % 2 === 0;
    return {
      name,
      doc,
      cursor: on ? (doc ? "doc" : "name") : null,
      glyph: false,
      done: since >= BLINKS_MS,
    };
  }
  if (t < times.name)
    return { name: "", doc: "", cursor: null, glyph: false, done: false };
  if (t < times.doc) {
    const w = part(name, t - times.name, times.doc - times.name, t);
    return {
      name: w.text,
      doc: "",
      cursor: "name",
      glyph: w.glyph,
      done: false,
    };
  }
  const w = part(doc, t - times.doc, times.done - times.doc, t);
  return { name, doc: w.text, cursor: "doc", glyph: w.glyph, done: false };
}

function part(text: string, at: number, length: number, t: number) {
  const chars = [...text];
  const step = length / chars.length;
  const i = Math.min(Math.floor(at / step), chars.length - 1);
  const glyph = at - i * step < step / 2 && chars[i] !== " ";
  const head = glyph
    ? GLYPHS[(i * 7 + Math.floor(t / 40) * 3) % GLYPHS.length]!
    : chars[i]!;
  return { text: chars.slice(0, i).join("") + head, glyph };
}

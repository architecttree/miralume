import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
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
import { LEADER_LEAVE_MS, motionAllowed, useLeaveGhost } from "./motion.ts";

/** The leader line of the sight: drawn out
 * after the sight, the name and the description written along it a
 * character at a time; let go of, the text is taken back from its end and
 * the line draws back into the sight. Keyed by the node: on another node
 * it starts again. */
export function SightLeader({
  g,
  view,
  title,
  narrow,
  delay,
  avoid,
  detailsLabel,
  onDetails,
}: {
  g: SightGeometry;
  view: { w: number; h: number };
  title: SightTitle;
  narrow: boolean;
  /** How long it waits for the sight: its drawing, or its glide. */
  delay: number;
  avoid: { x: number; y: number; w: number; h: number }[];
  /** The name of the button to the details. */
  detailsLabel?: string;
  /** Opens the element's details, from a button past the line's end;
   * none, no button. */
  onDetails?: () => void;
}) {
  const name = title.name;
  const doc = docShown(title.doc, narrow);
  const [wait] = useState(delay);
  const leave = useLeaveGhost<HTMLDivElement>(LEADER_LEAVE_MS, motionAllowed);

  // As wide as the longer of the two, as the browser sets them.
  const measure = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const widths = [...el.children].map(
      (child) => child.getBoundingClientRect().width,
    );
    setWidth(Math.max(0, ...widths));
  }, [name, doc, narrow]);

  const written = useWriting(name, doc, wait);

  const lines = doc ? (narrow ? 1 : 2) : 0;
  const button = onDetails ? (narrow ? BUTTON_NARROW : BUTTON) : 0;
  const l = leaderGeometry(g, view, { w: width, lines }, narrow, avoid, button);
  const label = doc ? `${name}: ${doc}` : name;
  return (
    <div
      ref={leave}
      className={`sight-leader sight-leader-${l?.side ?? "right"}${narrow ? " sight-leader-narrow" : ""}`}
      role="note"
      aria-label={label}
      style={
        {
          "--leader-delay": `${wait}ms`,
          "--leader-line-delay": `${wait + LEADER_DOT_MS}ms`,
        } as CSSProperties
      }
    >
      <div ref={measure} className="sight-leader-measure" aria-hidden="true">
        <span className="sight-leader-name">{name}</span>
        {doc && <span className="sight-leader-text">{doc}</span>}
      </div>
      {l && (
        <>
          <svg className="sight-leader-wire" aria-hidden="true">
            <polyline
              className="sight-leader-line"
              points={`${l.start.x},${l.start.y} ${l.knee.x},${l.knee.y} ${l.end.x},${l.end.y}`}
              pathLength={1}
            />
            <circle
              className="sight-leader-dot"
              cx={l.start.x}
              cy={l.start.y}
              r={3}
              style={{ transformOrigin: `${l.start.x}px ${l.start.y}px` }}
            />
            <line
              className="sight-leader-tick"
              x1={l.end.x}
              y1={l.end.y - 4}
              x2={l.end.x}
              y2={l.end.y + 4}
            />
          </svg>
          <div
            className="sight-leader-name"
            aria-hidden="true"
            style={{
              left: l.text.x,
              top: l.knee.y - NAME_HEIGHT,
              width: l.text.width,
              height: NAME_HEIGHT,
            }}
          >
            <Written text={written.name} at={written} which="name" />
          </div>
          {doc && (
            <div
              className="sight-leader-doc"
              aria-hidden="true"
              style={{
                left: l.text.x,
                top: l.knee.y + 5,
                width: l.text.width,
                maxHeight: lines * DOC_LINE,
              }}
            >
              <Written text={written.doc} at={written} which="doc" />
            </div>
          )}
          {l.button && onDetails && (
            <button
              type="button"
              className="sight-leader-button"
              aria-label={detailsLabel}
              title={detailsLabel}
              style={{
                left: l.button.x - l.button.size / 2,
                top: l.button.y - l.button.size / 2,
                width: l.button.size,
                height: l.button.size,
              }}
              // Not the canvas's: no long press, no panning.
              onPointerDown={(event) => event.stopPropagation()}
              onClick={onDetails}
            >
              <svg
                viewBox="0 0 24 24"
                width={Math.round(l.button.size * 0.55)}
                height={Math.round(l.button.size * 0.55)}
                aria-hidden="true"
                focusable="false"
              >
                <path d={DETAILS_ICON} />
              </svg>
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** The button to the properties: like the sight's, a little smaller; on
 * a phone big enough for a finger. */
const BUTTON = 30;
const BUTTON_NARROW = 40;
/** Three lines, as the panel's rows. */
const DETAILS_ICON = "M5 7h14M5 12h9M5 17h12";

/** A text as far as it is written: the head glows while it is written,
 * the cursor after it. */
function Written({
  text,
  at,
  which,
}: {
  text: string;
  at: Writing;
  which: "name" | "doc";
}) {
  const writingHere = at.cursor === which && !at.done;
  const chars = [...text];
  const head = writingHere ? chars.pop() : undefined;
  return (
    <>
      {chars.join("")}
      {head !== undefined && (
        <span className={at.glyph ? "sight-leader-glyph" : "sight-leader-hot"}>
          {head}
        </span>
      )}
      {at.cursor === which && <span className="sight-leader-cursor" />}
    </>
  );
}

/** What is written now, a frame at a time; all at once where motion is
 * to be reduced. */
function useWriting(name: string, doc: string, wait: number): Writing {
  const all: Writing = {
    name,
    doc,
    cursor: null,
    glyph: false,
    done: true,
  };
  const [now, setNow] = useState<Writing | null>(() =>
    motionAllowed() ? writing(-wait, name, doc) : null,
  );
  /** Only the first writing waits for the sight; a changed text is
   * written again at once. */
  const first = useRef(true);
  useEffect(() => {
    if (!motionAllowed()) return;
    const delay = first.current ? wait : 0;
    first.current = false;
    let frame = 0;
    let started: number | null = null;
    const tick = (time: number) => {
      started ??= time;
      const w = writing(time - started - delay, name, doc);
      setNow(w);
      if (!w.done) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [name, doc, wait]);
  return now ?? all;
}

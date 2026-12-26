import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { Drum } from "./Drum.tsx";
import { motionAllowed, SIGHT_MENU_LEAVE_MS, useLeaveGhost } from "./motion.ts";
import { Sheet } from "./Sheet.tsx";
import { panelPlace, type SightGeometry } from "./geometry.ts";
import type { SightForm, SightFormLabels } from "./types.ts";

/** One place on the drum. */
type DrumItem = { key: string; label: string };
const OTHER = "other";
/** The attribute form's size, about (index.css). */
const FORM_WIDTH = 330;
const FORM_HEIGHT = 170;

/** A name, and the type turned up on a drum like a slot machine's reel;
 * Enter adds the attribute and empties the name for the next one. */
export function SightFormPanel({
  g,
  sheet,
  onClose,
  view,
  narrow,
  labels,
  form: { label, types, initial, other, modes, onAdd },
}: {
  g: SightGeometry;
  sheet: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  view: { w: number; h: number };
  narrow: boolean;
  labels: SightFormLabels;
  form: SightForm;
}) {
  const items: DrumItem[] = [
    { key: "", label: labels.none },
    ...types,
    ...(other ? [{ key: OTHER, label: labels.other }] : []),
  ];
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      items.findIndex((i) => i.key === initial),
    ),
  );
  const [name, setName] = useState("");
  const [typeName, setTypeName] = useState("");
  const [mode, setMode] = useState(modes?.[0]?.key);
  const suffix = modes?.find((m) => m.key === mode)?.suffix ?? "";
  // A name alone: nothing to type it by.
  const drum = types.length > 0 || other;
  const input = useRef<HTMLInputElement>(null);
  // On a phone the keyboard would cover the sheet before the type is seen:
  // the name is focused when tapped.
  useEffect(() => {
    if (!narrow) input.current?.focus({ preventScroll: true });
  }, [narrow]);
  const chosen = items[index]!;
  // Closed, the form and its wire go as they came, backwards
  //; on a phone the sheet does.
  const leaveForm = useLeaveGhost<HTMLFormElement>(
    SIGHT_MENU_LEAVE_MS,
    motionAllowed,
  );
  const leaveWire = useLeaveGhost<SVGSVGElement>(
    SIGHT_MENU_LEAVE_MS,
    motionAllowed,
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (drum && chosen.key === OTHER)
      onAdd(trimmed, null, typeName.trim(), mode);
    else onAdd(trimmed, drum ? chosen.key : "", "", mode);
    setName("");
    input.current?.focus({ preventScroll: true });
  }

  // Beside the ring, wired to the left button.
  const place = panelPlace(g, { w: FORM_WIDTH, h: FORM_HEIGHT }, view);
  const style: CSSProperties = narrow ? {} : { left: place.x, top: place.y };
  const form = (
    <form
      ref={leaveForm}
      role="group"
      aria-label={label}
      className={`sight-form${narrow ? " sight-sheet" : ""}${place.side === "right" ? " sight-form-right" : ""}`}
      style={style}
      onSubmit={submit}
    >
      <div className="sight-form-fields">
        {modes && modes.length > 1 && (
          <div
            role="group"
            aria-label={labels.modes}
            className="sight-modes"
          >
            {modes.map((m) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={m.key === mode}
                onClick={() => {
                  setMode(m.key);
                  input.current?.focus({ preventScroll: true });
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
        <label>
          {labels.name}
          <input
            ref={input}
            value={name}
            maxLength={200}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {drum && chosen.key === OTHER && (
          <label>
            {labels.typeName}
            <input
              value={typeName}
              placeholder={labels.typeNameHint}
              onChange={(event) => setTypeName(event.target.value)}
            />
          </label>
        )}
        <p className="sight-preview" aria-hidden="true">
          {name.trim() || "…"}
          {suffix}
          {drum && (
            <>
              {" "}
              :{" "}
              {chosen.key === OTHER
                ? typeName || "…"
                : chosen.key
                  ? chosen.label
                  : ""}
            </>
          )}
        </p>
        <button type="submit" disabled={!name.trim()}>
          {labels.add}
        </button>
      </div>
      {drum && (
        <Drum
          label={labels.type}
          items={items}
          index={index}
          onChange={setIndex}
        />
      )}
    </form>
  );
  return (
    <>
      {!narrow && (
        <svg ref={leaveWire} className="sight-wires" aria-hidden="true">
          <path
            className="sight-wire"
            d={place.wire}
            style={{ "--len": 600, "--d": "0ms" } as CSSProperties}
          />
        </svg>
      )}
      {narrow ? (
        <Sheet sheet={sheet} onClose={onClose}>
          {form}
        </Sheet>
      ) : (
        form
      )}
    </>
  );
}

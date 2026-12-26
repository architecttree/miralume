import type { SightGeometry } from "./geometry.ts";

/** A place on the canvas's screen, from its top left. */
export type Box = { x: number; y: number; w: number; h: number };

/** `data-*` attributes put on a button, for tours and tests. */
export type DataAttributes = { [name: `data-${string}`]: string | undefined };

type Side = {
  /** The button's name. */
  label: string;
  /** The button's icon: an SVG path, 24 by 24. */
  icon: string;
  data?: DataAttributes;
};

/** A button that does one thing at once. */
export type SightAction = Side & { kind: "action"; onClick: () => void };

export type SightMenuItem = {
  key: string;
  label: string;
  /** A number after the label (how many it reaches), and in words. */
  count?: number;
  countLabel?: string;
  data?: DataAttributes;
};

/** A button that opens a menu wired to it (on a phone, a sheet). */
export type SightMenu = Side & {
  kind: "menu";
  /** The menu's name. */
  title: string;
  items: SightMenuItem[];
  onPick: (key: string) => void;
};

/** A type the form turns up on its drum. */
export type SightType = { key: string; label: string };

/** One of the things the form adds. */
export type SightMode = { key: string; label: string; suffix?: string };

/** A button that opens a form: a name, and a type turned up on a drum. */
export type SightForm = Side & {
  kind: "form";
  /** The types on the drum, after "none". */
  types: SightType[];
  /** The key of the type the drum starts at. */
  initial: string;
  /** Whether the drum ends with "other…", a type typed by name. With no
   * types and no "other…" there is no drum: a name alone. */
  other: boolean;
  /** What is added, chosen in the form, the first at first; `suffix`
   * follows the name in the preview. */
  modes?: SightMode[];
  /** `type` is a key of `types`, "" for none, or null with `typed` the
   * name typed for "other…"; `mode` the key of the mode chosen. */
  onAdd: (
    name: string,
    type: string | null,
    typed: string,
    mode?: string,
  ) => void;
};

/** The words of the form. */
export type SightFormLabels = {
  name: string;
  type: string;
  none: string;
  other: string;
  typeName: string;
  typeNameHint?: string;
  add: string;
  modes: string;
};

/** The words the sight itself needs. */
export type SightLabels = {
  /** The sight as a group of buttons. */
  sight: string;
  /** The button at the leader line's end; needed with `onOpenDetails`. */
  details?: string;
  /** Needed with a form. */
  form?: SightFormLabels;
};

/** Draws more round the sight, given where its ring and arc are, and the
 * side whose menu or form is open, if one is. */
export type SightDecoration = (
  g: SightGeometry,
  open: "left" | "right" | null,
) => React.ReactNode;

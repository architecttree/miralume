import { Drum as DrumPart, type DrumItem } from "../Drum.ts";
import { usePart } from "./usePart.ts";

/** A reel like a slot machine's (of types, or of the ends of a
 * connection): wheel, swipe and the arrow keys turn it one place at a time
 * (scroll snapping); the place in the window is the one chosen. A place
 * marked `bad` is red, and so is the window while it is chosen. */
export function Drum(props: {
  label: string;
  items: DrumItem[];
  index: number;
  onChange: (index: number) => void;
}) {
  const { label, items, index, onChange } = props;
  const options = { label, items, index, onChange, controlled: true };
  return (
    <div ref={usePart<HTMLDivElement, typeof options>(DrumPart, options)} />
  );
}

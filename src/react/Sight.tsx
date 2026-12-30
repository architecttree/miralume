import { useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { sightGeometry, type SightGeometry } from "../geometry.ts";
import {
  Sight as SightPart,
  type SightOpen,
  type SightOptions,
} from "../Sight.ts";
import { usePart } from "./usePart.ts";

/** Draws more round the sight, given where its ring and arc are, and the
 * slot whose menu, form or popup is open, if one is. */
export type SightDecoration = (g: SightGeometry, open: SightOpen) => ReactNode;

export type SightProps = Omit<
  SightOptions,
  "narrow" | "decorate" | "onOpenChange"
> & {
  /** On a phone: buttons for a finger, and menus as sheets. */
  narrow: boolean;
  /** More to draw round the ring, in an SVG over the canvas; not while
   * the ring is not drawn (zoomed in past the canvas). */
  children?: SightDecoration;
};

/** The sight round `rect`: a ring with a 270-degree arc, a button on each
 * side and a leader line. Put over the canvas, outside what zooms, in a
 * positioned box of the canvas's size, so it keeps its size at any zoom. */
export function Sight(props: SightProps) {
  const { id, port, rect, view, left, right, title, onOpenDetails } = props;
  const { top, bottom, badge, gauge } = props;
  const { avoid, covers, narrow, labels, children } = props;
  const [open, setOpen] = useState<SightOpen>(null);
  /** Where `children` draw: an element of the sight's own. */
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const ref = usePart<HTMLDivElement, SightOptions>(SightPart, {
    // Each one named: one left out is taken back.
    id,
    port,
    rect,
    view,
    left,
    right,
    top,
    bottom,
    badge,
    gauge,
    title,
    onOpenDetails,
    avoid,
    covers,
    narrow,
    labels,
    decorate: children && setSvg,
    onOpenChange: setOpen,
  });
  // React takes back what it drew as the sight goes, but the sight is still
  // fading: a copy of it stays.
  useLayoutEffect(() => () => svg?.replaceWith(svg.cloneNode(true)), [svg]);
  const g = children && sightGeometry(rect, view, narrow, avoid, Boolean(port));
  return (
    <>
      <div ref={ref} style={{ display: "contents" }} />
      {svg && g?.ring && createPortal(children?.(g, open), svg)}
    </>
  );
}

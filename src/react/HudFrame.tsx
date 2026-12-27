import { HudFrame as FramePart, type HudFrameOptions } from "../HudFrame.ts";
import { usePart } from "./usePart.ts";

/** The frame of the panel it is put in: corners cut on a slant, a thin
 * line all round and a thick glowing line on the side of the screen's
 * edge. */
export function HudFrame({ side, open }: HudFrameOptions) {
  return (
    <svg
      ref={usePart<SVGSVGElement, HudFrameOptions>(FramePart, { side, open })}
    />
  );
}

/** A sheet from the bottom of a phone's screen in the panels' frame:
 * corners cut like the left panel's, inset from the screen's edges so that
 * all four lines show. */
export function HudSheet({ children }: { children: React.ReactNode }) {
  return (
    <div className="hud-sheet">
      <HudFrame side="bottom" open />
      {children}
    </div>
  );
}

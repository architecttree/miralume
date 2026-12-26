import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { SightTitle } from "./leader.ts";
import {
  motionAllowed,
  SIGHT_LEADER_WAIT_MS,
  SIGHT_LEAVE_MS,
  SIGHT_MENU_LEAVE_MS,
  useLeaveGhost,
} from "./motion.ts";
import { Sheet } from "./Sheet.tsx";
import {
  ARC_GAP,
  arcPath,
  railLayout,
  sightGeometry,
  type SightGeometry,
} from "./geometry.ts";
import { SightFormPanel } from "./SightForm.tsx";
import { SightLeader } from "./SightLeader.tsx";
import type {
  Box,
  DataAttributes,
  SightAction,
  SightDecoration,
  SightForm,
  SightLabels,
  SightMenu,
} from "./types.ts";

/** How long the leader line waits for the sight: to be drawn (styles.css
 * `.sight-arc`), or to glide to another node. */
const LEADER_AFTER_DRAW_MS = 440;
const LEADER_AFTER_GLIDE_MS = 220;

export type SightProps = {
  /** What it is on (data-sight-node). */
  id: string;
  /** The part of it the sight is on, if it is on one, such as a port:
   * drawn small round it (data-sight-port). */
  port?: string | null;
  /** The place it is round. */
  rect: Box;
  /** The canvas's size on the screen. */
  view: { w: number; h: number };
  left?: SightAction | SightForm | SightMenu | null;
  right?: SightAction | SightMenu | null;
  /** Its name and description, written along the leader line; none
   * without a name. */
  title?: SightTitle | null;
  /** Opens its details, from a button at the leader line's end. */
  onOpenDetails?: () => void;
  /** What the buttons keep off (a button floating over the canvas). */
  avoid?: Box[];
  /** What else the leader line keeps off (panels over the canvas). */
  covers?: Box[];
  /** On a phone: buttons for a finger, and menus as sheets. */
  narrow: boolean;
  labels: SightLabels;
  /** More to draw round the ring, in an SVG over the canvas; not while
   * the ring is not drawn (zoomed in past the canvas). */
  children?: SightDecoration;
};

/** The sight round `rect`: a ring with a 270-degree arc, a button on each
 * side and a leader line. Put over the canvas, outside what zooms, in a
 * positioned box of the canvas's size, so it keeps its size at any zoom. */
export function Sight({
  id: node,
  port = null,
  rect,
  view,
  left = null,
  right = null,
  title = null,
  onOpenDetails,
  avoid = [],
  covers = [],
  narrow,
  labels,
  children,
}: SightProps) {
  const [open, setOpen] = useState<null | "left" | "right">(null);
  const ref = useRef<HTMLDivElement>(null);
  // Let go of, the sight grows and fades.
  // With a leader line, it waits for the line's text to go.
  const leave = useLeaveGhost<HTMLDivElement>(
    SIGHT_LEAVE_MS + SIGHT_LEADER_WAIT_MS,
    motionAllowed,
  );
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      ref.current = el;
      leave(el);
    },
    [leave],
  );
  /** A phone's sheet, put over the whole screen outside the canvas. */
  const sheet = useRef<HTMLDivElement>(null);
  /** Where the sight was last drawn, and on which node. */
  const drawn = useRef<{ node: string; cx: number; cy: number } | null>(null);

  // A new node, a new sight.
  useEffect(() => setOpen(null), [node, port]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !sheet.current?.contains(target))
        setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const g = sightGeometry(rect, view, narrow, avoid, port !== null);
  const toggle = (which: "left" | "right") =>
    setOpen((o) => (o === which ? null : which));
  // Moved to another node, the sight glides there from the last one
  //; panning and zooming move it at once.
  const at = { node: `${node}|${port ?? ""}`, cx: g.cx, cy: g.cy };
  useLayoutEffect(() => {
    const from = drawn.current;
    drawn.current = at;
    const el = ref.current;
    if (!from || from.node === at.node || !el) return;
    if (!motionAllowed() || typeof el.animate !== "function") return;
    el.animate(
      [
        { translate: `${from.cx - at.cx}px ${from.cy - at.cy}px` },
        { translate: "0 0" },
      ],
      { duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  });

  const leader = title?.name && !port && !open ? title : null;
  const leaderDelay =
    drawn.current === null ? LEADER_AFTER_DRAW_MS : LEADER_AFTER_GLIDE_MS;

  return (
    <>
      <div
        ref={setRef}
        className={`target-sight${port ? " target-sight-port" : ""}${leader ? " with-leader" : ""}`}
        style={{ "--cx": `${g.cx}px`, "--cy": `${g.cy}px` } as CSSProperties}
        role="group"
        aria-label={labels.sight}
        data-sight-node={node}
        data-sight-port={port ?? undefined}
        // Not the canvas's: no long press, no panning.
        onPointerDown={(event) => event.stopPropagation()}
      >
        {g.ring && <Ring g={g} />}
        {g.ring && children && (
          <svg className="sight-decoration">{children(g)}</svg>
        )}
        {(["right", "left"] as const).map((side) => {
          const button = side === "right" ? right : left;
          if (!button) return null;
          return (
            <SightButton
              key={side}
              at={g[side]}
              size={g.size}
              label={button.label}
              open={open === side}
              onClick={
                button.kind === "action" ? button.onClick : () => toggle(side)
              }
              data={button.data}
              icon={button.icon}
            />
          );
        })}
        {[right, left].map((menu, i) => {
          const side = i === 0 ? "right" : "left";
          if (menu?.kind !== "menu" || open !== side) return null;
          return (
            <MenuRail
              key={side}
              side={side}
              g={g}
              view={view}
              menu={menu}
              narrow={narrow}
              sheet={sheet}
              onClose={() => setOpen(null)}
              onPick={(key) => {
                setOpen(null);
                menu.onPick(key);
              }}
            />
          );
        })}
        {open === "left" && left?.kind === "form" && labels.form && (
          <SightFormPanel
            g={g}
            sheet={sheet}
            onClose={() => setOpen(null)}
            view={view}
            narrow={narrow}
            labels={labels.form}
            form={left}
          />
        )}
      </div>
      {leader && (
        <SightLeader
          key={at.node}
          g={g}
          view={view}
          title={leader}
          narrow={narrow}
          delay={leaderDelay}
          avoid={[...avoid, ...covers]}
          detailsLabel={labels.details}
          onDetails={onOpenDetails}
        />
      )}
    </>
  );
}

function Ring({ g }: { g: SightGeometry }) {
  const arc = g.r + ARC_GAP;
  const tick = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    const p = (r: number) => ({
      x: g.cx + Math.cos(a) * r,
      y: g.cy + Math.sin(a) * r,
    });
    return { from: p(arc - 7), to: p(arc + 7) };
  };
  return (
    <svg className="sight-ring" aria-hidden="true">
      <circle
        className="sight-circle"
        cx={g.cx}
        cy={g.cy}
        r={g.r}
        pathLength={1}
      />
      <circle
        className="sight-dashes"
        cx={g.cx}
        cy={g.cy}
        r={g.r + 7}
        style={{ transformOrigin: `${g.cx}px ${g.cy}px` }}
      />
      {[90, 270].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            className="sight-tick"
            pathLength={1}
            x1={g.cx + Math.cos(a) * (g.r - 9)}
            y1={g.cy + Math.sin(a) * (g.r - 9)}
            x2={g.cx + Math.cos(a) * (g.r + 11)}
            y2={g.cy + Math.sin(a) * (g.r + 11)}
          />
        );
      })}
      <path className="sight-arc" d={arcPath(g.cx, g.cy, arc)} pathLength={1} />
      {[100, 10].map((deg) => {
        const { from, to } = tick(deg);
        return (
          <line
            key={deg}
            className="sight-arc-end"
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
          />
        );
      })}
    </svg>
  );
}

function SightButton({
  at,
  size,
  label,
  open,
  onClick,
  icon,
  data,
}: {
  at: { x: number; y: number };
  size: number;
  label: string;
  open: boolean;
  onClick: () => void;
  icon: string;
  data?: DataAttributes;
}) {
  return (
    <button
      type="button"
      className={`sight-button${open ? " sight-button-open" : ""}`}
      aria-label={label}
      title={label}
      aria-haspopup="true"
      aria-expanded={open}
      {...data}
      style={{
        left: at.x - size / 2,
        top: at.y - size / 2,
        width: size,
        height: size,
      }}
      onClick={onClick}
    >
      <svg
        viewBox="0 0 24 24"
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        aria-hidden="true"
        focusable="false"
      >
        <path d={open ? "M6 6l12 12M18 6L6 18" : icon} />
      </svg>
    </button>
  );
}

/** A menu wired to its button (on a phone, in a sheet from the bottom). */
function MenuRail({
  side,
  g,
  view,
  menu: { title: label, items },
  narrow,
  sheet,
  onClose,
  onPick,
}: {
  side: "left" | "right";
  g: SightGeometry;
  view: { w: number; h: number };
  menu: SightMenu;
  narrow: boolean;
  sheet: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onPick: (key: string) => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  // Closed, it goes as it came, backwards.
  const leave = useLeaveGhost<HTMLDivElement>(
    SIGHT_MENU_LEAVE_MS,
    motionAllowed,
  );
  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = [
      ...event.currentTarget.querySelectorAll<HTMLElement>("[role=menuitem]"),
    ];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const next =
      (at + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) %
      buttons.length;
    buttons[next]?.focus();
  };

  if (narrow)
    return (
      <Sheet sheet={sheet} onClose={onClose}>
        <div
          role="menu"
          aria-label={label}
          className="sight-sheet"
          onKeyDown={onKeyDown}
        >
          <div className="sight-sheet-title">{label}</div>
          {items.map((item, i) => (
            <button
              key={item.key}
              ref={i === 0 ? first : undefined}
              type="button"
              role="menuitem"
              aria-label={item.label}
              className="sight-sheet-item"
              {...item.data}
              onClick={() => onPick(item.key)}
            >
              {item.label}
              {item.count !== undefined && (
                <span className="sight-count">
                  {item.countLabel ?? item.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </Sheet>
    );

  const rail = railLayout(g.right, g.left, g.size, items.length, view, side);
  const left = rail.side === "left";
  return (
    <div
      ref={leave}
      role="menu"
      aria-label={label}
      className="sight-rail"
      onKeyDown={onKeyDown}
    >
      <svg className="sight-wires" aria-hidden="true">
        {rail.items.map((item, i) => (
          <path
            key={i}
            className="sight-wire"
            d={item.path}
            style={
              {
                "--len": item.length,
                "--d": `${i * 18}ms`,
              } as CSSProperties
            }
          />
        ))}
      </svg>
      {items.map((item, i) => {
        const spot = rail.items[i]!;
        return (
          <button
            key={item.key}
            ref={i === 0 ? first : undefined}
            type="button"
            role="menuitem"
            aria-label={item.label}
            title={item.countLabel}
            className={`sight-chip${left ? " sight-chip-left" : ""}`}
            {...item.data}
            style={
              {
                left: spot.x,
                top: spot.y,
                "--d": `${80 + i * 18}ms`,
              } as CSSProperties
            }
            onClick={() => onPick(item.key)}
          >
            <span className="sight-terminal" aria-hidden="true" />
            <span className="sight-chip-label">{item.label}</span>
            {item.count !== undefined && (
              <span className="sight-count">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}


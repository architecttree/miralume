import { useState } from "react";
import { Sight } from "miralume/react";
import { useSize } from "./demos/useSize.ts";

type Part = {
  id: string;
  doc: string;
  /** The middle, as a share of the canvas: wide, and on a phone. */
  wide: [number, number];
  phone: [number, number];
};
const PARTS: Part[] = [
  { id: "Camera", doc: "前方を撮影する", wide: [0.12, 0.27], phone: [0.24, 0.2] },
  { id: "Map", doc: "通れる場所を覚えておく", wide: [0.16, 0.78], phone: [0.24, 0.8] },
  { id: "Planner", doc: "次の動きを決める", wide: [0.45, 0.55], phone: [0.5, 0.5] },
  { id: "Arm", doc: "物をつかんで運ぶ", wide: [0.84, 0.24], phone: [0.76, 0.2] },
  { id: "Motor", doc: "車輪を回す", wide: [0.86, 0.78], phone: [0.76, 0.8] },
];
const LINKS: [string, string][] = [
  ["Camera", "Planner"],
  ["Map", "Planner"],
  ["Planner", "Arm"],
  ["Planner", "Motor"],
];
const TYPES = ["Real", "Integer", "Boolean", "String"].map((t) => ({
  key: t,
  label: t,
}));

/** The first thing on the page: a small diagram to try the sight on. */
export function Hero() {
  const [canvas, view] = useSize<HTMLDivElement>();
  const [on, setOn] = useState<string | null>("Planner");
  const [attributes, setAttributes] = useState<Record<string, string[]>>({
    Planner: ["goal : Pose"],
  });
  const narrow = view.w < 640;
  const place = (part: Part) => {
    const [px, py] = narrow ? part.phone : part.wide;
    const w = narrow ? 96 : 128;
    const h = 42 + Math.min(attributes[part.id]?.length ?? 0, 3) * 18;
    return { x: px * view.w - w / 2, y: py * view.h - h / 2, w, h };
  };
  const part = PARTS.find((p) => p.id === on);
  const linked = LINKS.flatMap(([a, b]) =>
    a === on ? [b] : b === on ? [a] : [],
  );

  return (
    <div ref={canvas} className="canvas hero-canvas" onClick={() => setOn(null)}>
      {view.w > 0 && (
        <>
          <svg className="links" aria-hidden="true">
            {LINKS.map(([a, b]) => {
              const from = place(PARTS.find((p) => p.id === a)!);
              const to = place(PARTS.find((p) => p.id === b)!);
              const [x1, y1] = [from.x + from.w / 2, from.y + from.h / 2];
              const [x2, y2] = [to.x + to.w / 2, to.y + to.h / 2];
              const mid = (x1 + x2) / 2;
              return (
                <path
                  key={a + b}
                  className={a === on || b === on ? "lit" : undefined}
                  d={`M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`}
                />
              );
            })}
          </svg>
          {PARTS.map((p) => {
            const box = place(p);
            return (
              <button
                key={p.id}
                className="node"
                aria-pressed={p.id === on}
                style={{
                  left: box.x,
                  top: box.y,
                  width: box.w,
                  height: box.h,
                }}
                onClick={(event) => {
                  event.stopPropagation();
                  setOn(p.id);
                }}
              >
                {p.id}
                {attributes[p.id]?.slice(-3).map((a, i) => (
                  <small key={i}>{a}</small>
                ))}
              </button>
            );
          })}
          {part && (
            <div onClick={(event) => event.stopPropagation()}>
              <Sight
                id={part.id}
                rect={place(part)}
                view={view}
                narrow={narrow}
                title={{ name: part.id, doc: part.doc }}
                left={{
                  kind: "form",
                  label: "属性を追加",
                  icon: "M12 5v14M5 12h14",
                  types: TYPES,
                  initial: "Real",
                  other: false,
                  onAdd: (name, type) =>
                    setAttributes((all) => ({
                      ...all,
                      [part.id]: [
                        ...(all[part.id] ?? []),
                        type ? `${name} : ${type}` : name,
                      ],
                    })),
                }}
                right={{
                  kind: "menu",
                  label: "つながる相手へ移る",
                  title: "つながる相手へ移る",
                  icon: "M5 12h14M13 6l6 6-6 6",
                  items: linked.map((id) => ({ key: id, label: id })),
                  onPick: setOn,
                }}
                labels={{
                  sight: `${part.id} の操作`,
                  form: {
                    name: "名前",
                    type: "型",
                    none: "なし",
                    other: "その他…",
                    typeName: "型の名前",
                    add: "追加",
                    modes: "追加するもの",
                  },
                }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

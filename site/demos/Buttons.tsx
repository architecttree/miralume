import { useState } from "react";
import { Sight, type SightAction, type SightForm, type SightMenu } from "miralume/react";
import { useSize } from "./useSize.ts";

export function Buttons() {
  const [canvas, view] = useSize<HTMLDivElement>();
  const [leftKind, setLeftKind] = useState<"form" | "action">("form");
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width: 600px)").matches,
  );
  const [said, setSaid] = useState("左右のボタンを押してみてください");

  const form: SightForm = {
    kind: "form",
    label: "属性を追加",
    icon: "M12 5v14M5 12h14",
    types: [
      { key: "int", label: "Integer" },
      { key: "real", label: "Real" },
      { key: "text", label: "String" },
    ],
    initial: "real",
    other: true, // 最後に「その他」を足し、型の名前を入力できるようにする
    modes: [
      { key: "attribute", label: "属性" },
      { key: "operation", label: "操作", suffix: "()" },
    ],
    onAdd: (name, type, typed, mode) =>
      setSaid(`onAdd(${[name, type, typed, mode].map((v) => JSON.stringify(v)).join(", ")})`),
  };
  const action: SightAction = {
    kind: "action",
    label: "複製",
    icon: "M8 8h11v11H8zM5 16V5h11",
    onClick: () => setSaid("onClick()"),
  };
  const menu: SightMenu = {
    kind: "menu",
    label: "たどる",
    title: "関係をたどる",
    icon: "M5 12h14M13 6l6 6-6 6",
    items: [
      { key: "uses", label: "使う", count: 3, countLabel: "3 件" },
      { key: "usedBy", label: "使われる", count: 1, countLabel: "1 件" },
      { key: "part", label: "部品" },
    ],
    onPick: (key) => setSaid(`onPick(${JSON.stringify(key)})`),
  };
  const rect = { x: view.w / 2 - 60, y: 170, w: 120, h: 48 };

  return (
    <>
      <div className="switches">
        <button
          aria-pressed={leftKind === "form"}
          onClick={() => setLeftKind("form")}
        >
          左: form
        </button>
        <button
          aria-pressed={leftKind === "action"}
          onClick={() => setLeftKind("action")}
        >
          左: action
        </button>
        <button aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>
          narrow
        </button>
      </div>
      <div ref={canvas} className="canvas tall">
        <div
          className="node"
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        >
          Planner
        </div>
        {view.w > 0 && (
          <Sight
            id="planner"
            rect={rect}
            view={view}
            narrow={narrow}
            left={leftKind === "form" ? form : action}
            right={menu}
            labels={{
              sight: "Planner の操作",
              form: {
                name: "名前",
                type: "型",
                none: "なし",
                other: "その他…",
                typeName: "型の名前",
                typeNameHint: "例: Pose",
                add: "追加",
                modes: "追加するもの",
              },
            }}
          />
        )}
        <output className="said">{said}</output>
      </div>
    </>
  );
}

import { useState } from "react";
import { Sight } from "miralume/react";
import { useSize } from "./useSize.ts";

export function FirstSight() {
  const [canvas, view] = useSize<HTMLDivElement>();
  const [selected, setSelected] = useState(true);
  const [picked, setPicked] = useState("");
  // 囲む場所。左上を原点にした、画面上の座標。
  const rect = { x: view.w * 0.36 - 60, y: 150, w: 120, h: 48 };

  return (
    <div ref={canvas} className="canvas" onClick={() => setSelected(false)}>
      <button
        className="node"
        style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        onClick={(event) => {
          event.stopPropagation();
          setSelected(true);
        }}
      >
        Camera
      </button>
      {selected && view.w > 0 && (
        // 照準の中のクリックで、選択を外さないようにする。
        <div onClick={(event) => event.stopPropagation()}>
          <Sight
            id="camera"
            rect={rect}
            view={view}
            narrow={view.w < 600}
            title={{ name: "Camera", doc: "前方を撮影する" }}
            right={{
              kind: "menu",
              label: "つなぐ",
              title: "つなぐ",
              icon: "M5 12h14M13 6l6 6-6 6", // 24 x 24 の SVG のパス
              items: [
                { key: "push", label: "送る" },
                { key: "pull", label: "受け取る" },
              ],
              onPick: setPicked,
            }}
            labels={{ sight: "選択中" }}
          />
        </div>
      )}
      <output className="said">{picked && `onPick("${picked}")`}</output>
    </div>
  );
}

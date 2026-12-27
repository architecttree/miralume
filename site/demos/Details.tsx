import { useState } from "react";
import { HudFrame, Sight, usePresence } from "miralume/react";
import { useSize } from "./useSize.ts";
import "./Details.css";

export function Details() {
  const [canvas, view] = useSize<HTMLDivElement>();
  const [open, setOpen] = useState(false);
  // 閉じたあとも 200 ms だけ "closing" になり、その間に CSS で動かす。
  const panel = usePresence(open, 200);
  const rect = { x: view.w * 0.3 - 50, y: 210, w: 100, h: 44 };

  return (
    <div ref={canvas} className="canvas tall">
      <div
        className="node"
        style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
      >
        Motor
      </div>
      {view.w > 0 && (
        <Sight
          id="motor"
          rect={rect}
          view={view}
          narrow={view.w < 600}
          title={{ name: "Motor", doc: "車輪を回す" }}
          onOpenDetails={() => setOpen(true)}
          labels={{ sight: "選択中", details: "詳細を開く" }}
        />
      )}
      {panel !== "closed" && (
        <aside className={`panel panel-${panel}`} aria-label="Motor の詳細">
          <HudFrame side="right" open />
          <header>
            Motor
            <button onClick={() => setOpen(false)}>閉じる</button>
          </header>
          <dl>
            <dt>最大トルク</dt>
            <dd>2.4 N·m</dd>
            <dt>電圧</dt>
            <dd>24 V</dd>
          </dl>
        </aside>
      )}
    </div>
  );
}

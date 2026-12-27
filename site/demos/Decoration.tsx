import { Sight } from "miralume/react";
import { useSize } from "./useSize.ts";

const LOAD = 0.68;

export function Decoration() {
  const [canvas, view] = useSize<HTMLDivElement>();
  const rect = { x: view.w / 2 - 50, y: 140, w: 100, h: 44 };

  return (
    <div ref={canvas} className="canvas">
      <div
        className="node"
        style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
      >
        Arm
      </div>
      {view.w > 0 && (
        <Sight
          id="arm"
          rect={rect}
          view={view}
          narrow={view.w < 600}
          labels={{ sight: "選択中" }}
        >
          {(g) => {
            // 外側の弧（g.arc）より外に、負荷の目盛りを描く。
            const r = g.arc + 14;
            return (
              <g transform={`rotate(-90 ${g.cx} ${g.cy})`} fill="none">
                <circle
                  cx={g.cx}
                  cy={g.cy}
                  r={r}
                  stroke="var(--border)"
                  strokeWidth={6}
                />
                <circle
                  cx={g.cx}
                  cy={g.cy}
                  r={r}
                  stroke="var(--danger)"
                  strokeWidth={6}
                  pathLength={1}
                  strokeDasharray={`${LOAD} 1`}
                />
              </g>
            );
          }}
        </Sight>
      )}
      <span className="said">負荷 {LOAD * 100}%</span>
    </div>
  );
}

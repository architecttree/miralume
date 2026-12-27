import { useState } from "react";
import { Sight } from "miralume/react";
import { useSize } from "./useSize.ts";

export function Port() {
  const [canvas, view] = useSize<HTMLDivElement>();
  const [port, setPort] = useState<string | null>("out");
  const node = { x: view.w / 2 - 80, y: 125, w: 160, h: 70 };
  const ports = [
    { id: "in", x: node.x - 8, y: 152, w: 16, h: 16 },
    { id: "out", x: node.x + node.w - 8, y: 152, w: 16, h: 16 },
  ];
  // ポートを選んでいればその場所を、なければ節点の場所を渡す。
  const rect = ports.find((p) => p.id === port) ?? node;

  return (
    <div ref={canvas} className="canvas">
      <button
        className="node"
        style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
        onClick={() => setPort(null)}
      >
        Driver
      </button>
      {ports.map((p) => (
        <button
          key={p.id}
          className="port"
          aria-label={`ポート ${p.id}`}
          style={{ left: p.x, top: p.y }}
          onClick={() => setPort(p.id)}
        />
      ))}
      {view.w > 0 && (
        <Sight
          id="driver"
          port={port}
          rect={rect}
          view={view}
          narrow={view.w < 600}
          title={{ name: "Driver" }}
          labels={{ sight: "選択中" }}
        />
      )}
    </div>
  );
}

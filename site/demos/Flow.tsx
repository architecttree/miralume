import { useState } from "react";
import {
  Background,
  Controls,
  Position,
  ReactFlow,
  useInternalNode,
  useNodesState,
  useViewport,
  type Edge,
  type Node,
} from "@xyflow/react";
import { Sight } from "miralume/react";
import { useSize } from "./useSize.ts";

const sides = { sourcePosition: Position.Right, targetPosition: Position.Left };
const start: Node[] = [
  { id: "sensor", position: { x: 0, y: 100 }, data: { label: "Sensor" }, ...sides },
  { id: "filter", position: { x: 300, y: 0 }, data: { label: "Filter" }, ...sides },
  { id: "logger", position: { x: 300, y: 200 }, data: { label: "Logger" }, ...sides },
];
const edges: Edge[] = [
  { id: "a", source: "sensor", target: "filter" },
  { id: "b", source: "sensor", target: "logger" },
];

/** React Flow の節点の場所を、画面上の四角形に直して照準に渡す。 */
function SightOnNode({ id, view }: { id: string; view: { w: number; h: number } }) {
  const node = useInternalNode(id);
  const { x, y, zoom } = useViewport();
  if (!node) return null;
  const at = node.internals.positionAbsolute;
  return (
    <Sight
      id={id}
      rect={{
        x: at.x * zoom + x,
        y: at.y * zoom + y,
        w: (node.measured.width ?? 0) * zoom,
        h: (node.measured.height ?? 0) * zoom,
      }}
      view={view}
      narrow={view.w < 600}
      title={{ name: String(node.data.label) }}
      labels={{ sight: "選択中" }}
    />
  );
}

export function Flow() {
  const [canvas, view] = useSize<HTMLDivElement>();
  const [nodes, , onNodesChange] = useNodesState(start);
  const [selected, setSelected] = useState<string | null>("sensor");
  return (
    <div ref={canvas} className="canvas tall">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onNodeClick={(_, node) => setSelected(node.id)}
        onPaneClick={() => setSelected(null)}
        fitView
        fitViewOptions={{ padding: "70px", maxZoom: 1 }}
        zoomOnScroll={false}
        preventScrolling={false}
      >
        <Background />
        <Controls showInteractive={false} />
        {selected && <SightOnNode id={selected} view={view} />}
      </ReactFlow>
    </div>
  );
}

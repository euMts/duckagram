import { memo } from "react";
import { BaseEdge, Handle, NodeResizeControl, Position, type Edge, type EdgeProps, type Node, type NodeProps } from "@xyflow/react";
import type { DiagramNode, Point } from "../domain/schema";
import type { Segment } from "../geometry/primitives";

export type FlowNode = Node<{ node: DiagramNode; resize: (id: string, position: Point, width: number, height: number, commit: boolean) => void }, "rectangle">;
export type FlowEdge = Edge<{ segments: Segment[]; waypoints: Point[] }, "diagram">;

const position = { top: Position.Top, right: Position.Right, bottom: Position.Bottom, left: Position.Left };

const Rectangle = memo(function Rectangle({ data: { node, resize }, selected, isConnectable }: NodeProps<FlowNode>) {
  return (
    <>
      <div className="diagram-rectangle" style={{ background: node.style.fill }} title={node.data.label}>
        <span>{node.data.label || "Rectangle"}</span>
      </div>
      {node.ports.map((port) => (
        <Handle
          key={port.id}
          id={port.id}
          position={position[port.side]}
          type="source"
          aria-label={`${node.data.label || "Rectangle"} ${port.side} port`}
          isConnectable={isConnectable}
          style={port.side === "left" || port.side === "right" ? { top: `${port.offset * 100}%` } : { left: `${port.offset * 100}%` }}
        />
      ))}
      {selected && (
        <NodeResizeControl
          position="bottom-right"
          minWidth={1}
          minHeight={1}
          maxWidth={1e9}
          maxHeight={1e9}
          className="diagram-resizer"
          onResize={(_, { x, y, width, height }) => resize(node.id, { x, y }, width, height, false)}
          onResizeEnd={(_, { x, y, width, height }) => resize(node.id, { x, y }, width, height, true)}
        />
      )}
    </>
  );
});

const DiagramPath = memo(function DiagramPath({ id, data, style, markerEnd, selected }: EdgeProps<FlowEdge>) {
  const first = data?.segments[0];
  if (!first) return null;
  const path = `M ${first.start.x} ${first.start.y} ${data.segments.map(({ end }) => `L ${end.x} ${end.y}`).join(" ")}`;
  return (
    <>
      <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} interactionWidth={20} />
      {selected && data.waypoints.map(({ x, y }, index) => (
        <circle key={index} className="diagram-waypoint" cx={x} cy={y} r={5} />
      ))}
    </>
  );
});

export const nodeTypes = { rectangle: Rectangle };
export const edgeTypes = { diagram: DiagramPath };

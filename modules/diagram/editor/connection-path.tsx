import { useId } from "react";
import { BaseEdge, useViewportStore, ViewportPortal } from "@xyflow/react";
import { DEFAULT_EDGE_STROKE_WIDTH, type DiagramEdge, type DiagramNode, type Point } from "../domain/schema";
import type { Segment } from "../geometry/primitives";
import { getEdgeSegments, resolveEndpoint } from "../geometry/routes";

type ConnectionGeometry = { segments: Segment[]; start?: Point; style: DiagramEdge["style"] };

export function edgeGeometry(edge: DiagramEdge, nodes: ReadonlyMap<string, DiagramNode>): ConnectionGeometry {
  return {
    start: resolveEndpoint(edge.source, nodes)?.point,
    segments: getEdgeSegments(edge, nodes),
    style: edge.style,
  };
}

export function ConnectionPath({ id, geometry, selected = false, interactive = false }: {
  id: string;
  geometry: ConnectionGeometry;
  selected?: boolean;
  interactive?: boolean;
}) {
  const zoom = useViewportStore((state) => state.transform[2]);
  const markerId = useId();
  const { segments, style } = geometry;
  const start = segments[0]?.start ?? geometry.start;
  if (!start) return null;
  const path = `M ${start.x} ${start.y} ${segments.map(({ end }) => `L ${end.x} ${end.y}`).join(" ") || "l 0.001 0"}`;
  const stroke = style.stroke ?? "#496159";
  const strokeWidth = style.strokeWidth ?? DEFAULT_EDGE_STROKE_WIDTH;
  const arrow = style.arrowEnd !== false && segments.length > 0;

  return (
    <>
      {arrow && <defs>
        <marker id={markerId} markerWidth={12.5} markerHeight={12.5} viewBox="-10 -10 20 20"
          markerUnits="strokeWidth" orient="auto" refX="0" refY="0">
          <polyline points="-5,-4 0,0 -5,4 -5,-4" fill={stroke} stroke={stroke}
            strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>}
      {selected && <path className="diagram-edge-highlight" d={path} strokeWidth={strokeWidth + 1.5 / zoom} />}
      <BaseEdge id={id} path={path} style={{ stroke, strokeWidth }}
        markerEnd={arrow ? `url(#${markerId})` : undefined}
        interactionWidth={interactive ? Math.max(strokeWidth, 20 / zoom) : 0} />
    </>
  );
}

export function ConnectionDraft({ edge, nodes }: { edge: DiagramEdge; nodes: ReadonlyMap<string, DiagramNode> }) {
  return (
    <ViewportPortal>
      <svg className="diagram-connection-draft" aria-hidden="true">
        <ConnectionPath id={edge.id} geometry={edgeGeometry(edge, nodes)} />
      </svg>
    </ViewportPortal>
  );
}

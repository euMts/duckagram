import type { DiagramEdge, DiagramNode, Point, Port } from "../domain/schema";
import { distanceBetweenPoints, EPSILON, getPortPosition, type Segment } from "./primitives";

const direction: Record<Port["side"], Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

function endpoint(nodes: ReadonlyMap<string, DiagramNode>, ref: DiagramEdge["source"]) {
  const node = nodes.get(ref.nodeId);
  const port = node?.ports.find(({ id }) => id === ref.portId);
  const point = node && getPortPosition(node, ref.portId);
  if (port && point) return { point, outward: direction[port.side] };
}

function appendPoint(points: Point[], point: Point) {
  const last = points.at(-1);
  if (last?.x === point.x && last.y === point.y) return;
  const previous = points.at(-2);
  if (last && previous && (
    (previous.x === last.x && last.x === point.x && (last.y - previous.y) * (point.y - last.y) > 0) ||
    (previous.y === last.y && last.y === point.y && (last.x - previous.x) * (point.x - last.x) > 0)
  )) {
    points.pop();
  }
  points.push(point);
}

function orthogonalPoints(points: Point[], horizontalFirst: boolean, horizontalLast: boolean): Point[] {
  const resolved: Point[] = [];
  points.forEach((point, index) => {
    const previous = resolved.at(-1);
    if (previous && previous.x !== point.x && previous.y !== point.y) {
      const horizontal = index === 1 ? horizontalFirst : index !== points.length - 1 || !horizontalLast;
      appendPoint(resolved, horizontal ? { x: point.x, y: previous.y } : { x: previous.x, y: point.y });
    }
    appendPoint(resolved, point);
  });
  return resolved;
}

export function getEdgeSegments(edge: DiagramEdge, nodes: ReadonlyMap<string, DiagramNode>): Segment[] {
  const source = endpoint(nodes, edge.source);
  const target = endpoint(nodes, edge.target);
  if (!source || !target) return [];
  if (edge.route.kind === "straight") {
    return distanceBetweenPoints(source.point, target.point) <= EPSILON ? [] : [{ start: source.point, end: target.point }];
  }

  let points: Point[];
  if (edge.route.mode === "manual" && edge.route.waypoints.length) {
    points = orthogonalPoints(
      [source.point, ...edge.route.waypoints, target.point],
      source.outward.x !== 0,
      target.outward.x !== 0,
    );
  } else {
    const stub = ({ point, outward }: typeof source) => ({ x: point.x + 20 * outward.x, y: point.y + 20 * outward.y });
    const start = stub(source);
    const end = stub(target);
    const midpoint = (start.x + end.x) / 2;
    const waypoints = source.outward.x && target.outward.x
      ? [start, { x: midpoint, y: start.y }, { x: midpoint, y: end.y }, end]
      : [start, end];
    points = orthogonalPoints([source.point, ...waypoints, target.point], true, true);
  }
  return points.slice(1).map((end, index) => ({ start: points[index], end }));
}

export function getEdgeLength(edge: DiagramEdge, nodes: ReadonlyMap<string, DiagramNode>): number {
  return getEdgeSegments(edge, nodes).reduce((length, { start, end }) => length + distanceBetweenPoints(start, end), 0);
}

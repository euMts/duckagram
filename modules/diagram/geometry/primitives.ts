import type { DiagramNode, Point } from "../domain/schema";

export const EPSILON = 1e-7;

export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Segment = { start: Point; end: Point };
export type SegmentIntersection =
  | { kind: "crossing" | "touch"; point: Point }
  | { kind: "overlap"; segment: Segment };

export function getNodeBounds({ position, size }: DiagramNode): Bounds {
  return { left: position.x, top: position.y, right: position.x + size.width, bottom: position.y + size.height };
}

export function getPortPosition(node: DiagramNode, portId: string): Point | undefined {
  const port = node.ports.find(({ id }) => id === portId);
  if (!port) return;
  const { left, right, top, bottom } = getNodeBounds(node);
  const x = left + node.size.width * port.offset;
  const y = top + node.size.height * port.offset;
  switch (port.side) {
    case "top": return { x, y: top };
    case "right": return { x: right, y };
    case "bottom": return { x, y: bottom };
    case "left": return { x: left, y };
  }
}

export function distanceBetweenPoints(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function distanceBetweenRectangles(a: Bounds, b: Bounds): number {
  return Math.hypot(
    Math.max(0, a.left - b.right, b.left - a.right),
    Math.max(0, a.top - b.bottom, b.top - a.bottom),
  );
}

export function pointAt({ start, end }: Segment, t: number): Point {
  return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
}

const subtract = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function pointOnSegment(point: Point, segment: Segment): boolean {
  const vector = subtract(segment.end, segment.start);
  const lengthSquared = dot(vector, vector);
  if (lengthSquared <= EPSILON ** 2) return distanceBetweenPoints(point, segment.start) <= EPSILON;
  const t = clamp(dot(subtract(point, segment.start), vector) / lengthSquared);
  return distanceBetweenPoints(point, pointAt(segment, t)) <= EPSILON;
}

export function intersectSegments(a: Segment, b: Segment): SegmentIntersection | undefined {
  const r = subtract(a.end, a.start);
  const s = subtract(b.end, b.start);
  const lengthA = Math.hypot(r.x, r.y);
  const lengthB = Math.hypot(s.x, s.y);
  if (lengthA <= EPSILON) return pointOnSegment(a.start, b) ? { kind: "touch", point: a.start } : undefined;
  if (lengthB <= EPSILON) return pointOnSegment(b.start, a) ? { kind: "touch", point: b.start } : undefined;

  const difference = subtract(b.start, a.start);
  const denominator = cross(r, s);
  const toleranceA = EPSILON / lengthA;
  const toleranceB = EPSILON / lengthB;
  if (Math.abs(denominator) / Math.max(lengthA, lengthB) <= EPSILON &&
      Math.abs(cross(difference, r)) / lengthA <= EPSILON &&
      Math.abs(cross(subtract(b.end, a.start), r)) / lengthA <= EPSILON) {
    const first = dot(difference, r) / (lengthA ** 2);
    const second = dot(subtract(b.end, a.start), r) / (lengthA ** 2);
    const start = Math.max(0, Math.min(first, second));
    const end = Math.min(1, Math.max(first, second));
    if (end < start - toleranceA) return;
    if (end - start <= toleranceA) return { kind: "touch", point: pointAt(a, clamp((start + end) / 2)) };
    return { kind: "overlap", segment: { start: pointAt(a, start), end: pointAt(a, end) } };
  }

  if (denominator === 0) return;
  const t = cross(difference, s) / denominator;
  const u = cross(difference, r) / denominator;
  if (t < -toleranceA || t > 1 + toleranceA || u < -toleranceB || u > 1 + toleranceB) return;
  const interior = t > toleranceA && t < 1 - toleranceA && u > toleranceB && u < 1 - toleranceB;
  return { kind: interior ? "crossing" : "touch", point: pointAt(a, clamp(t)) };
}

export function segmentInBounds(segment: Segment, bounds: Bounds): [number, number] | undefined {
  let enter = 0;
  let leave = 1;
  const { start, end } = segment;
  for (const [origin, delta, min, max] of [
    [start.x, end.x - start.x, bounds.left, bounds.right],
    [start.y, end.y - start.y, bounds.top, bounds.bottom],
  ]) {
    if (min > max) return;
    if (Math.abs(delta) <= EPSILON) {
      if (origin < min || origin > max) return;
      continue;
    }
    const a = (min - origin) / delta;
    const b = (max - origin) / delta;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
    if (enter > leave) return;
  }
  return [enter, leave];
}

export function expandBounds(bounds: Bounds, distance: number): Bounds {
  return {
    left: bounds.left - distance,
    top: bounds.top - distance,
    right: bounds.right + distance,
    bottom: bounds.bottom + distance,
  };
}

export function intersectsNode(segment: Segment, bounds: Bounds, clearance = 0): boolean {
  return segmentInBounds(segment, expandBounds(bounds, Math.max(0, clearance))) !== undefined;
}

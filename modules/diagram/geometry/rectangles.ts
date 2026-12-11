import type { DiagramNode, Point } from "../domain/schema";
import { distanceToSegment, EPSILON, getNodeCorners, rotateVector, type Segment } from "./primitives";

export function measureRectangles(a: DiagramNode, b: DiagramNode): { overlap: boolean; distance: number } {
  const cornersA = getNodeCorners(a);
  const cornersB = getNodeCorners(b);
  const axes = [a, b].flatMap(({ rotation = 0 }) => [
    rotateVector({ x: 1, y: 0 }, rotation),
    rotateVector({ x: 0, y: 1 }, rotation),
  ]);
  let touching = false;
  for (const axis of axes) {
    const project = (point: Point) => point.x * axis.x + point.y * axis.y;
    const pa = cornersA.map(project);
    const pb = cornersB.map(project);
    const gap = Math.max(Math.min(...pb) - Math.max(...pa), Math.min(...pa) - Math.max(...pb));
    if (gap > EPSILON) {
      const distances = (points: Point[], sides: Segment[]) =>
        points.flatMap((point) => sides.map((side) => distanceToSegment(point, side)));
      const sides = (points: Point[]) => points.map((start, index) => ({ start, end: points[(index + 1) % points.length] }));
      return { overlap: false, distance: Math.min(...distances(cornersA, sides(cornersB)), ...distances(cornersB, sides(cornersA))) };
    }
    if (gap >= -EPSILON) touching = true;
  }
  return { overlap: !touching, distance: 0 };
}

import assert from "node:assert/strict";
import { test } from "node:test";
import { createRectangle } from "@/modules/diagram/domain/schema";
import { EPSILON, getNodeCorners, resolveAnchor, rotateVector } from "@/modules/diagram/geometry/primitives";
import { resizeFromGrip } from "@/modules/diagram/geometry/resize";

const rectangle = createRectangle("rectangle", { x: 20, y: 40 });

test("resizing from each side keeps the opposite side in place", () => {
  const { position, size } = rectangle;
  assert.deepEqual(resizeFromGrip(rectangle, { x: 0, y: -1 }, { x: 12, y: -10 }, false), {
    position: { x: position.x, y: position.y - 10 }, size: { width: size.width, height: size.height + 10 }, rotation: undefined,
  });
  assert.equal(resizeFromGrip(rectangle, { x: 1, y: 0 }, { x: 30, y: 12 }, false).size.width, size.width + 30);
  assert.equal(resizeFromGrip(rectangle, { x: 0, y: 1 }, { x: 12, y: 10 }, false).position.y, position.y);
  assert.equal(resizeFromGrip(rectangle, { x: -1, y: 0 }, { x: -20, y: 20 }, false).position.x, position.x - 20);
});

test("corner resizing preserves both axes and clamps at the minimum", () => {
  const grown = resizeFromGrip(rectangle, { x: 1, y: 1 }, { x: 25, y: 15 }, false);
  assert.deepEqual(grown.position, rectangle.position);
  assert.deepEqual(grown.size, { width: 185, height: 95 });
  const shrunk = resizeFromGrip(rectangle, { x: -1, y: -1 }, { x: 1000, y: 1000 }, false);
  assert.deepEqual(shrunk.size, { width: 1, height: 1 });
  assert.deepEqual(shrunk.position, { x: 179, y: 119 });
});

test("proportional resize keeps the opposite rotated corner in place", () => {
  const rotated = { ...rectangle, rotation: 33 };
  const originalCorner = getNodeCorners(rotated)[0];
  const next = {
    ...rotated,
    ...resizeFromGrip(rotated, { x: 1, y: 1 }, rotateVector({ x: 80, y: 40 }, 33), true),
  };
  assert(Math.abs(next.size.width / next.size.height - 2) < EPSILON);
  const corner = getNodeCorners(next)[0];
  assert(Math.hypot(corner.x - originalCorner.x, corner.y - originalCorner.y) < EPSILON);
});

test("the canonical anchor combines the position, dimensions, rotation, and outward normal", () => {
  const resized = { ...rectangle, ...resizeFromGrip(rectangle, { x: 1, y: 0 }, { x: 40, y: 0 }, false) };
  assert.deepEqual(resolveAnchor(resized, "right"), { point: { x: 220, y: 80 }, normal: { x: 1, y: 0 } });
  const rotated = resolveAnchor({ ...resized, rotation: 90 }, "right");
  assert(rotated);
  assert(Math.abs(rotated.point.x - 120) < EPSILON && Math.abs(rotated.point.y - 180) < EPSILON);
  assert(Math.abs(rotated.normal.x) < EPSILON && Math.abs(rotated.normal.y - 1) < EPSILON);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { editDiagram } from "@/modules/diagram/domain/commands";
import { cloneFragment, translateFragment } from "@/modules/diagram/domain/fragments";
import { createDiagram, createRectangle, diagramSchema, type DiagramEdge, type EdgeEndpoint } from "@/modules/diagram/domain/schema";
import { editRoute, routeGrips } from "@/modules/diagram/geometry/route-editing";
import { getEdgeSegments, resolveEndpoint } from "@/modules/diagram/geometry/routes";

const nodeA = createRectangle("a", { x: 0, y: 0 });
const nodeB = createRectangle("b", { x: 400, y: 0 });
const nodes = new Map([[nodeA.id, nodeA], [nodeB.id, nodeB]]);
const original: DiagramEdge = {
  id: "wire", source: { kind: "attached", nodeId: "a", portId: "right" },
  target: { kind: "attached", nodeId: "b", portId: "left" },
  route: { mode: "auto", kind: "straight" },
  style: { stroke: "#123fed", strokeWidth: 3, arrowEnd: true },
  data: { label: "Dependency", metadata: { priority: 2 } },
};
const diagram = { ...createDiagram("drawing"), nodes: [nodeA, nodeB], edges: [original] };
const free = (x: number, y: number): EdgeEndpoint => ({ kind: "free", point: { x, y } });

test("loads v1 attached endpoints into the v2 model and preserves edge identity", () => {
  const legacy = { ...original, source: { nodeId: "a", portId: "right" }, target: { nodeId: "b", portId: "left" } };
  const loaded = diagramSchema.parse({ ...diagram, schemaVersion: 1, edges: [legacy] });
  assert.equal(loaded.schemaVersion, 2);
  assert.deepEqual(loaded.edges[0], original);
});

test("reconnects either endpoint without changing the other endpoint, style, data, or ID", () => {
  const disconnected = editDiagram(diagram, { type: "reconnectEdge", id: "wire", side: "source", endpoint: free(20, 210) });
  if (!disconnected.ok) assert.fail(disconnected.message);
  assert.deepEqual(disconnected.diagram.edges[0], { ...original, source: free(20, 210) });
  const reattached = editDiagram(disconnected.diagram, {
    type: "reconnectEdge", id: "wire", side: "target", endpoint: { kind: "attached", nodeId: "b", portId: "bottom" },
  });
  if (!reattached.ok) assert.fail(reattached.message);
  assert.deepEqual(reattached.diagram.edges[0].target, { kind: "attached", nodeId: "b", portId: "bottom" });
  assert.equal(editDiagram(diagram, { type: "reconnectEdge", id: "wire", side: "source", endpoint: original.target }).ok, false);
});

test("all endpoint combinations resolve and free points move when copied", () => {
  for (const source of [original.source, free(100, 100)]) {
    for (const target of [original.target, free(380, 160)]) {
      const edge = { ...original, source, target };
      const segments = getEdgeSegments(edge, nodes);
      assert.deepEqual(segments[0].start, resolveEndpoint(source, nodes)?.point);
      assert.deepEqual(segments.at(-1)?.end, resolveEndpoint(target, nodes)?.point);
    }
  }
  const line = { ...original, source: free(10, 15), target: free(20, 40) };
  const copies = translateFragment(cloneFragment({ nodes: [], edges: [line] }, diagram, () => "copy"), { x: 5, y: 12 });
  assert.deepEqual(copies.edges[0].source, free(15, 27));
  assert.deepEqual(copies.edges[0].target, free(25, 52));
});

test("virtual grips create a polyline only when dragged, and persisted grips can move", () => {
  const from = { x: 160, y: 40 };
  const to = { x: 400, y: 40 };
  const segments = getEdgeSegments(original, nodes);
  const [grip] = routeGrips(original, segments, from, to);
  assert.equal(grip.kind, "segment");
  assert.deepEqual(original.route, { mode: "auto", kind: "straight" });
  const first = { x: 280, y: 130 };
  const route = editRoute(original, segments, from, to, grip, first);
  assert.deepEqual(route, { mode: "manual", kind: "polyline", waypoints: [first] });
  const next = { ...original, route };
  const nextSegments = getEdgeSegments(next, nodes);
  const waypoint = routeGrips(next, nextSegments, from, to).find(({ kind }) => kind === "waypoint");
  assert(waypoint);
  assert.deepEqual(editRoute(next, nextSegments, from, to, waypoint, { x: 290, y: 140 }), {
    mode: "manual", kind: "polyline", waypoints: [{ x: 290, y: 140 }],
  });
});

test("parallel segment dragging preserves orthogonality and both endpoints", () => {
  const edge: DiagramEdge = { ...original, source: free(0, 0), target: free(200, 100), route: { mode: "manual", kind: "orthogonal", waypoints: [{ x: 80, y: 0 }, { x: 80, y: 100 }] } };
  const from = { x: 0, y: 0 };
  const to = { x: 200, y: 100 };
  const segments = getEdgeSegments(edge, nodes);
  const grip = routeGrips(edge, segments, from, to).find((grip) => grip.kind === "segment" && grip.index === 1);
  assert(grip);
  const route = editRoute(edge, segments, from, to, grip, { x: 130, y: 64 });
  const edited = getEdgeSegments({ ...edge, route }, nodes);
  assert.deepEqual(edited[0].start, from);
  assert.deepEqual(edited.at(-1)?.end, to);
  assert(edited.every(({ start, end }) => start.x === end.x || start.y === end.y));
  assert(edited.some(({ start, end }) => start.x === 130 && end.x === 130));
});

test("curvature grip drags the visible midpoint and shares the sampled geometry", () => {
  const edge: DiagramEdge = { ...original, source: free(0, 0), target: free(200, 0), route: { mode: "auto", kind: "curved" } };
  const from = { x: 0, y: 0 };
  const to = { x: 200, y: 0 };
  const segments = getEdgeSegments(edge, nodes);
  const [grip] = routeGrips(edge, segments, from, to);
  assert.equal(grip.kind, "curve");
  const route = editRoute(edge, segments, from, to, grip, { x: 100, y: 70 });
  const edited = getEdgeSegments({ ...edge, route }, nodes);
  assert.deepEqual(edited[0].start, from);
  assert.deepEqual(edited.at(-1)?.end, to);
  assert(edited.some(({ end }) => end.x === 100 && end.y === 70));
});

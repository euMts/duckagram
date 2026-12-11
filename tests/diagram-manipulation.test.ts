import assert from "node:assert/strict";
import { test } from "node:test";
import { editDiagram } from "@/modules/diagram/domain/commands";
import { cloneFragment, getFragment, parseFragment, serializeFragment, translateFragment } from "@/modules/diagram/domain/fragments";
import { createDiagram, createRectangle, type DiagramEdge } from "@/modules/diagram/domain/schema";
import { createEditorStore } from "@/modules/diagram/editor/store";

const a = createRectangle("a", { x: 10, y: 0 });
const b = createRectangle("b", { x: 20, y: 50 });
const connector: DiagramEdge = {
  id: "connector",
  source: { kind: "attached", nodeId: "a", portId: "right" },
  target: { kind: "attached", nodeId: "b", portId: "left" },
  route: { mode: "manual", kind: "orthogonal", waypoints: [{ x: 50, y: 5 }] },
  style: {},
};
const diagram = { ...createDiagram("diagram"), nodes: [a, b], edges: [connector] };
const createIds = () => {
  let index = 0;
  return () => `copy-${++index}`;
};

test("copies complete groups and internal edges, with remapped IDs and translated waypoints", () => {
  const grouped = { ...diagram, nodes: diagram.nodes.map((node) => ({ ...node, groupId: "original" })) };
  const fragment = getFragment(grouped, new Set(["a"]));
  const decoded = parseFragment(serializeFragment(fragment));
  assert(decoded);
  const copy = translateFragment(cloneFragment(decoded, grouped, createIds()), { x: 30, y: 15 });
  const [first, second] = copy.nodes;
  assert.notEqual(first.groupId, "original");
  assert.equal(first.groupId, second.groupId);
  assert.deepEqual(first.position, { x: 40, y: 15 });
  const [edge] = copy.edges;
  assert.equal(edge.source.kind === "attached" && edge.source.nodeId, first.id);
  assert.equal(edge.target.kind === "attached" && edge.target.nodeId, second.id);
  assert.deepEqual(edge.route, { mode: "manual", kind: "orthogonal", waypoints: [{ x: 80, y: 20 }] });
  assert(editDiagram(grouped, { type: "addElements", ...copy }).ok);
});

test("paste ignores unrelated clipboard text and drops connections whose endpoints are missing", () => {
  assert.equal(parseFragment("plain text"), undefined);
  const fragment = getFragment(diagram, new Set(["connector"]));
  assert.equal(cloneFragment(fragment, createDiagram("empty"), createIds()).edges.length, 0);
  assert.equal(cloneFragment(fragment, diagram, createIds()).edges.length, 1);
});

test("groups select as a unit and removing a member clears a singleton group", () => {
  const store = createEditorStore(diagram, () => {});
  const { dispatch, selectOnly } = store.getState();
  dispatch({ type: "groupNodes", groupId: "group", ids: ["a", "b"] });
  selectOnly(["a"]);
  assert.deepEqual([...store.getState().selection], ["a", "b"]);
  dispatch({ type: "ungroupNodes", ids: ["a"] });
  assert(store.getState().diagram.nodes.every((node) => !node.groupId));
  dispatch({ type: "groupNodes", groupId: "group", ids: ["a", "b"] });
  dispatch({ type: "removeElements", nodeIds: ["a"], edgeIds: [] });
  assert.equal(store.getState().diagram.nodes[0].groupId, undefined);
  assert.deepEqual(store.getState().diagram.edges, []);
});

test("undo and redo restore grouped edits without restoring pan or losing a redo to viewport updates", () => {
  const store = createEditorStore(diagram, () => {});
  const { dispatch, undo, redo } = store.getState();
  dispatch({ type: "groupNodes", groupId: "group", ids: ["a", "b"] });
  dispatch({ type: "updateViewport", viewport: { x: 55, y: 28, zoom: 2 } });
  undo();
  assert(store.getState().diagram.nodes.every((node) => !node.groupId));
  dispatch({ type: "updateViewport", viewport: { x: -55, y: 30, zoom: 2.5 } });
  redo();
  assert(store.getState().diagram.nodes.every((node) => node.groupId === "group"));
  assert.deepEqual(store.getState().diagram.viewport, { x: -55, y: 30, zoom: 2.5 });
  undo();
  dispatch({ type: "rename", name: "New edit" });
  redo();
  assert.equal(store.getState().diagram.name, "New edit");
  assert(store.getState().diagram.nodes.every((node) => !node.groupId));
});

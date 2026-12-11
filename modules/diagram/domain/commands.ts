import { diagramSchema, type Diagram, type DiagramEdge, type DiagramNode, type Point, type Size } from "./schema";

export type DiagramCommand =
  | { type: "addNode"; node: DiagramNode }
  | { type: "moveNodes"; positions: readonly { id: string; position: Point }[] }
  | { type: "resizeNode"; id: string; size: Size; position?: Point }
  | { type: "updateNode"; id: string; label: string; style: DiagramNode["style"] }
  | { type: "removeElements"; nodeIds: readonly string[]; edgeIds: readonly string[] }
  | { type: "connectPorts"; edge: DiagramEdge }
  | { type: "updateEdge"; id: string; route: DiagramEdge["route"]; style: DiagramEdge["style"] }
  | { type: "updateViewport"; viewport: Diagram["viewport"] }
  | { type: "rename"; name: string };

type CommandResult =
  | { ok: true; diagram: Diagram }
  | { ok: false; code: "missing-element" | "invalid-diagram"; message: string };

export function editDiagram(diagram: Diagram, command: DiagramCommand): CommandResult {
  let next: Diagram;
  const missing = { ok: false, code: "missing-element", message: "The diagram element no longer exists." } as const;

  switch (command.type) {
    case "addNode":
      next = { ...diagram, nodes: [...diagram.nodes, command.node] };
      break;
    case "moveNodes": {
      const positions = new Map(command.positions.map(({ id, position }) => [id, position]));
      if (command.positions.some(({ id }) => !diagram.nodes.some((node) => node.id === id))) return missing;
      next = { ...diagram, nodes: diagram.nodes.map((node) => {
        const position = positions.get(node.id);
        return position ? { ...node, position } : node;
      }) };
      break;
    }
    case "resizeNode":
    case "updateNode":
      if (!diagram.nodes.some(({ id }) => id === command.id)) return missing;
      next = { ...diagram, nodes: diagram.nodes.map((node) => {
        if (node.id !== command.id) return node;
        return command.type === "resizeNode"
          ? { ...node, size: command.size, position: command.position ?? node.position }
          : { ...node, data: { ...node.data, label: command.label }, style: command.style };
      }) };
      break;
    case "removeElements": {
      const nodes = new Set(command.nodeIds);
      const edges = new Set(command.edgeIds);
      next = {
        ...diagram,
        nodes: diagram.nodes.filter(({ id }) => !nodes.has(id)),
        edges: diagram.edges.filter(({ id, source, target }) =>
          !edges.has(id) && !nodes.has(source.nodeId) && !nodes.has(target.nodeId)),
      };
      break;
    }
    case "connectPorts":
      next = { ...diagram, edges: [...diagram.edges, command.edge] };
      break;
    case "updateEdge":
      if (!diagram.edges.some(({ id }) => id === command.id)) return missing;
      next = { ...diagram, edges: diagram.edges.map((edge) =>
        edge.id === command.id ? { ...edge, route: command.route, style: command.style } : edge) };
      break;
    case "updateViewport":
      next = { ...diagram, viewport: command.viewport };
      break;
    case "rename":
      next = { ...diagram, name: command.name };
      break;
  }

  const result = diagramSchema.safeParse(next);
  if (!result.success) {
    return { ok: false, code: "invalid-diagram", message: result.error.issues[0].message };
  }
  return { ok: true, diagram: next };
}

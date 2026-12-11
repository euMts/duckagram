import { z } from "zod";

export const idSchema = z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
export const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/i);
const coordinate = z.number().min(-1e9).max(1e9);
export const pointSchema = z.strictObject({ x: coordinate, y: coordinate });
export const sizeSchema = z.strictObject({
  width: z.number().positive().max(1e9),
  height: z.number().positive().max(1e9),
});
export const viewportSchema = z.strictObject({
  x: coordinate,
  y: coordinate,
  zoom: z.number().min(0.15).max(3),
});
export const portSchema = z.strictObject({
  id: idSchema,
  side: z.enum(["top", "right", "bottom", "left"]),
  offset: z.number().min(0).max(1),
});
const nodeDataSchema = z.strictObject({
  label: z.string().max(200),
  metadata: z.record(z.string(), z.json()),
});
export const nodeStyleSchema = z.strictObject({ fill: colorSchema.optional() });
export const nodeSchema = z.strictObject({
  id: idSchema,
  type: z.literal("rectangle"),
  position: pointSchema,
  size: sizeSchema,
  data: nodeDataSchema,
  ports: z.array(portSchema),
  style: nodeStyleSchema,
});
export const endpointSchema = z.strictObject({ nodeId: idSchema, portId: idSchema });
export const routeSchema = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("auto"), kind: z.enum(["straight", "orthogonal"]) }),
  z.strictObject({
    mode: z.literal("manual"),
    kind: z.literal("orthogonal"),
    waypoints: z.array(pointSchema),
  }),
]);
export const edgeStyleSchema = z.strictObject({
  stroke: colorSchema.optional(),
  strokeWidth: z.number().positive().max(16).optional(),
  arrowEnd: z.boolean().optional(),
});
export const edgeSchema = z.strictObject({
  id: idSchema,
  source: endpointSchema,
  target: endpointSchema,
  route: routeSchema,
  style: edgeStyleSchema,
});
export const diagramSchema = z.strictObject({
  id: idSchema,
  schemaVersion: z.literal(1),
  revision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  name: z.string().min(1).max(200),
  nodes: z.array(nodeSchema),
  edges: z.array(edgeSchema),
  viewport: viewportSchema,
}).superRefine((diagram, context) => {
  const ids = new Set<string>();
  const portsByNode = new Map<string, Set<string>>();
  diagram.nodes.forEach((node, index) => {
    if (ids.has(node.id)) context.addIssue({ code: "custom", path: ["nodes", index, "id"], message: "Duplicate diagram element ID." });
    ids.add(node.id);
    const ports = new Set<string>();
    node.ports.forEach((port, portIndex) => {
      if (ports.has(port.id)) context.addIssue({ code: "custom", path: ["nodes", index, "ports", portIndex, "id"], message: "Duplicate port ID." });
      ports.add(port.id);
    });
    portsByNode.set(node.id, ports);
  });
  diagram.edges.forEach((edge, index) => {
    if (ids.has(edge.id)) context.addIssue({ code: "custom", path: ["edges", index, "id"], message: "Duplicate diagram element ID." });
    ids.add(edge.id);
    for (const side of ["source", "target"] as const) {
      const { nodeId, portId } = edge[side];
      if (!portsByNode.get(nodeId)?.has(portId)) {
        context.addIssue({ code: "custom", path: ["edges", index, side], message: "Unknown node or port." });
      }
    }
    if (edge.source.nodeId === edge.target.nodeId && edge.source.portId === edge.target.portId) {
      context.addIssue({ code: "custom", path: ["edges", index, "target"], message: "Choose two different ports." });
    }
  });
});

export type Point = z.infer<typeof pointSchema>;
export type Size = z.infer<typeof sizeSchema>;
export type Port = z.infer<typeof portSchema>;
export type DiagramNode = z.infer<typeof nodeSchema>;
export type DiagramEdge = z.infer<typeof edgeSchema>;
export type Diagram = z.infer<typeof diagramSchema>;

export function createDiagram(id: string): Diagram {
  return { id, schemaVersion: 1, revision: 0, name: "Untitled diagram", nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } };
}

export function createRectangle(id: string, position: Point): DiagramNode {
  return {
    id, type: "rectangle", position, size: { width: 160, height: 80 },
    data: { label: "Rectangle", metadata: {} },
    ports: (["top", "right", "bottom", "left"] as const).map((side) => ({ id: side, side, offset: 0.5 })),
    style: {},
  };
}

import type { DiagramNode } from "./schema";

export const shapeCapabilities = {
  rectangle: {
    resize: true,
    rotate: true,
    connect: true,
    minSize: { width: 1, height: 1 },
  },
} satisfies Record<DiagramNode["type"], {
  resize: boolean;
  rotate: boolean;
  connect: boolean;
  minSize: DiagramNode["size"];
}>;

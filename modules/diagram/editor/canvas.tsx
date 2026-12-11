import { useCallback, useMemo, useRef, type ReactNode } from "react";
import {
  Background, ConnectionLineType, ConnectionMode, Controls, MarkerType, ReactFlow, useReactFlow,
  type OnConnect, type OnDelete, type OnEdgesChange, type OnNodesChange,
} from "@xyflow/react";
import { useStore } from "zustand";
import { createRectangle, type Point } from "../domain/schema";
import { getEdgeSegments } from "../geometry/routes";
import { edgeTypes, nodeTypes, type FlowEdge, type FlowNode } from "./flow-elements";
import type { EditorStore } from "./store";

export function Canvas({ store, pan, toolbar }: {
  store: EditorStore;
  pan: boolean;
  toolbar: ReactNode;
}) {
  const diagram = useStore(store, (state) => state.diagram);
  const preview = useStore(store, (state) => state.preview);
  const selection = useStore(store, (state) => state.selection);
  const { dispatch, previewNode, select } = store.getState();
  const wrapper = useRef<HTMLDivElement>(null);
  const flow = useReactFlow<FlowNode, FlowEdge>();

  const resize = useCallback((id: string, position: Point, width: number, height: number, commit: boolean) => {
    const size = { width, height };
    if (commit) {
      dispatch({ type: "resizeNode", id, position, size });
      previewNode(id, null);
    } else {
      previewNode(id, { position, size });
    }
  }, [dispatch, previewNode]);

  const canvasNodes = useMemo(() => new Map(diagram.nodes.map((node) => {
    const change = preview.get(node.id);
    return [node.id, change ? { ...node, position: change.position, size: change.size ?? node.size } : node];
  })), [diagram.nodes, preview]);

  const nodes = useMemo(() => Array.from(canvasNodes.values(), (node): FlowNode => ({
    id: node.id,
    type: "rectangle",
    position: node.position,
    width: node.size.width,
    height: node.size.height,
    ariaLabel: node.data.label || "Rectangle",
    data: { node, resize },
    selected: selection.has(node.id),
  })), [canvasNodes, resize, selection]);

  const edges = useMemo(() => diagram.edges.map((edge): FlowEdge => ({
    id: edge.id,
    type: "diagram",
    source: edge.source.nodeId,
    sourceHandle: edge.source.portId,
    target: edge.target.nodeId,
    targetHandle: edge.target.portId,
    selected: selection.has(edge.id),
    ariaLabel: `Connection ${edge.source.portId} to ${edge.target.portId}`,
    style: { stroke: edge.style.stroke ?? "#496159", strokeWidth: edge.style.strokeWidth ?? 2 },
    markerEnd: edge.style.arrowEnd === false ? undefined : { type: MarkerType.ArrowClosed, color: edge.style.stroke ?? "#496159" },
    data: {
      segments: getEdgeSegments(edge, canvasNodes),
      waypoints: edge.route.mode === "manual" ? edge.route.waypoints : [],
    },
  })), [canvasNodes, diagram.edges, selection]);

  const onNodesChange: OnNodesChange<FlowNode> = (changes) => {
    const moved: { id: string; position: Point }[] = [];
    const selected = [];
    for (const change of changes) {
      if (change.type === "select") selected.push(change);
      if (change.type !== "position" || !change.position || change.dragging === undefined) continue;
      if (change.dragging) previewNode(change.id, { position: change.position });
      else moved.push({ id: change.id, position: change.position });
    }
    if (moved.length) {
      dispatch({ type: "moveNodes", positions: moved });
      for (const { id } of moved) previewNode(id, null);
    }
    select(selected);
  };
  const onEdgesChange: OnEdgesChange<FlowEdge> = (changes) => select([...changes].filter((change) => change.type === "select"));
  const onConnect: OnConnect = ({ source, sourceHandle, target, targetHandle }) => {
    if (!sourceHandle || !targetHandle) return;
    dispatch({ type: "connectPorts", edge: {
      id: crypto.randomUUID(),
      source: { nodeId: source, portId: sourceHandle },
      target: { nodeId: target, portId: targetHandle },
      route: { mode: "auto", kind: "orthogonal" },
      style: {},
    } });
  };
  const onDelete: OnDelete<FlowNode, FlowEdge> = ({ nodes, edges }) => {
    dispatch({ type: "removeElements", nodeIds: nodes.map(({ id }) => id), edgeIds: edges.map(({ id }) => id) });
  };

  function addNode() {
    const bounds = wrapper.current?.getBoundingClientRect();
    if (!bounds) return;
    const center = flow.screenToFlowPosition({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    const node = createRectangle(crypto.randomUUID(), { x: Math.round(center.x - 80), y: Math.round(center.y - 40) });
    while (diagram.nodes.some(({ position }) => Math.abs(position.x - node.position.x) < 16 && Math.abs(position.y - node.position.y) < 16)) {
      node.position.x += 24;
      node.position.y += 24;
    }
    dispatch({ type: "addNode", node });
    select([...selection].map((id) => ({ id, selected: false })).concat({ id: node.id, selected: true }));
  }

  return (
    <div className="diagram-canvas" ref={wrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDelete={onDelete}
        defaultViewport={diagram.viewport}
        onMoveEnd={(_, viewport) => {
          const current = store.getState().diagram.viewport;
          if (current.x !== viewport.x || current.y !== viewport.y || current.zoom !== viewport.zoom) {
            dispatch({ type: "updateViewport", viewport });
          }
        }}
        minZoom={0.15}
        maxZoom={3}
        connectionMode={ConnectionMode.Loose}
        connectionLineType={ConnectionLineType.Straight}
        connectionDragThreshold={1}
        edgesReconnectable={false}
        panOnDrag={pan ? true : [1, 2]}
        selectionOnDrag={!pan}
        nodesDraggable={!pan}
        nodesConnectable={!pan}
        deleteKeyCode={["Delete", "Backspace"]}
      >
        <Background gap={20} size={1.4} color="#d8dfd8" />
        <Controls showInteractive={false} position="bottom-left" />
      </ReactFlow>

      {diagram.nodes.length === 0 && (
        <div className="diagram-empty">
          <div className="diagram-empty-icon" aria-hidden="true"><i /><i /></div>
          <h1>Start with a rectangle</h1>
          <p>Add shapes, then drag between their ports to connect them.</p>
          <button className="diagram-primary" onClick={addNode}>Add a rectangle</button>
        </div>
      )}

      <div className="diagram-toolbar" aria-label="Canvas tools">
        <button className="diagram-primary" onClick={addNode}><span aria-hidden="true">＋</span> Rectangle</button>
        {toolbar}
        <button disabled={!selection.size} onClick={() => void flow.deleteElements({
          nodes: nodes.filter(({ selected }) => selected), edges: edges.filter(({ selected }) => selected),
        })}>Delete</button>
      </div>
    </div>
  );
}

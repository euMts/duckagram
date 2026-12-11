"use client";

import { ReactFlowProvider } from "@xyflow/react";
import { useState, type ReactNode } from "react";
import { useStore } from "zustand";
import type { Diagram } from "../domain/schema";
import { Canvas } from "./canvas";
import { Inspector } from "./inspector";
import { createEditorStore } from "./store";
import "@xyflow/react/dist/style.css";
import "./editor.css";

export function DiagramEditor({ initialDiagram, onChange, status }: {
  initialDiagram: Diagram;
  onChange: (diagram: Diagram) => void;
  status?: ReactNode;
}) {
  const [store] = useState(() => createEditorStore(initialDiagram, onChange));
  const [pan, setPan] = useState(false);
  const diagram = useStore(store, (state) => state.diagram);
  const selection = useStore(store, (state) => state.selection);
  const error = useStore(store, (state) => state.error);

  return (
    <main className="diagram-editor">
      {error && <p className="diagram-command-error" role="alert">{error}</p>}
      <div className="diagram-workspace">
        <ReactFlowProvider>
          <Canvas store={store} pan={pan} toolbar={
            <>
              <button aria-pressed={!pan} onClick={() => setPan(false)}>Select</button>
              <button aria-pressed={pan} onClick={() => setPan(true)}>Pan</button>
            </>
          } />
        </ReactFlowProvider>
        <Inspector diagram={diagram} selection={selection} store={store} status={status} />
      </div>
    </main>
  );
}

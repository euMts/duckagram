import { createStore } from "zustand";
import { editDiagram, type DiagramCommand } from "../domain/commands";
import type { Diagram, Point, Size } from "../domain/schema";

type Preview = { position: Point; size?: Size };
export type EditorState = {
  diagram: Diagram;
  selection: ReadonlySet<string>;
  preview: ReadonlyMap<string, Preview>;
  error: string | null;
  dispatch: (command: DiagramCommand) => void;
  select: (changes: { id: string; selected: boolean }[]) => void;
  previewNode: (id: string, preview: Preview | null) => void;
};

export function createEditorStore(diagram: Diagram, onChange: (diagram: Diagram) => void) {
  return createStore<EditorState>((set, get) => ({
    diagram,
    selection: new Set(),
    preview: new Map(),
    error: null,
    dispatch(command) {
      const state = get();
      const result = editDiagram(state.diagram, command);
      if (!result.ok) {
        set({ error: result.message });
        return;
      }
      const { diagram } = result;
      const selection = command.type === "removeElements"
        ? new Set([...state.selection].filter((id) => diagram.nodes.some((node) => node.id === id) || diagram.edges.some((edge) => edge.id === id)))
        : state.selection;
      set({ diagram, selection, error: null });
      onChange(diagram);
    },
    select(changes) {
      if (!changes.length) return;
      const selection = new Set(get().selection);
      for (const { id, selected } of changes) {
        if (selected) selection.add(id);
        else selection.delete(id);
      }
      set({ selection });
    },
    previewNode(id, value) {
      const preview = new Map(get().preview);
      if (value) preview.set(id, value);
      else preview.delete(id);
      set({ preview });
    },
  }));
}

export type EditorStore = ReturnType<typeof createEditorStore>;

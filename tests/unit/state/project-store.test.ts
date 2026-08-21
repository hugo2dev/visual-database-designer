import { beforeEach, describe, expect, it } from "vitest";

import {
  createInitialEditorState,
  selectCanRedo,
  selectCanUndo,
  useEditorStore,
} from "@/state";

describe("editor store history", () => {
  beforeEach(() => {
    useEditorStore.setState(createInitialEditorState());
  });

  it("creates a table through dispatch and undoes it", () => {
    useEditorStore.getState().dispatch({
      type: "AddTable",
      payload: { name: "users" },
    });

    expect(useEditorStore.getState().project.tables).toHaveLength(1);
    expect(selectCanUndo(useEditorStore.getState())).toBe(true);

    useEditorStore.getState().undo();

    expect(useEditorStore.getState().project.tables).toHaveLength(0);
    expect(selectCanUndo(useEditorStore.getState())).toBe(false);
    expect(selectCanRedo(useEditorStore.getState())).toBe(true);

    useEditorStore.getState().redo();
    expect(useEditorStore.getState().project.tables[0]?.name).toBe("users");
  });

  it("does not record skipped history entries", () => {
    useEditorStore.getState().dispatch({ type: "AddTable" });
    const table = useEditorStore.getState().project.tables[0];
    expect(table).toBeDefined();
    if (!table) {
      return;
    }

    useEditorStore.getState().dispatch(
      {
        type: "MoveTable",
        payload: { tableId: table.id, position: { x: 200, y: 120 } },
      },
      { skipHistory: true },
    );

    expect(useEditorStore.getState().past).toHaveLength(1);
    useEditorStore.getState().undo();
    expect(useEditorStore.getState().project.tables).toHaveLength(0);
  });
});

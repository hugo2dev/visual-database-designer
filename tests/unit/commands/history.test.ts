import { describe, expect, it } from "vitest";

import {
  applyCommand,
  createHistory,
  recordSnapshot,
  redoHistory,
  undoHistory,
} from "@/commands";
import { createEmptyProject } from "@/domain";

describe("undo and redo history", () => {
  it("restores the previous project after creating a table", () => {
    const empty = createEmptyProject();
    const historyAfterAdd = recordSnapshot(createHistory(), empty);
    const withTable = applyCommand(empty, {
      type: "AddTable",
      payload: { name: "users" },
    });

    const undone = undoHistory(historyAfterAdd, withTable);
    expect(undone).not.toBeNull();
    expect(undone?.project.tables).toHaveLength(0);

    const redone = undone
      ? redoHistory(undone.history, undone.project)
      : null;
    expect(redone?.project.tables[0]?.name).toBe("users");
  });

  it("clears redo when a new command is recorded", () => {
    const empty = createEmptyProject();
    let history = recordSnapshot(createHistory(), empty);
    const withUsers = applyCommand(empty, {
      type: "AddTable",
      payload: { name: "users" },
    });

    const undone = undoHistory(history, withUsers);
    expect(undone).not.toBeNull();
    if (!undone) {
      return;
    }

    history = recordSnapshot(undone.history, undone.project);
    const withOrders = applyCommand(undone.project, {
      type: "AddTable",
      payload: { name: "orders" },
    });

    expect(history.future).toHaveLength(0);
    expect(withOrders.tables[0]?.name).toBe("orders");
    expect(redoHistory(history, withOrders)).toBeNull();
  });

  it("returns null when there is nothing to undo", () => {
    expect(undoHistory(createHistory(), createEmptyProject())).toBeNull();
  });
});

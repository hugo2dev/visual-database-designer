import { describe, expect, it } from "vitest";

import { applyCommand, CommandError, COMMAND_MESSAGES } from "@/commands";
import { createEmptyProject } from "@/domain";

describe("group commands", () => {
  it("creates a uniquely named container", () => {
    const withOne = applyCommand(createEmptyProject(), { type: "AddGroup" });
    const withTwo = applyCommand(withOne, { type: "AddGroup" });

    expect(withOne.groups).toHaveLength(1);
    expect(withTwo.groups).toHaveLength(2);
    expect(withOne.groups[0]?.name).toBe("unidad");
    expect(withTwo.groups[1]?.name).toBe("unidad_2");
  });

  it("assigns a table to a group and fits the bounds", () => {
    let project = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users", position: { x: 200, y: 120 } },
    });
    project = applyCommand(project, {
      type: "AddGroup",
      payload: { name: "marketing", position: { x: 40, y: 40 } },
    });
    const table = project.tables[0];
    const group = project.groups[0];
    expect(table && group).toBeTruthy();
    if (!table || !group) {
      return;
    }

    project = applyCommand(project, {
      type: "AssignTableToGroup",
      payload: { tableId: table.id, groupId: group.id },
    });
    const fitted = project.groups[0];
    expect(fitted?.tableIds).toEqual([table.id]);
    expect(fitted?.position.x).toBeLessThan(table.position.x);
    expect(fitted?.position.y).toBeLessThan(table.position.y);
  });

  it("moves grouped tables with the container", () => {
    let project = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users", position: { x: 100, y: 80 } },
    });
    project = applyCommand(project, { type: "AddGroup" });
    const table = project.tables[0];
    const group = project.groups[0];
    expect(table && group).toBeTruthy();
    if (!table || !group) {
      return;
    }

    project = applyCommand(project, {
      type: "AssignTableToGroup",
      payload: { tableId: table.id, groupId: group.id },
    });
    const before = project.tables[0];
    const currentGroup = project.groups[0];
    expect(before && currentGroup).toBeTruthy();
    if (!before || !currentGroup) {
      return;
    }

    project = applyCommand(project, {
      type: "MoveGroup",
      payload: {
        groupId: currentGroup.id,
        position: {
          x: currentGroup.position.x + 40,
          y: currentGroup.position.y + 20,
        },
      },
    });

    expect(project.tables[0]?.position).toEqual({
      x: before.position.x + 40,
      y: before.position.y + 20,
    });
  });

  it("removes a deleted table from its group", () => {
    let project = applyCommand(createEmptyProject(), { type: "AddTable" });
    project = applyCommand(project, { type: "AddGroup" });
    const table = project.tables[0];
    const group = project.groups[0];
    expect(table && group).toBeTruthy();
    if (!table || !group) {
      return;
    }

    project = applyCommand(project, {
      type: "AssignTableToGroup",
      payload: { tableId: table.id, groupId: group.id },
    });
    project = applyCommand(project, {
      type: "DeleteTable",
      payload: { tableId: table.id },
    });

    expect(project.groups[0]?.tableIds).toEqual([]);
  });

  it("packs tables inside the container when requested", () => {
    let project = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users", position: { x: 800, y: 600 } },
    });
    project = applyCommand(project, {
      type: "AddTable",
      payload: { name: "orders", position: { x: 900, y: 700 } },
    });
    project = applyCommand(project, {
      type: "AddGroup",
      payload: { name: "marketing", position: { x: 40, y: 40 } },
    });
    const users = project.tables[0];
    const orders = project.tables[1];
    const group = project.groups[0];
    expect(users && orders && group).toBeTruthy();
    if (!users || !orders || !group) {
      return;
    }

    project = applyCommand(project, {
      type: "AssignTablesToGroup",
      payload: {
        tableIds: [users.id, orders.id],
        groupId: group.id,
        pack: true,
      },
    });

    const placed = project.groups[0];
    expect(placed?.tableIds).toHaveLength(2);
    const first = project.tables[0];
    const second = project.tables[1];
    expect(first && second).toBeTruthy();
    if (!first || !second || !placed) {
      return;
    }
    expect(first.position.x).not.toBe(second.position.x);
    expect(first.position.y).toBe(second.position.y);
    for (const table of project.tables) {
      expect(table.position.x).toBeGreaterThan(placed.position.x);
      expect(table.position.y).toBeGreaterThan(placed.position.y);
      expect(table.position.x).toBeLessThan(placed.position.x + placed.width);
      expect(table.position.y).toBeLessThan(placed.position.y + placed.height);
    }
  });

  it("rejects assigning a table to a missing group", () => {
    const project = applyCommand(createEmptyProject(), { type: "AddTable" });
    const table = project.tables[0];
    expect(table).toBeDefined();
    if (!table) {
      return;
    }

    expect(() =>
      applyCommand(project, {
        type: "AssignTableToGroup",
        payload: { tableId: table.id, groupId: crypto.randomUUID() },
      }),
    ).toThrow(new CommandError(COMMAND_MESSAGES.groupNotFound));
  });
});

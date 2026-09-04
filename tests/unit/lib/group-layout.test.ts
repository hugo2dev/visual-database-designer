import { describe, expect, it } from "vitest";

import { createTable, createTableGroup } from "@/domain";
import {
  findGroupAtPoint,
  packTablesInGroup,
  relativeToAbsolute,
  tableCenter,
} from "@/lib/group-layout";

describe("group layout", () => {
  it("finds the topmost group at a point", () => {
    const back = createTableGroup({
      name: "a",
      position: { x: 0, y: 0 },
      width: 200,
      height: 200,
    });
    const front = createTableGroup({
      name: "b",
      position: { x: 50, y: 50 },
      width: 200,
      height: 200,
    });
    const hit = findGroupAtPoint([back, front], { x: 80, y: 80 });
    expect(hit?.id).toBe(front.id);
  });

  it("converts relative table coordinates to canvas space", () => {
    const group = createTableGroup({
      position: { x: 40, y: 20 },
    });
    expect(relativeToAbsolute({ x: 10, y: 15 }, group)).toEqual({
      x: 50,
      y: 35,
    });
  });

  it("uses the table visual center", () => {
    const table = createTable({ position: { x: 0, y: 0 } });
    const center = tableCenter(table);
    expect(center.x).toBeGreaterThan(0);
    expect(center.y).toBeGreaterThan(0);
  });

  it("places two tables side by side inside the container", () => {
    const users = createTable({ name: "users", position: { x: 900, y: 800 } });
    const orders = createTable({ name: "orders", position: { x: 920, y: 820 } });
    const group = createTableGroup({
      tableIds: [users.id, orders.id],
      position: { x: 40, y: 40 },
      width: 400,
      height: 200,
    });
    const packed = packTablesInGroup(group, [users, orders]);
    const placedUsers = packed.tables.find((table) => table.id === users.id);
    const placedOrders = packed.tables.find((table) => table.id === orders.id);
    expect(placedUsers && placedOrders).toBeTruthy();
    if (!placedUsers || !placedOrders) {
      return;
    }
    expect(placedUsers.position.x).not.toBe(placedOrders.position.x);
    expect(placedUsers.position.y).toBe(placedOrders.position.y);
    expect(packed.group.width).toBeGreaterThan(400);
  });

  it("lays out member tables inside the container", () => {
    const far = createTable({
      name: "users",
      position: { x: 900, y: 800 },
    });
    const group = createTableGroup({
      tableIds: [far.id],
      position: { x: 40, y: 40 },
      width: 520,
      height: 340,
    });
    const packed = packTablesInGroup(group, [far]);
    const placed = packed.tables[0];
    expect(placed).toBeDefined();
    if (!placed) {
      return;
    }
    expect(placed.position.x).toBeGreaterThan(group.position.x);
    expect(placed.position.y).toBeGreaterThan(group.position.y);
    expect(placed.position.x).toBeLessThan(group.position.x + packed.group.width);
  });
});

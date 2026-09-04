import { describe, expect, it } from "vitest";

import { applyCommand } from "@/commands";
import { createEmptyProject } from "@/domain";
import {
  GROUP_NODE_TYPE,
  RELATIONSHIP_EDGE_TYPE,
  TABLE_NODE_TYPE,
  TABLE_SOURCE_HANDLE,
  TABLE_SOURCE_LEFT_HANDLE,
  TABLE_TARGET_HANDLE,
  columnSourceHandleId,
  columnTargetHandleId,
  connectionToAddRelationship,
  hasEquivalentRelationship,
  parseColumnHandleId,
  projectToFlowEdges,
  projectToFlowNodes,
  tablesToFlowNodes,
} from "@/lib/flow-adapter";

function projectWithTwoTables() {
  let project = applyCommand(createEmptyProject(), {
    type: "AddTable",
    payload: { name: "users" },
  });
  project = applyCommand(project, {
    type: "AddTable",
    payload: { name: "orders" },
  });
  return project;
}

describe("flow adapter", () => {
  it("maps domain tables to React Flow nodes without coupling positions to the view library in the domain", () => {
    const project = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users", position: { x: 120, y: 80 } },
    });
    const table = project.tables[0];
    expect(table).toBeDefined();
    if (!table) {
      return;
    }

    const nodes = tablesToFlowNodes(project.tables, table.id);
    const node = nodes[0];

    expect(nodes).toHaveLength(1);
    expect(node?.id).toBe(table.id);
    expect(node?.type).toBe(TABLE_NODE_TYPE);
    expect(node?.position).toEqual({ x: 120, y: 80 });
    expect(node?.selected).toBe(true);
    expect(node?.data.name).toBe("users");
    expect(node?.data.columns[0]?.name).toBe("id");
  });

  it("marks only the selected table", () => {
    const project = projectWithTwoTables();
    const users = project.tables[0];
    expect(users).toBeDefined();
    if (!users) {
      return;
    }

    const nodes = tablesToFlowNodes(project.tables, users.id);
    expect(nodes[0]?.selected).toBe(true);
    expect(nodes[1]?.selected).toBe(false);
  });
});

describe("relationship handle ids", () => {
  it("round-trips source and target column handles", () => {
    expect(parseColumnHandleId(columnSourceHandleId("abc"))).toBe("abc");
    expect(parseColumnHandleId(columnTargetHandleId("abc"))).toBe("abc");
    expect(parseColumnHandleId(columnSourceHandleId("abc", "left"))).toBe("abc");
    expect(parseColumnHandleId(columnTargetHandleId("abc", "right"))).toBe("abc");
    expect(parseColumnHandleId("other")).toBeNull();
  });
});

describe("connectionToAddRelationship", () => {
  it("builds a one-to-many relationship from a valid connection", () => {
    const payload = connectionToAddRelationship({
      source: "table-a",
      target: "table-b",
      sourceHandle: columnSourceHandleId("col-a"),
      targetHandle: columnTargetHandleId("col-b"),
    });

    expect(payload).toEqual({
      sourceTableId: "table-a",
      targetTableId: "table-b",
      sourceColumnIds: ["col-a"],
      targetColumnIds: ["col-b"],
      createForeignKey: false,
      kind: "ONE_TO_MANY",
      sourceSide: "right",
      targetSide: "left",
    });
  });

  it("creates the foreign key on the table whose header was dragged", () => {
    const payload = connectionToAddRelationship({
      source: "table-a",
      target: "table-b",
      sourceHandle: TABLE_SOURCE_HANDLE,
      targetHandle: TABLE_TARGET_HANDLE,
    });

    expect(payload).toEqual({
      sourceTableId: "table-b",
      targetTableId: "table-a",
      createForeignKey: true,
      kind: "ONE_TO_MANY",
      sourceSide: "left",
      targetSide: "right",
    });
  });

  it("creates the foreign key when dragging from the left header onto the right header", () => {
    const payload = connectionToAddRelationship({
      source: "table-a",
      target: "table-b",
      sourceHandle: TABLE_SOURCE_LEFT_HANDLE,
      targetHandle: TABLE_SOURCE_HANDLE,
    });

    expect(payload).toEqual({
      sourceTableId: "table-b",
      targetTableId: "table-a",
      createForeignKey: true,
      kind: "ONE_TO_MANY",
      sourceSide: "right",
      targetSide: "left",
    });
  });

  it("reads connection side from left and right handles", () => {
    const payload = connectionToAddRelationship({
      source: "table-a",
      target: "table-b",
      sourceHandle: columnSourceHandleId("col-a", "left"),
      targetHandle: columnTargetHandleId("col-b", "right"),
    });

    expect(payload?.sourceSide).toBe("left");
    expect(payload?.targetSide).toBe("right");
  });

  it("uses the dropped column as the referenced key when dragging a header onto it", () => {
    const payload = connectionToAddRelationship({
      source: "table-a",
      target: "table-b",
      sourceHandle: TABLE_SOURCE_HANDLE,
      targetHandle: columnTargetHandleId("col-b"),
    });

    expect(payload).toEqual({
      sourceTableId: "table-b",
      targetTableId: "table-a",
      sourceColumnIds: ["col-b"],
      createForeignKey: true,
      kind: "ONE_TO_MANY",
      sourceSide: "left",
      targetSide: "right",
    });
  });

  it("rejects a connection on the same column", () => {
    expect(
      connectionToAddRelationship({
        source: "table-a",
        target: "table-a",
        sourceHandle: columnSourceHandleId("col-a"),
        targetHandle: columnTargetHandleId("col-a"),
      }),
    ).toBeNull();
  });
});

describe("projectToFlowEdges", () => {
  it("maps domain relationships to React Flow edges", () => {
    let project = projectWithTwoTables();
    const users = project.tables[0];
    const orders = project.tables[1];
    const userId = users?.columns[0]?.id;
    const orderId = orders?.columns[0]?.id;
    expect(users && orders && userId && orderId).toBeTruthy();
    if (!users || !orders || !userId || !orderId) {
      return;
    }

    project = applyCommand(project, {
      type: "AddRelationship",
      payload: {
        sourceTableId: users.id,
        targetTableId: orders.id,
        sourceColumnIds: [userId],
        targetColumnIds: [orderId],
        kind: "ONE_TO_MANY",
      },
    });

    const relationship = project.relationships[0];
    expect(relationship).toBeDefined();
    if (!relationship) {
      return;
    }

    const edges = projectToFlowEdges(project, relationship.id);
    const edge = edges[0];

    expect(edges).toHaveLength(1);
    expect(edge?.id).toBe(relationship.id);
    expect(edge?.type).toBe(RELATIONSHIP_EDGE_TYPE);
    expect(edge?.source).toBe(users.id);
    expect(edge?.target).toBe(orders.id);
    expect(edge?.sourceHandle).toBe(columnSourceHandleId(userId));
    expect(edge?.targetHandle).toBe(columnTargetHandleId(orderId));
    expect(edge?.selected).toBe(true);
    expect(edge?.data?.kind).toBe("ONE_TO_MANY");
    expect(edge?.data?.waypoints).toEqual([]);
    expect(edge?.data?.sourceSide).toBe("right");
    expect(edge?.data?.targetSide).toBe("left");
    expect(
      hasEquivalentRelationship(project, {
        sourceTableId: users.id,
        targetTableId: orders.id,
        sourceColumnIds: [userId],
        targetColumnIds: [orderId],
      }),
    ).toBe(true);
  });
});

describe("projectToFlowNodes", () => {
  it("keeps tables in canvas coordinates next to their group", () => {
    let project = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users", position: { x: 120, y: 80 } },
    });
    project = applyCommand(project, {
      type: "AddGroup",
      payload: { name: "marketing", position: { x: 40, y: 20 } },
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
    const member = project.tables[0];
    expect(fitted && member).toBeTruthy();
    if (!fitted || !member) {
      return;
    }

    const nodes = projectToFlowNodes(project, member.id, fitted.id);
    const groupNode = nodes.find((node) => node.id === fitted.id);
    const tableNode = nodes.find((node) => node.id === member.id);

    expect(groupNode?.type).toBe(GROUP_NODE_TYPE);
    expect(tableNode?.parentId).toBeUndefined();
    expect(tableNode?.position).toEqual(member.position);
  });
});

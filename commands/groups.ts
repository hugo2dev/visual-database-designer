import { withUpdatedTimestamp } from "@/commands/clone";
import { COMMAND_MESSAGES, CommandError } from "@/commands/errors";
import { requireTable } from "@/commands/helpers";
import { nextUniqueName } from "@/commands/naming";
import type {
  AddGroupPayload,
  AssignTableToGroupPayload,
  AssignTablesToGroupPayload,
  GroupIdPayload,
  MoveGroupPayload,
  UpdateGroupPayload,
} from "@/commands/types";
import { createTableGroup } from "@/domain/factories";
import type { DatabaseProject, TableGroup } from "@/domain/types";
import { expandGroupToContain, packTablesInGroup } from "@/lib/group-layout";

function groupsOf(project: DatabaseProject): TableGroup[] {
  return project.groups ?? [];
}

function requireGroup(project: DatabaseProject, groupId: string): TableGroup {
  const group = groupsOf(project).find((item) => item.id === groupId);
  if (!group) {
    throw new CommandError(COMMAND_MESSAGES.groupNotFound);
  }
  return group;
}

function replaceGroups(
  project: DatabaseProject,
  groups: TableGroup[],
): DatabaseProject {
  return {
    ...project,
    groups,
  };
}

export function addGroup(
  project: DatabaseProject,
  payload: AddGroupPayload = {},
): DatabaseProject {
  const group = createTableGroup({
    name: nextUniqueName(
      groupsOf(project).map((item) => item.name),
      payload.name ?? "unidad",
    ),
    position: payload.position,
  });

  return withUpdatedTimestamp(
    replaceGroups(project, [...groupsOf(project), group]),
  );
}

export function updateGroup(
  project: DatabaseProject,
  payload: UpdateGroupPayload,
): DatabaseProject {
  const group = requireGroup(project, payload.groupId);
  const nextName = payload.patch.name?.trim();
  const next: TableGroup = {
    ...group,
    ...(nextName ? { name: nextName } : {}),
    ...(payload.patch.color !== undefined ? { color: payload.patch.color } : {}),
    ...(payload.patch.width !== undefined ? { width: payload.patch.width } : {}),
    ...(payload.patch.height !== undefined
      ? { height: payload.patch.height }
      : {}),
    ...(payload.patch.position ? { position: payload.patch.position } : {}),
  };

  return withUpdatedTimestamp(
    replaceGroups(
      project,
      groupsOf(project).map((item) => (item.id === group.id ? next : item)),
    ),
  );
}

export function deleteGroup(
  project: DatabaseProject,
  payload: GroupIdPayload,
): DatabaseProject {
  requireGroup(project, payload.groupId);
  return withUpdatedTimestamp(
    replaceGroups(
      project,
      groupsOf(project).filter((item) => item.id !== payload.groupId),
    ),
  );
}

export function moveGroup(
  project: DatabaseProject,
  payload: MoveGroupPayload,
): DatabaseProject {
  const group = requireGroup(project, payload.groupId);
  const dx = payload.position.x - group.position.x;
  const dy = payload.position.y - group.position.y;
  const memberIds = new Set(group.tableIds);

  return withUpdatedTimestamp({
    ...project,
    tables: project.tables.map((table) =>
      memberIds.has(table.id)
        ? {
            ...table,
            position: {
              x: table.position.x + dx,
              y: table.position.y + dy,
            },
          }
        : table,
    ),
    groups: groupsOf(project).map((item) =>
      item.id === group.id ? { ...item, position: payload.position } : item,
    ),
  });
}

export function assignTablesToGroup(
  project: DatabaseProject,
  payload: AssignTablesToGroupPayload,
): DatabaseProject {
  const tableIds = [...new Set(payload.tableIds)];
  for (const tableId of tableIds) {
    requireTable(project, tableId);
  }
  if (payload.groupId) {
    requireGroup(project, payload.groupId);
  }

  const incoming = new Set(tableIds);
  const stripped = groupsOf(project).map((group) => ({
    ...group,
    tableIds: group.tableIds.filter((id) => !incoming.has(id)),
  }));
  const withMembers = payload.groupId
    ? stripped.map((group) =>
        group.id === payload.groupId
          ? {
              ...group,
              tableIds: [
                ...group.tableIds,
                ...tableIds.filter((id) => !group.tableIds.includes(id)),
              ],
            }
          : group,
      )
    : stripped;

  if (payload.pack && payload.groupId) {
    const target = withMembers.find((group) => group.id === payload.groupId);
    if (!target) {
      throw new CommandError(COMMAND_MESSAGES.groupNotFound);
    }
    const packed = packTablesInGroup(target, project.tables);
    return withUpdatedTimestamp({
      ...project,
      tables: packed.tables,
      groups: withMembers.map((group) =>
        group.id === packed.group.id
          ? packed.group
          : expandGroupToContain(group, packed.tables),
      ),
    });
  }

  return withUpdatedTimestamp({
    ...project,
    groups: withMembers.map((group) =>
      expandGroupToContain(group, project.tables),
    ),
  });
}

export function assignTableToGroup(
  project: DatabaseProject,
  payload: AssignTableToGroupPayload,
): DatabaseProject {
  return assignTablesToGroup(project, {
    tableIds: [payload.tableId],
    groupId: payload.groupId,
    pack: payload.pack,
  });
}

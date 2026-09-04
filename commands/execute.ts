import {
  addColumn,
  addColumns,
  deleteColumn,
  reorderColumns,
  updateColumn,
} from "@/commands/columns";
import { renameProject, replaceProject } from "@/commands/project";
import {
  addGroup,
  assignTableToGroup,
  assignTablesToGroup,
  deleteGroup,
  moveGroup,
  updateGroup,
} from "@/commands/groups";
import {
  addRelationship,
  deleteRelationship,
  updateRelationship,
} from "@/commands/relationships";
import { importSchema } from "@/commands/schema";
import {
  addTable,
  deleteTable,
  duplicateTable,
  moveTable,
  updateTable,
} from "@/commands/tables";
import type { ProjectCommand } from "@/commands/types";
import type { DatabaseProject } from "@/domain/types";

export function applyCommand(
  project: DatabaseProject,
  command: ProjectCommand,
): DatabaseProject {
  switch (command.type) {
    case "AddTable":
      return addTable(project, command.payload);
    case "UpdateTable":
      return updateTable(project, command.payload);
    case "DeleteTable":
      return deleteTable(project, command.payload);
    case "DuplicateTable":
      return duplicateTable(project, command.payload);
    case "MoveTable":
      return moveTable(project, command.payload);
    case "AddColumn":
      return addColumn(project, command.payload);
    case "AddColumns":
      return addColumns(project, command.payload);
    case "UpdateColumn":
      return updateColumn(project, command.payload);
    case "DeleteColumn":
      return deleteColumn(project, command.payload);
    case "ReorderColumns":
      return reorderColumns(project, command.payload);
    case "AddRelationship":
      return addRelationship(project, command.payload);
    case "UpdateRelationship":
      return updateRelationship(project, command.payload);
    case "DeleteRelationship":
      return deleteRelationship(project, command.payload);
    case "AddGroup":
      return addGroup(project, command.payload);
    case "UpdateGroup":
      return updateGroup(project, command.payload);
    case "DeleteGroup":
      return deleteGroup(project, command.payload);
    case "MoveGroup":
      return moveGroup(project, command.payload);
    case "AssignTableToGroup":
      return assignTableToGroup(project, command.payload);
    case "AssignTablesToGroup":
      return assignTablesToGroup(project, command.payload);
    case "ImportSchema":
      return importSchema(project, command.payload);
    case "RenameProject":
      return renameProject(project, command.payload);
    case "ReplaceProject":
      return replaceProject(project, command.payload);
  }
}

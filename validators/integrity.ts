import type { DatabaseProject, DatabaseTable } from "@/domain/types";
import { VALIDATION_MESSAGES, type ValidationIssue } from "@/validators/messages";
import {
  getDuplicateColumnNames,
  getDuplicateTableNames,
} from "@/validators/uniqueness";

function tableById(
  project: DatabaseProject,
): Map<string, DatabaseTable> {
  return new Map(project.tables.map((table) => [table.id, table]));
}

function columnIdSet(table: DatabaseTable): Set<string> {
  return new Set(table.columns.map((column) => column.id));
}

export function getProjectIntegrityIssues(
  project: DatabaseProject,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const tables = tableById(project);

  if (getDuplicateTableNames(project).length > 0) {
    issues.push({
      path: ["tables"],
      message: VALIDATION_MESSAGES.duplicateTableName,
    });
  }

  project.tables.forEach((table, tableIndex) => {
    if (getDuplicateColumnNames(table).length > 0) {
      issues.push({
        path: ["tables", tableIndex, "columns"],
        message: VALIDATION_MESSAGES.duplicateColumnName,
      });
    }

    const columns = columnIdSet(table);

    table.indexes.forEach((index, indexIndex) => {
      if (index.columnIds.some((columnId) => !columns.has(columnId))) {
        issues.push({
          path: ["tables", tableIndex, "indexes", indexIndex, "columnIds"],
          message: VALIDATION_MESSAGES.missingIndexColumn,
        });
      }
    });

    table.constraints.forEach((constraint, constraintIndex) => {
      if (
        constraint.columnIds?.some((columnId) => !columns.has(columnId))
      ) {
        issues.push({
          path: ["tables", tableIndex, "constraints", constraintIndex, "columnIds"],
          message: VALIDATION_MESSAGES.missingConstraintColumn,
        });
      }

      if (
        constraint.relationshipId &&
        !project.relationships.some(
          (relationship) => relationship.id === constraint.relationshipId,
        )
      ) {
        issues.push({
          path: [
            "tables",
            tableIndex,
            "constraints",
            constraintIndex,
            "relationshipId",
          ],
          message: VALIDATION_MESSAGES.missingConstraintRelationship,
        });
      }
    });
  });

  project.relationships.forEach((relationship, relationshipIndex) => {
    const sourceTable = tables.get(relationship.sourceTableId);
    const targetTable = tables.get(relationship.targetTableId);

    if (!sourceTable || !targetTable) {
      issues.push({
        path: ["relationships", relationshipIndex],
        message: VALIDATION_MESSAGES.missingRelationshipTable,
      });
      return;
    }

    if (
      relationship.sourceColumnIds.length !==
      relationship.targetColumnIds.length
    ) {
      issues.push({
        path: ["relationships", relationshipIndex],
        message: VALIDATION_MESSAGES.columnPairLength,
      });
    }

    if (
      relationship.kind !== "MANY_TO_MANY" &&
      relationship.sourceColumnIds.length === 0
    ) {
      issues.push({
        path: ["relationships", relationshipIndex],
        message: VALIDATION_MESSAGES.requiredColumnPair,
      });
    }

    const sourceColumns = columnIdSet(sourceTable);
    const targetColumns = columnIdSet(targetTable);

    if (
      relationship.sourceColumnIds.some((columnId) => !sourceColumns.has(columnId)) ||
      relationship.targetColumnIds.some((columnId) => !targetColumns.has(columnId))
    ) {
      issues.push({
        path: ["relationships", relationshipIndex],
        message: VALIDATION_MESSAGES.missingRelationshipColumn,
      });
    }
  });

  (project.groups ?? []).forEach((group, groupIndex) => {
    if (group.tableIds.some((tableId) => !tables.has(tableId))) {
      issues.push({
        path: ["groups", groupIndex, "tableIds"],
        message: VALIDATION_MESSAGES.missingGroupTable,
      });
    }
  });

  return issues;
}

export { getColumnInvariantIssues } from "@/validators/column-invariants";
export {
  databaseColumnSchema,
  identifierNameSchema,
} from "@/validators/column.schema";
export { getProjectIntegrityIssues } from "@/validators/integrity";
export { VALIDATION_MESSAGES } from "@/validators/messages";
export type { ValidationIssue } from "@/validators/messages";
export {
  databaseProjectSchema,
  parseProject,
  safeParseProject,
} from "@/validators/project.schema";
export {
  databaseRelationshipSchema,
  referentialActionSchema,
  relationshipKindSchema,
} from "@/validators/relationship.schema";
export {
  canvasPositionSchema,
  databaseConstraintSchema,
  databaseIndexSchema,
  databaseTableSchema,
} from "@/validators/table.schema";
export {
  columnInspectorSchema,
  relationshipInspectorSchema,
  tableInspectorSchema,
} from "@/validators/inspector.schema";
export type {
  ColumnInspectorInput,
  ColumnInspectorOutput,
  RelationshipInspectorInput,
  TableInspectorInput,
} from "@/validators/inspector.schema";
export {
  findDuplicateNormalizedNames,
  getDuplicateColumnNames,
  getDuplicateTableNames,
  isColumnNameTaken,
  isTableNameTaken,
  normalizeName,
} from "@/validators/uniqueness";

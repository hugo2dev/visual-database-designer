import { getDataTypeMeta } from "@/domain/catalog/data-types";
import type { DatabaseColumn } from "@/domain/types";
import { VALIDATION_MESSAGES, type ValidationIssue } from "@/validators/messages";

export function getColumnInvariantIssues(
  column: DatabaseColumn,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const meta = getDataTypeMeta(column.dataType);

  if (column.primaryKey && column.nullable) {
    issues.push({
      path: ["nullable"],
      message: VALIDATION_MESSAGES.primaryKeyNotNullable,
    });
  }

  if (column.autoIncrement && !meta.supportsAutoIncrement) {
    issues.push({
      path: ["autoIncrement"],
      message: VALIDATION_MESSAGES.autoIncrementIntegerOnly,
    });
  }

  if (column.length !== undefined && !meta.supportsLength) {
    issues.push({
      path: ["length"],
      message: VALIDATION_MESSAGES.lengthNotAllowed,
    });
  }

  if (column.precision !== undefined && !meta.supportsPrecision) {
    issues.push({
      path: ["precision"],
      message: VALIDATION_MESSAGES.precisionNotAllowed,
    });
  }

  if (column.scale !== undefined && !meta.supportsScale) {
    issues.push({
      path: ["scale"],
      message: VALIDATION_MESSAGES.scaleNotAllowed,
    });
  }

  if (
    column.scale !== undefined &&
    column.precision !== undefined &&
    column.scale > column.precision
  ) {
    issues.push({
      path: ["scale"],
      message: VALIDATION_MESSAGES.scaleGreaterThanPrecision,
    });
  }

  return issues;
}

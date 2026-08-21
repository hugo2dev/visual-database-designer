import { z } from "zod";

import { NEUTRAL_DATA_TYPES } from "@/domain/catalog/data-types";
import { getColumnInvariantIssues } from "@/validators/column-invariants";
import { identifierNameSchema } from "@/validators/column.schema";
import { relationshipKindSchema } from "@/validators/relationship.schema";

const optionalPositiveInt = z
  .string()
  .transform((raw) => {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return undefined;
    }
    return Number(trimmed);
  })
  .pipe(z.union([z.undefined(), z.number().int().positive()]));

const optionalNonNegativeInt = z
  .string()
  .transform((raw) => {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return undefined;
    }
    return Number(trimmed);
  })
  .pipe(z.union([z.undefined(), z.number().int().nonnegative()]));

export const tableInspectorSchema = z.object({
  name: identifierNameSchema,
  description: z.string(),
});

export const columnInspectorSchema = z
  .object({
    name: identifierNameSchema,
    dataType: z.enum(NEUTRAL_DATA_TYPES),
    length: optionalPositiveInt,
    precision: optionalPositiveInt,
    scale: optionalNonNegativeInt,
    primaryKey: z.boolean(),
    nullable: z.boolean(),
    unique: z.boolean(),
    autoIncrement: z.boolean(),
    defaultValue: z.string(),
    description: z.string(),
  })
  .superRefine((value, ctx) => {
    const issues = getColumnInvariantIssues({
      id: "00000000-0000-4000-8000-000000000000",
      name: value.name,
      dataType: value.dataType,
      primaryKey: value.primaryKey,
      nullable: value.nullable,
      unique: value.unique,
      autoIncrement: value.autoIncrement,
      ...(value.length !== undefined ? { length: value.length } : {}),
      ...(value.precision !== undefined ? { precision: value.precision } : {}),
      ...(value.scale !== undefined ? { scale: value.scale } : {}),
      ...(value.defaultValue.trim().length > 0
        ? { defaultValue: value.defaultValue.trim() }
        : {}),
      ...(value.description.trim().length > 0
        ? { description: value.description.trim() }
        : {}),
    });

    for (const issue of issues) {
      ctx.addIssue({
        code: "custom",
        path: issue.path,
        message: issue.message,
      });
    }
  });

export const relationshipInspectorSchema = z.object({
  name: z.string(),
  kind: relationshipKindSchema,
});

export type TableInspectorInput = z.input<typeof tableInspectorSchema>;
export type ColumnInspectorInput = z.input<typeof columnInspectorSchema>;
export type ColumnInspectorOutput = z.output<typeof columnInspectorSchema>;
export type RelationshipInspectorInput = z.input<
  typeof relationshipInspectorSchema
>;

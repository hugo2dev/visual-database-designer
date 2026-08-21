import { z } from "zod";

import { NEUTRAL_DATA_TYPES } from "@/domain/catalog/data-types";
import { getColumnInvariantIssues } from "@/validators/column-invariants";

export const identifierNameSchema = z.string().trim().min(1).max(64);

export const databaseColumnSchema = z
  .object({
    id: z.uuid(),
    name: identifierNameSchema,
    dataType: z.enum(NEUTRAL_DATA_TYPES),
    length: z.number().int().positive().optional(),
    precision: z.number().int().positive().optional(),
    scale: z.number().int().nonnegative().optional(),
    primaryKey: z.boolean(),
    nullable: z.boolean(),
    unique: z.boolean(),
    autoIncrement: z.boolean(),
    defaultValue: z.string().optional(),
    description: z.string().optional(),
  })
  .superRefine((column, ctx) => {
    for (const issue of getColumnInvariantIssues(column)) {
      ctx.addIssue({
        code: "custom",
        path: issue.path,
        message: issue.message,
      });
    }
  });

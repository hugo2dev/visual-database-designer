import { z } from "zod";

import { databaseColumnSchema, identifierNameSchema } from "@/validators/column.schema";

export const canvasPositionSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});

export const databaseIndexSchema = z.object({
  id: z.uuid(),
  name: identifierNameSchema,
  columnIds: z.array(z.uuid()),
  unique: z.boolean(),
  method: z.enum(["BTREE", "HASH", "GIST", "GIN"]).optional(),
});

export const databaseConstraintSchema = z.object({
  id: z.uuid(),
  name: identifierNameSchema,
  type: z.enum(["CHECK", "UNIQUE", "PRIMARY_KEY", "FOREIGN_KEY"]),
  expression: z.string().optional(),
  columnIds: z.array(z.uuid()).optional(),
  relationshipId: z.uuid().optional(),
});

export const databaseTableSchema = z.object({
  id: z.uuid(),
  name: identifierNameSchema,
  description: z.string().optional(),
  position: canvasPositionSchema,
  columns: z.array(databaseColumnSchema),
  indexes: z.array(databaseIndexSchema),
  constraints: z.array(databaseConstraintSchema),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
});

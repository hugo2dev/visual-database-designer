import { z } from "zod";

import { identifierNameSchema } from "@/validators/column.schema";
import { canvasPositionSchema } from "@/validators/table.schema";

export const connectionSideSchema = z.enum(["left", "right"]);

export const relationshipKindSchema = z.enum([
  "ONE_TO_ONE",
  "ONE_TO_MANY",
  "MANY_TO_MANY",
]);

export const referentialActionSchema = z.enum([
  "CASCADE",
  "RESTRICT",
  "SET_NULL",
  "NO_ACTION",
]);

export const databaseRelationshipSchema = z.object({
  id: z.uuid(),
  name: identifierNameSchema.optional(),
  kind: relationshipKindSchema,
  sourceTableId: z.uuid(),
  targetTableId: z.uuid(),
  sourceColumnIds: z.array(z.uuid()),
  targetColumnIds: z.array(z.uuid()),
  onDelete: referentialActionSchema.optional(),
  onUpdate: referentialActionSchema.optional(),
  sourceSide: connectionSideSchema.optional(),
  targetSide: connectionSideSchema.optional(),
  waypoints: z.array(canvasPositionSchema).max(12).optional(),
});

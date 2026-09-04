import { z } from "zod";

import { identifierNameSchema } from "@/validators/column.schema";
import { canvasPositionSchema } from "@/validators/table.schema";

export const tableGroupSchema = z.object({
  id: z.uuid(),
  name: identifierNameSchema,
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  position: canvasPositionSchema,
  width: z.number().positive(),
  height: z.number().positive(),
  tableIds: z.array(z.uuid()),
});

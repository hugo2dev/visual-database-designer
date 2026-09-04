import { z } from "zod";

import { PROJECT_DOCUMENT_VERSION } from "@/domain/types";
import type { DatabaseProject } from "@/domain/types";
import { identifierNameSchema } from "@/validators/column.schema";
import { tableGroupSchema } from "@/validators/group.schema";
import { getProjectIntegrityIssues } from "@/validators/integrity";
import { databaseRelationshipSchema } from "@/validators/relationship.schema";
import { databaseTableSchema } from "@/validators/table.schema";

export const databaseProjectSchema = z
  .object({
    id: z.uuid(),
    name: identifierNameSchema,
    description: z.string().optional(),
    version: z.literal(PROJECT_DOCUMENT_VERSION),
    tables: z.array(databaseTableSchema),
    relationships: z.array(databaseRelationshipSchema),
    groups: z.array(tableGroupSchema).default([]),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .superRefine((project, ctx) => {
    for (const issue of getProjectIntegrityIssues(project)) {
      ctx.addIssue({
        code: "custom",
        path: issue.path,
        message: issue.message,
      });
    }
  });

export function parseProject(data: unknown): DatabaseProject {
  return databaseProjectSchema.parse(data);
}

export function safeParseProject(data: unknown) {
  return databaseProjectSchema.safeParse(data);
}

import type { DatabaseProject } from "@/domain/types";
import { safeParseProject } from "@/validators/project.schema";

export const JSON_IO_MESSAGES = {
  corrupt: "El JSON está dañado y no se puede leer.",
  invalid: "El JSON no es un proyecto válido.",
} as const;

export type ProjectJsonResult =
  | { ok: true; project: DatabaseProject }
  | { ok: false; message: string };

export function projectToJson(
  project: DatabaseProject,
  pretty = true,
): string {
  return JSON.stringify(project, null, pretty ? 2 : 0);
}

export function projectFromJson(text: string): ProjectJsonResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, message: JSON_IO_MESSAGES.corrupt };
  }

  const result = safeParseProject(parsed);
  if (!result.success) {
    return { ok: false, message: JSON_IO_MESSAGES.invalid };
  }

  return { ok: true, project: result.data };
}

export function projectNameSlug(project: DatabaseProject): string {
  const slug = project.name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug.length > 0 ? slug : "proyecto";
}

export function suggestedExportFilename(project: DatabaseProject): string {
  return `${projectNameSlug(project)}.vdd.json`;
}

import { withUpdatedTimestamp } from "@/commands/clone";
import type { RenameProjectPayload, ReplaceProjectPayload } from "@/commands/types";
import { DEFAULT_PROJECT_NAME } from "@/domain/factories";
import type { DatabaseProject } from "@/domain/types";

export function renameProject(
  project: DatabaseProject,
  payload: RenameProjectPayload,
): DatabaseProject {
  const trimmed = payload.name.trim();

  return withUpdatedTimestamp({
    ...project,
    name: trimmed.length > 0 ? trimmed : DEFAULT_PROJECT_NAME,
  });
}

export function replaceProject(
  _project: DatabaseProject,
  payload: ReplaceProjectPayload,
): DatabaseProject {
  return {
    ...payload.project,
    groups: payload.project.groups ?? [],
  };
}

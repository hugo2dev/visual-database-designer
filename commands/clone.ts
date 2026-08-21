import type { DatabaseProject } from "@/domain/types";

export function cloneProject(project: DatabaseProject): DatabaseProject {
  return structuredClone(project);
}

export function withUpdatedTimestamp(
  project: DatabaseProject,
): DatabaseProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
  };
}

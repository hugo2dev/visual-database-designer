import type { DatabaseProject } from "@/domain/types";

export type SqlDialect = "postgresql" | "mysql" | "sqlserver" | "sqlite";

export interface SqlExportResult {
  supported: boolean;
  sql: string;
  message: string;
  filename: string;
}

export interface SqlExporter {
  dialect: SqlDialect;
  label: string;
  export: (project: DatabaseProject) => SqlExportResult;
}

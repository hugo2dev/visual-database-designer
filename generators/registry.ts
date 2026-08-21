import { SQL_DIALECT_PROFILES } from "@/generators/dialects";
import { generateSql } from "@/generators/sql";
import type { SqlDialect, SqlExporter } from "@/generators/types";

export const SQL_EXPORTERS: readonly SqlExporter[] = [
  createExporter("postgresql"),
  createExporter("mysql"),
  createExporter("sqlserver"),
  createExporter("sqlite"),
];

export function getSqlExporter(dialect: SqlDialect): SqlExporter {
  const exporter = SQL_EXPORTERS.find((item) => item.dialect === dialect);
  if (!exporter) {
    throw new Error(`Unknown SQL dialect: ${dialect}`);
  }
  return exporter;
}

function createExporter(dialect: SqlDialect): SqlExporter {
  return {
    dialect,
    label: SQL_DIALECT_PROFILES[dialect].label,
    export: (project) => generateSql(project, dialect),
  };
}

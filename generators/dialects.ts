import type { DatabaseColumn, ReferentialAction } from "@/domain/types";
import { quoteIdentifier } from "@/generators/identifier";
import type { SqlDialect } from "@/generators/types";

export interface SqlDialectProfile {
  dialect: SqlDialect;
  label: string;
  quoteChar: string;
  tableSuffix: string;
  headerStatements: readonly string[];
  footerStatements: readonly string[];
  foreignKeysInline: boolean;
  supportsRestrict: boolean;
}

export const SQL_DIALECT_PROFILES: Record<SqlDialect, SqlDialectProfile> = {
  postgresql: {
    dialect: "postgresql",
    label: "PostgreSQL",
    quoteChar: '"',
    tableSuffix: "",
    headerStatements: [],
    footerStatements: [],
    foreignKeysInline: false,
    supportsRestrict: true,
  },
  mysql: {
    dialect: "mysql",
    label: "MySQL",
    quoteChar: "`",
    tableSuffix: " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    headerStatements: ["SET NAMES utf8mb4;", "SET FOREIGN_KEY_CHECKS = 0;"],
    footerStatements: ["SET FOREIGN_KEY_CHECKS = 1;"],
    foreignKeysInline: false,
    supportsRestrict: true,
  },
  sqlserver: {
    dialect: "sqlserver",
    label: "SQL Server",
    quoteChar: "[",
    tableSuffix: "",
    headerStatements: ["SET ANSI_NULLS ON;", "SET QUOTED_IDENTIFIER ON;"],
    footerStatements: [],
    foreignKeysInline: false,
    supportsRestrict: false,
  },
  sqlite: {
    dialect: "sqlite",
    label: "SQLite",
    quoteChar: '"',
    tableSuffix: "",
    headerStatements: ["PRAGMA foreign_keys = ON;"],
    footerStatements: [],
    foreignKeysInline: true,
    supportsRestrict: true,
  },
};

export function quoteForDialect(
  identifier: string,
  profile: SqlDialectProfile,
): string {
  return quoteIdentifier(identifier, profile.quoteChar);
}

export function mapReferentialAction(
  action: ReferentialAction,
  profile: SqlDialectProfile,
): string {
  if (action === "RESTRICT" && !profile.supportsRestrict) {
    return "NO ACTION";
  }
  if (action === "SET_NULL") {
    return "SET NULL";
  }
  if (action === "NO_ACTION") {
    return "NO ACTION";
  }
  return action;
}

function decimalType(column: DatabaseColumn, fallback: string): string {
  const precision = column.precision ?? 10;
  const scale = column.scale ?? 0;
  return `${fallback}(${precision}, ${scale})`;
}

function charType(
  column: DatabaseColumn,
  typeName: string,
  fallbackLength: number,
): string {
  return `${typeName}(${column.length ?? fallbackLength})`;
}

export function mapColumnType(
  column: DatabaseColumn,
  dialect: SqlDialect,
): string {
  switch (dialect) {
    case "postgresql":
      switch (column.dataType) {
        case "UUID":
          return "UUID";
        case "BOOLEAN":
          return "BOOLEAN";
        case "SMALLINT":
          return "SMALLINT";
        case "INTEGER":
          return "INTEGER";
        case "BIGINT":
          return "BIGINT";
        case "DECIMAL":
          return decimalType(column, "DECIMAL");
        case "FLOAT":
          return "REAL";
        case "DOUBLE":
          return "DOUBLE PRECISION";
        case "CHAR":
          return charType(column, "CHAR", 1);
        case "VARCHAR":
          return charType(column, "VARCHAR", 255);
        case "TEXT":
          return "TEXT";
        case "DATE":
          return "DATE";
        case "TIME":
          return "TIME";
        case "TIMESTAMP":
          return "TIMESTAMP";
        case "JSON":
          return "JSONB";
        case "BLOB":
          return "BYTEA";
      }
    case "mysql":
      switch (column.dataType) {
        case "UUID":
          return "CHAR(36)";
        case "BOOLEAN":
          return "TINYINT(1)";
        case "SMALLINT":
          return "SMALLINT";
        case "INTEGER":
          return "INT";
        case "BIGINT":
          return "BIGINT";
        case "DECIMAL":
          return decimalType(column, "DECIMAL");
        case "FLOAT":
          return column.precision !== undefined
            ? `FLOAT(${column.precision})`
            : "FLOAT";
        case "DOUBLE":
          return "DOUBLE";
        case "CHAR":
          return charType(column, "CHAR", 1);
        case "VARCHAR":
          return charType(column, "VARCHAR", 255);
        case "TEXT":
          return "TEXT";
        case "DATE":
          return "DATE";
        case "TIME":
          return "TIME";
        case "TIMESTAMP":
          return "DATETIME";
        case "JSON":
          return "JSON";
        case "BLOB":
          return "BLOB";
      }
    case "sqlserver":
      switch (column.dataType) {
        case "UUID":
          return "UNIQUEIDENTIFIER";
        case "BOOLEAN":
          return "BIT";
        case "SMALLINT":
          return "SMALLINT";
        case "INTEGER":
          return "INT";
        case "BIGINT":
          return "BIGINT";
        case "DECIMAL":
          return decimalType(column, "DECIMAL");
        case "FLOAT":
          return "FLOAT";
        case "DOUBLE":
          return "FLOAT";
        case "CHAR":
          return charType(column, "NCHAR", 1);
        case "VARCHAR":
          return charType(column, "NVARCHAR", 255);
        case "TEXT":
          return "NVARCHAR(MAX)";
        case "DATE":
          return "DATE";
        case "TIME":
          return "TIME";
        case "TIMESTAMP":
          return "DATETIME2";
        case "JSON":
          return "NVARCHAR(MAX)";
        case "BLOB":
          return "VARBINARY(MAX)";
      }
    case "sqlite":
      switch (column.dataType) {
        case "UUID":
        case "CHAR":
        case "VARCHAR":
        case "TEXT":
        case "DATE":
        case "TIME":
        case "TIMESTAMP":
        case "JSON":
          return "TEXT";
        case "BOOLEAN":
        case "SMALLINT":
        case "INTEGER":
        case "BIGINT":
          return "INTEGER";
        case "DECIMAL":
          return decimalType(column, "NUMERIC");
        case "FLOAT":
        case "DOUBLE":
          return "REAL";
        case "BLOB":
          return "BLOB";
      }
  }
}

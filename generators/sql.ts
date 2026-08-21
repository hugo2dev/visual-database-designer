import { nextUniqueName } from "@/commands/naming";
import type {
  DatabaseColumn,
  DatabaseIndex,
  DatabaseProject,
  DatabaseRelationship,
  DatabaseTable,
} from "@/domain/types";
import {
  mapColumnType,
  mapReferentialAction,
  quoteForDialect,
  SQL_DIALECT_PROFILES,
  type SqlDialectProfile,
} from "@/generators/dialects";
import {
  quoteStringLiteral,
  sanitizeConstraintName,
} from "@/generators/identifier";
import type { SqlDialect, SqlExportResult } from "@/generators/types";
import { projectNameSlug } from "@/lib/json-io";

const INTEGER_TYPES = new Set(["SMALLINT", "INTEGER", "BIGINT"]);

interface ResolvedForeignKey {
  relationship: DatabaseRelationship;
  parentTable: DatabaseTable;
  childTable: DatabaseTable;
  parentColumns: DatabaseColumn[];
  childColumns: DatabaseColumn[];
}

export function suggestedSqlFilename(
  project: DatabaseProject,
  dialect: SqlDialect,
): string {
  return `${projectNameSlug(project)}.${dialect}.sql`;
}

export function generateSql(
  project: DatabaseProject,
  dialect: SqlDialect,
): SqlExportResult {
  const profile = SQL_DIALECT_PROFILES[dialect];
  const sql = emitSql(project, profile);

  return {
    supported: true,
    sql,
    message: `Script ${profile.label} listo para copiar o descargar.`,
    filename: suggestedSqlFilename(project, dialect),
  };
}

function emitSql(
  project: DatabaseProject,
  profile: SqlDialectProfile,
): string {
  const lines: string[] = [
    "-- Generado por Visual Database Designer",
    `-- Proyecto: ${project.name}`,
    `-- Motor: ${profile.label}`,
    "",
  ];

  lines.push(...profile.headerStatements);
  if (profile.headerStatements.length > 0) {
    lines.push("");
  }

  const tables = sortTablesForEmit(project);
  const foreignKeys = resolveForeignKeys(project);
  const usedNames = new Set<string>();

  for (const table of tables) {
    const inlineKeys = profile.foreignKeysInline
      ? foreignKeys.filter((item) => item.childTable.id === table.id)
      : [];
    lines.push(emitCreateTable(table, profile, inlineKeys, usedNames));
    lines.push("");
  }

  if (!profile.foreignKeysInline) {
    for (const foreignKey of foreignKeys) {
      lines.push(emitAlterForeignKey(foreignKey, profile, usedNames));
      lines.push("");
    }
  }

  for (const table of tables) {
    for (const index of table.indexes) {
      lines.push(emitIndex(table, index, profile));
      lines.push("");
    }
  }

  if (profile.footerStatements.length > 0) {
    lines.push(...profile.footerStatements);
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

function sortTablesForEmit(project: DatabaseProject): DatabaseTable[] {
  const incoming = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const table of project.tables) {
    incoming.set(table.id, 0);
    dependents.set(table.id, []);
  }

  for (const relationship of project.relationships) {
    if (relationship.kind === "MANY_TO_MANY") {
      continue;
    }
    if (relationship.sourceTableId === relationship.targetTableId) {
      continue;
    }
    const children = dependents.get(relationship.sourceTableId);
    const childIncoming = incoming.get(relationship.targetTableId);
    if (!children || childIncoming === undefined) {
      continue;
    }
    children.push(relationship.targetTableId);
    incoming.set(relationship.targetTableId, childIncoming + 1);
  }

  const queue = project.tables
    .filter((table) => incoming.get(table.id) === 0)
    .map((table) => table.id);
  const orderedIds: string[] = [];

  while (queue.length > 0) {
    const tableId = queue.shift();
    if (!tableId) {
      break;
    }
    orderedIds.push(tableId);
    for (const childId of dependents.get(tableId) ?? []) {
      const nextCount = (incoming.get(childId) ?? 0) - 1;
      incoming.set(childId, nextCount);
      if (nextCount === 0) {
        queue.push(childId);
      }
    }
  }

  const remaining = project.tables.filter(
    (table) => !orderedIds.includes(table.id),
  );
  const byId = new Map(project.tables.map((table) => [table.id, table]));
  return [...orderedIds.map((id) => byId.get(id)), ...remaining].filter(
    (table): table is DatabaseTable => table !== undefined,
  );
}

function resolveForeignKeys(project: DatabaseProject): ResolvedForeignKey[] {
  const tables = new Map(project.tables.map((table) => [table.id, table]));
  const resolved: ResolvedForeignKey[] = [];

  for (const relationship of project.relationships) {
    if (relationship.kind === "MANY_TO_MANY") {
      continue;
    }
    const parentTable = tables.get(relationship.sourceTableId);
    const childTable = tables.get(relationship.targetTableId);
    if (!parentTable || !childTable) {
      continue;
    }
    if (
      relationship.sourceColumnIds.length === 0 ||
      relationship.sourceColumnIds.length !== relationship.targetColumnIds.length
    ) {
      continue;
    }

    const parentColumns: DatabaseColumn[] = [];
    const childColumns: DatabaseColumn[] = [];
    let valid = true;

    for (let index = 0; index < relationship.sourceColumnIds.length; index += 1) {
      const parentColumnId = relationship.sourceColumnIds[index];
      const childColumnId = relationship.targetColumnIds[index];
      const parentColumn = parentTable.columns.find(
        (column) => column.id === parentColumnId,
      );
      const childColumn = childTable.columns.find(
        (column) => column.id === childColumnId,
      );
      if (!parentColumn || !childColumn) {
        valid = false;
        break;
      }
      parentColumns.push(parentColumn);
      childColumns.push(childColumn);
    }

    if (!valid) {
      continue;
    }

    resolved.push({
      relationship,
      parentTable,
      childTable,
      parentColumns,
      childColumns,
    });
  }

  return resolved;
}

function emitCreateTable(
  table: DatabaseTable,
  profile: SqlDialectProfile,
  inlineKeys: readonly ResolvedForeignKey[],
  usedNames: Set<string>,
): string {
  const tableName = quoteForDialect(table.name, profile);
  const definitions: string[] = [];
  const primaryKeys = table.columns.filter((column) => column.primaryKey);
  const sqliteInlinePk =
    profile.dialect === "sqlite" &&
    primaryKeys.length === 1 &&
    primaryKeys[0]?.autoIncrement === true &&
    INTEGER_TYPES.has(primaryKeys[0]?.dataType ?? "");

  for (const column of table.columns) {
    definitions.push(
      `  ${emitColumn(column, profile, sqliteInlinePk && column.primaryKey)}`,
    );
  }

  if (!sqliteInlinePk && primaryKeys.length > 0) {
    const constraintName = uniqueName(
      usedNames,
      sanitizeConstraintName(`pk_${table.name}`),
    );
    definitions.push(
      `  CONSTRAINT ${quoteForDialect(constraintName, profile)} PRIMARY KEY (${primaryKeys
        .map((column) => quoteForDialect(column.name, profile))
        .join(", ")})`,
    );
  }

  for (const constraint of table.constraints) {
    if (constraint.type === "UNIQUE" && (constraint.columnIds?.length ?? 0) > 0) {
      const columns = constraint.columnIds
        ?.map((columnId) =>
          table.columns.find((column) => column.id === columnId),
        )
        .filter((column): column is DatabaseColumn => column !== undefined);
      if (!columns || columns.length === 0) {
        continue;
      }
      const constraintName = uniqueName(
        usedNames,
        sanitizeConstraintName(constraint.name),
      );
      definitions.push(
        `  CONSTRAINT ${quoteForDialect(constraintName, profile)} UNIQUE (${columns
          .map((column) => quoteForDialect(column.name, profile))
          .join(", ")})`,
      );
    }

    if (constraint.type === "CHECK" && constraint.expression?.trim()) {
      const constraintName = uniqueName(
        usedNames,
        sanitizeConstraintName(constraint.name),
      );
      definitions.push(
        `  CONSTRAINT ${quoteForDialect(constraintName, profile)} CHECK (${constraint.expression.trim()})`,
      );
    }
  }

  for (const foreignKey of inlineKeys) {
    definitions.push(`  ${emitForeignKeyConstraint(foreignKey, profile, usedNames)}`);
  }

  const comment = table.description?.trim()
    ? `-- ${table.description.trim()}\n`
    : "";

  return `${comment}CREATE TABLE ${tableName} (\n${definitions.join(",\n")}\n)${profile.tableSuffix};`;
}

function emitColumn(
  column: DatabaseColumn,
  profile: SqlDialectProfile,
  sqliteInlinePk: boolean,
): string {
  const name = quoteForDialect(column.name, profile);

  if (sqliteInlinePk) {
    return `${name} INTEGER PRIMARY KEY AUTOINCREMENT`;
  }

  const parts = [name, mapColumnType(column, profile.dialect)];

  if (column.autoIncrement) {
    const identity = identityClause(column, profile.dialect);
    if (identity) {
      parts.push(identity);
    }
  }

  if (!column.nullable) {
    parts.push("NOT NULL");
  }

  if (column.unique && !column.primaryKey) {
    parts.push("UNIQUE");
  }

  if (column.defaultValue?.trim()) {
    parts.push(`DEFAULT ${formatDefault(column.defaultValue.trim(), profile)}`);
  }

  return parts.join(" ");
}

function identityClause(
  column: DatabaseColumn,
  dialect: SqlDialect,
): string | undefined {
  if (!INTEGER_TYPES.has(column.dataType)) {
    return undefined;
  }

  switch (dialect) {
    case "postgresql":
      return "GENERATED BY DEFAULT AS IDENTITY";
    case "mysql":
      return "AUTO_INCREMENT";
    case "sqlserver":
      return "IDENTITY(1, 1)";
    case "sqlite":
      return undefined;
  }
}

function emitAlterForeignKey(
  foreignKey: ResolvedForeignKey,
  profile: SqlDialectProfile,
  usedNames: Set<string>,
): string {
  const tableName = quoteForDialect(foreignKey.childTable.name, profile);
  return `ALTER TABLE ${tableName} ADD ${emitForeignKeyConstraint(foreignKey, profile, usedNames)};`;
}

function emitForeignKeyConstraint(
  foreignKey: ResolvedForeignKey,
  profile: SqlDialectProfile,
  usedNames: Set<string>,
): string {
  const childColumns = foreignKey.childColumns
    .map((column) => quoteForDialect(column.name, profile))
    .join(", ");
  const parentColumns = foreignKey.parentColumns
    .map((column) => quoteForDialect(column.name, profile))
    .join(", ");
  const parentTable = quoteForDialect(foreignKey.parentTable.name, profile);
  const baseName =
    foreignKey.relationship.name?.trim() ||
    `fk_${foreignKey.childTable.name}_${foreignKey.childColumns[0]?.name ?? "ref"}`;
  const constraintName = uniqueName(usedNames, sanitizeConstraintName(baseName));
  const actions: string[] = [];

  if (foreignKey.relationship.onDelete) {
    actions.push(
      `ON DELETE ${mapReferentialAction(foreignKey.relationship.onDelete, profile)}`,
    );
  }
  if (foreignKey.relationship.onUpdate) {
    actions.push(
      `ON UPDATE ${mapReferentialAction(foreignKey.relationship.onUpdate, profile)}`,
    );
  }

  const actionSql = actions.length > 0 ? ` ${actions.join(" ")}` : "";
  return `CONSTRAINT ${quoteForDialect(constraintName, profile)} FOREIGN KEY (${childColumns}) REFERENCES ${parentTable} (${parentColumns})${actionSql}`;
}

function emitIndex(
  table: DatabaseTable,
  index: DatabaseIndex,
  profile: SqlDialectProfile,
): string {
  const unique = index.unique ? "UNIQUE " : "";
  const indexName = quoteForDialect(index.name, profile);
  const tableName = quoteForDialect(table.name, profile);
  const columns = index.columnIds
    .map((columnId) => table.columns.find((column) => column.id === columnId))
    .filter((column): column is DatabaseColumn => column !== undefined)
    .map((column) => quoteForDialect(column.name, profile))
    .join(", ");
  const using =
    profile.dialect === "postgresql" && index.method
      ? ` USING ${index.method}`
      : "";

  return `CREATE ${unique}INDEX ${indexName} ON ${tableName}${using} (${columns});`;
}

function formatDefault(value: string, profile: SqlDialectProfile): string {
  if (/^-?\d+(\.\d+)?$/.test(value)) {
    return value;
  }
  if (/^null$/i.test(value)) {
    return "NULL";
  }
  if (/^(true|false)$/i.test(value)) {
    const isTrue = value.toLowerCase() === "true";
    if (profile.dialect === "postgresql") {
      return isTrue ? "TRUE" : "FALSE";
    }
    return isTrue ? "1" : "0";
  }
  if (/^[A-Za-z_][A-Za-z0-9_]*(\s*\(\s*\))?$/.test(value)) {
    return value.replace(/\s+/g, "");
  }
  return quoteStringLiteral(value);
}

function uniqueName(usedNames: Set<string>, baseName: string): string {
  const unique = nextUniqueName([...usedNames], baseName);
  usedNames.add(unique);
  return unique;
}

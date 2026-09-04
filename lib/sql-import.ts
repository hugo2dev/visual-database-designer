import type { NeutralDataType } from "@/domain/catalog/data-types";
import type { ReferentialAction } from "@/domain/types";

export interface ImportedColumn {
  name: string;
  dataType: NeutralDataType;
  length?: number;
  precision?: number;
  scale?: number;
  primaryKey: boolean;
  nullable: boolean;
  unique: boolean;
  autoIncrement: boolean;
  defaultValue?: string;
}

export interface ImportedTable {
  name: string;
  columns: ImportedColumn[];
}

export interface ImportedForeignKey {
  childTable: string;
  parentTable: string;
  childColumns: string[];
  parentColumns: string[];
  onDelete?: ReferentialAction;
  onUpdate?: ReferentialAction;
}

export interface ImportedSchema {
  tables: ImportedTable[];
  foreignKeys: ImportedForeignKey[];
}

export const SQL_IMPORT_MESSAGES = {
  empty: "No se encontraron tablas CREATE TABLE en el SQL.",
} as const;

function stripComments(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ");
}

function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let quote: string | null = null;

  for (let index = 0; index < sql.length; index += 1) {
    const char = sql[index];
    const next = sql[index + 1];
    if (quote) {
      current += char;
      if (char === quote && next === quote) {
        current += next;
        index += 1;
        continue;
      }
      if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      current += char;
      continue;
    }
    if (char === "[") {
      quote = "]";
      current += char;
      continue;
    }
    if (char === ";") {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = "";
      continue;
    }
    current += char;
  }

  const trimmed = current.trim();
  if (trimmed.length > 0) {
    statements.push(trimmed);
  }
  return statements;
}

export function unquoteIdentifier(value: string): string {
  const trimmed = value.trim().replace(/[,;]+$/g, "");
  const parts = trimmed.split(".");
  const last = parts[parts.length - 1] ?? trimmed;
  return last.replace(/^["`\[\]]+|["`\[\]]+$/g, "").trim();
}

function splitTopLevel(body: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;
  let quote: string | null = null;

  for (let index = 0; index < body.length; index += 1) {
    const char = body[index];
    if (quote) {
      current += char;
      if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      current += char;
      continue;
    }
    if (char === "(") {
      depth += 1;
      current += char;
      continue;
    }
    if (char === ")") {
      depth -= 1;
      current += char;
      continue;
    }
    if (char === "," && depth === 0) {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        parts.push(trimmed);
      }
      current = "";
      continue;
    }
    current += char;
  }

  const trimmed = current.trim();
  if (trimmed.length > 0) {
    parts.push(trimmed);
  }
  return parts;
}

const ACTION_PATTERN = "CASCADE|RESTRICT|SET\\s+NULL|NO\\s+ACTION|SET\\s+DEFAULT";
const ON_DELETE_PATTERN = `(?:\\s+ON\\s+DELETE\\s+(${ACTION_PATTERN}))?`;
const ON_UPDATE_PATTERN = `(?:\\s+ON\\s+UPDATE\\s+(${ACTION_PATTERN}))?`;

function parseAction(value: string | undefined): ReferentialAction | undefined {
  if (!value) {
    return undefined;
  }
  const normalized = value.trim().toUpperCase().replace(/\s+/g, " ");
  if (normalized === "CASCADE") {
    return "CASCADE";
  }
  if (normalized === "RESTRICT") {
    return "RESTRICT";
  }
  if (normalized === "SET NULL") {
    return "SET_NULL";
  }
  if (normalized === "NO ACTION" || normalized === "SET DEFAULT") {
    return "NO_ACTION";
  }
  return undefined;
}

function splitIdentifierList(value: string): string[] {
  return value
    .split(",")
    .map((item) => unquoteIdentifier(item))
    .filter((item) => item.length > 0);
}

export function parseSqlType(raw: string): {
  dataType: NeutralDataType;
  length?: number;
  precision?: number;
  scale?: number;
  autoIncrement: boolean;
} {
  let autoIncrement = false;
  let text = raw.trim().replace(/\s+/g, " ");
  const upper = text.toUpperCase();

  if (/\bSERIAL\b/.test(upper) || /\bIDENTITY\b/.test(upper)) {
    autoIncrement = true;
  }

  const match = text.match(
    /^((?:DOUBLE\s+PRECISION)|(?:CHARACTER\s+VARYING)|(?:NATIONAL\s+CHARACTER(?:\s+VARYING)?)|[A-Za-z][A-Za-z0-9_]*(?:\s+[A-Za-z][A-Za-z0-9_]*)*)\s*(?:\(([^)]+)\))?/i,
  );
  const name = (match?.[1] ?? text).trim().toUpperCase().replace(/\s+/g, " ");
  const args = (match?.[2] ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  const firstNum = Number.parseInt(args[0] ?? "", 10);
  const secondNum = Number.parseInt(args[1] ?? "", 10);

  if (name.includes("BIGSERIAL") || name === "BIGINT") {
    return { dataType: "BIGINT", autoIncrement: autoIncrement || name.includes("SERIAL") };
  }
  if (name.includes("SMALLSERIAL") || name === "SMALLINT" || name === "INT2" || name === "TINYINT") {
    if (name === "TINYINT" && firstNum === 1) {
      return { dataType: "BOOLEAN", autoIncrement: false };
    }
    return {
      dataType: "SMALLINT",
      autoIncrement: autoIncrement || name.includes("SERIAL"),
    };
  }
  if (name === "SERIAL" || name === "INTEGER" || name === "INT" || name === "INT4" || name === "MEDIUMINT") {
    return { dataType: "INTEGER", autoIncrement: autoIncrement || name === "SERIAL" };
  }
  if (name === "BOOLEAN" || name === "BOOL" || name === "BIT") {
    return { dataType: "BOOLEAN", autoIncrement: false };
  }
  if (name === "UUID" || name === "UNIQUEIDENTIFIER") {
    return { dataType: "UUID", autoIncrement: false };
  }
  if (name === "CHAR" || name === "NCHAR" || name === "CHARACTER") {
    if (firstNum === 36) {
      return { dataType: "UUID", autoIncrement: false };
    }
    return {
      dataType: "CHAR",
      length: Number.isFinite(firstNum) ? firstNum : 1,
      autoIncrement: false,
    };
  }
  if (
    name === "VARCHAR" ||
    name === "NVARCHAR" ||
    name === "CHARACTER VARYING" ||
    name.includes("VARYING")
  ) {
    if (args[0]?.toUpperCase() === "MAX") {
      return { dataType: "TEXT", autoIncrement: false };
    }
    return {
      dataType: "VARCHAR",
      length: Number.isFinite(firstNum) ? firstNum : 255,
      autoIncrement: false,
    };
  }
  if (name === "TEXT" || name === "LONGTEXT" || name === "MEDIUMTEXT" || name === "CLOB" || name === "NTEXT") {
    return { dataType: "TEXT", autoIncrement: false };
  }
  if (name === "DECIMAL" || name === "NUMERIC" || name === "NUMBER" || name === "MONEY") {
    return {
      dataType: "DECIMAL",
      precision: Number.isFinite(firstNum) ? firstNum : 10,
      scale: Number.isFinite(secondNum) ? secondNum : 0,
      autoIncrement: false,
    };
  }
  if (name === "FLOAT" || name === "REAL" || name === "FLOAT4") {
    return {
      dataType: "FLOAT",
      ...(Number.isFinite(firstNum) ? { precision: firstNum } : {}),
      autoIncrement: false,
    };
  }
  if (name === "DOUBLE" || name === "DOUBLE PRECISION" || name === "FLOAT8") {
    return { dataType: "DOUBLE", autoIncrement: false };
  }
  if (name === "DATE") {
    return { dataType: "DATE", autoIncrement: false };
  }
  if (name === "TIME") {
    return { dataType: "TIME", autoIncrement: false };
  }
  if (
    name.includes("TIMESTAMP") ||
    name === "DATETIME" ||
    name === "DATETIME2"
  ) {
    return { dataType: "TIMESTAMP", autoIncrement: false };
  }
  if (name === "JSON" || name === "JSONB") {
    return { dataType: "JSON", autoIncrement: false };
  }
  if (
    name === "BLOB" ||
    name === "BYTEA" ||
    name === "BINARY" ||
    name === "VARBINARY" ||
    name === "IMAGE"
  ) {
    return { dataType: "BLOB", autoIncrement: false };
  }

  return { dataType: "VARCHAR", length: 255, autoIncrement };
}

function parseColumn(definition: string): ImportedColumn | null {
  const tokens = definition.trim();
  if (/^(CONSTRAINT|PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|INDEX|KEY)\b/i.test(tokens)) {
    return null;
  }

  const nameMatch = tokens.match(/^("([^"]+)"|`([^`]+)`|\[([^\]]+)\]|[A-Za-z_][\w$]*)/);
  if (!nameMatch) {
    return null;
  }
  const name = unquoteIdentifier(nameMatch[0]);
  const rest = tokens.slice(nameMatch[0].length).trim();
  const upper = rest.toUpperCase();
  const type = parseSqlType(rest);
  const primaryKey = /\bPRIMARY\s+KEY\b/.test(upper);
  const unique = /\bUNIQUE\b/.test(upper);
  const nullable = !/\bNOT\s+NULL\b/.test(upper) && !primaryKey;
  const autoIncrement =
    type.autoIncrement ||
    /\bAUTO_INCREMENT\b/.test(upper) ||
    /\bAUTOINCREMENT\b/.test(upper);
  const defaultMatch = rest.match(/\bDEFAULT\s+((?:'[^']*')|(?:"[^"]*")|(?:\([^)]+\))|(?:[^\s,]+))/i);

  return {
    name,
    dataType: type.dataType,
    ...(type.length !== undefined ? { length: type.length } : {}),
    ...(type.precision !== undefined ? { precision: type.precision } : {}),
    ...(type.scale !== undefined ? { scale: type.scale } : {}),
    primaryKey,
    nullable,
    unique: unique && !primaryKey,
    autoIncrement,
    ...(defaultMatch?.[1] ? { defaultValue: defaultMatch[1] } : {}),
  };
}

function parseInlineReference(
  definition: string,
  childTable: string,
  childColumn: string,
): ImportedForeignKey | null {
  const match = definition.match(
    new RegExp(
      `\\bREFERENCES\\s+(\\S+)\\s*\\(([^)]+)\\)${ON_DELETE_PATTERN}${ON_UPDATE_PATTERN}`,
      "i",
    ),
  );
  if (!match) {
    return null;
  }
  return {
    childTable,
    parentTable: unquoteIdentifier(match[1] ?? ""),
    childColumns: [childColumn],
    parentColumns: splitIdentifierList(match[2] ?? ""),
    ...(parseAction(match[3]) ? { onDelete: parseAction(match[3]) } : {}),
    ...(parseAction(match[4]) ? { onUpdate: parseAction(match[4]) } : {}),
  };
}

function parseTableConstraint(
  definition: string,
  tableName: string,
):
  | { type: "pk"; columns: string[] }
  | { type: "unique"; columns: string[] }
  | { type: "fk"; key: ImportedForeignKey }
  | null {
  const pk = definition.match(/^(?:CONSTRAINT\s+\S+\s+)?PRIMARY\s+KEY\s*\(([^)]+)\)/i);
  if (pk) {
    return { type: "pk", columns: splitIdentifierList(pk[1] ?? "") };
  }
  const unique = definition.match(/^(?:CONSTRAINT\s+\S+\s+)?UNIQUE\s*\(([^)]+)\)/i);
  if (unique) {
    return { type: "unique", columns: splitIdentifierList(unique[1] ?? "") };
  }
  const fk = definition.match(
    new RegExp(
      `^(?:CONSTRAINT\\s+\\S+\\s+)?FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s*REFERENCES\\s+(\\S+)\\s*\\(([^)]+)\\)${ON_DELETE_PATTERN}${ON_UPDATE_PATTERN}`,
      "i",
    ),
  );
  if (fk) {
    return {
      type: "fk",
      key: {
        childTable: tableName,
        parentTable: unquoteIdentifier(fk[2] ?? ""),
        childColumns: splitIdentifierList(fk[1] ?? ""),
        parentColumns: splitIdentifierList(fk[3] ?? ""),
        ...(parseAction(fk[4]) ? { onDelete: parseAction(fk[4]) } : {}),
        ...(parseAction(fk[5]) ? { onUpdate: parseAction(fk[5]) } : {}),
      },
    };
  }
  return null;
}

function parseCreateTable(
  statement: string,
  foreignKeys: ImportedForeignKey[],
): ImportedTable | null {
  const match = statement.match(
    /^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(.+?)\s*\(([\s\S]*)\)\s*(?:ENGINE|DEFAULT|CHARSET|COLLATE|WITHOUT|;|$)/i,
  );
  if (!match) {
    return null;
  }
  const name = unquoteIdentifier(match[1] ?? "");
  if (!name) {
    return null;
  }
  const columns: ImportedColumn[] = [];
  for (const part of splitTopLevel(match[2] ?? "")) {
    const constraint = parseTableConstraint(part, name);
    if (constraint?.type === "pk") {
      for (const column of columns) {
        if (constraint.columns.includes(column.name)) {
          column.primaryKey = true;
          column.nullable = false;
        }
      }
      continue;
    }
    if (constraint?.type === "unique") {
      for (const column of columns) {
        if (constraint.columns.includes(column.name)) {
          column.unique = true;
        }
      }
      continue;
    }
    if (constraint?.type === "fk") {
      foreignKeys.push(constraint.key);
      continue;
    }
    const column = parseColumn(part);
    if (!column) {
      continue;
    }
    const reference = parseInlineReference(part, name, column.name);
    if (reference) {
      foreignKeys.push(reference);
    }
    columns.push(column);
  }

  if (columns.length === 0) {
    return null;
  }
  return { name, columns };
}

function parseAlterForeignKey(
  statement: string,
): ImportedForeignKey | null {
  const match = statement.match(
    new RegExp(
      `^ALTER\\s+TABLE\\s+(\\S+)\\s+ADD\\s+(?:CONSTRAINT\\s+\\S+\\s+)?FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s*REFERENCES\\s+(\\S+)\\s*\\(([^)]+)\\)${ON_DELETE_PATTERN}${ON_UPDATE_PATTERN}`,
      "i",
    ),
  );
  if (!match) {
    return null;
  }
  return {
    childTable: unquoteIdentifier(match[1] ?? ""),
    parentTable: unquoteIdentifier(match[3] ?? ""),
    childColumns: splitIdentifierList(match[2] ?? ""),
    parentColumns: splitIdentifierList(match[4] ?? ""),
    ...(parseAction(match[5]) ? { onDelete: parseAction(match[5]) } : {}),
    ...(parseAction(match[6]) ? { onUpdate: parseAction(match[6]) } : {}),
  };
}

export function parseSqlSchema(sql: string): ImportedSchema {
  const statements = splitStatements(stripComments(sql));
  const tables: ImportedTable[] = [];
  const foreignKeys: ImportedForeignKey[] = [];

  for (const statement of statements) {
    if (/^CREATE\s+TABLE\b/i.test(statement)) {
      const table = parseCreateTable(statement, foreignKeys);
      if (table) {
        tables.push(table);
      }
      continue;
    }
    if (/^ALTER\s+TABLE\b/i.test(statement)) {
      const key = parseAlterForeignKey(statement);
      if (key) {
        foreignKeys.push(key);
      }
    }
  }

  return { tables, foreignKeys };
}

export const NEUTRAL_DATA_TYPES = [
  "UUID",
  "BOOLEAN",
  "SMALLINT",
  "INTEGER",
  "BIGINT",
  "DECIMAL",
  "FLOAT",
  "DOUBLE",
  "CHAR",
  "VARCHAR",
  "TEXT",
  "DATE",
  "TIME",
  "TIMESTAMP",
  "JSON",
  "BLOB",
] as const;

export type NeutralDataType = (typeof NEUTRAL_DATA_TYPES)[number];

export type DataTypeKind =
  | "uuid"
  | "boolean"
  | "integer"
  | "decimal"
  | "float"
  | "string"
  | "temporal"
  | "json"
  | "binary";

export interface DataTypeMeta {
  value: NeutralDataType;
  label: string;
  kind: DataTypeKind;
  supportsLength: boolean;
  supportsPrecision: boolean;
  supportsScale: boolean;
  supportsAutoIncrement: boolean;
}

export const DATA_TYPE_CATALOG: readonly DataTypeMeta[] = [
  {
    value: "UUID",
    label: "UUID",
    kind: "uuid",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "BOOLEAN",
    label: "Boolean",
    kind: "boolean",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "SMALLINT",
    label: "Small integer",
    kind: "integer",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: true,
  },
  {
    value: "INTEGER",
    label: "Integer",
    kind: "integer",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: true,
  },
  {
    value: "BIGINT",
    label: "Big integer",
    kind: "integer",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: true,
  },
  {
    value: "DECIMAL",
    label: "Decimal",
    kind: "decimal",
    supportsLength: false,
    supportsPrecision: true,
    supportsScale: true,
    supportsAutoIncrement: false,
  },
  {
    value: "FLOAT",
    label: "Float",
    kind: "float",
    supportsLength: false,
    supportsPrecision: true,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "DOUBLE",
    label: "Double",
    kind: "float",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "CHAR",
    label: "Char",
    kind: "string",
    supportsLength: true,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "VARCHAR",
    label: "Varchar",
    kind: "string",
    supportsLength: true,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "TEXT",
    label: "Text",
    kind: "string",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "DATE",
    label: "Date",
    kind: "temporal",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "TIME",
    label: "Time",
    kind: "temporal",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "TIMESTAMP",
    label: "Timestamp",
    kind: "temporal",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "JSON",
    label: "JSON",
    kind: "json",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
  {
    value: "BLOB",
    label: "Blob",
    kind: "binary",
    supportsLength: false,
    supportsPrecision: false,
    supportsScale: false,
    supportsAutoIncrement: false,
  },
];

const DATA_TYPE_BY_VALUE = new Map<NeutralDataType, DataTypeMeta>(
  DATA_TYPE_CATALOG.map((meta) => [meta.value, meta]),
);

const NEUTRAL_DATA_TYPE_SET = new Set<string>(NEUTRAL_DATA_TYPES);

export function isNeutralDataType(value: string): value is NeutralDataType {
  return NEUTRAL_DATA_TYPE_SET.has(value);
}

export function cycleNeutralDataType(
  current: NeutralDataType,
  step: 1 | -1,
): NeutralDataType {
  const index = NEUTRAL_DATA_TYPES.indexOf(current);
  const from = index < 0 ? 0 : index;
  const next =
    (from + step + NEUTRAL_DATA_TYPES.length) % NEUTRAL_DATA_TYPES.length;
  const value = NEUTRAL_DATA_TYPES[next];
  if (!value) {
    return current;
  }
  return value;
}

export function getDataTypeMeta(dataType: NeutralDataType): DataTypeMeta {
  const meta = DATA_TYPE_BY_VALUE.get(dataType);
  if (!meta) {
    throw new Error(`Unknown data type: ${dataType}`);
  }
  return meta;
}

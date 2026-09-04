export const VALIDATION_MESSAGES = {
  duplicateTableName: "El nombre de tabla está duplicado.",
  duplicateColumnName: "El nombre de columna está duplicado.",
  primaryKeyNotNullable: "Una clave primaria no puede ser nula.",
  autoIncrementIntegerOnly: "El autoincremento solo aplica a tipos enteros.",
  lengthNotAllowed: "La longitud no aplica a este tipo de dato.",
  precisionNotAllowed: "La precisión no aplica a este tipo de dato.",
  scaleNotAllowed: "La escala no aplica a este tipo de dato.",
  scaleGreaterThanPrecision: "La escala no puede ser mayor que la precisión.",
  missingRelationshipTable: "La relación apunta a una tabla inexistente.",
  missingRelationshipColumn: "La relación apunta a una columna inexistente.",
  columnPairLength:
    "Las columnas de origen y destino deben tener la misma cantidad.",
  requiredColumnPair:
    "Las relaciones 1:1 y 1:N requieren al menos un par de columnas.",
  missingIndexColumn: "El índice apunta a una columna inexistente.",
  missingConstraintColumn: "La restricción apunta a una columna inexistente.",
  missingConstraintRelationship:
    "La restricción apunta a una relación inexistente.",
  missingGroupTable: "El contenedor apunta a una tabla inexistente.",
} as const;

export interface ValidationIssue {
  path: Array<string | number>;
  message: string;
}

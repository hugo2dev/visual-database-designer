export class CommandError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CommandError";
  }
}

export const COMMAND_MESSAGES = {
  tableNotFound: "No se encontró la tabla.",
  columnNotFound: "No se encontró la columna.",
  relationshipNotFound: "No se encontró la relación.",
  groupNotFound: "No se encontró el contenedor.",
  duplicateTableName: "Ya existe una tabla con ese nombre.",
  duplicateColumnName: "Ya existe una columna con ese nombre.",
  invalidColumnOrder: "El orden de columnas no es válido.",
  sourceColumnRequired: "La tabla origen no tiene una columna para relacionar.",
} as const;

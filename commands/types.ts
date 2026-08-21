import type {
  CanvasPosition,
  DatabaseColumn,
  DatabaseProject,
  DatabaseRelationship,
  DatabaseTable,
} from "@/domain/types";

export interface AddTablePayload {
  name?: string;
  position?: CanvasPosition;
  description?: string;
}

export interface UpdateTablePayload {
  tableId: string;
  patch: Partial<Pick<DatabaseTable, "name" | "description" | "color">>;
}

export interface TableIdPayload {
  tableId: string;
}

export interface MoveTablePayload {
  tableId: string;
  position: CanvasPosition;
}

export interface AddColumnPayload {
  tableId: string;
  column?: Partial<Omit<DatabaseColumn, "id">> & { id?: string };
}

export interface UpdateColumnPayload {
  tableId: string;
  columnId: string;
  patch: Partial<Omit<DatabaseColumn, "id">>;
}

export interface DeleteColumnPayload {
  tableId: string;
  columnId: string;
}

export interface ReorderColumnsPayload {
  tableId: string;
  columnIds: string[];
}

export interface AddRelationshipPayload {
  sourceTableId: string;
  targetTableId: string;
  sourceColumnIds?: string[];
  targetColumnIds?: string[];
  createForeignKey?: boolean;
  kind?: DatabaseRelationship["kind"];
  name?: string;
  onDelete?: DatabaseRelationship["onDelete"];
  onUpdate?: DatabaseRelationship["onUpdate"];
  sourceSide?: DatabaseRelationship["sourceSide"];
  targetSide?: DatabaseRelationship["targetSide"];
}

export interface UpdateRelationshipPayload {
  relationshipId: string;
  patch: Partial<Omit<DatabaseRelationship, "id">>;
}

export interface RelationshipIdPayload {
  relationshipId: string;
}

export interface RenameProjectPayload {
  name: string;
}

export interface ReplaceProjectPayload {
  project: DatabaseProject;
}

export type ProjectCommand =
  | { type: "AddTable"; payload?: AddTablePayload }
  | { type: "UpdateTable"; payload: UpdateTablePayload }
  | { type: "DeleteTable"; payload: TableIdPayload }
  | { type: "DuplicateTable"; payload: TableIdPayload }
  | { type: "MoveTable"; payload: MoveTablePayload }
  | { type: "AddColumn"; payload: AddColumnPayload }
  | { type: "UpdateColumn"; payload: UpdateColumnPayload }
  | { type: "DeleteColumn"; payload: DeleteColumnPayload }
  | { type: "ReorderColumns"; payload: ReorderColumnsPayload }
  | { type: "AddRelationship"; payload: AddRelationshipPayload }
  | { type: "UpdateRelationship"; payload: UpdateRelationshipPayload }
  | { type: "DeleteRelationship"; payload: RelationshipIdPayload }
  | { type: "RenameProject"; payload: RenameProjectPayload }
  | { type: "ReplaceProject"; payload: ReplaceProjectPayload };

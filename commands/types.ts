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

export interface AddColumnsPayload {
  tableId: string;
  columns: Partial<Omit<DatabaseColumn, "id">>[];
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

export interface AddGroupPayload {
  name?: string;
  position?: CanvasPosition;
}

export interface UpdateGroupPayload {
  groupId: string;
  patch: Partial<
    Pick<import("@/domain/types").TableGroup, "name" | "color" | "width" | "height" | "position">
  >;
}

export interface GroupIdPayload {
  groupId: string;
}

export interface MoveGroupPayload {
  groupId: string;
  position: CanvasPosition;
}

export interface AssignTableToGroupPayload {
  tableId: string;
  groupId: string | null;
  pack?: boolean;
}

export interface AssignTablesToGroupPayload {
  tableIds: string[];
  groupId: string | null;
  pack?: boolean;
}

export interface ImportSchemaPayload {
  sql: string;
  origin?: CanvasPosition;
}

export type ProjectCommand =
  | { type: "AddTable"; payload?: AddTablePayload }
  | { type: "UpdateTable"; payload: UpdateTablePayload }
  | { type: "DeleteTable"; payload: TableIdPayload }
  | { type: "DuplicateTable"; payload: TableIdPayload }
  | { type: "MoveTable"; payload: MoveTablePayload }
  | { type: "AddColumn"; payload: AddColumnPayload }
  | { type: "AddColumns"; payload: AddColumnsPayload }
  | { type: "UpdateColumn"; payload: UpdateColumnPayload }
  | { type: "DeleteColumn"; payload: DeleteColumnPayload }
  | { type: "ReorderColumns"; payload: ReorderColumnsPayload }
  | { type: "AddRelationship"; payload: AddRelationshipPayload }
  | { type: "UpdateRelationship"; payload: UpdateRelationshipPayload }
  | { type: "DeleteRelationship"; payload: RelationshipIdPayload }
  | { type: "AddGroup"; payload?: AddGroupPayload }
  | { type: "UpdateGroup"; payload: UpdateGroupPayload }
  | { type: "DeleteGroup"; payload: GroupIdPayload }
  | { type: "MoveGroup"; payload: MoveGroupPayload }
  | { type: "AssignTableToGroup"; payload: AssignTableToGroupPayload }
  | { type: "AssignTablesToGroup"; payload: AssignTablesToGroupPayload }
  | { type: "ImportSchema"; payload: ImportSchemaPayload }
  | { type: "RenameProject"; payload: RenameProjectPayload }
  | { type: "ReplaceProject"; payload: ReplaceProjectPayload };

import type { NeutralDataType } from "@/domain/catalog/data-types";

export type RelationshipKind = "ONE_TO_ONE" | "ONE_TO_MANY" | "MANY_TO_MANY";

export type ConnectionSide = "left" | "right";

export type ReferentialAction =
  | "CASCADE"
  | "RESTRICT"
  | "SET_NULL"
  | "NO_ACTION";

export type IndexMethod = "BTREE" | "HASH" | "GIST" | "GIN";

export type ConstraintType = "CHECK" | "UNIQUE" | "PRIMARY_KEY" | "FOREIGN_KEY";

export const PROJECT_DOCUMENT_VERSION = 1;

export interface CanvasPosition {
  x: number;
  y: number;
}

export interface DatabaseColumn {
  id: string;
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
  description?: string;
}

export interface DatabaseIndex {
  id: string;
  name: string;
  columnIds: string[];
  unique: boolean;
  method?: IndexMethod;
}

export interface DatabaseConstraint {
  id: string;
  name: string;
  type: ConstraintType;
  expression?: string;
  columnIds?: string[];
  relationshipId?: string;
}

export interface DatabaseTable {
  id: string;
  name: string;
  description?: string;
  position: CanvasPosition;
  columns: DatabaseColumn[];
  indexes: DatabaseIndex[];
  constraints: DatabaseConstraint[];
  color?: string;
}

export interface DatabaseRelationship {
  id: string;
  name?: string;
  kind: RelationshipKind;
  sourceTableId: string;
  targetTableId: string;
  sourceColumnIds: string[];
  targetColumnIds: string[];
  onDelete?: ReferentialAction;
  onUpdate?: ReferentialAction;
  sourceSide?: ConnectionSide;
  targetSide?: ConnectionSide;
  waypoints?: CanvasPosition[];
}

export interface TableGroup {
  id: string;
  name: string;
  color?: string;
  position: CanvasPosition;
  width: number;
  height: number;
  tableIds: string[];
}

export interface DatabaseProject {
  id: string;
  name: string;
  description?: string;
  version: typeof PROJECT_DOCUMENT_VERSION;
  tables: DatabaseTable[];
  relationships: DatabaseRelationship[];
  groups: TableGroup[];
  createdAt: string;
  updatedAt: string;
}

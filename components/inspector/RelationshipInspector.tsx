"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FormField } from "@/components/inspector/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DatabaseProject, DatabaseRelationship, RelationshipKind } from "@/domain/types";
import { relationshipKindLabel } from "@/lib/flow-adapter";
import { useEditorStore } from "@/state/project-store";
import {
  relationshipInspectorSchema,
  type RelationshipInspectorInput,
} from "@/validators/inspector.schema";

const KIND_OPTIONS: { value: RelationshipKind; label: string }[] = [
  { value: "ONE_TO_ONE", label: "1:1" },
  { value: "ONE_TO_MANY", label: "1:N" },
  { value: "MANY_TO_MANY", label: "N:N" },
];

function endpointLabel(
  project: DatabaseProject,
  tableId: string,
  columnId: string | undefined,
): string {
  const table = project.tables.find((item) => item.id === tableId);
  const column = table?.columns.find((item) => item.id === columnId);
  if (!table) {
    return "—";
  }
  return column ? `${table.name}.${column.name}` : table.name;
}

interface RelationshipInspectorProps {
  relationship: DatabaseRelationship;
}

export function RelationshipInspector({
  relationship,
}: RelationshipInspectorProps) {
  const project = useEditorStore((state) => state.project);
  const dispatch = useEditorStore((state) => state.dispatch);
  const form = useForm<RelationshipInspectorInput>({
    resolver: zodResolver(relationshipInspectorSchema),
    values: {
      name: relationship.name ?? "",
      kind: relationship.kind,
    },
    mode: "onBlur",
  });

  function saveName(values: RelationshipInspectorInput) {
    const name = values.name.trim();
    const nextName = name.length > 0 ? name : undefined;
    if (nextName === relationship.name) {
      return;
    }

    dispatch({
      type: "UpdateRelationship",
      payload: {
        relationshipId: relationship.id,
        patch: { name: nextName },
      },
    });
  }

  function changeKind(kind: RelationshipKind) {
    if (kind === relationship.kind) {
      return;
    }

    const existingTableIds = new Set(project.tables.map((table) => table.id));
    dispatch({
      type: "UpdateRelationship",
      payload: {
        relationshipId: relationship.id,
        patch: { kind },
      },
    });

    if (kind !== "MANY_TO_MANY") {
      return;
    }

    const created = useEditorStore
      .getState()
      .project.tables.find((table) => !existingTableIds.has(table.id));
    if (created) {
      useEditorStore.getState().selectTable(created.id);
    }
  }

  const sourceLabel = endpointLabel(
    project,
    relationship.sourceTableId,
    relationship.sourceColumnIds[0],
  );
  const targetLabel = endpointLabel(
    project,
    relationship.targetTableId,
    relationship.targetColumnIds[0],
  );

  return (
    <div className="grid gap-3" data-testid="relationship-inspector">
      <p className="text-xs text-muted-foreground">
        {sourceLabel} → {targetLabel} ({relationshipKindLabel(relationship.kind)})
      </p>
      <p className="text-xs text-muted-foreground">
        Arrastra un tramo para añadir un codo, o un punto para moverlo. Si pasas la línea al otro lado, el conector cambia de lado. Doble clic en la etiqueta restaura el trazado.
      </p>
      <div className="grid gap-1">
        <p className="text-xs text-muted-foreground">Cardinalidad</p>
        <div className="grid grid-cols-3 gap-1">
          {KIND_OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="xs"
              variant={relationship.kind === option.value ? "default" : "outline"}
              aria-pressed={relationship.kind === option.value}
              onClick={() => changeKind(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>
      <form
        className="grid gap-3"
        onBlur={form.handleSubmit(saveName)}
        onSubmit={(event) => event.preventDefault()}
      >
        <FormField
          label="Nombre"
          htmlFor="relationship-name"
          error={form.formState.errors.name?.message}
        >
          <Input id="relationship-name" {...form.register("name")} />
        </FormField>
      </form>
    </div>
  );
}

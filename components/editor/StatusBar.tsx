"use client";

import { useEditorStore } from "@/state/project-store";

export function StatusBar() {
  const tableCount = useEditorStore((state) => state.project.tables.length);
  const relationshipCount = useEditorStore(
    (state) => state.project.relationships.length,
  );
  const groupCount = useEditorStore((state) => state.project.groups.length);
  const tableLabel = tableCount === 1 ? "1 tabla" : `${tableCount} tablas`;
  const relationshipLabel =
    relationshipCount === 1
      ? "1 relación"
      : `${relationshipCount} relaciones`;
  const groupLabel =
    groupCount === 1 ? "1 contenedor" : `${groupCount} contenedores`;

  return (
    <footer className="flex h-8 items-center justify-between gap-3 border-t bg-background/80 px-3 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-3">
        <span>{tableLabel}</span>
        <span>{relationshipLabel}</span>
        <span>{groupLabel}</span>
      </span>
      <span className="truncate">
        Ctrl+C / Ctrl+V copia columnas · PNG para documentación · Autoguardado
      </span>
    </footer>
  );
}

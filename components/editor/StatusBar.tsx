"use client";

import { useEditorStore } from "@/state/project-store";

export function StatusBar() {
  const tableCount = useEditorStore((state) => state.project.tables.length);
  const relationshipCount = useEditorStore(
    (state) => state.project.relationships.length,
  );
  const tableLabel = tableCount === 1 ? "1 tabla" : `${tableCount} tablas`;
  const relationshipLabel =
    relationshipCount === 1
      ? "1 relación"
      : `${relationshipCount} relaciones`;

  return (
    <footer className="flex h-7 items-center justify-between gap-3 border-t px-3 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-3">
        <span>{tableLabel}</span>
        <span>{relationshipLabel}</span>
      </span>
      <span>Autoguardado en este navegador</span>
    </footer>
  );
}

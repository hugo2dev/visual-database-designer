"use client";

import { Copy, Plus, Redo2, Trash2, Undo2, Upload, Download, Database } from "lucide-react";
import { useRef, useState } from "react";

import { ProjectNameField } from "@/components/editor/ProjectNameField";
import { SqlExportDialog } from "@/components/editor/SqlExportDialog";
import { ToolbarIconButton } from "@/components/editor/ToolbarIconButton";
import {
  addTable,
  deleteSelected,
  duplicateSelected,
  exportProjectJson,
  importProjectFile,
  redoEditor,
  undoEditor,
} from "@/components/editor/use-editor-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { SQL_EXPORTERS, type SqlDialect } from "@/generators";
import { selectCanRedo, selectCanUndo, useEditorStore } from "@/state/project-store";

export function EditorToolbar() {
  const selectedTableId = useEditorStore((state) => state.selectedTableId);
  const selectedRelationshipId = useEditorStore(
    (state) => state.selectedRelationshipId,
  );
  const canUndo = useEditorStore(selectCanUndo);
  const canRedo = useEditorStore(selectCanRedo);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [sqlDialect, setSqlDialect] = useState<SqlDialect | null>(null);

  const hasTableSelection = selectedTableId !== null;
  const hasSelection =
    selectedTableId !== null || selectedRelationshipId !== null;

  async function onImportFile(fileList: FileList | null) {
    const file = fileList?.[0];
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (!file) {
      return;
    }
    const result = await importProjectFile(file);
    if (!result.ok) {
      setImportError(result.message);
    }
  }

  return (
    <header className="flex h-12 items-center justify-between gap-3 border-b px-3">
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="hidden truncate text-sm font-semibold tracking-tight sm:block">
          Visual Database Designer
        </h1>
        <ProjectNameField />
      </div>
      <div className="flex items-center gap-1.5">
        <Button type="button" onClick={addTable}>
          <Plus data-icon="inline-start" />
          Agregar tabla
        </Button>
        <ToolbarIconButton
          label="Deshacer (Ctrl+Z)"
          disabled={!canUndo}
          onClick={undoEditor}
        >
          <Undo2 />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Rehacer (Ctrl+Y)"
          disabled={!canRedo}
          onClick={redoEditor}
        >
          <Redo2 />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Duplicar tabla (Ctrl+D)"
          disabled={!hasTableSelection}
          onClick={duplicateSelected}
        >
          <Copy />
        </ToolbarIconButton>
        <ToolbarIconButton
          label={
            selectedRelationshipId ? "Eliminar relación" : "Eliminar tabla"
          }
          disabled={!hasSelection}
          onClick={deleteSelected}
        >
          <Trash2 />
        </ToolbarIconButton>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <ToolbarIconButton
          label="Importar JSON"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload />
        </ToolbarIconButton>
        <ToolbarIconButton label="Exportar JSON" onClick={exportProjectJson}>
          <Download />
        </ToolbarIconButton>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button type="button" variant="outline" size="icon" />}
            aria-label="Exportar SQL"
            title="Exportar SQL"
          >
            <Database />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {SQL_EXPORTERS.map((exporter) => (
              <DropdownMenuItem
                key={exporter.dialect}
                onClick={() => setSqlDialect(exporter.dialect)}
              >
                {exporter.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          data-testid="import-json-input"
          onChange={(event) => {
            void onImportFile(event.target.files);
          }}
        />
      </div>
      <SqlExportDialog
        dialect={sqlDialect}
        onOpenChange={(open) => {
          if (!open) {
            setSqlDialect(null);
          }
        }}
      />
      <Dialog
        open={importError !== null}
        onOpenChange={(open) => {
          if (!open) {
            setImportError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>No se pudo importar</DialogTitle>
            <DialogDescription>{importError}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => setImportError(null)}>
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}

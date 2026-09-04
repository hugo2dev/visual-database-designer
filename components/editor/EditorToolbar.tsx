"use client";

import { BoxSelect, CircleHelp, Copy, Plus, Redo2, Trash2, Undo2, Upload, Download, Database, FileCode2, FileImage } from "lucide-react";
import { useRef, useState } from "react";

import { ProjectNameField } from "@/components/editor/ProjectNameField";
import { SqlExportDialog } from "@/components/editor/SqlExportDialog";
import { ThemePicker } from "@/components/editor/ThemePicker";
import { TutorialDialog } from "@/components/editor/TutorialDialog";
import { ToolbarIconButton } from "@/components/editor/ToolbarIconButton";
import {
  addGroup,
  addTable,
  deleteSelected,
  duplicateSelected,
  exportProjectJson,
  importProjectFile,
  importSqlFiles,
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
import {
  DiagramExportError,
  exportDiagramImage,
  type DiagramImageFormat,
} from "@/lib/diagram-export";
import { selectCanRedo, selectCanUndo, useEditorStore } from "@/state/project-store";

export function EditorToolbar() {
  const selectedTableId = useEditorStore((state) => state.selectedTableId);
  const selectedRelationshipId = useEditorStore(
    (state) => state.selectedRelationshipId,
  );
  const selectedGroupId = useEditorStore((state) => state.selectedGroupId);
  const canUndo = useEditorStore(selectCanUndo);
  const canRedo = useEditorStore(selectCanRedo);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sqlInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [sqlDialect, setSqlDialect] = useState<SqlDialect | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const hasTableSelection = selectedTableId !== null;
  const hasSelection =
    selectedTableId !== null ||
    selectedRelationshipId !== null ||
    selectedGroupId !== null;

  async function onImportSql(fileList: FileList | null) {
    if (sqlInputRef.current) {
      sqlInputRef.current.value = "";
    }
    if (!fileList || fileList.length === 0) {
      return;
    }
    const result = await importSqlFiles(fileList);
    if (!result.ok) {
      setImportError(result.message);
    }
  }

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

  async function onExportImage(format: DiagramImageFormat) {
    try {
      await exportDiagramImage(
        format,
        useEditorStore.getState().project.name,
      );
    } catch (error) {
      setImportError(
        error instanceof DiagramExportError
          ? error.message
          : "No se pudo exportar la imagen.",
      );
    }
  }

  return (
    <header className="flex h-14 items-center justify-between gap-3 border-b bg-background/85 px-3 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-3">
        <div className="hidden min-w-0 sm:block">
          <p className="truncate text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Diseñador visual
          </p>
          <h1 className="truncate text-sm font-semibold tracking-tight">
            Visual Database Designer
          </h1>
        </div>
        <ProjectNameField />
      </div>
      <div className="flex items-center gap-1.5">
        <Button type="button" onClick={addTable}>
          <Plus data-icon="inline-start" />
          Agregar tabla
        </Button>
        <Button type="button" variant="outline" onClick={addGroup}>
          <BoxSelect data-icon="inline-start" />
          Encapsular
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setTutorialOpen(true)}
        >
          <CircleHelp data-icon="inline-start" />
          Tutorial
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
            selectedRelationshipId
              ? "Eliminar relación"
              : selectedGroupId
                ? "Eliminar contenedor"
                : "Eliminar tabla"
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
        <ToolbarIconButton
          label="Importar SQL"
          onClick={() => sqlInputRef.current?.click()}
        >
          <FileCode2 />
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
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button type="button" variant="outline" size="icon" />}
            aria-label="Exportar imagen"
            title="Exportar imagen"
          >
            <FileImage />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => void onExportImage("png")}>
              PNG para documentos
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void onExportImage("svg")}>
              SVG vectorial
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <ThemePicker />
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
        <input
          ref={sqlInputRef}
          type="file"
          accept=".sql,.txt,text/plain,text/sql"
          multiple
          className="hidden"
          data-testid="import-sql-input"
          onChange={(event) => {
            void onImportSql(event.target.files);
          }}
        />
      </div>
      <TutorialDialog open={tutorialOpen} onOpenChange={setTutorialOpen} />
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
            <DialogTitle>Algo salió mal</DialogTitle>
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

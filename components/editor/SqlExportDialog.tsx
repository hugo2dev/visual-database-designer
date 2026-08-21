"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { getSqlExporter, type SqlDialect } from "@/generators";
import { downloadTextFile } from "@/lib/download";
import { useEditorStore } from "@/state/project-store";

interface SqlExportDialogProps {
  dialect: SqlDialect | null;
  onOpenChange: (open: boolean) => void;
}

export function SqlExportDialog({ dialect, onOpenChange }: SqlExportDialogProps) {
  const project = useEditorStore((state) => state.project);
  const [copied, setCopied] = useState(false);
  const exporter = dialect ? getSqlExporter(dialect) : null;
  const result = exporter ? exporter.export(project) : null;

  async function copySql() {
    if (!result) {
      return;
    }
    await navigator.clipboard.writeText(result.sql);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  function downloadSql() {
    if (!result) {
      return;
    }
    downloadTextFile(result.filename, result.sql, "text/sql;charset=utf-8");
  }

  return (
    <Dialog
      open={dialect !== null}
      onOpenChange={(open) => {
        if (!open) {
          setCopied(false);
          onOpenChange(false);
        }
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {exporter ? `Exportar ${exporter.label}` : "Exportar SQL"}
          </DialogTitle>
          <DialogDescription>
            {result?.message ?? "Selecciona un motor para generar el script."}
          </DialogDescription>
        </DialogHeader>
        {result ? (
          <Textarea
            readOnly
            data-testid="sql-export-preview"
            className="field-sizing-fixed min-h-80 font-mono text-xs [field-sizing:fixed]"
            value={result.sql}
          />
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button type="button" variant="outline" onClick={() => void copySql()}>
            {copied ? "Copiado" : "Copiar"}
          </Button>
          <Button type="button" onClick={downloadSql}>
            Descargar .sql
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

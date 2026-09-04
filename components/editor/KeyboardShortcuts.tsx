"use client";

import { useEffect } from "react";

import {
  copySelectedColumns,
  cutSelectedColumn,
  deleteSelected,
  duplicateSelected,
  pasteCopiedColumns,
  redoEditor,
  undoEditor,
} from "@/components/editor/use-editor-actions";
import { getCopiedColumns } from "@/lib/column-clipboard";
import {
  isEditableKeyboardTarget,
  isModKey,
  shouldHandleColumnClipboard,
} from "@/lib/keyboard";

export function KeyboardShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isModKey(event)) {
        if (
          (event.key === "Delete" || event.key === "Backspace") &&
          !isEditableKeyboardTarget(event.target)
        ) {
          event.preventDefault();
          deleteSelected();
        }
        return;
      }

      const key = event.key.toLowerCase();

      if (shouldHandleColumnClipboard(event.target)) {
        if (key === "c") {
          event.preventDefault();
          copySelectedColumns();
          return;
        }
        if (key === "v") {
          if (getCopiedColumns().length === 0) {
            return;
          }
          event.preventDefault();
          pasteCopiedColumns();
          return;
        }
        if (key === "x") {
          event.preventDefault();
          cutSelectedColumn();
          return;
        }
      }

      if (isEditableKeyboardTarget(event.target)) {
        return;
      }

      if (key === "z" && event.shiftKey) {
        event.preventDefault();
        redoEditor();
        return;
      }

      if (key === "z") {
        event.preventDefault();
        undoEditor();
        return;
      }

      if (key === "y") {
        event.preventDefault();
        redoEditor();
        return;
      }

      if (key === "d") {
        event.preventDefault();
        duplicateSelected();
        return;
      }

      if (key === "s") {
        event.preventDefault();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}

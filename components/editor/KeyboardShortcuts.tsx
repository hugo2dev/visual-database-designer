"use client";

import { useEffect } from "react";

import {
  duplicateSelected,
  redoEditor,
  undoEditor,
} from "@/components/editor/use-editor-actions";
import { isEditableKeyboardTarget, isModKey } from "@/lib/keyboard";

export function KeyboardShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isEditableKeyboardTarget(event.target) || !isModKey(event)) {
        return;
      }

      const key = event.key.toLowerCase();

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

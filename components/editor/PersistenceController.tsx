"use client";

import { useEffect } from "react";

import {
  createDebouncedAutosave,
  loadProjectFromStorage,
  saveProjectToStorage,
} from "@/state/persistence";
import { useEditorStore } from "@/state/project-store";

export function PersistenceController() {
  useEffect(() => {
    const loaded = loadProjectFromStorage();
    if (loaded) {
      useEditorStore.getState().resetProject(loaded);
    }

    const autosave = createDebouncedAutosave((project) => {
      saveProjectToStorage(project);
    });

    const unsubscribe = useEditorStore.subscribe((state, previous) => {
      if (state.project !== previous.project) {
        autosave.schedule(state.project);
      }
    });

    const flush = () => {
      autosave.flush();
    };
    window.addEventListener("beforeunload", flush);

    return () => {
      window.removeEventListener("beforeunload", flush);
      autosave.flush();
      unsubscribe();
    };
  }, []);

  return null;
}

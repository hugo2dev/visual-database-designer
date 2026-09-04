"use client";

import { useEffect, useState } from "react";

import { loadStoredTheme, type ThemeId } from "@/lib/theme";

export function useTheme(): ThemeId {
  const [themeId, setThemeId] = useState<ThemeId>("light");

  useEffect(() => {
    function sync() {
      setThemeId(loadStoredTheme());
    }
    sync();
    window.addEventListener("vdd-theme", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("vdd-theme", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return themeId;
}

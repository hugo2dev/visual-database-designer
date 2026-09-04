"use client";

import { useEffect, type ReactNode } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { applyTheme, loadStoredTheme } from "@/lib/theme";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    applyTheme(loadStoredTheme());
  }, []);

  return <TooltipProvider>{children}</TooltipProvider>;
}

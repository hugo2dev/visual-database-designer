"use client";

import { CheckIcon, Palette } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { APP_THEMES, persistTheme, type ThemeId } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/editor/use-theme";

export function ThemePicker() {
  const themeId = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="outline" size="icon" />}
        aria-label="Tema visual"
        title="Tema visual"
      >
        <Palette />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {APP_THEMES.map((theme) => (
          <DropdownMenuItem
            key={theme.id}
            onClick={() => persistTheme(theme.id as ThemeId)}
          >
            <span
              className="size-3.5 shrink-0 rounded-full border border-black/10 shadow-sm"
              style={{ backgroundColor: theme.swatch }}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span>{theme.label}</span>
              <span className="text-[10px] text-muted-foreground">
                {theme.hint}
              </span>
            </span>
            <CheckIcon
              className={cn(
                "ml-auto size-3.5",
                themeId === theme.id ? "opacity-100" : "opacity-0",
              )}
            />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

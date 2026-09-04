import { describe, expect, it } from "vitest";

import { isThemeId, APP_THEMES } from "@/lib/theme";
import { TUTORIAL_STEPS } from "@/lib/tutorial-steps";

describe("theme ids", () => {
  it("recognizes every catalog id", () => {
    for (const theme of APP_THEMES) {
      expect(isThemeId(theme.id)).toBe(true);
    }
    expect(isThemeId("neon")).toBe(false);
  });
});

describe("tutorial steps", () => {
  it("includes image export for documentation", () => {
    expect(TUTORIAL_STEPS.some((step) => step.id === "imagen")).toBe(true);
  });
});

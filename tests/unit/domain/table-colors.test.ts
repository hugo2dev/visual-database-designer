import { describe, expect, it } from "vitest";

import {
  contrastTextColor,
  isTableColor,
  normalizeTableColor,
} from "@/domain/catalog/table-colors";

describe("table colors", () => {
  it("normalizes hex colors and rejects invalid values", () => {
    expect(normalizeTableColor(" #0284C7 ")).toBe("#0284c7");
    expect(normalizeTableColor("")).toBeUndefined();
    expect(normalizeTableColor("blue")).toBeUndefined();
  });

  it("picks a readable text color for a swatch", () => {
    expect(isTableColor("#0284c7")).toBe(true);
    expect(contrastTextColor("#0284c7")).toBe("#ffffff");
    expect(contrastTextColor("#fbbf24")).toBe("#0f172a");
  });
});

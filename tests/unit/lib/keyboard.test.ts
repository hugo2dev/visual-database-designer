import { describe, expect, it } from "vitest";

import {
  isEditableKeyboardTarget,
  isModKey,
  shouldHandleColumnClipboard,
} from "@/lib/keyboard";

describe("keyboard helpers", () => {
  it("treats form fields as editable targets", () => {
    const input = document.createElement("input");
    const paragraph = document.createElement("p");

    expect(isEditableKeyboardTarget(input)).toBe(true);
    expect(isEditableKeyboardTarget(paragraph)).toBe(false);
    expect(isEditableKeyboardTarget(null)).toBe(false);
  });

  it("detects modifier keys on Windows and macOS", () => {
    expect(
      isModKey(new KeyboardEvent("keydown", { ctrlKey: true })),
    ).toBe(true);
    expect(
      isModKey(new KeyboardEvent("keydown", { metaKey: true })),
    ).toBe(true);
    expect(isModKey(new KeyboardEvent("keydown", { key: "z" }))).toBe(false);
  });

  it("copies columns from the canvas name field but not from other inputs", () => {
    const columnInput = document.createElement("input");
    columnInput.dataset.testid = "column-name-input";
    const tableName = document.createElement("input");
    tableName.id = "table-name";

    expect(shouldHandleColumnClipboard(columnInput)).toBe(true);
    expect(shouldHandleColumnClipboard(tableName)).toBe(false);
    expect(shouldHandleColumnClipboard(document.createElement("div"))).toBe(
      true,
    );
  });
});

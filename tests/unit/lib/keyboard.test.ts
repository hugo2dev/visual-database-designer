import { describe, expect, it } from "vitest";

import { isEditableKeyboardTarget, isModKey } from "@/lib/keyboard";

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
});

import { describe, expect, it } from "vitest";

import {
  NEUTRAL_DATA_TYPES,
  cycleNeutralDataType,
  type NeutralDataType,
} from "@/domain/catalog/data-types";

describe("cycleNeutralDataType", () => {
  it("advances to the next type and wraps around", () => {
    expect(cycleNeutralDataType("UUID", 1)).toBe("BOOLEAN");
    expect(cycleNeutralDataType("BLOB", 1)).toBe("UUID");
  });

  it("goes to the previous type with a negative step", () => {
    expect(cycleNeutralDataType("UUID", -1)).toBe("BLOB");
    expect(cycleNeutralDataType("BOOLEAN", -1)).toBe("UUID");
  });

  it("visits every catalog type before repeating", () => {
    let current: NeutralDataType = "UUID";
    const seen = new Set<string>();
    for (let index = 0; index < NEUTRAL_DATA_TYPES.length; index += 1) {
      seen.add(current);
      current = cycleNeutralDataType(current, 1);
    }

    expect(seen.size).toBe(NEUTRAL_DATA_TYPES.length);
    expect(current).toBe("UUID");
  });
});

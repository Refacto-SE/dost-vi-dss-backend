import { calculateMode } from "@/common/utils/mode.util";

describe("calculateMode", () => {
  it("returns null when input is empty", () => {
    expect(calculateMode([])).toBeNull();
  });

  it("returns null when all values are nullish", () => {
    expect(calculateMode([null, undefined, null])).toBeNull();
  });

  it("returns the most frequent value", () => {
    expect(calculateMode(["High", "Medium", "High"])).toBe("High");
  });

  it("returns one of the top values when counts are tied", () => {
    expect(calculateMode(["High", "Medium"])).toBe("High");
  });

  it("uses custom tie-breaker when provided", () => {
    const value = calculateMode(
      ["High", "Medium"],
      (a, b) => (a === "Medium" ? -1 : 1) - (b === "Medium" ? -1 : 1),
    );

    expect(value).toBe("Medium");
  });
});

import { describe, it, expect } from "vitest";
import { normalizeQuery } from "./geocode";

describe("normalizeQuery", () => {
  it("lowercases, trims, and collapses whitespace", () => {
    expect(normalizeQuery("  Berlin   Germany ")).toBe("berlin germany");
    expect(normalizeQuery("90210")).toBe("90210");
  });

  it("produces equal keys for case/whitespace variants", () => {
    expect(normalizeQuery("New York")).toBe(normalizeQuery("new   york"));
  });
});

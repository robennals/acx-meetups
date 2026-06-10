import { describe, it, expect } from "vitest";
import { decodePlusCode } from "./pluscode";

describe("decodePlusCode", () => {
  it("decodes a full Baghdad plus code to the right area", () => {
    const r = decodePlusCode("8H568FG6+73Q");
    expect(r).not.toBeNull();
    expect(r!.lat).toBeCloseTo(33.31, 1);
    expect(r!.lng).toBeCloseTo(44.45, 1);
  });

  it("decodes a full code from a plus.codes URL form", () => {
    const r = decodePlusCode("https://plus.codes/8H568FG6+73Q");
    expect(r).not.toBeNull();
    expect(r!.lat).toBeCloseTo(33.31, 1);
  });

  it("returns null for an invalid code", () => {
    expect(decodePlusCode("not-a-code")).toBeNull();
    expect(decodePlusCode("")).toBeNull();
  });

  it("returns null for a short (non-full) code which cannot be decoded globally", () => {
    expect(decodePlusCode("8FG6+73")).toBeNull();
  });
});

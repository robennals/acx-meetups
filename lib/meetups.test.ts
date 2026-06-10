import { describe, it, expect } from "vitest";
import { getMeetups, getRegionTree } from "./meetups";

describe("generated meetup data", () => {
  const meetups = getMeetups();

  it("contains the full set of meetups", () => {
    expect(meetups.length).toBeGreaterThanOrEqual(185);
  });

  it("every meetup has valid coordinates and a city/country", () => {
    for (const m of meetups) {
      expect(Number.isFinite(m.lat)).toBe(true);
      expect(Number.isFinite(m.lng)).toBe(true);
      expect(m.lat).toBeGreaterThanOrEqual(-90);
      expect(m.lat).toBeLessThanOrEqual(90);
      expect(m.lng).toBeGreaterThanOrEqual(-180);
      expect(m.lng).toBeLessThanOrEqual(180);
      expect(m.city.length).toBeGreaterThan(0);
      expect(m.country.length).toBeGreaterThan(0);
      expect(m.id.length).toBeGreaterThan(0);
    }
  });

  it("has unique ids", () => {
    const ids = new Set(meetups.map((m) => m.id));
    expect(ids.size).toBe(meetups.length);
  });

  it("region tree counts sum to the meetup total", () => {
    const tree = getRegionTree();
    const total = tree.reduce((s, r) => s + r.count, 0);
    expect(total).toBe(meetups.length);
  });
});

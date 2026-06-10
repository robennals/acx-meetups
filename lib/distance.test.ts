import { describe, it, expect } from "vitest";
import { distanceKm, sortByDistance } from "./distance";

const SF = { lat: 37.7749, lng: -122.4194 };
const NYC = { lat: 40.7128, lng: -74.006 };

describe("distanceKm", () => {
  it("computes SF to NYC ~4130 km", () => {
    expect(distanceKm(SF, NYC)).toBeGreaterThan(4110);
    expect(distanceKm(SF, NYC)).toBeLessThan(4150);
  });

  it("is zero for the same point", () => {
    expect(distanceKm(SF, SF)).toBeCloseTo(0, 5);
  });
});

describe("sortByDistance", () => {
  it("orders items nearest-first and attaches distanceKm", () => {
    const items = [
      { id: "nyc", lat: NYC.lat, lng: NYC.lng },
      { id: "near", lat: 37.78, lng: -122.42 },
    ];
    const sorted = sortByDistance(SF, items);
    expect(sorted.map((i) => i.id)).toEqual(["near", "nyc"]);
    expect(sorted[0].distanceKm).toBeLessThan(sorted[1].distanceKm);
  });
});

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseMeetups, buildRegionTree } from "./parse-meetups";

const html = readFileSync(
  join(__dirname, "../scripts/__fixtures__/meetups.html"),
  "utf-8",
);
const meetups = parseMeetups(html);

describe("parseMeetups", () => {
  it("parses the bulk of the listings", () => {
    expect(meetups.length).toBeGreaterThanOrEqual(185);
  });

  it("every meetup has finite coordinates in range", () => {
    for (const m of meetups) {
      expect(Number.isFinite(m.lat)).toBe(true);
      expect(Number.isFinite(m.lng)).toBe(true);
      expect(m.lat).toBeGreaterThanOrEqual(-90);
      expect(m.lat).toBeLessThanOrEqual(90);
      expect(m.lng).toBeGreaterThanOrEqual(-180);
      expect(m.lng).toBeLessThanOrEqual(180);
    }
  });

  it("parses the Baghdad entry with the right fields", () => {
    const baghdad = meetups.find((m) => m.city.toUpperCase() === "BAGHDAD");
    expect(baghdad).toBeDefined();
    expect(baghdad!.country).toBe("Iraq");
    expect(baghdad!.region).toBe("Africa & The Middle East");
    expect(baghdad!.contact).toBe("Wolfram");
    expect(baghdad!.plusCode).toBe("8H568FG6+73Q");
    expect(baghdad!.lat).toBeCloseTo(33.31, 1);
    expect(baghdad!.state).toBeNull();
  });

  it("assigns US states from the h4 headings", () => {
    const usWithState = meetups.filter(
      (m) => m.country === "United States of America" && m.state,
    );
    expect(usWithState.length).toBeGreaterThan(0);
  });

  it("produces unique ids", () => {
    const ids = new Set(meetups.map((m) => m.id));
    expect(ids.size).toBe(meetups.length);
  });
});

describe("buildRegionTree", () => {
  it("nests regions > countries > states with counts summing to total", () => {
    const tree = buildRegionTree(meetups);
    expect(tree.length).toBe(5);
    const total = tree.reduce((s, r) => s + r.count, 0);
    expect(total).toBe(meetups.length);
    const us = tree
      .flatMap((r) => r.countries)
      .find((c) => c.name === "United States of America");
    expect(us).toBeDefined();
    expect(us!.states.length).toBeGreaterThan(0);
  });
});

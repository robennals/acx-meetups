import { describe, it, expect } from "vitest";
import { parseEventDate, matchesTimeFilter } from "./event-date";

describe("parseEventDate", () => {
  it("parses month + ordinal day, assuming the season year", () => {
    expect(parseEventDate("Friday, April 10th, 2:00 PM")).toBe("2026-04-10");
    expect(parseEventDate("Sunday, May 31st, 2:30 PM")).toBe("2026-05-31");
    expect(parseEventDate("Saturday, May 23rd, 02:00 PM")).toBe("2026-05-23");
  });

  it("ignores time-of-day numbers and uses the day after the month", () => {
    expect(parseEventDate("June 6")).toBe("2026-06-06");
    expect(parseEventDate("Mon Mar 2 at 7pm")).toBe("2026-03-02");
  });

  it("returns null when no month/day is present", () => {
    expect(parseEventDate("TBD")).toBeNull();
    expect(parseEventDate(null)).toBeNull();
    expect(parseEventDate("")).toBeNull();
  });
});

describe("matchesTimeFilter", () => {
  const now = new Date("2026-06-10T09:00:00");

  it("'all' matches everything including unknown dates", () => {
    expect(matchesTimeFilter("2026-04-10", "all", now)).toBe(true);
    expect(matchesTimeFilter(null, "all", now)).toBe(true);
  });

  it("'previous' matches past dates only", () => {
    expect(matchesTimeFilter("2026-04-10", "previous", now)).toBe(true);
    expect(matchesTimeFilter("2026-07-01", "previous", now)).toBe(false);
  });

  it("'future' matches today and later", () => {
    expect(matchesTimeFilter("2026-06-10", "future", now)).toBe(true);
    expect(matchesTimeFilter("2026-06-11", "future", now)).toBe(true);
    expect(matchesTimeFilter("2026-04-10", "future", now)).toBe(false);
  });

  it("'nextMonth' matches the coming ~31 days", () => {
    expect(matchesTimeFilter("2026-06-20", "nextMonth", now)).toBe(true);
    expect(matchesTimeFilter("2026-08-01", "nextMonth", now)).toBe(false);
    expect(matchesTimeFilter("2026-04-10", "nextMonth", now)).toBe(false);
  });

  it("excludes unknown dates from specific filters", () => {
    expect(matchesTimeFilter(null, "previous", now)).toBe(false);
  });
});

import type { TimeFilter } from "./types";

const MONTHS: Record<string, number> = {
  january: 0, jan: 0,
  february: 1, feb: 1,
  march: 2, mar: 2,
  april: 3, apr: 3,
  may: 4,
  june: 5, jun: 5,
  july: 6, jul: 6,
  august: 7, aug: 7,
  september: 8, sep: 8, sept: 8,
  october: 9, oct: 9,
  november: 10, nov: 10,
  december: 11, dec: 11,
};

/**
 * Parse a free-text meetup time like "Friday, April 10th, 2:00 PM" into an
 * ISO yyyy-mm-dd. The source has no year, so we assume `year` (the season).
 * Returns null when no month/day can be found.
 */
export function parseEventDate(
  time: string | null | undefined,
  year = 2026,
): string | null {
  if (!time) return null;
  const lower = time.toLowerCase();

  let monthIdx = -1;
  let monthEnd = -1;
  for (const [name, idx] of Object.entries(MONTHS)) {
    const re = new RegExp(`\\b${name}\\b`);
    const m = re.exec(lower);
    if (m) {
      // Prefer the longest match (e.g. "march" over a stray "mar").
      if (m.index + m[0].length > monthEnd || monthIdx === -1) {
        monthIdx = idx;
        monthEnd = m.index + m[0].length;
      }
    }
  }
  if (monthIdx === -1) return null;

  const dayMatch = lower.slice(monthEnd).match(/(\d{1,2})/);
  if (!dayMatch) return null;
  const day = parseInt(dayMatch[1], 10);
  if (day < 1 || day > 31) return null;

  const mm = String(monthIdx + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Does an event date satisfy the given time filter, relative to `now`?
 * Events with an unknown date are excluded from all time-specific filters.
 */
export function matchesTimeFilter(
  dateIso: string | null,
  filter: TimeFilter,
  now: Date,
): boolean {
  if (filter === "all") return true;
  if (!dateIso) return false;
  const d = new Date(`${dateIso}T12:00:00`);
  const today = startOfDay(now);
  if (filter === "previous") return d < today;
  if (filter === "future") return d >= today;
  // nextMonth: from today through ~31 days ahead.
  const horizon = new Date(today);
  horizon.setDate(horizon.getDate() + 31);
  return d >= today && d <= horizon;
}

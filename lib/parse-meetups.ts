import { JSDOM } from "jsdom";
import { decodePlusCode } from "./pluscode";
import { parseEventDate } from "./event-date";
import type { Meetup, RegionTree } from "./types";

/**
 * NOTE: This module uses jsdom and is intended for build-time (scraper) and
 * test use only. The running app never imports it — it reads the generated
 * `data/meetups.json` via `lib/meetups.ts`.
 */

/** Undo Substack's light scraping obfuscation so links are usable. */
function deobfuscate(s: string): string {
  return s
    .replace(/\[\s*@\s*\]|\(\s*at\s*\)|\[\s*at\s*\]/gi, "@")
    .replace(/\[\s*\.\s*[\]}]|[[{]\s*\.\s*\]|\(\s*dot\s*\)|\[\s*dot\s*\]/gi, ".")
    .trim();
}

const FIELD_LABELS = [
  "Contact Info",
  "Contact",
  "Time",
  "Location",
  "Coordinates",
  "Group Link",
  "Notes",
];

const PLUS_CODE_RE =
  /([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3})/i;

/**
 * Extract a plus code from a meetup paragraph. The source links to coordinates
 * in two forms: a bare `https://plus.codes/CODE` and a Google Maps wrapper
 * `https://maps.google.com/?q=https%3A%2F%2Fplus.codes%2FCODE` (URL-encoded).
 * Some entries put a bare code in the text. We search all of them.
 */
function extractPlusCode(p: Element): string | null {
  const candidates: string[] = [];
  for (const a of p.querySelectorAll("a")) {
    const href = a.getAttribute("href") ?? "";
    candidates.push(href);
    try {
      candidates.push(decodeURIComponent(href));
    } catch {
      /* malformed escape — ignore */
    }
  }
  candidates.push(p.textContent ?? "");

  for (const c of candidates) {
    const viaUrl = c.match(/plus\.codes\/([^"'<>\s&]+)/i);
    if (viaUrl) {
      const m = viaUrl[1].match(PLUS_CODE_RE);
      if (m) return m[1].toUpperCase();
    }
  }
  // Fall back to a bare code anywhere in the candidates.
  for (const c of candidates) {
    const m = c.match(/[^A-Z0-9]([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3})\b/i);
    if (m) return m[1].toUpperCase();
  }
  return null;
}

function fieldFromText(text: string): { label: string; value: string } | null {
  const t = text.trim();
  for (const label of FIELD_LABELS) {
    if (t.toLowerCase().startsWith(label.toLowerCase() + ":")) {
      return { label, value: t.slice(label.length + 1).trim() };
    }
  }
  return null;
}

/**
 * Parse the Substack meetups post HTML into structured Meetup records.
 * Walks the heading hierarchy (h2 region > h3 country > h4 US state > h5 city)
 * in document order and reads each meetup `<p>` that carries a "Contact:" line.
 */
export function parseMeetups(html: string): Meetup[] {
  const doc = new JSDOM(html).window.document;
  const nodes = [...doc.querySelectorAll("h2, h3, h4, h5, p")];

  const meetups: Meetup[] = [];
  let region = "";
  let country = "";
  let state: string | null = null;
  let city = "";
  let index = 0;
  let started = false;

  const headingText = (el: Element) => (el.textContent ?? "").trim();

  for (const el of nodes) {
    const tag = el.tagName.toLowerCase();
    const isAnchor = el.classList.contains("header-anchor-post");

    if (tag === "h2" && isAnchor) {
      region = headingText(el);
      country = "";
      state = null;
      city = "";
      started = true;
      continue;
    }
    if (tag === "h3" && isAnchor) {
      country = headingText(el);
      state = null;
      city = "";
      continue;
    }
    if (tag === "h4" && isAnchor) {
      state = headingText(el);
      city = "";
      continue;
    }
    if (tag === "h5") {
      city = headingText(el);
      continue;
    }
    if (tag !== "p" || !started) continue;

    const text = el.textContent ?? "";
    if (!/Contact:/i.test(text)) continue;

    const plusCode = extractPlusCode(el);
    const coords = plusCode ? decodePlusCode(plusCode) : null;
    if (!plusCode || !coords) continue;

    const fields: Record<string, string> = {};
    for (const span of el.querySelectorAll("span")) {
      const f = fieldFromText(span.textContent ?? "");
      if (f && fields[f.label] === undefined) fields[f.label] = f.value;
    }

    const slug = (city || country || "x")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    meetups.push({
      id: `${slug}-${index++}`,
      region,
      country,
      state,
      city: city || country,
      contact: fields["Contact"] || null,
      contactInfo: fields["Contact Info"]
        ? deobfuscate(fields["Contact Info"])
        : null,
      time: fields["Time"] || null,
      date: parseEventDate(fields["Time"] || null),
      location: fields["Location"] || null,
      plusCode,
      lat: coords.lat,
      lng: coords.lng,
      groupLink: fields["Group Link"] ? deobfuscate(fields["Group Link"]) : null,
      notes: fields["Notes"] || null,
    });
  }

  return meetups;
}

/** Build the region > country > state count tree used by the filter dropdown. */
export function buildRegionTree(meetups: Meetup[]): RegionTree {
  const regions = new Map<
    string,
    { count: number; countries: Map<string, { count: number; states: Map<string, number> }> }
  >();

  for (const m of meetups) {
    if (!regions.has(m.region)) regions.set(m.region, { count: 0, countries: new Map() });
    const r = regions.get(m.region)!;
    r.count++;
    if (!r.countries.has(m.country)) r.countries.set(m.country, { count: 0, states: new Map() });
    const c = r.countries.get(m.country)!;
    c.count++;
    if (m.state) c.states.set(m.state, (c.states.get(m.state) ?? 0) + 1);
  }

  return [...regions.entries()].map(([name, r]) => ({
    name,
    count: r.count,
    countries: [...r.countries.entries()]
      .map(([cname, c]) => ({
        name: cname,
        count: c.count,
        states: [...c.states.entries()]
          .map(([sname, scount]) => ({ name: sname, count: scount }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }));
}

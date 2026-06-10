import type { LatLng } from "./pluscode";

export type GeocodeResult = LatLng & { label: string };

/** Normalize a free-text query for use as a stable cache key. */
export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, " ");
}

const CACHE_PREFIX = "acx-geocode:";

function readCache(key: string): GeocodeResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    return raw ? (JSON.parse(raw) as GeocodeResult) : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, value: GeocodeResult): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value));
  } catch {
    /* quota / private mode — ignore */
  }
}

/**
 * Geocode a free-text address/city/zip via OSM Nominatim. Cached in
 * localStorage. Returns null on no match or network failure (never throws).
 */
export async function geocode(query: string): Promise<GeocodeResult | null> {
  const key = normalizeQuery(query);
  if (!key) return null;

  const cached = readCache(key);
  if (cached) return cached;

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "1");
    const res = await fetch(url.toString(), {
      headers: { "Accept-Language": "en" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;
    if (!data.length) return null;
    const result: GeocodeResult = {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      label: data[0].display_name,
    };
    writeCache(key, result);
    return result;
  } catch {
    return null;
  }
}

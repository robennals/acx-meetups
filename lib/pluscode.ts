import pkg from "open-location-code";

// open-location-code ships a CJS module that exposes { OpenLocationCode }.
const { OpenLocationCode } = pkg as unknown as {
  OpenLocationCode: new () => {
    isValid(code: string): boolean;
    isFull(code: string): boolean;
    decode(code: string): { latitudeCenter: number; longitudeCenter: number };
  };
};

const olc = new OpenLocationCode();

export type LatLng = { lat: number; lng: number };

/**
 * Decode a full Open Location Code (plus code) to its center lat/lng.
 * Accepts a bare code ("8H568FG6+73Q") or a plus.codes URL.
 * Returns null for anything that isn't a valid, globally-decodable full code.
 */
export function decodePlusCode(input: string | null | undefined): LatLng | null {
  if (!input) return null;
  const code = input.trim().replace(/^https?:\/\/plus\.codes\//i, "").trim();
  try {
    if (!olc.isValid(code) || !olc.isFull(code)) return null;
    const d = olc.decode(code);
    if (!Number.isFinite(d.latitudeCenter) || !Number.isFinite(d.longitudeCenter)) {
      return null;
    }
    return { lat: d.latitudeCenter, lng: d.longitudeCenter };
  } catch {
    return null;
  }
}

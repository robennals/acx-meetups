import { NextResponse } from "next/server";
import { unstable_cache, revalidateTag } from "next/cache";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import type { InterestPin } from "@/lib/types";

const TAG = "interest";

/**
 * Public interest pins, served from a tagged cache so reads are a CDN/ISR hit
 * and don't touch the database. Revalidated only when a pin is written.
 * Contact info is withheld unless the author chose to make it visible.
 */
const getCachedPins = unstable_cache(
  async (): Promise<InterestPin[]> => {
    const db = getDb();
    if (!db) return [];
    const rows = await db.select().from(schema.interestPins);
    return rows.map((r) => ({
      id: r.id,
      lat: r.lat,
      lng: r.lng,
      displayName: r.displayName,
      note: r.note,
      contactVisible: r.contactVisible,
      contactInfo: r.contactVisible ? r.contactInfo : null,
      city: r.city,
      country: r.country,
      createdAt: r.createdAt.getTime(),
    }));
  },
  ["interest-pins"],
  { tags: [TAG], revalidate: 3600 },
);

export async function GET() {
  return NextResponse.json(await getCachedPins());
}

export async function POST(req: Request) {
  const db = getDb();
  const session = await auth();
  const userId = session?.user?.id;
  if (!db || !userId) return NextResponse.json({ ok: false }, { status: 401 });

  const body = (await req.json()) as Partial<{
    lat: number;
    lng: number;
    displayName: string;
    note: string | null;
    contactVisible: boolean;
    contactInfo: string | null;
    city: string | null;
    country: string | null;
  }>;

  if (
    typeof body.lat !== "number" ||
    typeof body.lng !== "number" ||
    !body.displayName?.trim()
  ) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const [row] = await db
    .insert(schema.interestPins)
    .values({
      userId,
      lat: body.lat,
      lng: body.lng,
      displayName: body.displayName.trim(),
      note: body.note?.trim() || null,
      contactVisible: Boolean(body.contactVisible),
      contactInfo: body.contactVisible ? body.contactInfo?.trim() || null : null,
      city: body.city ?? null,
      country: body.country ?? null,
    })
    .returning();

  revalidateTag(TAG);

  const pin: InterestPin = {
    id: row.id,
    lat: row.lat,
    lng: row.lng,
    displayName: row.displayName,
    note: row.note,
    contactVisible: row.contactVisible,
    contactInfo: row.contactVisible ? row.contactInfo : null,
    city: row.city,
    country: row.country,
    createdAt: row.createdAt.getTime(),
  };
  return NextResponse.json(pin);
}

import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const session = await auth();
  const userId = session?.user?.id;
  if (!db || !userId) return NextResponse.json([], { status: 401 });

  const rows = await db
    .select({ meetupId: schema.bookmarks.meetupId })
    .from(schema.bookmarks)
    .where(eq(schema.bookmarks.userId, userId));
  return NextResponse.json(rows.map((r) => r.meetupId));
}

export async function POST(req: Request) {
  const db = getDb();
  const session = await auth();
  const userId = session?.user?.id;
  if (!db || !userId) return NextResponse.json({ ok: false }, { status: 401 });

  const { meetupId } = (await req.json()) as { meetupId?: string };
  if (!meetupId) return NextResponse.json({ ok: false }, { status: 400 });

  await db
    .insert(schema.bookmarks)
    .values({ userId, meetupId })
    .onConflictDoNothing();
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const db = getDb();
  const session = await auth();
  const userId = session?.user?.id;
  if (!db || !userId) return NextResponse.json({ ok: false }, { status: 401 });

  const { meetupId } = (await req.json()) as { meetupId?: string };
  if (!meetupId) return NextResponse.json({ ok: false }, { status: 400 });

  await db
    .delete(schema.bookmarks)
    .where(
      and(
        eq(schema.bookmarks.userId, userId),
        eq(schema.bookmarks.meetupId, meetupId),
      ),
    );
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasTursoUrl = Boolean(process.env.TURSO_DATABASE_URL?.trim());
  const hasTursoToken = Boolean(process.env.TURSO_AUTH_TOKEN?.trim());

  try {
    const db = await getDb();
    const row = await db.queryOne<{ c: number }>("SELECT COUNT(*) as c FROM kamar");
    return NextResponse.json({
      ok: true,
      db: hasTursoUrl ? "turso" : "local",
      hasTursoUrl,
      hasTursoToken,
      rooms: row?.c ?? 0,
    });
  } catch (err) {
    console.error("[Stayo Health Error]", err);
    return NextResponse.json(
      {
        ok: false,
        hasTursoUrl,
        hasTursoToken,
        error: err instanceof Error ? err.message : "Unknown database error",
      },
      { status: 500 }
    );
  }
}

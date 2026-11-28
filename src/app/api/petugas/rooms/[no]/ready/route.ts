import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(_req: NextRequest, context: { params: Promise<{ no: string }> }) {
  const user = await getSession();
  if (!user || !["PETUGAS", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { no } = await context.params;
  const db = await getDb();
  const room = await db.queryOne<{ no_kamar: string; status_kamar: string }>(
    "SELECT no_kamar, status_kamar FROM kamar WHERE no_kamar = ?",
    [no]
  );

  if (!room) return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });

  await db.run("UPDATE kamar SET status_kamar = 'Tersedia' WHERE no_kamar = ?", [no]);
  return NextResponse.json({ ok: true, no_kamar: no, status_kamar: "Tersedia" });
}

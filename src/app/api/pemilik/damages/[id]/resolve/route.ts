import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  const db = await getDb();
  const row = await db.queryOne<{ id_kerusakan: number; no_kamar: string }>(
    "SELECT * FROM kerusakan WHERE id_kerusakan = ?",
    [Number(id)]
  );

  if (!row) return NextResponse.json({ error: "Laporan kerusakan tidak ditemukan." }, { status: 404 });

  const nowIso = new Date().toISOString();
  const nextStatus = await db.transaction(async (tx) => {
    await tx.run("UPDATE kerusakan SET status_perbaikan = 'Selesai', tgl_selesai = ? WHERE id_kerusakan = ?", [
      nowIso,
      row.id_kerusakan,
    ]);
    const otherOpen = await tx.queryOne<{ c: number }>(
      "SELECT COUNT(*) as c FROM kerusakan WHERE no_kamar = ? AND status_perbaikan = 'Dilaporkan'",
      [row.no_kamar]
    );
    const count = otherOpen?.c ?? 0;
    if (count === 0) {
      await tx.run("UPDATE kamar SET status_kamar = 'Tersedia' WHERE no_kamar = ?", [row.no_kamar]);
    }
    return count === 0 ? "Tersedia" : "Diperbaiki";
  });

  return NextResponse.json({ ok: true, no_kamar: row.no_kamar, status_kamar: nextStatus });
}

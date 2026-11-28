import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  const db = await getDb();
  const row = await db.queryOne<{ id_pembayaran: number; status_transaksi: string }>(
    "SELECT * FROM pembayaran WHERE id_pembayaran = ? AND jenis_pembayaran = 'Refund'",
    [Number(id)]
  );

  if (!row) return NextResponse.json({ error: "Data refund tidak ditemukan." }, { status: 404 });

  const nowIso = new Date().toISOString();
  await db.run(
    "UPDATE pembayaran SET status_transaksi = 'Berhasil', id_pengguna = ?, waktu_bayar = ? WHERE id_pembayaran = ?",
    [user.id_pengguna, nowIso, row.id_pembayaran]
  );

  return NextResponse.json({ ok: true, id_pembayaran: row.id_pembayaran });
}

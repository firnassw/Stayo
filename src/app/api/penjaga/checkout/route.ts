import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const kode = String(body.kode_pemesanan || "").trim();
  if (!kode) return NextResponse.json({ error: "Kode pemesanan wajib diisi." }, { status: 400 });

  const db = await getDb();
  const b = await db.queryOne<{ kode_pemesanan: string; no_kamar: string; status_pemesanan: string }>(
    "SELECT kode_pemesanan, no_kamar, status_pemesanan FROM pemesanan WHERE kode_pemesanan = ?",
    [kode]
  );

  if (!b) return NextResponse.json({ error: "Pemesanan tidak ditemukan." }, { status: 404 });

  await db.transaction(async (tx) => {
    await tx.run("UPDATE pemesanan SET status_pemesanan = 'Selesai' WHERE kode_pemesanan = ?", [kode]);
    await tx.run("UPDATE kamar SET status_kamar = 'Dibersihkan' WHERE no_kamar = ?", [b.no_kamar]);
  });

  return NextResponse.json({ ok: true, no_kamar: b.no_kamar, status_kamar: "Dibersihkan" });
}

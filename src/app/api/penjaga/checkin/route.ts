import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const kode = String(body.kode_pemesanan || "").trim();
  const ktpCocok = Boolean(body.ktp_cocok);

  if (!kode) return NextResponse.json({ error: "Kode pemesanan wajib diisi." }, { status: 400 });
  if (!ktpCocok) {
    return NextResponse.json({ error: "Konfirmasi bahwa KTP asli telah ditunjukkan & nama sesuai." }, { status: 400 });
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const b = await db.queryOne<{ kode_pemesanan: string; no_kamar: string; status_pemesanan: string }>(
    "SELECT kode_pemesanan, no_kamar, status_pemesanan FROM pemesanan WHERE kode_pemesanan = ?",
    [kode]
  );

  if (!b) return NextResponse.json({ error: "Pemesanan tidak ditemukan." }, { status: 404 });
  if (b.status_pemesanan !== "Lunas") {
    return NextResponse.json(
      {
        error: `${kode} belum bisa check-in karena status masih ${b.status_pemesanan} (hanya pemesanan Lunas yang boleh check-in, R-08).`,
      },
      { status: 400 }
    );
  }

  await db.run("UPDATE kamar SET status_kamar = 'Ditempati' WHERE no_kamar = ?", [b.no_kamar]);
  return NextResponse.json({ ok: true, no_kamar: b.no_kamar, status_kamar: "Ditempati" });
}

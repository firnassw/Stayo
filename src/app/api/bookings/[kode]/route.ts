import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { canFreeCancel } from "@/lib/pricing";

export async function GET(_req: NextRequest, context: { params: Promise<{ kode: string }> }) {
  const { kode } = await context.params;
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const booking = await db.queryOne<Record<string, unknown>>(
    `SELECT p.*, k.nama_kamar, k.foto_url, k.lantai, k.status_kamar, t.opsi_tarif, tk.nama_tipe
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     WHERE p.kode_pemesanan = ?`,
    [kode]
  );

  if (!booking) {
    return NextResponse.json({ error: "Pemesanan tidak ditemukan." }, { status: 404 });
  }
  if (user.peran === "TAMU" && booking.id_pengguna !== user.id_pengguna) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const payments = await db.queryAll("SELECT * FROM pembayaran WHERE kode_pemesanan = ? ORDER BY id_pembayaran DESC", [
    kode,
  ]);

  const cancelPolicy = canFreeCancel(String(booking.tgl_checkin));

  return NextResponse.json({ booking, payments, cancelPolicy });
}

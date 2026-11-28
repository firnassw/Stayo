import { NextResponse } from "next/server";
import { getDb, expirePendingBookings, todayWib } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses khusus Penjaga / Pemilik." }, { status: 403 });
  }

  const db = await getDb();
  await expirePendingBookings(db);
  const t0 = todayWib();

  const rooms = await db.queryAll(
    `SELECT k.*, tk.nama_tipe, tk.kapasitas
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const recentBookings = await db.queryAll(
    `SELECT p.*, k.nama_kamar, t.opsi_tarif
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     ORDER BY p.waktu_pesan DESC
     LIMIT 12`
  );

  const checkinQueue = await db.queryAll(
    `SELECT p.*, k.status_kamar, t.opsi_tarif
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     WHERE p.tgl_checkin <= ? AND p.status_pemesanan IN ('Lunas', 'Menunggu Pembayaran')
       AND k.status_kamar IN ('Dipesan', 'Tersedia')
     ORDER BY p.tgl_checkin ASC, p.no_kamar ASC`,
    [t0]
  );

  const occupiedList = await db.queryAll(
    `SELECT p.*, k.status_kamar, t.opsi_tarif
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     WHERE k.status_kamar = 'Ditempati' AND p.status_pemesanan = 'Lunas'
     ORDER BY p.no_kamar ASC`
  );

  return NextResponse.json({ today: t0, rooms, recentBookings, checkinQueue, occupiedList });
}

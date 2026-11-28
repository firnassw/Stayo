import { NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const payments = await db.queryAll(
    `SELECT pb.*, pm.nama_tamu, pm.no_kamar, pm.jenis_pemesanan, pm.status_pemesanan
     FROM pembayaran pb
     JOIN pemesanan pm ON pm.kode_pemesanan = pb.kode_pemesanan
     ORDER BY pb.id_pembayaran DESC`
  );

  return NextResponse.json({ payments });
}

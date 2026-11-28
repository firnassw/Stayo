import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const db = await getDb();
  const refunds = await db.queryAll(
    `SELECT pb.*, pm.nama_tamu, pm.no_hp, pm.no_kamar, pm.tgl_checkin, pm.tgl_checkout
     FROM pembayaran pb
     JOIN pemesanan pm ON pm.kode_pemesanan = pb.kode_pemesanan
     WHERE pb.jenis_pembayaran = 'Refund'
     ORDER BY CASE WHEN pb.status_transaksi = 'Menunggu Refund Manual' THEN 0 ELSE 1 END, pb.id_pembayaran DESC`
  );

  return NextResponse.json({ refunds });
}

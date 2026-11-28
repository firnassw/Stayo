import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PenjagaRefundClient, type RefundRow } from "@/components/PenjagaRefundClient";

export const dynamic = "force-dynamic";

export default async function PenjagaRefundPage() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/penjaga/refund");
  }

  const db = await getDb();
  const refunds = await db.queryAll<RefundRow>(
    `SELECT pb.id_pembayaran, pb.kode_pemesanan, pb.metode, pb.jumlah,
            pb.status_transaksi, pb.rekening_tujuan, pb.waktu_bayar,
            pm.nama_tamu, pm.no_hp, pm.no_kamar, pm.tgl_checkin, pm.tgl_checkout
     FROM pembayaran pb
     JOIN pemesanan pm ON pm.kode_pemesanan = pb.kode_pemesanan
     WHERE pb.jenis_pembayaran = 'Refund'
     ORDER BY CASE WHEN pb.status_transaksi = 'Menunggu Refund Manual' THEN 0 ELSE 1 END, pb.id_pembayaran DESC`
  );

  return <PenjagaRefundClient user={user} refunds={refunds} />;
}

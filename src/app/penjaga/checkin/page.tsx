import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings, todayWib } from "@/lib/db";
import { PenjagaCheckinClient, type CheckinQueueItem } from "@/components/PenjagaCheckinClient";

export const dynamic = "force-dynamic";

export default async function PenjagaCheckinPage() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/penjaga/checkin");
  }

  const db = await getDb();
  await expirePendingBookings(db);
  const t0 = todayWib();

  const checkinQueue = await db.queryAll<CheckinQueueItem>(
    `SELECT p.kode_pemesanan, p.no_kamar, p.nama_tamu, p.no_hp, p.tgl_checkin, p.tgl_checkout,
            p.total_biaya, p.status_pemesanan, k.status_kamar, t.opsi_tarif
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     WHERE p.tgl_checkin <= ? AND p.status_pemesanan IN ('Lunas', 'Menunggu Pembayaran')
       AND k.status_kamar IN ('Dipesan', 'Tersedia')
     ORDER BY p.tgl_checkin ASC, p.no_kamar ASC`,
    [t0]
  );

  const occupiedList = await db.queryAll<CheckinQueueItem>(
    `SELECT p.kode_pemesanan, p.no_kamar, p.nama_tamu, p.no_hp, p.tgl_checkin, p.tgl_checkout,
            p.total_biaya, p.status_pemesanan, k.status_kamar, t.opsi_tarif
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     WHERE k.status_kamar = 'Ditempati' AND p.status_pemesanan = 'Lunas'
     ORDER BY p.no_kamar ASC`
  );

  return <PenjagaCheckinClient user={user} checkinQueue={checkinQueue} occupiedList={occupiedList} />;
}

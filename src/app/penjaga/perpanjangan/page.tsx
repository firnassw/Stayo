import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings } from "@/lib/db";
import { PenjagaExtendClient } from "@/components/PenjagaExtendClient";
import type { CheckinQueueItem } from "@/components/PenjagaCheckinClient";

export const dynamic = "force-dynamic";

export default async function PenjagaExtendPage() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/penjaga/perpanjangan");
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const occupiedList = await db.queryAll<CheckinQueueItem>(
    `SELECT p.kode_pemesanan, p.no_kamar, p.nama_tamu, p.no_hp, p.tgl_checkin, p.tgl_checkout,
            p.total_biaya, p.status_pemesanan, k.status_kamar, t.opsi_tarif
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     WHERE k.status_kamar = 'Ditempati' AND p.status_pemesanan = 'Lunas'
     ORDER BY p.no_kamar ASC`
  );

  return <PenjagaExtendClient user={user} occupiedList={occupiedList} />;
}

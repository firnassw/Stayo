import React from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings } from "@/lib/db";
import { BayarClient, type BayarBookingData } from "@/components/BayarClient";

export const dynamic = "force-dynamic";

export default async function BayarPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const user = await getSession();
  if (!user) {
    redirect(`/login?redirect=/bayar/${kode}`);
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const row = await db.queryOne<BayarBookingData & { id_pengguna: number | null }>(
    `SELECT p.kode_pemesanan, p.no_kamar, p.id_pengguna, p.nama_tamu, p.jumlah_tamu,
            p.tgl_checkin, p.tgl_checkout, p.total_biaya, p.status_pemesanan, p.batas_bayar,
            k.nama_kamar, t.opsi_tarif, tk.nama_tipe
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     WHERE p.kode_pemesanan = ?`,
    [kode]
  );

  if (!row) notFound();
  if (user.peran === "TAMU" && row.id_pengguna !== user.id_pengguna) {
    redirect("/pesanan");
  }
  if (row.status_pemesanan === "Lunas" || row.status_pemesanan === "Selesai") {
    redirect(`/pesanan/${kode}`);
  }

  return <BayarClient user={user} booking={row} />;
}

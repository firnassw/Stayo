import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings } from "@/lib/db";
import { PesananListClient, type BookingSummary } from "@/components/PesananListClient";

export const dynamic = "force-dynamic";

export default async function PesananPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login?redirect=/pesanan");
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const rows = await db.queryAll<BookingSummary>(
    `SELECT p.kode_pemesanan, p.no_kamar, k.nama_kamar, tk.nama_tipe, t.opsi_tarif,
            k.foto_url, k.lantai, p.tgl_checkin, p.tgl_checkout, p.jumlah_tamu,
            p.total_biaya, p.status_pemesanan
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     WHERE p.id_pengguna = ?
     ORDER BY p.waktu_pesan DESC`,
    [user.id_pengguna]
  );

  return <PesananListClient user={user} bookings={rows} />;
}

import React from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings } from "@/lib/db";
import { canFreeCancel } from "@/lib/pricing";
import {
  PesananDetailClient,
  type BookingDetailFull,
  type PaymentRecord,
} from "@/components/PesananDetailClient";

export const dynamic = "force-dynamic";

export default async function PesananDetailPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const user = await getSession();
  if (!user) {
    redirect(`/login?redirect=/pesanan/${kode}`);
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const row = await db.queryOne<BookingDetailFull & { id_pengguna: number | null }>(
    `SELECT p.kode_pemesanan, p.no_kamar, k.nama_kamar, tk.nama_tipe, t.opsi_tarif,
            k.lantai, k.status_kamar, p.id_pengguna, p.nama_tamu, p.no_hp,
            p.jumlah_tamu, p.catatan, p.tgl_checkin, p.tgl_checkout,
            p.jenis_pemesanan, p.total_biaya, p.status_pemesanan, p.waktu_pesan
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

  const payments = await db.queryAll<PaymentRecord>(
    "SELECT * FROM pembayaran WHERE kode_pemesanan = ? ORDER BY id_pembayaran DESC",
    [kode]
  );

  const policy = canFreeCancel(row.tgl_checkin);

  return (
    <PesananDetailClient
      user={user}
      booking={row}
      payments={payments}
      cancelAllowed={policy.allowed}
      hoursLeft={policy.hoursLeft}
    />
  );
}

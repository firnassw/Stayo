import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings } from "@/lib/db";
import {
  PemilikKamarClient,
  type HolidayItem,
  type PemilikRoomItem,
  type RoomTypeItem,
  type TariffItem,
} from "@/components/PemilikKamarClient";

export const dynamic = "force-dynamic";

export default async function PemilikKamarPage() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    redirect("/login?redirect=/pemilik/kamar");
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const rooms = await db.queryAll<PemilikRoomItem>(
    `SELECT k.*, tk.nama_tipe, tk.kapasitas,
            (SELECT kode_pemesanan FROM pemesanan p
             WHERE p.no_kamar = k.no_kamar AND p.status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')
             ORDER BY p.tgl_checkin ASC LIMIT 1) as active_booking
     FROM kamar k
     JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const types = await db.queryAll<RoomTypeItem>("SELECT * FROM tipe_kamar ORDER BY id_tipe ASC");
  const tariffs = await db.queryAll<TariffItem>(
    `SELECT t.*, tk.nama_tipe
     FROM tarif t JOIN tipe_kamar tk ON tk.id_tipe = t.id_tipe
     ORDER BY t.id_tarif ASC`
  );
  const holidays = await db.queryAll<HolidayItem>("SELECT * FROM musim_libur ORDER BY tgl_mulai ASC");

  return <PemilikKamarClient user={user} rooms={rooms} types={types} initialTariffs={tariffs} holidays={holidays} />;
}

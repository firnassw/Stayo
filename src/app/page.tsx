import React from "react";
import { getDb, expirePendingBookings, todayWib, addDays } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { calculateStayPrice, isRoomAvailable } from "@/lib/pricing";
import { HomeClient, type RoomCardData } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSession();
  const db = await getDb();
  await expirePendingBookings(db);

  const checkIn = todayWib();
  const checkOut = addDays(checkIn, 1);

  const rooms = await db.queryAll<{
    no_kamar: string;
    id_tipe: number;
    nama_kamar: string;
    lantai: number;
    foto_url: string;
    status_kamar: string;
    nama_tipe: string;
    kapasitas: number;
  }>(
    `SELECT k.*, tk.nama_tipe, tk.kapasitas
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const mapped: RoomCardData[] = await Promise.all(
    rooms.map(async (rm) => {
      const av = await isRoomAvailable(db, rm.no_kamar, checkIn, checkOut);
      const qNonAc = await calculateStayPrice(db, rm.id_tipe, "Non-AC", 2, checkIn, checkOut);
      const qAc = rm.id_tipe === 2 ? await calculateStayPrice(db, rm.id_tipe, "AC", 2, checkIn, checkOut) : null;
      return {
        ...rm,
        available: av.available,
        priceNonAc: qNonAc?.totalBiaya ?? 0,
        priceAc: qAc?.totalBiaya ?? null,
      };
    })
  );

  const order = ["02", "04", "01"];
  const featured = order
    .map((no) => mapped.find((m) => m.no_kamar === no))
    .filter((x): x is RoomCardData => Boolean(x));

  return (
    <HomeClient
      user={user}
      defaultCheckIn={checkIn}
      defaultCheckOut={checkOut}
      allDoors={mapped}
      featuredRooms={featured.length === 3 ? featured : mapped.slice(0, 3)}
    />
  );
}

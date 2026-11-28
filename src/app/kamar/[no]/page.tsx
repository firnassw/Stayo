import React from "react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb, todayWib, addDays } from "@/lib/db";
import { KamarDetailClient, type RoomDetailData } from "@/components/KamarDetailClient";

export const dynamic = "force-dynamic";

export default async function KamarDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ no: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { no } = await params;
  const sp = await searchParams;
  const user = await getSession();
  const db = await getDb();

  const room = await db.queryOne<RoomDetailData>(
    `SELECT k.no_kamar, k.id_tipe, k.nama_kamar, k.lantai, k.foto_url, k.status_kamar,
            tk.nama_tipe, tk.kapasitas
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     WHERE k.no_kamar = ?`,
    [no]
  );

  if (!room) notFound();

  const defaultIn = todayWib();
  const defaultOut = addDays(defaultIn, 1);

  const checkIn = typeof sp.checkIn === "string" && sp.checkIn ? sp.checkIn : defaultIn;
  const checkOut = typeof sp.checkOut === "string" && sp.checkOut ? sp.checkOut : defaultOut;
  const guests = typeof sp.guests === "string" ? Math.max(1, Number(sp.guests) || 2) : 2;
  const opsiRaw = typeof sp.opsi === "string" ? sp.opsi : "Non-AC";
  const opsi: "AC" | "Non-AC" = opsiRaw === "AC" && room.id_tipe === 2 ? "AC" : "Non-AC";

  return (
    <KamarDetailClient
      user={user}
      room={room}
      initialCheckIn={checkIn}
      initialCheckOut={checkOut}
      initialGuests={guests}
      initialOpsi={opsi}
    />
  );
}

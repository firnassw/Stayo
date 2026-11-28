import React from "react";
import { getSession } from "@/lib/auth";
import { todayWib, addDays } from "@/lib/db";
import { KamarListClient } from "@/components/KamarListClient";

export const dynamic = "force-dynamic";

export default async function KamarPage({
  searchParams,
}: {
  searchParams: Promise<{ checkIn?: string; checkOut?: string; opsi?: string; guests?: string }>;
}) {
  const user = await getSession();
  const sp = await searchParams;
  const defIn = todayWib();
  const defOut = addDays(defIn, 1);

  return (
    <KamarListClient
      user={user}
      initialCheckIn={sp.checkIn || defIn}
      initialCheckOut={sp.checkOut || defOut}
      initialOpsi={(sp.opsi || "SEMUA").toUpperCase()}
      initialGuests={Number(sp.guests || 2)}
    />
  );
}

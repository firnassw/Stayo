import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { todayWib, addDays } from "@/lib/db";
import { PenjagaWalkInClient } from "@/components/PenjagaWalkInClient";

export const dynamic = "force-dynamic";

export default async function PenjagaWalkInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/penjaga/walk-in");
  }

  const sp = await searchParams;
  const t0 = todayWib();
  const door = typeof sp.door === "string" && sp.door ? sp.door : "01";
  const checkIn = typeof sp.checkIn === "string" && sp.checkIn ? sp.checkIn : t0;
  const checkOut = typeof sp.checkOut === "string" && sp.checkOut ? sp.checkOut : addDays(t0, 1);
  const guests = typeof sp.guests === "string" ? Math.max(1, Number(sp.guests) || 2) : 2;

  return (
    <PenjagaWalkInClient
      user={user}
      initialDoor={door}
      initialCheckIn={checkIn}
      initialCheckOut={checkOut}
      initialGuests={guests}
    />
  );
}

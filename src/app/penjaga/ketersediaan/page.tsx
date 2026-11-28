import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { todayWib, addDays } from "@/lib/db";
import { PenjagaKetersediaanClient } from "@/components/PenjagaKetersediaanClient";

export const dynamic = "force-dynamic";

export default async function PenjagaKetersediaanPage() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/penjaga/ketersediaan");
  }

  const t0 = todayWib();
  return <PenjagaKetersediaanClient user={user} defaultIn={t0} defaultOut={addDays(t0, 1)} />;
}

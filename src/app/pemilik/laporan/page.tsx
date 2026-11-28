import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { todayWib } from "@/lib/db";
import { PemilikLaporanClient } from "@/components/PemilikLaporanClient";

export const dynamic = "force-dynamic";

export default async function PemilikLaporanPage() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    redirect("/login?redirect=/pemilik/laporan");
  }

  const [y, m] = todayWib().split("-").map(Number);
  return <PemilikLaporanClient user={user} initialYear={y} initialMonth={m} />;
}

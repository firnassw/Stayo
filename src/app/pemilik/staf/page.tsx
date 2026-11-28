import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PemilikStafClient, type StaffMember } from "@/components/PemilikStafClient";

export const dynamic = "force-dynamic";

export default async function PemilikStafPage() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    redirect("/login?redirect=/pemilik/staf");
  }

  const db = await getDb();
  const staff = await db.queryAll<StaffMember>(
    `SELECT id_pengguna, nama, username, email, no_hp, peran
     FROM pengguna
     WHERE peran IN ('PENJAGA', 'PETUGAS')
     ORDER BY peran ASC, nama ASC`
  );

  return <PemilikStafClient user={user} staff={staff} />;
}

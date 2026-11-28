import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PetugasRoomsClient, type PetugasRoomRow } from "@/components/PetugasRoomsClient";

export const dynamic = "force-dynamic";

export default async function PetugasPage() {
  const user = await getSession();
  if (!user || !["PETUGAS", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/petugas");
  }

  const db = await getDb();
  const rooms = await db.queryAll<PetugasRoomRow>(
    `SELECT k.no_kamar, k.nama_kamar, tk.nama_tipe, k.lantai, k.status_kamar
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  return <PetugasRoomsClient user={user} rooms={rooms} />;
}

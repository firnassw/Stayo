import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PetugasDamagesClient, type DamageReportRow } from "@/components/PetugasDamagesClient";
import type { PetugasRoomRow } from "@/components/PetugasRoomsClient";

export const dynamic = "force-dynamic";

export default async function PetugasKerusakanPage() {
  const user = await getSession();
  if (!user || !["PETUGAS", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/petugas/kerusakan");
  }

  const db = await getDb();
  const rooms = await db.queryAll<PetugasRoomRow>(
    `SELECT k.no_kamar, k.nama_kamar, tk.nama_tipe, k.lantai, k.status_kamar
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const damages = await db.queryAll<DamageReportRow>(
    `SELECT kr.*, p.nama as pelapor
     FROM kerusakan kr JOIN pengguna p ON p.id_pengguna = kr.id_pengguna
     ORDER BY kr.id_kerusakan DESC LIMIT 10`
  );

  return <PetugasDamagesClient user={user} rooms={rooms} damages={damages} />;
}

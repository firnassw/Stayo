import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PemilikPerbaikanClient, type PemilikDamageRow } from "@/components/PemilikPerbaikanClient";

export const dynamic = "force-dynamic";

export default async function PemilikPerbaikanPage() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    redirect("/login?redirect=/pemilik/perbaikan");
  }

  const db = await getDb();
  const damages = await db.queryAll<PemilikDamageRow>(
    `SELECT kr.*, k.nama_kamar, k.status_kamar, p.nama as pelapor
     FROM kerusakan kr
     JOIN kamar k ON k.no_kamar = kr.no_kamar
     JOIN pengguna p ON p.id_pengguna = kr.id_pengguna
     ORDER BY CASE WHEN kr.status_perbaikan = 'Dilaporkan' THEN 0 ELSE 1 END, kr.id_kerusakan DESC`
  );

  return <PemilikPerbaikanClient user={user} damages={damages} />;
}

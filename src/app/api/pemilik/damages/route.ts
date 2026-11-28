import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const db = await getDb();
  const damages = await db.queryAll(
    `SELECT kr.*, k.nama_kamar, k.status_kamar, p.nama as pelapor
     FROM kerusakan kr
     JOIN kamar k ON k.no_kamar = kr.no_kamar
     JOIN pengguna p ON p.id_pengguna = kr.id_pengguna
     ORDER BY CASE WHEN kr.status_perbaikan = 'Dilaporkan' THEN 0 ELSE 1 END, kr.id_kerusakan DESC`
  );

  return NextResponse.json({ damages });
}

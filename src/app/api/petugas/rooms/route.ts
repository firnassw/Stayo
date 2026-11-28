import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user || !["PETUGAS", "PEMILIK", "PENJAGA"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const db = await getDb();
  const rooms = await db.queryAll(
    `SELECT k.*, tk.nama_tipe
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const damages = await db.queryAll(
    `SELECT kr.*, p.nama as pelapor
     FROM kerusakan kr JOIN pengguna p ON p.id_pengguna = kr.id_pengguna
     ORDER BY kr.id_kerusakan DESC LIMIT 10`
  );

  return NextResponse.json({ rooms, damages });
}

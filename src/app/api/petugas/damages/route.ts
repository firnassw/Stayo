import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || !["PETUGAS", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const noKamar = String(body.no_kamar || "").trim();
  const deskripsi = String(body.deskripsi || "").trim();
  const fotoUrl = body.foto_url ? String(body.foto_url).trim() : null;

  if (!noKamar) return NextResponse.json({ error: "Pilih nomor kamar terlebih dahulu." }, { status: 400 });
  if (!deskripsi) {
    return NextResponse.json({ error: "Deskripsi kerusakan wajib diisi." }, { status: 400 });
  }

  const db = await getDb();
  const room = await db.queryOne("SELECT no_kamar FROM kamar WHERE no_kamar = ?", [noKamar]);
  if (!room) return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });

  const nowIso = new Date().toISOString();
  const idKerusakan = await db.transaction(async (tx) => {
    const info = await tx.run(
      `INSERT INTO kerusakan (no_kamar, id_pengguna, deskripsi, foto_url, tgl_lapor, status_perbaikan, tgl_selesai)
       VALUES (?, ?, ?, ?, ?, 'Dilaporkan', NULL)`,
      [noKamar, user.id_pengguna, deskripsi, fotoUrl, nowIso]
    );
    await tx.run("UPDATE kamar SET status_kamar = 'Diperbaiki' WHERE no_kamar = ?", [noKamar]);
    return info.lastInsertRowid;
  });

  return NextResponse.json({ ok: true, id_kerusakan: idKerusakan, no_kamar: noKamar }, { status: 201 });
}

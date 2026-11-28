import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const nama = String(body.nama_musim || "").trim();
  const tglMulai = String(body.tgl_mulai || "").trim();
  const tglSelesai = String(body.tgl_selesai || "").trim();

  if (!nama || !tglMulai || !tglSelesai) {
    return NextResponse.json(
      { error: "Data tidak lengkap: nama musim, tanggal mulai, dan tanggal selesai wajib diisi." },
      { status: 400 }
    );
  }
  if (tglSelesai < tglMulai) {
    return NextResponse.json({ error: "Tanggal selesai harus lebih besar atau sama dengan tanggal mulai." }, { status: 400 });
  }

  const db = await getDb();
  const info = await db.run(
    "INSERT INTO musim_libur (nama_musim, tgl_mulai, tgl_selesai, id_pengguna) VALUES (?, ?, ?, ?)",
    [nama, tglMulai, tglSelesai, user.id_pengguna]
  );

  return NextResponse.json({ ok: true, id_musim: info.lastInsertRowid }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID musim libur wajib diisi." }, { status: 400 });

  const db = await getDb();
  await db.run("DELETE FROM musim_libur WHERE id_musim = ?", [id]);
  return NextResponse.json({ ok: true });
}

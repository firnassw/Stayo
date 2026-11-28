import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Hanya Pemilik yang dapat mengubah tarif." }, { status: 403 });
  }

  const body = await req.json();
  const items = Array.isArray(body.tariffs) ? body.tariffs : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "Data tarif wajib diisi." }, { status: 400 });
  }

  for (const it of items) {
    if (!it.id_tarif || Number(it.harga_biasa) <= 0 || Number(it.harga_musim_libur) <= 0) {
      return NextResponse.json(
        { error: "Data tidak lengkap: harga biasa dan harga musim libur wajib diisi dengan nominal positif." },
        { status: 400 }
      );
    }
  }

  const db = await getDb();
  for (const it of items) {
    await db.run("UPDATE tarif SET harga_biasa = ?, harga_musim_libur = ? WHERE id_tarif = ?", [
      Number(it.harga_biasa),
      Number(it.harga_musim_libur),
      Number(it.id_tarif),
    ]);
  }

  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession, hashPassword, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: "Kata sandi lama dan baru wajib diisi." }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: "Kata sandi baru minimal 6 karakter." }, { status: 400 });
    }

    const db = await getDb();
    const row = await db.queryOne<{ password: string }>("SELECT password FROM pengguna WHERE id_pengguna = ?", [
      user.id_pengguna,
    ]);

    if (!row || !verifyPassword(currentPassword, row.password)) {
      return NextResponse.json({ error: "Kata sandi saat ini tidak sesuai." }, { status: 400 });
    }

    const newHash = hashPassword(newPassword);
    await db.run("UPDATE pengguna SET password = ? WHERE id_pengguna = ?", [newHash, user.id_pengguna]);

    return NextResponse.json({ ok: true, message: "Kata sandi berhasil diperbarui." });
  } catch (err) {
    console.error("Change password error:", err);
    return NextResponse.json({ error: "Gagal memperbarui kata sandi." }, { status: 500 });
  }
}

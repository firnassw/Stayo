import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword, setSessionCookie, roleHomePath, type UserRole } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json({ error: "Email/username dan kata sandi wajib diisi." }, { status: 400 });
    }

    const db = await getDb();
    const row = await db.queryOne<{
      id_pengguna: number;
      nama: string;
      username: string | null;
      email: string;
      no_hp: string;
      password: string;
      peran: UserRole;
      email_verified: number;
    }>(
      `SELECT id_pengguna, nama, username, email, no_hp, password, peran, email_verified
       FROM pengguna
       WHERE lower(email) = ? OR lower(username) = ? OR no_hp = ?
       LIMIT 1`,
      [identifier, identifier, identifier.replace(/\s+/g, "")]
    );

    if (!row || !verifyPassword(password, row.password)) {
      return NextResponse.json({ error: "Email/username atau kata sandi salah." }, { status: 401 });
    }

    if (row.email_verified === 0) {
      return NextResponse.json(
        {
          error: "Email Anda belum diverifikasi. Masukkan kode OTP 6 digit yang dikirim ke email.",
          unverified: true,
          email: row.email,
        },
        { status: 403 }
      );
    }

    const user = {
      id_pengguna: row.id_pengguna,
      nama: row.nama,
      username: row.username,
      email: row.email,
      no_hp: row.no_hp,
      peran: row.peran,
    };

    await setSessionCookie(user);
    return NextResponse.json({ user, redirectTo: roleHomePath(user.peran) });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat masuk." }, { status: 500 });
  }
}

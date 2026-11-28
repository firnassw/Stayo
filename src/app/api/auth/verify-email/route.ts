import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { setSessionCookie, roleHomePath, type UserRole } from "@/lib/auth";
import { verifyAndConsumeOtp } from "@/lib/otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();

    if (!email || !otp) {
      return NextResponse.json({ error: "Email dan kode OTP wajib diisi." }, { status: 400 });
    }

    const db = await getDb();
    const check = await verifyAndConsumeOtp(db, email, "VERIFY_EMAIL", otp);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    await db.run("UPDATE pengguna SET email_verified = 1 WHERE lower(email) = ?", [email]);
    const row = await db.queryOne<{
      id_pengguna: number;
      nama: string;
      username: string | null;
      email: string;
      no_hp: string;
      peran: UserRole;
    }>("SELECT id_pengguna, nama, username, email, no_hp, peran FROM pengguna WHERE lower(email) = ?", [email]);

    if (!row) {
      return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }

    await setSessionCookie(row);
    return NextResponse.json({ ok: true, user: row, redirectTo: roleHomePath(row.peran) });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json({ error: "Gagal memverifikasi email." }, { status: 500 });
  }
}

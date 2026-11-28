import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { verifyAndConsumeOtp } from "@/lib/otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!email || !otp || !newPassword) {
      return NextResponse.json({ error: "Email, kode OTP, dan kata sandi baru wajib diisi." }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: "Kata sandi baru minimal 6 karakter." }, { status: 400 });
    }

    const db = await getDb();
    const check = await verifyAndConsumeOtp(db, email, "RESET_PASSWORD", otp);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const pwHash = hashPassword(newPassword);
    await db.run("UPDATE pengguna SET password = ?, email_verified = 1 WHERE lower(email) = ?", [pwHash, email]);

    return NextResponse.json({ ok: true, message: "Kata sandi berhasil direset. Silakan masuk dengan sandi baru." });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Gagal mereset kata sandi." }, { status: 500 });
  }
}

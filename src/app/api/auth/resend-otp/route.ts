import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createOtpRecord } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email wajib diisi." }, { status: 400 });
    }

    const db = await getDb();
    const user = await db.queryOne<{ nama: string; email: string; email_verified: number }>(
      "SELECT nama, email, email_verified FROM pengguna WHERE lower(email) = ?",
      [email]
    );

    if (!user) {
      return NextResponse.json({ error: "Akun dengan email ini tidak ditemukan." }, { status: 404 });
    }
    if (user.email_verified === 1) {
      return NextResponse.json({ error: "Email sudah terverifikasi. Silakan login." }, { status: 400 });
    }

    const otp = await createOtpRecord(db, user.email, "VERIFY_EMAIL");
    await sendOtpEmail({ to: user.email, nama: user.nama, otp, purpose: "VERIFY_EMAIL" });

    return NextResponse.json({ ok: true, message: "Kode OTP baru telah dikirim ke email Anda." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengirim ulang kode OTP." },
      { status: 503 }
    );
  }
}

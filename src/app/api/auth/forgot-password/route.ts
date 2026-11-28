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
    const user = await db.queryOne<{ nama: string; email: string }>(
      "SELECT nama, email FROM pengguna WHERE lower(email) = ? LIMIT 1",
      [email]
    );

    if (!user) {
      return NextResponse.json({ error: "Email tidak terdaftar dalam sistem Stayo." }, { status: 404 });
    }

    const otp = await createOtpRecord(db, user.email, "RESET_PASSWORD");
    await sendOtpEmail({ to: user.email, nama: user.nama, otp, purpose: "RESET_PASSWORD" });

    return NextResponse.json({ ok: true, message: "Kode OTP reset kata sandi telah dikirim ke email Anda." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengirim email reset kata sandi." },
      { status: 503 }
    );
  }
}

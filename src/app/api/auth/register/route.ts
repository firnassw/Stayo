import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { createOtpRecord } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nama = String(body.nama || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const no_hp = String(body.no_hp || "").trim().replace(/\s+/g, "");
    const password = String(body.password || "");

    if (!nama || !email || !no_hp || !password) {
      return NextResponse.json(
        { error: "Semua field wajib diisi (nama, email, nomor HP, dan kata sandi)." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Kata sandi minimal 6 karakter." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db.queryOne<{ id_pengguna: number; email: string; no_hp: string; email_verified: number }>(
      "SELECT id_pengguna, email, no_hp, email_verified FROM pengguna WHERE lower(email) = ? OR no_hp = ? LIMIT 1",
      [email, no_hp]
    );

    if (existing) {
      if (existing.email === email && existing.email_verified === 0) {
        const pwHash = hashPassword(password);
        await db.run("UPDATE pengguna SET nama = ?, no_hp = ?, password = ? WHERE id_pengguna = ?", [
          nama,
          no_hp,
          pwHash,
          existing.id_pengguna,
        ]);
        const otp = await createOtpRecord(db, email, "VERIFY_EMAIL");
        try {
          await sendOtpEmail({ to: email, nama, otp, purpose: "VERIFY_EMAIL" });
          return NextResponse.json({ ok: true, requiresVerification: true, email }, { status: 201 });
        } catch (mailErr) {
          return NextResponse.json(
            { error: mailErr instanceof Error ? mailErr.message : "Gagal mengirim email OTP." },
            { status: 503 }
          );
        }
      }
      return NextResponse.json(
        { error: "Email atau nomor HP sudah terdaftar. Silakan masuk dengan akun Anda." },
        { status: 409 }
      );
    }

    const pwHash = hashPassword(password);
    const username = email.split("@")[0] + "_" + Math.floor(100 + Math.random() * 900);
    const info = await db.run(
      "INSERT INTO pengguna (nama, username, email, no_hp, password, peran, email_verified) VALUES (?, ?, ?, ?, ?, 'TAMU', 0)",
      [nama, username, email, no_hp, pwHash]
    );

    const newId = info.lastInsertRowid;
    const otp = await createOtpRecord(db, email, "VERIFY_EMAIL");

    try {
      await sendOtpEmail({ to: email, nama, otp, purpose: "VERIFY_EMAIL" });
    } catch (mailErr) {
      await db.run("DELETE FROM otp_tokens WHERE lower(email) = ?", [email]);
      await db.run("DELETE FROM pengguna WHERE id_pengguna = ?", [newId]);
      return NextResponse.json(
        { error: mailErr instanceof Error ? mailErr.message : "Gagal mengirim email verifikasi." },
        { status: 503 }
      );
    }

    return NextResponse.json({ ok: true, requiresVerification: true, email }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat registrasi." }, { status: 500 });
  }
}

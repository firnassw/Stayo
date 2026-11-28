import crypto from "node:crypto";
import type { DbExecutor } from "./db";

export type OtpPurpose = "VERIFY_EMAIL" | "RESET_PASSWORD";

export async function createOtpRecord(db: DbExecutor, email: string, purpose: OtpPurpose): Promise<string> {
  const normEmail = email.trim().toLowerCase();
  const kodeOtp = String(crypto.randomInt(100000, 999999));
  const nowIso = new Date().toISOString();
  const expiresIso = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  await db.run("UPDATE otp_tokens SET used = 1 WHERE lower(email) = ? AND tujuan = ? AND used = 0", [
    normEmail,
    purpose,
  ]);
  await db.run(
    "INSERT INTO otp_tokens (email, kode_otp, tujuan, expires_at, used, created_at) VALUES (?, ?, ?, ?, 0, ?)",
    [normEmail, kodeOtp, purpose, expiresIso, nowIso]
  );

  return kodeOtp;
}

export async function verifyAndConsumeOtp(
  db: DbExecutor,
  email: string,
  purpose: OtpPurpose,
  kodeOtp: string
): Promise<{ ok: boolean; error?: string }> {
  const normEmail = email.trim().toLowerCase();
  const code = kodeOtp.trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "Kode OTP harus terdiri dari 6 digit angka." };
  }

  const row = await db.queryOne<{ id_otp: number; expires_at: string }>(
    `SELECT id_otp, expires_at FROM otp_tokens
     WHERE lower(email) = ? AND tujuan = ? AND kode_otp = ? AND used = 0
     ORDER BY id_otp DESC LIMIT 1`,
    [normEmail, purpose, code]
  );

  if (!row) {
    return { ok: false, error: "Kode OTP tidak valid." };
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await db.run("UPDATE otp_tokens SET used = 1 WHERE id_otp = ?", [row.id_otp]);
    return { ok: false, error: "Kode OTP sudah kedaluwarsa. Silakan minta kode baru." };
  }

  await db.run("UPDATE otp_tokens SET used = 1 WHERE id_otp = ?", [row.id_otp]);
  return { ok: true };
}

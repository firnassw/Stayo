import nodemailer from "nodemailer";

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_APP_PASSWORD?.trim());
}

export async function sendOtpEmail({
  to,
  nama,
  otp,
  purpose,
}: {
  to: string;
  nama: string;
  otp: string;
  purpose: "VERIFY_EMAIL" | "RESET_PASSWORD";
}): Promise<void> {
  if (!isSmtpConfigured()) {
    throw new Error(
      "Konfigurasi Gmail SMTP belum diatur. Isi SMTP_USER dan SMTP_APP_PASSWORD di file .env.local terlebih dahulu."
    );
  }

  const fromName = process.env.SMTP_FROM_NAME || "Stayo Yogyakarta";
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_APP_PASSWORD,
    },
  });

  const isVerify = purpose === "VERIFY_EMAIL";
  const subject = isVerify
    ? `[Stayo] Kode Verifikasi Email Anda: ${otp}`
    : `[Stayo] Kode Reset Kata Sandi Anda: ${otp}`;

  const heading = isVerify ? "Verifikasi Email Akun Tamu" : "Reset Kata Sandi Akun Stayo";
  const bodyCopy = isVerify
    ? "Terima kasih telah mendaftar di Stayo Yogyakarta. Masukkan kode OTP berikut untuk mengaktifkan akun Anda:"
    : "Kami menerima permintaan pengaturan ulang kata sandi untuk akun Stayo Anda. Masukkan kode OTP berikut:";

  await transporter.sendMail({
    from: `"${fromName}" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; background:#FBF7EF; padding:24px; color:#111111;">
        <div style="max-width:480px; margin:0 auto; background:#FFFDF8; border:1px solid #E6DEC8; border-radius:20px; padding:28px;">
          <div style="font-size:12px; font-weight:bold; letter-spacing:2px; color:#8A7D70; text-transform:uppercase;">STAYO YOGYAKARTA</div>
          <h2 style="margin:8px 0 12px; font-size:20px;">${heading}</h2>
          <p style="font-size:14px; color:#6B5E52; line-height:1.5;">Halo <strong>${nama}</strong>,</p>
          <p style="font-size:14px; color:#6B5E52; line-height:1.5;">${bodyCopy}</p>
          <div style="margin:20px 0; padding:16px; background:#111111; color:#F7FA8C; border-radius:14px; text-align:center; font-size:30px; font-weight:bold; letter-spacing:8px;">
            ${otp}
          </div>
          <p style="font-size:12px; color:#8A7D70;">Kode berlaku selama <strong>10 menit</strong>. Abaikan email ini jika Anda tidak merasa mengajukan permintaan ini.</p>
        </div>
      </div>
    `,
  });
}

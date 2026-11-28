"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, KeyRound, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { StayoLogo } from "./StayoLogo";

export function AuthClient({
  mode,
  redirectPath,
}: {
  mode: "login" | "register";
  redirectPath?: string;
}) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // OTP Verification state
  const [verifyEmailAddr, setVerifyEmailAddr] = useState<string | null>(null);
  const [otp, setOtp] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfoMsg("");

    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier, password }),
        });
        const data = await res.json();
        if (res.status === 403 && data.unverified && data.email) {
          setVerifyEmailAddr(data.email);
          setInfoMsg("Email Anda belum terverifikasi. Masukkan kode OTP dari email atau kirim ulang kode.");
          return;
        }
        if (!res.ok) {
          setError(data.error || "Gagal masuk.");
        } else {
          const target =
            redirectPath && redirectPath.startsWith("/") && data.user?.peran === "TAMU"
              ? redirectPath
              : data.redirectTo || "/";
          router.push(target);
          router.refresh();
        }
        return;
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, email, no_hp: noHp, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registrasi gagal.");
      } else if (data.requiresVerification) {
        setVerifyEmailAddr(data.email);
        setInfoMsg(`Kode OTP 6 digit telah dikirim ke ${data.email}. Berlaku 10 menit.`);
      }
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyEmailAddr) return;
    setLoading(true);
    setError("");
    setInfoMsg("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyEmailAddr, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kode OTP tidak valid.");
      } else {
        const target = redirectPath && redirectPath.startsWith("/") ? redirectPath : data.redirectTo || "/";
        router.push(target);
        router.refresh();
      }
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (!verifyEmailAddr) return;
    setLoading(true);
    setError("");
    setInfoMsg("");
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyEmailAddr }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim ulang kode OTP.");
      } else {
        setInfoMsg(data.message || "Kode OTP baru telah dikirim ke email Anda.");
      }
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] flex flex-col">
      <header className="px-6 sm:px-10 py-5 flex items-center justify-between border-b border-[#E6DEC8] bg-[#FFFDF8]">
        <Link href="/">
          <StayoLogo />
        </Link>
        <Link
          href={mode === "login" ? "/register" : "/login"}
          className="px-4 py-2 rounded-full border border-[#D9CEB8] text-xs font-semibold text-[#111111] hover:bg-[#F3ECDD]"
        >
          {mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
        </Link>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Visual Arch Panel */}
        <div className="lg:col-span-5 hidden lg:block">
          <div className="relative h-[540px] arch-frame overflow-hidden bg-[#111111] shadow-2xl border border-[#E6DEC8]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mode === "login" ? "/images/hero-login.jpg" : "/images/hero-registrasi.jpg"}
              alt="Stayo Yogyakarta"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background: "linear-gradient(180deg, rgba(17,17,17,0.15) 0%, rgba(17,17,17,0.88) 100%)",
              }}
            />
            <div className="absolute bottom-7 left-7 right-7 space-y-2 text-white">
              <span className="inline-block px-3 py-1 rounded-full bg-[#111111]/85 border border-[#F7FA8C]/50 text-[#F7FA8C] text-[10px] font-bold tracking-[0.14em] uppercase">
                PINTU HANGAT · YOGYAKARTA
              </span>
              <h2 className="font-display text-3xl font-bold leading-tight">
                {mode === "login" ? "SELAMAT DATANG KEMBALI DI STAYO" : "MULAI PENGALAMAN MENGINAP ANDA"}
              </h2>
              <p className="text-xs text-[#D8D2C8] leading-relaxed">
                7 pintu intim bergaya Jawa kontemporer, 5 menit dari Malioboro dengan harga jujur bebas biaya tersembunyi.
              </p>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7">
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 sm:p-9 shadow-[0_10px_30px_rgba(17,17,17,0.06)] space-y-6">
            {verifyEmailAddr ? (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="w-12 h-12 rounded-2xl bg-[#111111] text-[#F7FA8C] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-display text-3xl font-bold text-[#111111]">VERIFIKASI EMAIL ANDA</h1>
                  <p className="text-xs sm:text-sm text-[#6B5E52] mt-1">
                    Masukkan kode OTP 6 digit yang kami kirim ke <strong>{verifyEmailAddr}</strong>.
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-medium text-[#B5523B] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                {infoMsg && (
                  <div className="p-3.5 rounded-2xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs font-medium text-[#2E7A52] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#111111] mb-1.5">Kode OTP (6 Digit)</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className="w-full px-4 py-3.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-center font-display text-3xl tracking-[0.4em] font-bold text-[#111111] focus:outline-none focus:border-[#111111]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full py-3.5 px-6 rounded-2xl bg-[#111111] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#252320] cursor-pointer disabled:opacity-50"
                >
                  <span>{loading ? "Memverifikasi..." : "Verifikasi & Masuk"}</span>
                  <ArrowRight className="w-4 h-4 text-[#F7FA8C]" />
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendOtp}
                    className="font-bold text-[#111111] underline cursor-pointer disabled:opacity-50"
                  >
                    Kirim Ulang Kode OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyEmailAddr(null);
                      setOtp("");
                      setError("");
                      setInfoMsg("");
                    }}
                    className="text-[#6B5E52] hover:text-[#111111] cursor-pointer"
                  >
                    Ubah Email
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div>
                  <h1 className="font-display text-3xl font-bold text-[#111111]">
                    {mode === "login" ? "MASUK KE AKUN STAYO" : "BUAT AKUN TAMU BARU"}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#6B5E52] mt-1">
                    {mode === "login"
                      ? "Masuk untuk memesan kamar, melihat bukti pemesanan, atau membuka dashboard staf."
                      : "Daftar akun tamu Stayo. Kami akan mengirimkan kode OTP verifikasi ke email Anda."}
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-medium text-[#B5523B] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === "register" ? (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-[#111111] mb-1.5">
                          Nama Lengkap (sesuai KTP)
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-[#8A7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={nama}
                            onChange={(e) => setNama(e.target.value)}
                            placeholder="Contoh: Andi Pratama"
                            className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-[#111111] mb-1.5">Email Aktif</label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-[#8A7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="nama@email.com"
                              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#111111] mb-1.5">Nomor HP / WhatsApp</label>
                          <div className="relative">
                            <Phone className="w-4 h-4 text-[#8A7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="tel"
                              required
                              value={noHp}
                              onChange={(e) => setNoHp(e.target.value)}
                              placeholder="0812xxxxxxxx"
                              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-[#111111] mb-1.5">
                        Email, Username, atau Nomor HP
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#8A7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="nama@email.com"
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-[#111111]">Kata Sandi</label>
                      {mode === "login" && (
                        <Link href="/lupa-sandi" className="text-xs font-semibold text-[#6B5E52] hover:text-[#111111] underline">
                          Lupa kata sandi?
                        </Link>
                      )}
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#8A7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#111111] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#252320] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <span>{loading ? "Memproses..." : mode === "login" ? "Masuk Sekarang" : "Daftar & Kirim OTP"}</span>
                    <ArrowRight className="w-4 h-4 text-[#F7FA8C]" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

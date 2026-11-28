"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Mail } from "lucide-react";
import { StayoLogo } from "./StayoLogo";

export function ForgotPasswordClient() {
  const [step, setStep] = useState<"EMAIL" | "RESET" | "DONE">("EMAIL");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim kode reset.");
      } else {
        setInfo(data.message || "Kode OTP reset kata sandi telah dikirim ke email Anda.");
        setStep("RESET");
      }
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  }

  async function submitReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mereset kata sandi.");
      } else {
        setInfo(data.message || "Kata sandi berhasil direset.");
        setStep("DONE");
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
          href="/login"
          className="px-4 py-2 rounded-full border border-[#D9CEB8] text-xs font-semibold text-[#111111] hover:bg-[#F3ECDD] inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Masuk
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-7 sm:p-8 shadow-xl space-y-5">
          <div>
            <span className="text-[10px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">PEMULIHAN AKUN</span>
            <h1 className="font-display text-3xl font-bold text-[#111111] mt-1">LUPA KATA SANDI</h1>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-medium text-[#B5523B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="p-3.5 rounded-2xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs font-medium text-[#2E7A52] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          {step === "EMAIL" && (
            <form onSubmit={requestOtp} className="space-y-4">
              <p className="text-xs sm:text-sm text-[#6B5E52]">
                Masukkan email akun Stayo Anda. Kami akan mengirimkan kode OTP 6 digit untuk mengatur ulang kata sandi.
              </p>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1.5">Email Terdaftar</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8A7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-[#111111] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{loading ? "Mengirim OTP..." : "Kirim Kode OTP Reset"}</span>
                <ArrowRight className="w-4 h-4 text-[#F7FA8C]" />
              </button>
            </form>
          )}

          {step === "RESET" && (
            <form onSubmit={submitReset} className="space-y-4">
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
                  className="w-full px-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-center font-display text-2xl tracking-[0.35em] font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1.5">Kata Sandi Baru</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#8A7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-[#111111] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{loading ? "Menyimpan..." : "Simpan Kata Sandi Baru"}</span>
                <ArrowRight className="w-4 h-4 text-[#F7FA8C]" />
              </button>
            </form>
          )}

          {step === "DONE" && (
            <Link
              href="/login"
              className="w-full py-3.5 rounded-2xl bg-[#111111] text-[#F7FA8C] text-sm font-bold flex items-center justify-center gap-2"
            >
              <span>Masuk dengan Kata Sandi Baru</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}

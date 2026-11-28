"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Clock, Copy, CreditCard, ExternalLink, QrCode, ShieldCheck, XCircle, Building2 } from "lucide-react";
import { GuestNavbar } from "./GuestNavbar";
import { BookingStatusPill } from "./StatusPill";
import { formatRupiah, formatDateId } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface BayarBookingData {
  kode_pemesanan: string;
  no_kamar: string;
  nama_kamar: string;
  nama_tipe: string;
  opsi_tarif: string;
  nama_tamu: string;
  jumlah_tamu: number;
  tgl_checkin: string;
  tgl_checkout: string;
  total_biaya: number;
  status_pemesanan: string;
  batas_bayar: string | null;
}

export function BayarClient({ user, booking }: { user: SessionUser; booking: BayarBookingData }) {
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (!booking.batas_bayar) return 600;
    const diff = Math.floor((new Date(booking.batas_bayar).getTime() - Date.now()) / 1000);
    return Math.max(0, diff);
  });
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [configError, setConfigError] = useState("");

  const isCancelled = booking.status_pemesanan === "Dibatalkan" || secondsLeft === 0;

  useEffect(() => {
    if (booking.status_pemesanan !== "Menunggu Pembayaran") return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [booking.status_pemesanan]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  async function openPaymentGateway() {
    setProcessing(true);
    setConfigError("");
    try {
      const res = await fetch("/api/payments/midtrans-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode_pemesanan: booking.kode_pemesanan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setConfigError(data.error || "Gagal memproses sesi pembayaran Midtrans.");
        return;
      }
      if (data.mode === "MIDTRANS" && data.redirect_url) {
        window.location.href = data.redirect_url;
        return;
      }
      setConfigError(
        "Midtrans Snap belum dikonfigurasi di server (.env.local: MIDTRANS_SERVER_KEY & MIDTRANS_CLIENT_KEY belum diisi)."
      );
    } catch {
      setConfigError("Gagal terhubung ke server pembayaran.");
    } finally {
      setProcessing(false);
    }
  }

  function handleCopyCode() {
    navigator.clipboard?.writeText(booking.kode_pemesanan);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-24 md:pb-12">
      <GuestNavbar user={user} variant="light" />

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
              LANGKAH 3 · PELUNASAN MIDTRANS SNAP
            </span>
            <h1 className="font-display text-3xl font-bold text-[#111111]">PEMBAYARAN PEMESANAN</h1>
          </div>
          <BookingStatusPill status={isCancelled ? "Dibatalkan" : booking.status_pemesanan} />
        </div>

        {isCancelled ? (
          <div className="bg-[#FFFDF8] border border-[#E2B5A7] rounded-3xl p-8 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F6E3DC] text-[#B5523B] flex items-center justify-center">
              <XCircle className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#111111]">BATAS WAKTU PEMBAYARAN BERAKHIR</h2>
            <p className="text-sm text-[#6B5E52] max-w-md mx-auto">
              Pemesanan ini telah dibatalkan otomatis dan kamar dibuka kembali untuk tamu lain.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link href="/kamar" className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold">
                Cari Kamar Lain
              </Link>
              <Link href="/pesanan" className="px-5 py-2.5 rounded-full border border-[#D9CEB8] text-xs font-bold text-[#111111]">
                Lihat Pesanan Saya
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Timer + Midtrans Gateway */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-[#111111] text-white rounded-3xl p-6 flex items-center justify-between gap-4 shadow-xl">
                <div className="space-y-1">
                  <div className="text-[11px] font-bold tracking-[0.14em] text-[#F7FA8C] uppercase flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> BATAS WAKTU PEMBAYARAN (10 MENIT)
                  </div>
                  <p className="text-xs text-[#C8C1B5]">
                    Pintu {booking.no_kamar} dikunci khusus untuk Anda hingga pelunasan selesai.
                  </p>
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-[#1F1F1C] border border-[#F7FA8C]/50 font-display text-3xl font-bold text-[#F7FA8C] tabular-nums">
                  {mins}:{secs}
                </div>
              </div>

              <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#111111]">METODE TERSEDIA DI MIDTRANS SNAP</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] space-y-1">
                    <QrCode className="w-5 h-5 text-[#111111]" />
                    <div className="font-bold">QRIS Instan</div>
                    <div className="text-[#6B5E52] text-[11px]">GoPay, OVO, DANA, ShopeePay</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] space-y-1">
                    <Building2 className="w-5 h-5 text-[#111111]" />
                    <div className="font-bold">Virtual Account</div>
                    <div className="text-[#6B5E52] text-[11px]">BCA, Mandiri, BNI, BRI</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] space-y-1">
                    <CreditCard className="w-5 h-5 text-[#111111]" />
                    <div className="font-bold">Kartu &amp; E-Wallet</div>
                    <div className="text-[#6B5E52] text-[11px]">Terverifikasi otomatis webhook</div>
                  </div>
                </div>

                {configError && (
                  <div className="p-4 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-medium text-[#B5523B] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{configError}</span>
                  </div>
                )}

                <div className="text-xs text-[#6B5E52] flex items-start gap-2 pt-1">
                  <ShieldCheck className="w-4 h-4 text-[#2E7A52] shrink-0 mt-0.5" />
                  <span>
                    Status pesanan akan berubah menjadi <strong>Lunas</strong> secara otomatis sesaat setelah pembayaran
                    diterima oleh webhook Midtrans.
                  </span>
                </div>

                <button
                  type="button"
                  disabled={secondsLeft === 0 || processing}
                  onClick={openPaymentGateway}
                  className="w-full py-3.5 px-6 rounded-2xl bg-[#111111] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#252320] cursor-pointer disabled:opacity-50"
                >
                  <span>{processing ? "Menghubungkan Midtrans..." : `Bayar Sekarang ${formatRupiah(booking.total_biaya)}`}</span>
                  <ExternalLink className="w-4 h-4 text-[#F7FA8C]" />
                </button>
              </div>
            </div>

            {/* Right: Perforated Invoice */}
            <div className="lg:col-span-5 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl overflow-hidden shadow-sm">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-[#8A7D70]">KODE PEMESANAN</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3ECDD] border border-[#E6DEC8] text-xs font-bold text-[#111111] cursor-pointer"
                  >
                    <span>{booking.kode_pemesanan}</span>
                    {copied ? <Check className="w-3.5 h-3.5 text-[#2E7A52]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="space-y-2 text-xs pt-2 border-t border-[#E6DEC8]">
                  <div className="flex justify-between">
                    <span className="text-[#6B5E52]">Kamar</span>
                    <span className="font-bold text-[#111111]">
                      Pintu {booking.no_kamar} · {booking.nama_kamar}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B5E52]">Tamu</span>
                    <span className="font-semibold text-[#111111]">
                      {booking.nama_tamu} ({booking.jumlah_tamu} org)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B5E52]">Jadwal</span>
                    <span className="font-semibold text-[#111111]">
                      {formatDateId(booking.tgl_checkin)} – {formatDateId(booking.tgl_checkout)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B5E52]">Opsi Pendingin</span>
                    <span className="font-semibold text-[#111111]">{booking.opsi_tarif}</span>
                  </div>
                </div>
              </div>

              <div className="relative h-6 flex items-center bg-[#FFFDF8]">
                <div className="w-6 h-6 rounded-full bg-[#FBF7EF] border border-[#E6DEC8] -ml-3" />
                <div className="flex-1 border-t-2 border-dashed border-[#D9CEB8]" />
                <div className="w-6 h-6 rounded-full bg-[#FBF7EF] border border-[#E6DEC8] -mr-3" />
              </div>

              <div className="p-6 pt-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[#6B5E52]">Total Bayar</span>
                <span className="font-display text-3xl font-bold text-[#111111]">{formatRupiah(booking.total_biaya)}</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, DoorOpen, LogOut, ShieldCheck, XCircle } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { BookingStatusPill, RoomStatusPill } from "./StatusPill";
import { PENJAGA_NAV_ITEMS } from "@/lib/penjagaNav";
import { formatDateId, formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface CheckinQueueItem {
  kode_pemesanan: string;
  no_kamar: string;
  nama_tamu: string;
  no_hp: string;
  tgl_checkin: string;
  tgl_checkout: string;
  total_biaya: number;
  status_pemesanan: string;
  status_kamar: string;
  opsi_tarif: string;
}

export function PenjagaCheckinClient({
  user,
  checkinQueue,
  occupiedList,
}: {
  user: SessionUser;
  checkinQueue: CheckinQueueItem[];
  occupiedList: CheckinQueueItem[];
}) {
  const router = useRouter();
  const [ktpChecked, setKtpChecked] = useState<Record<string, boolean>>({});
  const [loadingKode, setLoadingKode] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleCheckIn(kode: string) {
    setLoadingKode(kode);
    setFeedback(null);
    try {
      const res = await fetch("/api/penjaga/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode_pemesanan: kode, ktp_cocok: Boolean(ktpChecked[kode]) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || "Check-in gagal." });
      } else {
        setFeedback({ ok: true, msg: `Check-in ${kode} berhasil! Pintu ${data.no_kamar} kini Ditempati.` });
        router.refresh();
      }
    } catch {
      setFeedback({ ok: false, msg: "Koneksi gagal." });
    } finally {
      setLoadingKode(null);
    }
  }

  async function handleCheckOut(kode: string) {
    setLoadingKode(kode);
    setFeedback(null);
    try {
      const res = await fetch("/api/penjaga/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode_pemesanan: kode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || "Check-out gagal." });
      } else {
        setFeedback({
          ok: true,
          msg: `Check-out ${kode} selesai! Pintu ${data.no_kamar} masuk daftar Dibersihkan petugas.`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ ok: false, msg: "Koneksi gagal." });
    } finally {
      setLoadingKode(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PENJAGA" items={PENJAGA_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
            VERIFIKASI KTP TANPA PENYIMPANAN DATA (ATURAN R-08)
          </span>
          <h1 className="font-display text-3xl font-bold text-[#111111]">PROSES CHECK-IN &amp; CHECK-OUT</h1>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center gap-2 ${
              feedback.ok
                ? "bg-[#DDF1E3] border-[#7BC8A0] text-[#2E7A52]"
                : "bg-[#F6E3DC] border-[#E2B5A7] text-[#B5523B]"
            }`}
          >
            {feedback.ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            <span>{feedback.msg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Antrean Check-in */}
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-3">
              <h2 className="font-display text-xl font-bold text-[#111111] flex items-center gap-2">
                <DoorOpen className="w-5 h-5" /> ANTREAN CHECK-IN ({checkinQueue.length})
              </h2>
            </div>

            {checkinQueue.length === 0 ? (
              <p className="text-xs text-[#6B5E52] py-6 text-center">Belum ada tamu yang menunggu check-in.</p>
            ) : (
              <div className="space-y-3">
                {checkinQueue.map((item) => {
                  const isLunas = item.status_pemesanan === "Lunas";
                  return (
                    <div
                      key={item.kode_pemesanan}
                      className="p-4 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#8A7D70]">
                            {item.kode_pemesanan} · Pintu {item.no_kamar} ({item.opsi_tarif})
                          </div>
                          <div className="font-bold text-base text-[#111111]">{item.nama_tamu}</div>
                          <div className="text-xs text-[#6B5E52]">
                            {formatDateId(item.tgl_checkin)} – {formatDateId(item.tgl_checkout)} ·{" "}
                            {formatRupiah(item.total_biaya)}
                          </div>
                        </div>
                        <BookingStatusPill status={item.status_pemesanan} />
                      </div>

                      <label className="flex items-start gap-2.5 text-xs text-[#111111] cursor-pointer select-none p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6DEC8]">
                        <input
                          type="checkbox"
                          checked={Boolean(ktpChecked[item.kode_pemesanan])}
                          onChange={(e) =>
                            setKtpChecked((prev) => ({ ...prev, [item.kode_pemesanan]: e.target.checked }))
                          }
                          className="mt-0.5 accent-[#111111]"
                        />
                        <span>
                          Tamu menunjukkan <strong>KTP asli fisik</strong> &amp; nama sesuai dengan data pemesanan (tidak
                          menyimpan NIK/foto KTP).
                        </span>
                      </label>

                      <button
                        type="button"
                        disabled={!isLunas || loadingKode === item.kode_pemesanan}
                        onClick={() => handleCheckIn(item.kode_pemesanan)}
                        className="w-full py-2.5 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {!isLunas
                            ? "Menunggu Pelunasan Tamu"
                            : loadingKode === item.kode_pemesanan
                              ? "Memproses..."
                              : "Konfirmasi Check-in & Serahkan Kunci"}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Kamar Sedang Ditempati (Antrean Check-out) */}
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-3">
              <h2 className="font-display text-xl font-bold text-[#111111] flex items-center gap-2">
                <LogOut className="w-5 h-5" /> SEDANG DITEMPATI / CHECK-OUT ({occupiedList.length})
              </h2>
            </div>

            {occupiedList.length === 0 ? (
              <p className="text-xs text-[#6B5E52] py-6 text-center">Saat ini tidak ada kamar berstatus Ditempati.</p>
            ) : (
              <div className="space-y-3">
                {occupiedList.map((item) => (
                  <div
                    key={item.kode_pemesanan}
                    className="p-4 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#8A7D70]">
                          {item.kode_pemesanan} · Pintu {item.no_kamar}
                        </div>
                        <div className="font-bold text-base text-[#111111]">{item.nama_tamu}</div>
                        <div className="text-xs text-[#6B5E52]">
                          Check-out dijadwalkan: <strong>{formatDateId(item.tgl_checkout)}</strong> (≤12.00 WIB)
                        </div>
                      </div>
                      <RoomStatusPill status={item.status_kamar} />
                    </div>

                    <button
                      type="button"
                      disabled={loadingKode === item.kode_pemesanan}
                      onClick={() => handleCheckOut(item.kode_pemesanan)}
                      className="w-full py-2.5 rounded-xl bg-[#111111] text-white text-xs font-bold hover:bg-[#252320] cursor-pointer disabled:opacity-50"
                    >
                      {loadingKode === item.kode_pemesanan
                        ? "Memproses..."
                        : "Proses Check-out (Masuk Antrean Kebersihan)"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

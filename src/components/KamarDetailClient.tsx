"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BedDouble, Check, MapPin, ShieldCheck, Users, Wifi, Wind, AlertTriangle } from "lucide-react";
import { GuestNavbar } from "./GuestNavbar";
import { RoomStatusPill } from "./StatusPill";
import { formatRupiah, formatDateId } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface RoomDetailData {
  no_kamar: string;
  id_tipe: number;
  nama_kamar: string;
  nama_tipe: string;
  kapasitas: number;
  lantai: number;
  foto_url: string;
  status_kamar: string;
}

interface QuoteResult {
  available: boolean;
  unavailableReason: string | null;
  nights: number;
  priceNonAc: number;
  priceAc: number | null;
  quote?: {
    opsiTarif: "AC" | "Non-AC";
    totalBiaya: number;
    hasHolidayRate: boolean;
    breakdown: { date: string; isHoliday: boolean; holidayName: string | null; rate: number }[];
  };
}

export function KamarDetailClient({
  user,
  room,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  initialOpsi,
}: {
  user: SessionUser | null;
  room: RoomDetailData;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  initialOpsi: "AC" | "Non-AC";
}) {
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(Math.min(room.kapasitas, Math.max(1, initialGuests)));
  const [opsi, setOpsi] = useState<"AC" | "Non-AC">(room.id_tipe === 1 ? "Non-AC" : initialOpsi);
  const [quoteData, setQuoteData] = useState<QuoteResult | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=${opsi}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setErr(data.error || "Rentang tanggal tidak valid.");
          setQuoteData(null);
        } else {
          setErr("");
          const door = (data.allDoors || []).find((d: { no_kamar: string }) => d.no_kamar === room.no_kamar);
          if (door) {
            setQuoteData({
              available: door.available,
              unavailableReason: door.unavailableReason,
              nights: data.nights,
              priceNonAc: door.priceNonAc,
              priceAc: door.priceAc,
              quote: door.quote,
            });
          }
        }
      } catch {
        if (!cancelled) setErr("Gagal memeriksa ketersediaan kamar.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [checkIn, checkOut, guests, opsi, room.no_kamar]);

  const activeTotal =
    opsi === "AC" && quoteData?.priceAc != null ? quoteData.priceAc : quoteData?.priceNonAc ?? 0;

  const facilities = [
    room.id_tipe === 1 ? "Kipas Angin Sejuk" : opsi === "AC" ? "AC Dingin + Kipas" : "Kipas Angin & Ventilasi Luas",
    "Wi-Fi Cepat Gratis",
    "Kamar Mandi Dalam",
    "Air Minum & Handuk",
    "Meja Kerja Kayu",
    "Penjaga 24 Jam",
  ];

  const bookHref = `/pesan/${room.no_kamar}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=${opsi}`;

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-24 md:pb-12">
      <GuestNavbar user={user} variant="light" />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href={`/kamar?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B5E52] hover:text-[#111111]"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Kamar
          </Link>
          <RoomStatusPill status={room.status_kamar} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Photo, Specs, Breakdown */}
          <div className="lg:col-span-7 space-y-6">
            <div className="relative h-72 sm:h-[420px] arch-frame overflow-hidden bg-[#111111] shadow-xl">
              <img src={room.foto_url} alt={room.nama_kamar} className="w-full h-full object-cover" />
              <div
                className="absolute inset-x-0 bottom-0 h-28"
                style={{ background: "linear-gradient(to top, rgba(17,17,17,0.85), transparent)" }}
              />
              <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-[#111111]/90 border border-[#F7FA8C]/50 text-[#F7FA8C] text-[11px] font-bold tracking-wider mb-2">
                    PINTU {room.no_kamar} · LANTAI {room.lantai}
                  </span>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                    {room.nama_kamar}
                  </h1>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-white/15 backdrop-blur text-white text-xs font-semibold">
                  {room.nama_tipe} · Maks. {room.kapasitas} Orang
                </span>
              </div>
            </div>

            <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#111111]">SPESIFIKASI &amp; FASILITAS</h2>
                <span className="text-xs text-[#6B5E52] font-medium flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> 5 mnt ke Malioboro
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {facilities.map((fac) => (
                  <div
                    key={fac}
                    className="px-3.5 py-2.5 rounded-2xl bg-[#F3ECDD]/70 border border-[#E6DEC8] text-xs font-medium text-[#111111] flex items-center gap-2"
                  >
                    <Check className="w-3.5 h-3.5 text-[#2E7A52] shrink-0" />
                    <span>{fac}</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-[#E6DEC8] grid grid-cols-3 gap-3 text-xs text-[#6B5E52]">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#111111]" /> 1–{room.kapasitas} Tamu
                </div>
                <div className="flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-[#111111]" /> Check-in ≥13.00
                </div>
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-[#111111]" /> Bebas Biaya Layanan
                </div>
              </div>
            </div>

            {/* Per-night transparent price breakdown */}
            {quoteData?.quote?.breakdown && quoteData.quote.breakdown.length > 0 && (
              <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-[#111111]">RINCIAN TARIF PER MALAM</h2>
                  {quoteData.quote.hasHolidayRate && (
                    <span className="px-2.5 py-1 rounded-full bg-[#FBF0C4] border border-[#E9C437] text-[#86680A] text-[11px] font-semibold">
                      Termasuk Tarif Musim Libur
                    </span>
                  )}
                </div>
                <div className="divide-y divide-[#E6DEC8] text-xs sm:text-sm">
                  {quoteData.quote.breakdown.map((b) => (
                    <div key={b.date} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-[#111111]">{formatDateId(b.date)}</span>
                        {b.isHoliday && (
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-[#FBF0C4] text-[#86680A] text-[10px] font-semibold">
                            {b.holidayName || "Musim Libur"}
                          </span>
                        )}
                      </div>
                      <span className="font-semibold text-[#111111]">{formatRupiah(b.rate)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Interactive Booking & Rate Calculator Card */}
          <div className="lg:col-span-5">
            <div className="bg-[#111111] text-white rounded-3xl p-6 shadow-2xl space-y-5 sticky top-24">
              <div className="flex items-start justify-between gap-4 border-b border-[#2B2A26] pb-4">
                <div>
                  <span className="text-[11px] font-bold tracking-[0.14em] text-[#F7FA8C] uppercase">
                    ESTIMASI TOTAL MENGINAP
                  </span>
                  <div className="font-display text-4xl font-bold text-white mt-1">
                    {loading ? "..." : formatRupiah(activeTotal)}
                  </div>
                  <p className="text-xs text-[#B8B0A4] mt-0.5">
                    {quoteData?.nights ?? 1} malam · {guests} orang · Harga net
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#1F1F1C] border border-[#32302B] text-xs font-semibold text-[#F7FA8C]">
                  Pintu {room.no_kamar}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-[#9E9689] uppercase mb-1">Check-in (≥13.00)</label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1B1A18] border border-[#32302B] text-xs font-semibold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#9E9689] uppercase mb-1">Check-out (≤12.00)</label>
                  <input
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1B1A18] border border-[#32302B] text-xs font-semibold text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#9E9689] uppercase mb-1.5">Jumlah Tamu</label>
                <div className="flex gap-2">
                  {Array.from({ length: room.kapasitas }, (_, idx) => idx + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setGuests(n)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        guests === n
                          ? "bg-[#F7FA8C] text-[#111111] border-[#F7FA8C]"
                          : "bg-[#1B1A18] text-white border-[#32302B] hover:border-[#F7FA8C]/50"
                      }`}
                    >
                      {n} org
                    </button>
                  ))}
                </div>
              </div>

              {room.id_tipe === 2 ? (
                <div>
                  <label className="block text-[10px] font-bold text-[#9E9689] uppercase mb-1.5">
                    Pilih Opsi Pendingin
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["Non-AC", "AC"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setOpsi(opt)}
                        className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                          opsi === opt
                            ? "bg-[#F7FA8C] text-[#111111] border-[#F7FA8C]"
                            : "bg-[#1B1A18] text-white border-[#32302B]"
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          <Wind className="w-3.5 h-3.5" /> {opt}
                        </div>
                        <div className={`text-[11px] mt-0.5 ${opsi === opt ? "text-[#111111]/80" : "text-[#B8B0A4]"}`}>
                          {opt === "AC"
                            ? formatRupiah(quoteData?.priceAc ?? 200000)
                            : formatRupiah(quoteData?.priceNonAc ?? 150000)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-[#1B1A18] border border-[#32302B] text-xs text-[#C8C1B5]">
                  Kamar Kecil menggunakan <strong className="text-white">Kipas Angin</strong> (tarif menyesuaikan 1 atau 2 tamu).
                </div>
              )}

              {err || (quoteData && !quoteData.available) ? (
                <div className="p-4 rounded-2xl bg-[#3A1D18] border border-[#B5523B] text-xs text-[#FFD7CD] space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5 text-[#F7FA8C]">
                    <AlertTriangle className="w-4 h-4" /> Kamar Tidak Tersedia
                  </div>
                  <p>{err || quoteData?.unavailableReason}</p>
                </div>
              ) : (
                <Link
                  href={bookHref}
                  className="w-full py-3.5 px-5 rounded-2xl bg-[#F7FA8C] text-[#111111] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#eef272] transition-colors"
                >
                  <span>Pesan Kamar Ini Sekarang</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              )}

              <div className="pt-2 border-t border-[#2B2A26] flex items-center gap-2 text-[11px] text-[#B8B0A4]">
                <ShieldCheck className="w-4 h-4 text-[#7BC8A0] shrink-0" />
                <span>Gratis pembatalan &amp; refund 100% minimal 24 jam sebelum check-in (13.00 WIB).</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

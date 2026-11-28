"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, MapPin, ShieldCheck, Lock, AlertCircle } from "lucide-react";
import { GuestNavbar } from "./GuestNavbar";
import { DateTile, GuestStepper, NightsBadge, countNights } from "./BookingFields";
import { SevenDoorsPanel, type DoorSummary } from "./SevenDoorsPanel";
import { formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface RoomCardData {
  no_kamar: string;
  id_tipe: number;
  nama_kamar: string;
  nama_tipe: string;
  lantai: number;
  kapasitas: number;
  foto_url: string;
  status_kamar: string;
  available: boolean;
  priceNonAc: number;
  priceAc: number | null;
}

const ROOM_TYPES = [
  { value: "SEMUA", label: "Semua Tipe" },
  { value: "NON-AC", label: "Non-AC" },
  { value: "AC", label: "Keluarga AC" },
  { value: "KECIL", label: "Kamar Kecil" },
];

export function HomeClient({
  user,
  defaultCheckIn,
  defaultCheckOut,
  allDoors,
  featuredRooms,
}: {
  user: SessionUser | null;
  defaultCheckIn: string;
  defaultCheckOut: string;
  allDoors: DoorSummary[];
  featuredRooms: RoomCardData[];
}) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);
  const [opsi, setOpsi] = useState("SEMUA");
  const [guests, setGuests] = useState(2);
  const [err, setErr] = useState("");
  const nights = countNights(checkIn, checkOut);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setErr("Tanggal tidak valid: tanggal check-out harus lebih dari tanggal check-in (minimal 1 malam).");
      return;
    }
    router.push(`/kamar?checkIn=${checkIn}&checkOut=${checkOut}&opsi=${opsi}&guests=${guests}`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7EF] pb-24 md:pb-12">
      {/* Dark Boutique Hero */}
      <section className="relative bg-[#111111] overflow-hidden">
        <img
          src="/images/hero-registrasi.jpg"
          alt="Teras kayu jati Stayo Yogyakarta"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(125deg, rgba(17,17,17,0.92) 0%, rgba(17,17,17,0.72) 55%, rgba(17,17,17,0.85) 100%)",
          }}
        />

        <div className="relative z-10">
          <GuestNavbar user={user} variant="transparent" />

          <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-6 pb-20 lg:pt-10 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[#F7FA8C] text-[11px] font-bold tracking-[0.12em] uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F7FA8C]" />
                YOGYAKARTA · 5 MNT KE MALIOBORO
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[0.98] text-white tracking-tight">
                PESAN KAMAR DI{" "}
                <span className="block text-[#F7FA8C]">YOGYAKARTA, TANPA RIBET.</span>
              </h1>

              <p className="text-sm sm:text-base text-[#E6E1D8] max-w-xl leading-relaxed">
                7 kamar kayu jati hangat dekat Malioboro dan Stasiun Lempuyangan. Cek kamar tanpa login,
                pembayaran online otomatis, dan pembatalan gratis ≥24 jam.
              </p>
            </div>

            {/* Right 7 Pintu Stayo Architectural Board */}
            <div className="lg:col-span-5">
              <SevenDoorsPanel
                doors={allDoors}
                linkBase={`/kamar/`}
                dark={true}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Floating Horizontal Web Search Bar */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 lg:px-12 -mt-12 relative z-20">
        <form
          onSubmit={handleSearch}
          className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-[28px] p-3 sm:p-4 shadow-[0_18px_44px_rgba(17,17,17,0.16)]"
        >
          {/* Room type tabs */}
          <div className="flex items-center justify-between gap-3 px-1 pb-3">
            <div
              role="radiogroup"
              aria-label="Tipe kamar"
              className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] -mx-1 px-1"
            >
              {ROOM_TYPES.map((t) => {
                const active = opsi === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setOpsi(t.value)}
                    className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#111111] text-[#F7FA8C]"
                        : "bg-[#F3ECDD] text-[#6B5E52] hover:bg-[#EAE0CB] hover:text-[#111111]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-[#8A7D70] shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#3F7A4E]" />
              Gratis batal ≥24 jam sebelum check-in
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
            {/* Dates with night counter */}
            <div className="lg:col-span-6 relative grid grid-cols-2 gap-2.5">
              <DateTile label="Check-in" hint="mulai 13.00" value={checkIn} min={defaultCheckIn} onChange={setCheckIn} />
              <DateTile label="Check-out" hint="maks. 12.00" value={checkOut} min={checkIn} onChange={setCheckOut} alignRight />
              <NightsBadge nights={nights} />
            </div>

            <div className="lg:col-span-3">
              <GuestStepper value={guests} onChange={setGuests} />
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="group lg:col-span-3 min-h-[72px] rounded-2xl bg-[#F7FA8C] text-[#111111] px-5 flex items-center justify-between gap-3 hover:bg-[#EEF272] active:scale-[0.99] transition cursor-pointer"
            >
              <span className="text-left">
                <span className="block font-display text-2xl font-bold leading-none tracking-wide">CARI KAMAR</span>
                <span className="block text-[11px] font-semibold text-[#4A4238] mt-1">
                  {nights > 0 ? `${nights} malam · ${guests} orang` : "Pilih tanggal dulu"}
                </span>
              </span>
              <span className="w-11 h-11 rounded-full bg-[#111111] text-[#F7FA8C] flex items-center justify-center shrink-0 transition-transform group-hover:rotate-45">
                <ArrowUpRight className="w-5 h-5" />
              </span>
            </button>
          </div>

          {err && (
            <div className="mt-3 px-4 py-2.5 rounded-xl bg-[#F6E3DC] border border-[#E2B5A7] text-[#B5523B] text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}
        </form>
      </div>

      {/* Featured Pintu Stayo */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-8 lg:px-12 mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
              PINTU PILIHAN HARI INI
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5E52] mt-0.5">
              Harga transparan per malam · bebas biaya layanan tersembunyi
            </p>
          </div>
          <Link
            href={`/kamar?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F3ECDD] border border-[#E6DEC8] text-xs font-semibold text-[#111111] hover:bg-[#eae0cb]"
          >
            <span>Lihat semua kamar</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredRooms.map((rm) => (
            <div
              key={rm.no_kamar}
              className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-3.5 shadow-[0_6px_20px_rgba(17,17,17,0.04)] flex flex-col justify-between"
            >
              <div>
                <div className="relative h-48 arch-frame overflow-hidden bg-[#111111]">
                  <img
                    src={rm.foto_url}
                    alt={rm.nama_kamar}
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-16"
                    style={{ background: "linear-gradient(to top, rgba(17,17,17,0.75), transparent)" }}
                  />
                  <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#111111]/90 border border-[#F7FA8C]/40 text-[#F7FA8C] text-[11px] font-bold tracking-wider">
                    PINTU {rm.no_kamar}
                  </span>
                  <span
                    className={`absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 ${
                      rm.available
                        ? "bg-[#DDF1E3] text-[#2E7A52]"
                        : "bg-[#F6E3DC] text-[#B5523B]"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {rm.available ? "Tersedia" : rm.status_kamar}
                  </span>
                </div>

                <div className="px-1.5 pt-3.5">
                  <h3 className="text-lg font-bold text-[#111111]">{rm.nama_kamar}</h3>
                  <p className="text-xs text-[#6B5E52] mt-0.5">
                    {rm.nama_tipe} · 1–{rm.kapasitas} orang · Lantai {rm.lantai}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {["Wi-Fi Gratis", "KM Dalam", rm.id_tipe === 1 ? "Kipas Angin" : "Opsi AC / Non-AC"].map((sp) => (
                      <span
                        key={sp}
                        className="px-2.5 py-1 rounded-full bg-[#F3ECDD] text-[#6B5E52] text-[11px] font-medium"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-1.5 mt-4 pt-3.5 border-t border-[#E6DEC8] flex items-center justify-between gap-3">
                <div>
                  <div className="font-display text-2xl font-bold text-[#111111]">
                    {formatRupiah(rm.priceNonAc)}
                  </div>
                  <div className="text-[11px] text-[#8A7D70]">
                    {rm.priceAc ? `AC ${formatRupiah(rm.priceAc)} / malam` : "/ malam · 1 org Rp70.000"}
                  </div>
                </div>
                <Link
                  href={`/kamar/${rm.no_kamar}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                  className="px-4 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#252420]"
                >
                  <span>Lihat Detail</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#F7FA8C]" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Hospitality Perks Strip */}
        <div className="mt-7 bg-[#F3ECDD] border border-[#E6DEC8] rounded-2xl px-5 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-semibold text-[#111111]">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>5 mnt ke Malioboro</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>7 mnt ke St. Lempuyangan</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#2E7A52]" />
            <span>Batal Gratis ≥24 Jam (Refund 100%)</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>KTP Tidak Disimpan — Cukup Ditunjukkan</span>
          </div>
        </div>
      </section>
    </div>
  );
}

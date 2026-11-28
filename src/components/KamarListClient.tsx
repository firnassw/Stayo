"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, AlertTriangle, Navigation, Fan, Snowflake, Wifi, Bath, Users } from "lucide-react";
import { GuestNavbar } from "./GuestNavbar";
import { DateTile, GuestStepper, NightsBadge, countNights } from "./BookingFields";
import { formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

const STAYO_ADDRESS =
  "Gg. Hansip Karno Waluyo No.681, Tegal Panggung, Kec. Danurejan, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55212";

interface DoorResult {
  no_kamar: string;
  id_tipe: number;
  nama_kamar: string;
  nama_tipe: string;
  lantai: number;
  kapasitas: number;
  foto_url: string;
  status_kamar: string;
  available: boolean;
  unavailableReason: string | null;
  matchesFilter: boolean;
  priceNonAc: number;
  priceAc: number | null;
}

export function KamarListClient({
  user,
  initialCheckIn,
  initialCheckOut,
  initialOpsi,
  initialGuests,
}: {
  user: SessionUser | null;
  initialCheckIn: string;
  initialCheckOut: string;
  initialOpsi: string;
  initialGuests: number;
}) {
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [opsi, setOpsi] = useState(initialOpsi || "SEMUA");
  const [guests, setGuests] = useState(initialGuests || 2);
  const [doors, setDoors] = useState<DoorResult[]>([]);
  const [nights, setNights] = useState(1);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&opsi=${opsi}&guests=${guests}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setErr(data.error || "Tanggal tidak valid.");
          setDoors([]);
        } else {
          setErr("");
          setDoors(data.allDoors || []);
          setNights(data.nights || 1);
        }
      } catch {
        if (!cancelled) setErr("Gagal memuat ketersediaan kamar.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [checkIn, checkOut, opsi, guests]);

  const availableAll = doors.filter((d) => d.available);
  const visibleRooms = doors.filter((d) => d.available && d.matchesFilter);

  const filterChips = [
    { key: "SEMUA", label: "Semua Tipe", count: availableAll.length },
    { key: "NON-AC", label: "Non-AC", count: availableAll.filter((d) => d.id_tipe === 1 || d.id_tipe === 2).length },
    { key: "AC", label: "Keluarga AC", count: availableAll.filter((d) => d.id_tipe === 2).length },
    { key: "KECIL", label: "Kamar Kecil", count: availableAll.filter((d) => d.id_tipe === 1).length },
  ];

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-24 md:pb-12">
      <GuestNavbar user={user} variant="light" />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-6 space-y-6">
        {/* Dark search header */}
        <section className="relative overflow-hidden bg-[#111111] text-white rounded-[28px] p-5 sm:p-7 shadow-xl">
          <img
            src="/images/hero-registrasi.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(110deg, rgba(17,17,17,0.97) 35%, rgba(17,17,17,0.75) 100%)" }}
          />

          <div className="relative space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div>
                <div className="inline-flex items-center gap-2 text-[#F7FA8C] text-[11px] font-bold tracking-[0.14em] uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F7FA8C]" />
                  Cari kamar · Yogyakarta
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[0.95] mt-2">
                  <span className="text-[#F7FA8C] tabular-nums">{loading ? "–" : visibleRooms.length}</span> PINTU
                  <br className="sm:hidden" /> SIAP DIHUNI
                </h1>
                <p className="text-xs sm:text-sm text-[#C8C1B5] mt-2">
                  {nights} malam · {guests} orang · harga sudah total, tanpa biaya layanan
                </p>
              </div>

              {/* Seven doors strip */}
              <div className="shrink-0">
                <div className="flex gap-1.5 sm:gap-2" role="list" aria-label="Status 7 pintu">
                  {(loading ? Array.from({ length: 7 }, () => null) : doors).map((d, i) => {
                    if (!d) {
                      return <div key={i} role="listitem" className="w-9 h-12 sm:w-10 sm:h-14 rounded-t-full rounded-b-md bg-white/5 animate-pulse" />;
                    }
                    const shown = d.available && d.matchesFilter;
                    const state = shown
                      ? "bg-[#F7FA8C] text-[#111111] hover:-translate-y-1"
                      : d.available
                        ? "border border-white/25 text-white/60"
                        : "bg-white/5 text-white/25 line-through";
                    return (
                      <a
                        key={d.no_kamar}
                        role="listitem"
                        href={shown ? `#pintu-${d.no_kamar}` : undefined}
                        title={
                          shown
                            ? `Pintu ${d.no_kamar}: tersedia`
                            : d.available
                              ? `Pintu ${d.no_kamar}: tidak cocok dengan filter`
                              : `Pintu ${d.no_kamar}: ${d.unavailableReason || "tidak tersedia"}`
                        }
                        className={`w-9 h-12 sm:w-10 sm:h-14 rounded-t-full rounded-b-md flex items-end justify-center pb-1.5 font-display text-sm sm:text-base font-bold transition-transform ${state}`}
                      >
                        {d.no_kamar}
                      </a>
                    );
                  })}
                </div>
                <div className="flex gap-3 mt-2 text-[10.5px] font-medium text-[#9E9689]">
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#F7FA8C]" />Cocok</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full border border-white/40" />Tipe lain</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-white/15" />Terisi</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
              <div className="lg:col-span-8 relative grid grid-cols-2 gap-2.5">
                <DateTile dark label="Check-in" hint="mulai 13.00" value={checkIn} min={initialCheckIn} onChange={setCheckIn} />
                <DateTile dark label="Check-out" hint="maks. 12.00" value={checkOut} min={checkIn} onChange={setCheckOut} alignRight />
                <NightsBadge dark nights={countNights(checkIn, checkOut)} />
              </div>
              <div className="lg:col-span-4">
                <GuestStepper dark value={guests} onChange={setGuests} />
              </div>
            </div>

            <div role="radiogroup" aria-label="Tipe kamar" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] -mx-1 px-1">
              {filterChips.map((fc) => {
                const active = opsi === fc.key;
                return (
                  <button
                    key={fc.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setOpsi(fc.key)}
                    className={`shrink-0 inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
                      active ? "bg-[#F7FA8C] text-[#111111]" : "bg-white/[0.06] text-[#E4DFD6] hover:bg-white/10"
                    }`}
                  >
                    {fc.label}
                    <span
                      className={`min-w-6 h-6 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                        active ? "bg-[#111111] text-[#F7FA8C]" : "bg-white/10 text-white"
                      }`}
                    >
                      {loading ? "·" : fc.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Date Error or Empty / Full Room State (FR-003, 03b) */}
        {err ? (
          <div className="bg-[#F6E3DC] border border-[#E2B5A7] rounded-3xl p-8 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-[#B5523B] mx-auto" />
            <h2 className="text-lg font-bold text-[#B5523B]">{err}</h2>
            <p className="text-xs text-[#6B5E52]">Pastikan tanggal check-out minimal 1 malam setelah check-in.</p>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[420px] rounded-3xl bg-[#F3ECDD] animate-pulse border border-[#E6DEC8]" />
            ))}
          </div>
        ) : visibleRooms.length === 0 ? (
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-10 text-center space-y-3 shadow-sm">
            <div className="w-14 h-16 mx-auto arch-frame bg-[#F3ECDD] border border-[#E6DEC8] flex items-center justify-center font-display text-2xl font-bold text-[#8A7D70]">
              00
            </div>
            <h2 className="font-display text-2xl font-bold text-[#111111]">
              BELUM ADA KAMAR TERSEDIA PADA FILTER INI
            </h2>
            <p className="text-sm text-[#6B5E52] max-w-md mx-auto">
              Semua kamar yang cocok sedang terisi, dibersihkan, atau berstatus diperbaiki untuk tanggal tersebut.
              Coba pilih tanggal lain atau ubah filter tipe kamar.
            </p>
            <button
              type="button"
              onClick={() => setOpsi("SEMUA")}
              className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer"
            >
              Tampilkan Semua Tipe
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleRooms.map((rm) => {
              const isAc = opsi === "AC" && rm.id_tipe === 2 && rm.priceAc != null;
              const displayPrice = isAc ? rm.priceAc! : rm.priceNonAc;
              const altPrice = rm.id_tipe === 2 && rm.priceAc != null ? (isAc ? rm.priceNonAc : rm.priceAc) : null;
              const facilities = [
                rm.id_tipe === 1
                  ? { icon: Fan, label: "Kipas angin" }
                  : { icon: Snowflake, label: "AC / Non-AC" },
                { icon: Wifi, label: "Wi-Fi" },
                { icon: Bath, label: "KM dalam" },
              ];
              return (
                <Link
                  key={rm.no_kamar}
                  id={`pintu-${rm.no_kamar}`}
                  href={`/kamar/${rm.no_kamar}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=${isAc ? "AC" : "Non-AC"}`}
                  className="group scroll-mt-24 bg-[#FFFDF8] border border-[#E6DEC8] rounded-[28px] p-3 flex flex-col shadow-[0_6px_20px_rgba(17,17,17,0.05)] hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(17,17,17,0.12)] hover:border-[#D9CEB8] transition duration-300"
                >
                  <div className="relative h-64 arch-frame overflow-hidden bg-[#111111]">
                    <img
                      src={rm.foto_url}
                      alt={rm.nama_kamar}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-x-0 bottom-0 h-28"
                      style={{ background: "linear-gradient(to top, rgba(17,17,17,0.85), transparent)" }}
                    />
                    <div className="absolute bottom-3 left-4 text-[#F7FA8C] leading-none">
                      <span className="block text-[10px] font-bold tracking-[0.2em] text-white/80">PINTU</span>
                      <span className="block font-display text-5xl font-bold tabular-nums">{rm.no_kamar}</span>
                    </div>
                    <span className="absolute bottom-4 right-3 px-2.5 py-1 rounded-full bg-[#DDF1E3] text-[#2E7A52] text-[11px] font-semibold inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> Tersedia
                    </span>
                  </div>

                  <div className="px-2 pt-4 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-[#111111] leading-tight">{rm.nama_kamar}</h3>
                        <p className="text-xs text-[#6B5E52] mt-0.5">
                          {rm.nama_tipe} · Lantai {rm.lantai}
                        </p>
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111111] text-[#F7FA8C] text-[11px] font-bold">
                        <Users className="w-3.5 h-3.5" /> 1–{rm.kapasitas}
                      </span>
                    </div>
                    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
                      {facilities.map(({ icon: Icon, label }) => (
                        <li key={label} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B5E52]">
                          <Icon className="w-3.5 h-3.5 text-[#8A7D70]" /> {label}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 rounded-2xl bg-[#F6F0E3] group-hover:bg-[#F7FA8C] transition-colors p-3 pl-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[10.5px] font-bold tracking-[0.12em] text-[#8A7D70] group-hover:text-[#4A4238] uppercase">
                        Total {nights} malam{rm.id_tipe === 2 ? (isAc ? " · AC" : " · Non-AC") : ""}
                      </div>
                      <div className="font-display text-3xl font-bold text-[#111111] leading-none mt-1">
                        {formatRupiah(displayPrice)}
                      </div>
                      {altPrice != null && (
                        <div className="text-[11px] text-[#8A7D70] group-hover:text-[#4A4238] mt-1">
                          {isAc ? "Non-AC" : "AC"} {formatRupiah(altPrice)}
                        </div>
                      )}
                    </div>
                    <span className="w-11 h-11 rounded-full bg-[#111111] text-[#F7FA8C] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-45">
                      <ArrowUpRight className="w-5 h-5" />
                      <span className="sr-only">Lihat detail {rm.nama_kamar}</span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Strategic Location Strip */}
        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <h2 className="font-display text-2xl font-bold text-[#111111]">LOKASI STRATEGIS YOGYAKARTA</h2>
            <p className="text-xs sm:text-sm text-[#6B5E52] leading-relaxed">
              Terletak di area tenang pusat kota Yogyakarta, sangat dekat menuju Malioboro dan Stasiun Lempuyangan.
            </p>
            <address className="not-italic flex items-start gap-2 text-xs sm:text-sm text-[#111111] font-medium leading-relaxed">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#B5523B]" />
              <span>{STAYO_ADDRESS}</span>
            </address>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3ECDD] border border-[#E6DEC8] text-xs font-semibold text-[#111111]">
                <MapPin className="w-3.5 h-3.5" /> 5 mnt ke Malioboro
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3ECDD] border border-[#E6DEC8] text-xs font-semibold text-[#111111]">
                <MapPin className="w-3.5 h-3.5 text-[#2E7A52]" /> 7 mnt ke St. Lempuyangan
              </span>
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(STAYO_ADDRESS)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-2 px-4 py-2.5 rounded-full bg-[#111111] text-white text-xs sm:text-sm font-semibold hover:bg-[#23221F] transition-colors"
            >
              <Navigation className="w-4 h-4 text-[#F7FA8C]" />
              Petunjuk arah di Google Maps
            </a>
          </div>

          <div className="lg:col-span-7 h-64 sm:h-72 rounded-2xl border border-[#E6DEC8] overflow-hidden bg-[#F3ECDD]">
            <iframe
              title="Peta lokasi Stayo Yogyakarta"
              src={`https://www.google.com/maps?q=${encodeURIComponent(STAYO_ADDRESS)}&z=16&output=embed`}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </main>
    </div>
  );
}

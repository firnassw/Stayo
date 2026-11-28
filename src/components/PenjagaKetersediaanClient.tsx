"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Calendar, Search, ArrowUpRight } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { RoomStatusPill } from "./StatusPill";
import { PENJAGA_NAV_ITEMS } from "@/lib/penjagaNav";
import { formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

interface DoorAvail {
  no_kamar: string;
  id_tipe: number;
  nama_kamar: string;
  nama_tipe: string;
  kapasitas: number;
  lantai: number;
  status_kamar: string;
  available: boolean;
  unavailableReason: string | null;
  priceNonAc: number;
  priceAc: number | null;
}

export function PenjagaKetersediaanClient({
  user,
  defaultIn,
  defaultOut,
}: {
  user: SessionUser;
  defaultIn: string;
  defaultOut: string;
}) {
  const [checkIn, setCheckIn] = useState(defaultIn);
  const [checkOut, setCheckOut] = useState(defaultOut);
  const [guests, setGuests] = useState(2);
  const [doors, setDoors] = useState<DoorAvail[]>([]);
  const [nights, setNights] = useState(1);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchAvail = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=SEMUA`);
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Tanggal tidak valid.");
        setDoors([]);
      } else {
        setDoors(data.allDoors || []);
        setNights(data.nights || 1);
      }
    } catch {
      setErr("Gagal memuat data ketersediaan.");
    } finally {
      setLoading(false);
    }
  }, [checkIn, checkOut, guests]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=SEMUA`);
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
        if (!cancelled) setErr("Gagal memuat data ketersediaan.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [checkIn, checkOut, guests]);

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PENJAGA" items={PENJAGA_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
            CEK CEPAT UNTUK TAMU WALK-IN / WHATSAPP
          </span>
          <h1 className="font-display text-3xl font-bold text-[#111111]">KETERSEDIAAN &amp; SIMULASI TARIF</h1>
        </div>

        <div className="bg-[#111111] text-white rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[10px] font-bold text-[#9E9689] uppercase mb-1">Check-in</label>
            <div className="flex items-center gap-2 bg-[#1B1A18] border border-[#32302B] rounded-xl px-3 py-2">
              <Calendar className="w-4 h-4 text-[#F7FA8C]" />
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#9E9689] uppercase mb-1">Check-out</label>
            <div className="flex items-center gap-2 bg-[#1B1A18] border border-[#32302B] rounded-xl px-3 py-2">
              <Calendar className="w-4 h-4 text-[#F7FA8C]" />
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[#9E9689] uppercase mb-1">Jumlah Tamu</label>
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full bg-[#1B1A18] border border-[#32302B] rounded-xl px-3 py-2 text-xs font-semibold text-white"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n} className="text-[#111111]">
                  {n} Orang
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={fetchAvail}
            className="py-2.5 px-4 rounded-xl bg-[#F7FA8C] text-[#111111] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" /> Periksa ({nights} Malam)
          </button>
        </div>

        {err ? (
          <div className="p-5 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-semibold text-[#B5523B]">
            {err}
          </div>
        ) : loading ? (
          <div className="p-10 text-center text-sm text-[#6B5E52]">Memuat ketersediaan 7 pintu...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {doors.map((d) => (
              <div
                key={d.no_kamar}
                className={`rounded-3xl p-5 border flex flex-col justify-between gap-4 ${
                  d.available ? "bg-[#FFFDF8] border-[#E6DEC8]" : "bg-[#F3ECDD]/60 border-[#D9CEB8] opacity-85"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-2xl font-bold text-[#111111]">PINTU {d.no_kamar}</span>
                    <RoomStatusPill status={d.status_kamar} />
                  </div>
                  <div className="text-sm font-bold text-[#111111]">{d.nama_kamar}</div>
                  <div className="text-xs text-[#6B5E52]">
                    {d.nama_tipe} · Maks. {d.kapasitas} org · Lantai {d.lantai}
                  </div>
                  {!d.available && d.unavailableReason && (
                    <div className="p-2.5 rounded-xl bg-[#F6E3DC] text-[#B5523B] text-[11px] font-medium">
                      {d.unavailableReason}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E6DEC8] flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <div className="font-bold text-[#111111]">Non-AC: {formatRupiah(d.priceNonAc)}</div>
                    {d.priceAc != null && <div className="text-[#6B5E52]">AC: {formatRupiah(d.priceAc)}</div>}
                  </div>
                  {d.available && (
                    <Link
                      href={`/penjaga/walk-in?door=${d.no_kamar}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                      className="px-3.5 py-2 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold inline-flex items-center gap-1"
                    >
                      Input Walk-in <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AlertTriangle, CheckCircle2, UserPlus } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { SevenDoorsPanel } from "./SevenDoorsPanel";
import { PENJAGA_NAV_ITEMS } from "@/lib/penjagaNav";
import { formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

interface DoorAvail {
  no_kamar: string;
  id_tipe: number;
  nama_kamar: string;
  kapasitas: number;
  status_kamar: string;
  available: boolean;
  priceNonAc: number;
  priceAc: number | null;
}

export function PenjagaWalkInClient({
  user,
  initialDoor,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
}: {
  user: SessionUser;
  initialDoor: string;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
}) {
  const [doors, setDoors] = useState<DoorAvail[]>([]);
  const [selectedDoor, setSelectedDoor] = useState(initialDoor);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(initialGuests);
  const [opsi, setOpsi] = useState<"AC" | "Non-AC">("Non-AC");
  const [namaTamu, setNamaTamu] = useState("");
  const [noHp, setNoHp] = useState("");
  const [metode, setMetode] = useState<"Tunai" | "Transfer">("Tunai");
  const [nights, setNights] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ kode: string; total: number } | null>(null);

  const loadDoors = useCallback(async () => {
    try {
      const res = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=${opsi}`);
      const data = await res.json();
      if (res.ok) {
        setDoors(data.allDoors || []);
        setNights(data.nights || 1);
      }
    } catch {
      // ignore transient
    }
  }, [checkIn, checkOut, guests, opsi]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=${opsi}`);
        const data = await res.json();
        if (!cancelled && res.ok) {
          setDoors(data.allDoors || []);
          setNights(data.nights || 1);
        }
      } catch {
        // ignore transient
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [checkIn, checkOut, guests, opsi]);

  const activeDoor = doors.find((d) => d.no_kamar === selectedDoor);
  const estimatedTotal =
    activeDoor && opsi === "AC" && activeDoor.priceAc != null
      ? activeDoor.priceAc
      : activeDoor?.priceNonAc ?? 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess(null);
    try {
      const res = await fetch("/api/penjaga/walk-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          no_kamar: selectedDoor,
          nama_tamu: namaTamu,
          no_hp: noHp,
          opsi: activeDoor?.id_tipe === 1 ? "Non-AC" : opsi,
          jumlah_tamu: guests,
          tgl_checkin: checkIn,
          tgl_checkout: checkOut,
          metode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat pemesanan walk-in.");
      } else {
        setSuccess({ kode: data.kode_pemesanan, total: data.total_biaya });
        setNamaTamu("");
        setNoHp("");
        loadDoors();
      }
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PENJAGA" items={PENJAGA_NAV_ITEMS} />

      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
            TAMU DATANG LANGSUNG · LUNAS &amp; CHECK-IN SEKETIKA
          </span>
          <h1 className="font-display text-3xl font-bold text-[#111111]">INPUT PEMESANAN WALK-IN</h1>
        </div>

        <SevenDoorsPanel doors={doors} selectedDoor={selectedDoor} onSelectDoor={setSelectedDoor} dark={false} />

        {success && (
          <div className="p-5 rounded-3xl bg-[#DDF1E3] border border-[#7BC8A0] text-[#2E7A52] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <div>
                <div className="font-bold text-sm">
                  Walk-in Berhasil · Kode {success.kode} ({formatRupiah(success.total)})
                </div>
                <div className="text-xs">Status pemesanan Lunas &amp; kamar langsung berstatus Ditempati.</div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-semibold text-[#B5523B] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Nama Tamu Utama (sesuai KTP)</label>
                <input
                  type="text"
                  required
                  value={namaTamu}
                  onChange={(e) => setNamaTamu(e.target.value)}
                  placeholder="Nama lengkap tamu"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Nomor HP / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Check-in</label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Check-out</label>
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Jumlah Tamu</label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} Orang
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Opsi Pendingin</label>
                <select
                  value={activeDoor?.id_tipe === 1 ? "Non-AC" : opsi}
                  disabled={activeDoor?.id_tipe === 1}
                  onChange={(e) => setOpsi(e.target.value === "AC" ? "AC" : "Non-AC")}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm disabled:opacity-60"
                >
                  <option value="Non-AC">Non-AC (Kipas)</option>
                  <option value="AC">AC (Khusus Keluarga)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Metode Pelunasan Langsung</label>
                <select
                  value={metode}
                  onChange={(e) => setMetode(e.target.value === "Transfer" ? "Transfer" : "Tunai")}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                >
                  <option value="Tunai">Tunai di Meja Penjaga</option>
                  <option value="Transfer">Transfer Bank Langsung</option>
                </select>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#111111] text-white rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider uppercase text-[#F7FA8C]">PINTU TERPILIH</span>
              <span className="px-3 py-1 rounded-full bg-[#1F1F1C] border border-[#F7FA8C]/40 text-xs font-bold text-[#F7FA8C]">
                Pintu {selectedDoor}
              </span>
            </div>
            <div className="text-sm font-semibold">{activeDoor?.nama_kamar || `Kamar ${selectedDoor}`}</div>
            <div className="pt-3 border-t border-[#2B2A26] flex items-end justify-between">
              <span className="text-xs text-[#B8B0A4]">Total ({nights} malam)</span>
              <span className="font-display text-3xl font-bold text-[#F7FA8C]">{formatRupiah(estimatedTotal)}</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#F7FA8C] text-[#111111] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? "Menyimpan..." : "Simpan & Tandai Ditempati"}</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

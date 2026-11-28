"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Sparkles, AlertTriangle } from "lucide-react";
import { PetugasShell } from "./PetugasShell";
import { RoomStatusPill } from "./StatusPill";
import type { SessionUser } from "@/lib/auth";

export interface PetugasRoomRow {
  no_kamar: string;
  nama_kamar: string;
  nama_tipe: string;
  lantai: number;
  status_kamar: string;
}

export function PetugasRoomsClient({
  user,
  rooms,
}: {
  user: SessionUser;
  rooms: PetugasRoomRow[];
}) {
  const router = useRouter();
  const [confirmDoor, setConfirmDoor] = useState<PetugasRoomRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const dirtyRooms = rooms.filter((r) => r.status_kamar === "Dibersihkan");
  const readyCount = rooms.filter((r) => r.status_kamar === "Tersedia").length;

  async function markReady(noKamar: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/petugas/rooms/${noKamar}/ready`, { method: "POST" });
      if (res.ok) {
        setToast(`Pintu ${noKamar} ditandai Siap / Tersedia untuk tamu berikutnya.`);
        setConfirmDoor(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <PetugasShell user={user}>
      {/* Dark Summary Header */}
      <div className="bg-[#111111] text-white rounded-3xl p-6 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] font-bold tracking-[0.14em] text-[#F7FA8C] uppercase">
            TUGAS KEBERSIHAN HARI INI
          </span>
          <h1 className="font-display text-3xl font-bold">
            {dirtyRooms.length} PINTU PERLU DIBERSIHKAN
          </h1>
          <p className="text-xs text-[#C8C1B5]">
            Target kamar siap sebelum check-in pukul <strong>13.00 WIB</strong> · {readyCount} pintu berstatus Tersedia.
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-2xl bg-[#1F1F1C] border border-[#F7FA8C]/40 text-center">
          <div className="font-display text-2xl font-bold text-[#F7FA8C]">{dirtyRooms.length}</div>
          <div className="text-[10px] text-[#C8C1B5] uppercase">Antrean</div>
        </div>
      </div>

      {toast && (
        <div className="p-4 rounded-2xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs font-semibold text-[#2E7A52] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* K1 / K1b Dirty Room Cards or All-Clean State */}
      {dirtyRooms.length === 0 ? (
        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-8 text-center space-y-3 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#DDF1E3] text-[#2E7A52] flex items-center justify-center">
            <Sparkles className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#111111]">SEMUA KAMAR SUDAH BERSIH</h2>
          <p className="text-xs sm:text-sm text-[#6B5E52] max-w-md mx-auto">
            Saat ini tidak ada kamar berstatus Dibersihkan. Jika menemukan kerusakan fasilitas saat inspeksi, gunakan
            menu Lapor Kerusakan.
          </p>
          <Link
            href="/petugas/kerusakan"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#111111] text-[#F7FA8C] text-xs font-bold"
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Lapor Kerusakan Kamar
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {dirtyRooms.map((rm) => (
            <div
              key={rm.no_kamar}
              className="bg-[#FFFDF8] border-2 border-[#E9C437] rounded-3xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-2xl font-bold text-[#111111]">PINTU {rm.no_kamar}</span>
                  <RoomStatusPill status={rm.status_kamar} />
                </div>
                <div className="text-sm font-bold text-[#111111]">{rm.nama_kamar}</div>
                <div className="text-xs text-[#6B5E52] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#86680A]" />
                  <span>
                    {rm.nama_tipe} · Lt. {rm.lantai} · Target siap ≤ 13.00 WIB
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setConfirmDoor(rm)}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#111111] text-[#F7FA8C] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Tandai Bersih &amp; Siap
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Compact Overview of All 7 Doors */}
      <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5 space-y-3">
        <h2 className="font-display text-lg font-bold text-[#111111]">STATUS 7 PINTU STAYO</h2>
        <div className="divide-y divide-[#E6DEC8]">
          {rooms.map((rm) => (
            <div key={rm.no_kamar} className="py-2.5 flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-[#111111]">Pintu {rm.no_kamar}</span>{" "}
                <span className="text-[#6B5E52]">· {rm.nama_kamar}</span>
              </div>
              <RoomStatusPill status={rm.status_kamar} />
            </div>
          ))}
        </div>
      </div>

      {/* K2 Confirmation Modal */}
      {confirmDoor && (
        <div className="fixed inset-0 z-50 bg-[#111111]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 shadow-2xl space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#111111]">
              KONFIRMASI PINTU {confirmDoor.no_kamar} SIAP?
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5E52]">
              Pastikan tempat tidur, kamar mandi, dan kelengkapan {confirmDoor.nama_kamar} telah bersih. Status akan
              berubah menjadi <strong>Tersedia</strong>.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDoor(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#D9CEB8] text-xs font-bold text-[#111111] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => markReady(confirmDoor.no_kamar)}
                className="flex-1 py-2.5 rounded-xl bg-[#2E7A52] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {busy ? "Menyimpan..." : "Ya, Sudah Bersih"}
              </button>
            </div>
          </div>
        </div>
      )}
    </PetugasShell>
  );
}

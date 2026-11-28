"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Wrench } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { RoomStatusPill } from "./StatusPill";
import { PEMILIK_NAV_ITEMS } from "@/lib/pemilikNav";
import { formatDateId } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface PemilikDamageRow {
  id_kerusakan: number;
  no_kamar: string;
  nama_kamar: string;
  status_kamar: string;
  pelapor: string;
  deskripsi: string;
  foto_url?: string | null;
  tgl_lapor: string;
  status_perbaikan: string;
  tgl_selesai: string | null;
}

export function PemilikPerbaikanClient({
  user,
  damages,
}: {
  user: SessionUser;
  damages: PemilikDamageRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState("");

  const openList = damages.filter((d) => d.status_perbaikan === "Dilaporkan");
  const resolvedList = damages.filter((d) => d.status_perbaikan === "Selesai");

  async function resolveDamage(id: number, noKamar: string) {
    setBusyId(id);
    setToast("");
    try {
      const res = await fetch(`/api/pemilik/damages/${id}/resolve`, { method: "POST" });
      if (res.ok) {
        setToast(`Perbaikan Pintu ${noKamar} ditandai Selesai. Status kamar kembali Tersedia.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PEMILIK" items={PEMILIK_NAV_ITEMS} />

      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
            TINDAK LANJUT LAPORAN PETUGAS KEBERSIHAN
          </span>
          <h1 className="font-display text-3xl font-bold text-[#111111]">PERBAIKAN &amp; PEMELIHARAAN KAMAR</h1>
        </div>

        {toast && (
          <div className="p-4 rounded-2xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs font-semibold text-[#2E7A52] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#111111] flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#B5523B]" /> LAPORAN TERBUKA ({openList.length})
          </h2>

          {openList.length === 0 ? (
            <p className="text-xs text-[#6B5E52] py-4">Tidak ada kerusakan terbuka saat ini. Semua kamar prima.</p>
          ) : (
            <div className="space-y-3">
              {openList.map((d) => (
                <div
                  key={d.id_kerusakan}
                  className="p-5 rounded-2xl bg-[#FBF7EF] border border-[#E2B5A7] flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xl font-bold text-[#111111]">
                        PINTU {d.no_kamar} · {d.nama_kamar}
                      </span>
                      <RoomStatusPill status={d.status_kamar} />
                    </div>
                    <p className="text-sm text-[#111111] font-medium">{d.deskripsi}</p>
                    <p className="text-xs text-[#6B5E52]">
                      Dilaporkan oleh <strong>{d.pelapor}</strong> pada {formatDateId(d.tgl_lapor)}
                    </p>
                    {d.foto_url && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={d.foto_url} alt={`Kerusakan Pintu ${d.no_kamar}`} className="w-32 h-20 rounded-xl object-cover border border-[#E6DEC8] mt-1.5" />
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busyId === d.id_kerusakan}
                    onClick={() => resolveDamage(d.id_kerusakan, d.no_kamar)}
                    className="px-4 py-2.5 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {busyId === d.id_kerusakan ? "Menyimpan..." : "Tandai Perbaikan Selesai"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-3 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#111111]">RIWAYAT SELESAI ({resolvedList.length})</h2>
          {resolvedList.length === 0 ? (
            <p className="text-xs text-[#6B5E52]">Belum ada riwayat perbaikan selesai.</p>
          ) : (
            <div className="divide-y divide-[#E6DEC8]">
              {resolvedList.map((d) => (
                <div key={d.id_kerusakan} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-[#111111]">Pintu {d.no_kamar}</span> — {d.deskripsi}
                    <div className="text-[#6B5E52]">
                      Dilaporkan {formatDateId(d.tgl_lapor)} · Selesai {formatDateId(d.tgl_selesai || "")}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#DDF1E3] text-[#2E7A52] font-semibold">Selesai</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

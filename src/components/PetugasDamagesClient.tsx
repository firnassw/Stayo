"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Camera, CheckCircle2, Wrench } from "lucide-react";
import { PetugasShell } from "./PetugasShell";
import { formatDateId } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";
import type { PetugasRoomRow } from "./PetugasRoomsClient";

export interface DamageReportRow {
  id_kerusakan: number;
  no_kamar: string;
  deskripsi: string;
  foto_url?: string | null;
  tgl_lapor: string;
  status_perbaikan: string;
  tgl_selesai: string | null;
  pelapor: string;
}

export function PetugasDamagesClient({
  user,
  rooms,
  damages,
}: {
  user: SessionUser;
  rooms: PetugasRoomRow[];
  damages: DamageReportRow[];
}) {
  const router = useRouter();
  const [selectedDoor, setSelectedDoor] = useState(rooms[0]?.no_kamar || "01");
  const [deskripsi, setDeskripsi] = useState("");
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [inlineErr, setInlineErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setInlineErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setInlineErr(data.error || "Gagal mengunggah foto.");
      } else {
        setFotoUrl(data.url);
      }
    } catch {
      setInlineErr("Gagal mengunggah foto kerusakan.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInlineErr("");
    setSuccessMsg("");

    if (!deskripsi.trim()) {
      setInlineErr("Deskripsi kerusakan wajib diisi agar pemilik dapat segera menindaklanjuti.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/petugas/damages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no_kamar: selectedDoor, deskripsi: deskripsi.trim(), foto_url: fotoUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInlineErr(data.error || "Gagal mengirim laporan kerusakan.");
      } else {
        setSuccessMsg(`Laporan kerusakan Pintu ${selectedDoor} terkirim. Status kamar kini otomatis Diperbaiki.`);
        setDeskripsi("");
        setFotoUrl(null);
        router.refresh();
      }
    } catch {
      setInlineErr("Koneksi gagal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PetugasShell user={user}>
      <div className="bg-[#111111] text-white rounded-3xl p-6 shadow-xl">
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#F7FA8C] uppercase">
          ESKALASI PERBAIKAN KE PEMILIK
        </span>
        <h1 className="font-display text-3xl font-bold mt-1">LAPOR KERUSAKAN KAMAR</h1>
        <p className="text-xs text-[#C8C1B5] mt-1">
          Melaporkan kerusakan otomatis mengubah status kamar menjadi <strong>Diperbaiki</strong> agar tidak dipesan tamu.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs font-semibold text-[#2E7A52] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-5 shadow-sm">
        <div>
          <label className="block text-xs font-bold text-[#111111] mb-2">Pilih Nomor Pintu / Kamar</label>
          <div className="grid grid-cols-7 gap-2">
            {rooms.map((rm) => {
              const active = selectedDoor === rm.no_kamar;
              return (
                <button
                  key={rm.no_kamar}
                  type="button"
                  onClick={() => setSelectedDoor(rm.no_kamar)}
                  className={`py-3 rounded-2xl border font-display text-lg font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#111111] text-[#F7FA8C] border-[#111111]"
                      : "bg-[#FBF7EF] text-[#111111] border-[#D9CEB8] hover:border-[#111111]"
                  }`}
                >
                  {rm.no_kamar}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#6B5E52] mt-2">
            Dipilih: <strong>Pintu {selectedDoor}</strong> (
            {rooms.find((r) => r.no_kamar === selectedDoor)?.nama_kamar || "-"})
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#111111] mb-1.5">
            Deskripsi Kerusakan <span className="text-[#B5523B]">*</span>
          </label>
          <textarea
            rows={3}
            value={deskripsi}
            onChange={(e) => {
              setDeskripsi(e.target.value);
              if (inlineErr) setInlineErr("");
            }}
            placeholder="Contoh: Keran wastafel kamar mandi bocor / AC tidak dingin / lampu utama padam..."
            className={`w-full px-4 py-3 rounded-2xl bg-[#FBF7EF] border text-sm text-[#111111] focus:outline-none ${
              inlineErr ? "border-[#B5523B]" : "border-[#D9CEB8] focus:border-[#111111]"
            }`}
          />
          {inlineErr && (
            <p className="mt-1.5 text-xs font-semibold text-[#B5523B] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {inlineErr}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-[#111111] mb-1.5">
            Foto Bukti Kerusakan (Opsional · Maks. 3 MB)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3ECDD] border border-[#D9CEB8] text-xs font-bold text-[#111111] cursor-pointer hover:bg-[#EAE5DC]">
              <Camera className="w-4 h-4" />
              <span>{uploading ? "Mengunggah..." : fotoUrl ? "Ganti Foto" : "Pilih Foto Kerusakan"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleUpload(e.target.files?.[0])}
              />
            </label>
            {fotoUrl && (
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fotoUrl} alt="Bukti kerusakan" className="w-14 h-14 rounded-xl object-cover border border-[#E6DEC8]" />
                <button
                  type="button"
                  onClick={() => setFotoUrl(null)}
                  className="text-xs font-semibold text-[#B5523B] cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-[#111111] text-[#F7FA8C] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Wrench className="w-4 h-4" />
          <span>{submitting ? "Mengirim Laporan..." : "Kirim Laporan & Kunci Kamar"}</span>
        </button>
      </form>

      {/* Recent Damage Reports */}
      <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5 space-y-3">
        <h2 className="font-display text-lg font-bold text-[#111111]">RIWAYAT LAPORAN KERUSAKAN</h2>
        {damages.length === 0 ? (
          <p className="text-xs text-[#6B5E52]">Belum ada laporan kerusakan.</p>
        ) : (
          <div className="space-y-2.5">
            {damages.map((d) => (
              <div
                key={d.id_kerusakan}
                className="p-3.5 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] flex flex-wrap items-start justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-bold text-[#111111]">
                    Pintu {d.no_kamar} · {formatDateId(d.tgl_lapor)}
                  </div>
                  <p className="text-[#6B5E52]">{d.deskripsi}</p>
                  {d.foto_url && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={d.foto_url} alt={`Kerusakan ${d.no_kamar}`} className="w-24 h-16 rounded-xl object-cover border border-[#E6DEC8] mt-1" />
                  )}
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    d.status_perbaikan === "Selesai"
                      ? "bg-[#DDF1E3] text-[#2E7A52] border-[#7BC8A0]"
                      : "bg-[#F6E3DC] text-[#B5523B] border-[#E2B5A7]"
                  }`}
                >
                  {d.status_perbaikan}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </PetugasShell>
  );
}

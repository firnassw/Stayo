"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { PENJAGA_NAV_ITEMS } from "@/lib/penjagaNav";
import { formatDateId, formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface RefundRow {
  id_pembayaran: number;
  kode_pemesanan: string;
  metode: string;
  jumlah: number;
  status_transaksi: string;
  rekening_tujuan: string | null;
  waktu_bayar: string;
  nama_tamu: string;
  no_hp: string;
  no_kamar: string;
  tgl_checkin: string;
  tgl_checkout: string;
}

export function PenjagaRefundClient({ user, refunds }: { user: SessionUser; refunds: RefundRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [okMsg, setOkMsg] = useState("");

  const pending = refunds.filter((r) => r.status_transaksi === "Menunggu Refund Manual");
  const done = refunds.filter((r) => r.status_transaksi !== "Menunggu Refund Manual");

  async function confirmTransfer(id: number, kode: string) {
    setBusyId(id);
    setOkMsg("");
    try {
      const res = await fetch(`/api/penjaga/refunds/${id}/confirm`, { method: "POST" });
      if (res.ok) {
        setOkMsg(`Transfer refund manual untuk ${kode} telah dikonfirmasi Berhasil.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PENJAGA" items={PENJAGA_NAV_ITEMS} />

      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
            PENGEMBALIAN DANA MANUAL TRANSFER REKENING
          </span>
          <h1 className="font-display text-3xl font-bold text-[#111111]">ANTREAN REFUND TAMU</h1>
        </div>

        {okMsg && (
          <div className="p-4 rounded-2xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs font-semibold text-[#2E7A52] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{okMsg}</span>
          </div>
        )}

        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#111111] flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-[#B5523B]" /> MENUNGGU TRANSFER MANUAL ({pending.length})
          </h2>

          {pending.length === 0 ? (
            <p className="text-xs text-[#6B5E52] py-4">Tidak ada antrean refund manual yang tertunda.</p>
          ) : (
            <div className="space-y-3">
              {pending.map((r) => (
                <div
                  key={r.id_pembayaran}
                  className="p-5 rounded-2xl bg-[#FBF7EF] border border-[#E2B5A7] flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#B5523B]">
                      {r.kode_pemesanan} · Pintu {r.no_kamar}
                    </div>
                    <div className="font-bold text-base text-[#111111]">
                      {r.nama_tamu} ({r.no_hp})
                    </div>
                    <div className="text-xs text-[#6B5E52]">
                      Jadwal awal: {formatDateId(r.tgl_checkin)} – {formatDateId(r.tgl_checkout)}
                    </div>
                    <div className="inline-block mt-1 px-3 py-1 rounded-xl bg-[#FFFDF8] border border-[#D9CEB8] text-xs font-bold text-[#111111]">
                      Rekening Tujuan: {r.rekening_tujuan || "-"}
                    </div>
                  </div>
                  <div className="text-right space-y-2">
                    <div className="font-display text-2xl font-bold text-[#B5523B]">
                      {formatRupiah(Math.abs(r.jumlah))}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === r.id_pembayaran}
                      onClick={() => confirmTransfer(r.id_pembayaran, r.kode_pemesanan)}
                      className="px-4 py-2.5 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {busyId === r.id_pembayaran ? "Menyimpan..." : "Konfirmasi Sudah Ditransfer"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Refund History */}
        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-[#E6DEC8]">
            <h2 className="font-display text-xl font-bold text-[#111111]">RIWAYAT REFUND SELESAI ({done.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F3ECDD]/70 text-[#6B5E52] text-[11px] uppercase">
                <tr>
                  <th className="px-5 py-3">Kode</th>
                  <th className="px-5 py-3">Tamu</th>
                  <th className="px-5 py-3">Metode</th>
                  <th className="px-5 py-3">Nominal</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC8]">
                {done.map((r) => (
                  <tr key={r.id_pembayaran}>
                    <td className="px-5 py-3.5 font-bold">{r.kode_pemesanan}</td>
                    <td className="px-5 py-3.5">{r.nama_tamu}</td>
                    <td className="px-5 py-3.5 text-xs text-[#6B5E52]">{r.metode}</td>
                    <td className="px-5 py-3.5 font-bold text-[#B5523B]">{formatRupiah(Math.abs(r.jumlah))}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-[#DDF1E3] text-[#2E7A52] text-xs font-semibold">
                        {r.status_transaksi}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

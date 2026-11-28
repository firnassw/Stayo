"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarPlus, CheckCircle2 } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { PENJAGA_NAV_ITEMS } from "@/lib/penjagaNav";
import { formatDateId, formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";
import type { CheckinQueueItem } from "./PenjagaCheckinClient";

interface PreviewResult {
  kode: string;
  ok: boolean;
  conflict: boolean;
  reason?: string;
  oldCheckout: string;
  newCheckout: string;
  extraCost?: number;
}

export function PenjagaExtendClient({
  user,
  occupiedList,
}: {
  user: SessionUser;
  occupiedList: CheckinQueueItem[];
}) {
  const router = useRouter();
  const [nightsMap, setNightsMap] = useState<Record<string, number>>({});
  const [metodeMap, setMetodeMap] = useState<Record<string, "Tunai" | "Transfer">>({});
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [busyKode, setBusyKode] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function checkAvailability(kode: string) {
    setBusyKode(kode);
    setMsg(null);
    const tambahMalam = nightsMap[kode] || 1;
    try {
      const res = await fetch("/api/penjaga/extend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode_pemesanan: kode, tambah_malam: tambahMalam, dry_run: true }),
      });
      const data = await res.json();
      setPreview({
        kode,
        ok: Boolean(data.ok),
        conflict: Boolean(data.conflict),
        reason: data.reason,
        oldCheckout: data.oldCheckout,
        newCheckout: data.newCheckout,
        extraCost: data.extraCost,
      });
    } catch {
      setMsg({ ok: false, text: "Gagal memeriksa ketersediaan perpanjangan." });
    } finally {
      setBusyKode(null);
    }
  }

  async function confirmExtend(kode: string) {
    setBusyKode(kode);
    setMsg(null);
    const tambahMalam = nightsMap[kode] || 1;
    const metode = metodeMap[kode] || "Tunai";
    try {
      const res = await fetch("/api/penjaga/extend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode_pemesanan: kode, tambah_malam: tambahMalam, metode, dry_run: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ ok: false, text: data.reason || data.error || "Perpanjangan ditolak." });
      } else {
        setMsg({
          ok: true,
          text: `Perpanjangan ${kode} berhasil hingga ${formatDateId(data.newCheckout)} (+${formatRupiah(data.extraCost)}).`,
        });
        setPreview(null);
        router.refresh();
      }
    } catch {
      setMsg({ ok: false, text: "Koneksi gagal." });
    } finally {
      setBusyKode(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PENJAGA" items={PENJAGA_NAV_ITEMS} />

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
            PERPANJANG MASA MENGINAP DENGAN CEK BENTROK OTOMATIS
          </span>
          <h1 className="font-display text-3xl font-bold text-[#111111]">PERPANJANGAN MENGINAP</h1>
        </div>

        {msg && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center gap-2 ${
              msg.ok
                ? "bg-[#DDF1E3] border-[#7BC8A0] text-[#2E7A52]"
                : "bg-[#F6E3DC] border-[#E2B5A7] text-[#B5523B]"
            }`}
          >
            {msg.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{msg.text}</span>
          </div>
        )}

        {occupiedList.length === 0 ? (
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-8 text-center text-sm text-[#6B5E52]">
            Tidak ada kamar yang sedang ditempati saat ini.
          </div>
        ) : (
          <div className="space-y-4">
            {occupiedList.map((item) => {
              const p = preview?.kode === item.kode_pemesanan ? preview : null;
              return (
                <div
                  key={item.kode_pemesanan}
                  className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold text-[#8A7D70]">
                        Pintu {item.no_kamar} · {item.kode_pemesanan} ({item.opsi_tarif})
                      </span>
                      <h2 className="font-bold text-lg text-[#111111]">{item.nama_tamu}</h2>
                      <p className="text-xs text-[#6B5E52]">
                        Check-out saat ini: <strong>{formatDateId(item.tgl_checkout)}</strong> · Total sebelumnya{" "}
                        {formatRupiah(item.total_biaya)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={nightsMap[item.kode_pemesanan] || 1}
                        onChange={(e) => {
                          setNightsMap((m) => ({ ...m, [item.kode_pemesanan]: Number(e.target.value) }));
                          setPreview(null);
                        }}
                        className="px-3 py-2 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-xs font-semibold"
                      >
                        {[1, 2, 3, 4, 5, 7].map((n) => (
                          <option key={n} value={n}>
                            + {n} Malam
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busyKode === item.kode_pemesanan}
                        onClick={() => checkAvailability(item.kode_pemesanan)}
                        className="px-4 py-2 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" /> Cek Ketersediaan
                      </button>
                    </div>
                  </div>

                  {p && (
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        p.conflict
                          ? "bg-[#F6E3DC] border-[#E2B5A7] text-[#B5523B]"
                          : "bg-[#DDF1E3] border-[#7BC8A0] text-[#2E7A52]"
                      }`}
                    >
                      {p.conflict ? (
                        <div className="text-xs font-semibold flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{p.reason}</span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs">
                            <div className="font-bold">
                              Tersedia hingga {formatDateId(p.newCheckout)}! Tambahan biaya:{" "}
                              {formatRupiah(p.extraCost || 0)}
                            </div>
                            <div>Pilih metode pelunasan langsung lalu konfirmasi perpanjangan.</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={metodeMap[item.kode_pemesanan] || "Tunai"}
                              onChange={(e) =>
                                setMetodeMap((m) => ({
                                  ...m,
                                  [item.kode_pemesanan]: e.target.value === "Transfer" ? "Transfer" : "Tunai",
                                }))
                              }
                              className="px-3 py-2 rounded-xl bg-white border border-[#7BC8A0] text-xs font-semibold text-[#111111]"
                            >
                              <option value="Tunai">Tunai</option>
                              <option value="Transfer">Transfer</option>
                            </select>
                            <button
                              type="button"
                              disabled={busyKode === item.kode_pemesanan}
                              onClick={() => confirmExtend(item.kode_pemesanan)}
                              className="px-4 py-2 rounded-xl bg-[#111111] text-white text-xs font-bold cursor-pointer"
                            >
                              Simpan Perpanjangan
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

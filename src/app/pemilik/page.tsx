import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowUpRight, BarChart3, BedDouble, Settings2, Wrench } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings, todayWib } from "@/lib/db";
import { RoleNavbar } from "@/components/RoleNavbar";
import { SevenDoorsPanel } from "@/components/SevenDoorsPanel";
import { PEMILIK_NAV_ITEMS } from "@/lib/pemilikNav";
import { formatDateId, formatRupiah } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function PemilikDashboardPage() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    redirect("/login?redirect=/pemilik");
  }

  const db = await getDb();
  await expirePendingBookings(db);
  const t0 = todayWib();
  const monthPrefix = t0.slice(0, 7);

  const rooms = await db.queryAll<{
    no_kamar: string;
    id_tipe: number;
    nama_kamar: string;
    lantai: number;
    status_kamar: string;
    nama_tipe: string;
  }>(
    `SELECT k.no_kamar, k.id_tipe, k.nama_kamar, k.lantai, k.status_kamar, tk.nama_tipe
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const openDamages = await db.queryAll<{
    id_kerusakan: number;
    no_kamar: string;
    deskripsi: string;
    tgl_lapor: string;
  }>(
    `SELECT kr.id_kerusakan, kr.no_kamar, kr.deskripsi, kr.tgl_lapor
     FROM kerusakan kr
     WHERE kr.status_perbaikan = 'Dilaporkan'
     ORDER BY kr.id_kerusakan DESC`
  );

  const monthPayments = await db.queryAll<{ jenis_pembayaran: string; jumlah: number; status_transaksi: string }>(
    `SELECT jenis_pembayaran, jumlah, status_transaksi
     FROM pembayaran WHERE substr(waktu_bayar, 1, 7) = ?`,
    [monthPrefix]
  );

  let gross = 0;
  let refunds = 0;
  for (const p of monthPayments) {
    if ((p.jenis_pembayaran === "Pelunasan" || p.jenis_pembayaran === "Perpanjangan") && p.status_transaksi === "Berhasil") {
      gross += p.jumlah;
    } else if (p.jenis_pembayaran === "Refund" && p.status_transaksi !== "Gagal") {
      refunds += Math.abs(p.jumlah);
    }
  }
  const net = gross - refunds;

  const activeBookings =
    (
      await db.queryOne<{ c: number }>(
        "SELECT COUNT(*) as c FROM pemesanan WHERE status_pemesanan IN ('Lunas', 'Menunggu Pembayaran')"
      )
    )?.c ?? 0;

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PEMILIK" items={PEMILIK_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
              RINGKASAN EKSEKUTIF PEMILIK · {formatDateId(t0)}
            </span>
            <h1 className="font-display text-3xl font-bold text-[#111111]">KONTROL PROPERTI STAYO</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/pemilik/kamar"
              className="px-4 py-2.5 rounded-full bg-[#111111] text-[#F7FA8C] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Settings2 className="w-3.5 h-3.5" /> Kelola Kamar &amp; Tarif
            </Link>
            <Link
              href="/pemilik/laporan"
              className="px-4 py-2.5 rounded-full bg-[#FFFDF8] border border-[#D9CEB8] text-[#111111] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5" /> Buka Laporan Bulanan
            </Link>
          </div>
        </div>

        {openDamages.length > 0 && (
          <div className="p-5 rounded-3xl bg-[#F6E3DC] border border-[#E2B5A7] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B5523B] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm text-[#B5523B]">
                  {openDamages.length} Laporan Kerusakan Membutuhkan Tindak Lanjut
                </div>
                <div className="text-xs text-[#6B5E52] mt-0.5">
                  Terbaru: Pintu {openDamages[0].no_kamar} — {openDamages[0].deskripsi}
                </div>
              </div>
            </div>
            <Link
              href="/pemilik/perbaikan"
              className="px-4 py-2 rounded-full bg-[#B5523B] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              Lihat Daftar Perbaikan <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-1">
            <div className="text-[11px] font-bold text-[#F7FA8C] uppercase">Pendapatan Bersih Bulan Ini</div>
            <div className="font-display text-3xl font-bold">{formatRupiah(net)}</div>
            <div className="text-xs text-[#B8B0A4]">
              Kotor {formatRupiah(gross)} · Refund {formatRupiah(refunds)}
            </div>
          </div>

          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5 space-y-1">
            <div className="text-[11px] font-bold text-[#8A7D70] uppercase flex items-center gap-1.5">
              <BedDouble className="w-3.5 h-3.5" /> Total Kamar Terdaftar
            </div>
            <div className="font-display text-4xl font-bold text-[#111111]">{rooms.length} Pintu</div>
            <div className="text-xs text-[#6B5E52]">
              {rooms.filter((r) => r.status_kamar === "Tersedia").length} Tersedia ·{" "}
              {rooms.filter((r) => r.status_kamar === "Ditempati").length} Ditempati
            </div>
          </div>

          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5 space-y-1">
            <div className="text-[11px] font-bold text-[#8A7D70] uppercase">Pemesanan Aktif</div>
            <div className="font-display text-4xl font-bold text-[#111111]">{activeBookings}</div>
            <div className="text-xs text-[#6B5E52]">Lunas &amp; Menunggu Pembayaran</div>
          </div>

          <Link
            href="/pemilik/perbaikan"
            className="bg-[#FFFDF8] border border-[#E6DEC8] hover:border-[#111111] rounded-3xl p-5 space-y-1 block transition-colors"
          >
            <div className="text-[11px] font-bold text-[#8A7D70] uppercase flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" /> Kamar Diperbaiki
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <div className="font-display text-4xl font-bold text-[#B5523B]">{openDamages.length}</div>
            <div className="text-xs text-[#6B5E52]">Laporan berstatus Dilaporkan</div>
          </Link>
        </div>

        <SevenDoorsPanel doors={rooms} dark={false} />
      </main>
    </div>
  );
}

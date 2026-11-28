import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CalendarCheck2, DoorOpen, RefreshCw, UserPlus } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings, todayWib } from "@/lib/db";
import { RoleNavbar } from "@/components/RoleNavbar";
import { SevenDoorsPanel } from "@/components/SevenDoorsPanel";
import { BookingStatusPill, RoomStatusPill } from "@/components/StatusPill";
import { PENJAGA_NAV_ITEMS } from "@/lib/penjagaNav";
import { formatDateId, formatRupiah } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function PenjagaDashboardPage() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/penjaga");
  }

  const db = await getDb();
  await expirePendingBookings(db);
  const t0 = todayWib();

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

  const checkinToday =
    (
      await db.queryOne<{ c: number }>(
        "SELECT COUNT(*) as c FROM pemesanan WHERE tgl_checkin = ? AND status_pemesanan IN ('Lunas', 'Menunggu Pembayaran')",
        [t0]
      )
    )?.c ?? 0;

  const checkoutToday =
    (
      await db.queryOne<{ c: number }>(
        "SELECT COUNT(*) as c FROM pemesanan WHERE tgl_checkout = ? AND status_pemesanan = 'Lunas'",
        [t0]
      )
    )?.c ?? 0;

  const pendingRefunds =
    (
      await db.queryOne<{ c: number }>(
        "SELECT COUNT(*) as c FROM pembayaran WHERE status_transaksi = 'Menunggu Refund Manual'"
      )
    )?.c ?? 0;

  const recentBookings = await db.queryAll<{
    kode_pemesanan: string;
    no_kamar: string;
    nama_tamu: string;
    tgl_checkin: string;
    tgl_checkout: string;
    jenis_pemesanan: string;
    total_biaya: number;
    status_pemesanan: string;
    opsi_tarif: string;
  }>(
    `SELECT p.kode_pemesanan, p.no_kamar, p.nama_tamu, p.tgl_checkin, p.tgl_checkout,
            p.jenis_pemesanan, p.total_biaya, p.status_pemesanan, t.opsi_tarif
     FROM pemesanan p
     JOIN tarif t ON t.id_tarif = p.id_tarif
     ORDER BY p.waktu_pesan DESC LIMIT 10`
  );

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PENJAGA" items={PENJAGA_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
              MEJA DEPAN STAYO · {formatDateId(t0)}
            </span>
            <h1 className="font-display text-3xl font-bold text-[#111111]">PAPAN OPERASIONAL HARIAN</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/penjaga/walk-in"
              className="px-4 py-2.5 rounded-full bg-[#111111] text-[#F7FA8C] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" /> Tambah Walk-in
            </Link>
            <Link
              href="/penjaga/checkin"
              className="px-4 py-2.5 rounded-full bg-[#FFFDF8] border border-[#D9CEB8] text-[#111111] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <DoorOpen className="w-3.5 h-3.5" /> Proses Check-in/out
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111111] text-white rounded-3xl p-5">
            <div className="text-[11px] font-bold text-[#F7FA8C] uppercase">Kamar Tersedia</div>
            <div className="font-display text-4xl font-bold mt-1">
              {rooms.filter((r) => r.status_kamar === "Tersedia").length} / {rooms.length}
            </div>
            <div className="text-xs text-[#B8B0A4] mt-1">Siap huni langsung</div>
          </div>
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5">
            <div className="text-[11px] font-bold text-[#8A7D70] uppercase flex items-center gap-1.5">
              <CalendarCheck2 className="w-3.5 h-3.5" /> Check-in Hari Ini
            </div>
            <div className="font-display text-4xl font-bold text-[#111111] mt-1">{checkinToday}</div>
            <div className="text-xs text-[#6B5E52] mt-1">Jadwal ≥ 13.00 WIB</div>
          </div>
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5">
            <div className="text-[11px] font-bold text-[#8A7D70] uppercase">Check-out Hari Ini</div>
            <div className="font-display text-4xl font-bold text-[#111111] mt-1">{checkoutToday}</div>
            <div className="text-xs text-[#6B5E52] mt-1">Batas ≤ 12.00 WIB</div>
          </div>
          <Link
            href="/penjaga/refund"
            className="bg-[#FFFDF8] border border-[#E6DEC8] hover:border-[#111111] rounded-3xl p-5 block transition-colors"
          >
            <div className="text-[11px] font-bold text-[#8A7D70] uppercase flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Antrean Refund
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <div className="font-display text-4xl font-bold text-[#B5523B] mt-1">{pendingRefunds}</div>
            <div className="text-xs text-[#6B5E52] mt-1">Menunggu transfer manual</div>
          </Link>
        </div>

        <SevenDoorsPanel doors={rooms} dark={false} />

        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-[#E6DEC8] flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#111111]">PEMESANAN TERBARU</h2>
            <span className="text-xs text-[#6B5E52]">{recentBookings.length} transaksi terakhir</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F3ECDD]/70 text-[#6B5E52] text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Kode</th>
                  <th className="px-5 py-3">Pintu</th>
                  <th className="px-5 py-3">Tamu</th>
                  <th className="px-5 py-3">Jadwal</th>
                  <th className="px-5 py-3">Jenis</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC8]">
                {recentBookings.map((b) => (
                  <tr key={b.kode_pemesanan} className="hover:bg-[#FBF7EF]">
                    <td className="px-5 py-3.5 font-bold text-[#111111]">{b.kode_pemesanan}</td>
                    <td className="px-5 py-3.5">Pintu {b.no_kamar}</td>
                    <td className="px-5 py-3.5 font-medium">{b.nama_tamu}</td>
                    <td className="px-5 py-3.5 text-xs text-[#6B5E52]">
                      {formatDateId(b.tgl_checkin)} – {formatDateId(b.tgl_checkout)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F3ECDD] text-[11px] font-semibold">
                        {b.jenis_pemesanan}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{formatRupiah(b.total_biaya)}</td>
                    <td className="px-5 py-3.5">
                      <BookingStatusPill status={b.status_pemesanan} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {rooms.map((rm) => (
            <div
              key={rm.no_kamar}
              className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-2xl p-4 flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-[#111111]">
                  Pintu {rm.no_kamar} · {rm.nama_kamar}
                </div>
                <div className="text-[11px] text-[#6B5E52]">
                  {rm.nama_tipe} · Lt. {rm.lantai}
                </div>
              </div>
              <RoomStatusPill status={rm.status_kamar} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

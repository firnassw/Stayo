"use client";

import React, { useState, useEffect } from "react";
import { BarChart3, Calendar, Download, Printer, Users } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { BookingStatusPill } from "./StatusPill";
import { PEMILIK_NAV_ITEMS } from "@/lib/pemilikNav";
import { formatDateId, formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

interface ReportTransaction {
  kode_pemesanan: string;
  no_kamar: string;
  nama_tamu: string;
  jumlah_tamu: number;
  tgl_checkin: string;
  tgl_checkout: string;
  jenis_pemesanan: string;
  total_biaya: number;
  status_pemesanan: string;
}

interface ReportData {
  year: number;
  month: number;
  daysInMonth: number;
  isEmpty: boolean;
  totalTamu: number;
  malamTerisi: number;
  maxTotal: number;
  malamKecil: number;
  maxKecil: number;
  malamKeluarga: number;
  maxKeluarga: number;
  okupansiKecilPct: number;
  okupansiKeluargaPct: number;
  okupansiTotalPct: number;
  pemasukanKotor: number;
  totalRefund: number;
  jumlahRefund: number;
  pemasukanBersih: number;
  transaksiCount: number;
  transactions: ReportTransaction[];
}

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function escapeCsv(val: string | number): string {
  const s = String(val ?? "");
  return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
}

export function PemilikLaporanClient({
  user,
  initialYear,
  initialMonth,
}: {
  user: SessionUser;
  initialYear: number;
  initialMonth: number;
}) {
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/pemilik/reports?year=${year}&month=${month}`);
        const data = await res.json();
        if (!cancelled && res.ok) setReport(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [year, month]);

  function handleExportCsv() {
    if (!report) return;
    const periodLabel = `${MONTHS[month - 1]} ${year}`;
    const lines: string[] = [
      `Laporan Bulanan Stayo Yogyakarta,${escapeCsv(periodLabel)}`,
      "",
      "Ringkasan Keuangan & Okupansi,Nilai",
      `Pemasukan Kotor,${report.pemasukanKotor}`,
      `Total Refund (${report.jumlahRefund}x),${report.totalRefund}`,
      `Pendapatan Bersih,${report.pemasukanBersih}`,
      `Total Tamu,${report.totalTamu}`,
      `Malam Terisi,${report.malamTerisi} dari ${report.maxTotal}`,
      `Okupansi Kamar Kecil (%),${report.okupansiKecilPct}%`,
      `Okupansi Kamar Keluarga (%),${report.okupansiKeluargaPct}%`,
      `Okupansi Total (%),${report.okupansiTotalPct}%`,
      "",
      "Kode Pemesanan,Pintu,Nama Tamu,Jumlah Tamu,Check-in,Check-out,Jenis,Total Biaya,Status",
    ];
    for (const tx of report.transactions || []) {
      lines.push(
        [
          tx.kode_pemesanan,
          tx.no_kamar,
          tx.nama_tamu,
          tx.jumlah_tamu,
          tx.tgl_checkin,
          tx.tgl_checkout,
          tx.jenis_pemesanan,
          tx.total_biaya,
          tx.status_pemesanan,
        ]
          .map(escapeCsv)
          .join(",")
      );
    }

    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Laporan-Stayo-${year}-${String(month).padStart(2, "0")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PEMILIK" items={PEMILIK_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
              REKAP KEUANGAN &amp; HUNIAN BULANAN
            </span>
            <h1 className="font-display text-3xl font-bold text-[#111111]">
              LAPORAN · {MONTHS[month - 1]?.toUpperCase()} {year}
            </h1>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 bg-[#FFFDF8] border border-[#E6DEC8] rounded-2xl p-2 shadow-sm">
              <Calendar className="w-4 h-4 text-[#8A7D70] ml-2" />
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="bg-transparent px-2 py-1.5 text-xs font-bold text-[#111111] cursor-pointer"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="bg-transparent px-2 py-1.5 text-xs font-bold text-[#111111] cursor-pointer"
              >
                {[initialYear - 1, initialYear, initialYear + 1].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            {report && !report.isEmpty && (
              <>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-4 py-2.5 rounded-2xl bg-[#111111] text-[#F7FA8C] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh Excel (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 rounded-2xl bg-[#FFFDF8] border border-[#D9CEB8] text-[#111111] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak / PDF
                </button>
              </>
            )}
          </div>
        </div>

        {loading || !report ? (
          <div className="p-12 text-center text-sm text-[#6B5E52]">Menyusun laporan bulanan...</div>
        ) : report.isEmpty ? (
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-10 text-center space-y-3 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3ECDD] flex items-center justify-center text-[#8A7D70]">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#111111]">
              BELUM ADA TRANSAKSI PADA PERIODE INI
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5E52] max-w-md mx-auto">
              Belum tercatat pemasukan, refund, atau malam menginap pada bulan {MONTHS[month - 1]} {year}. Pilih bulan
              berjalan untuk melihat laporan aktual.
            </p>
          </div>
        ) : (
          <div className="print-sheet space-y-6">
            {/* Financial & Guest KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-1">
                <div className="text-[11px] font-bold text-[#F7FA8C] uppercase">Pendapatan Bersih</div>
                <div className="font-display text-3xl font-bold">{formatRupiah(report.pemasukanBersih)}</div>
                <div className="text-xs text-[#B8B0A4]">Setelah dikurangi {report.jumlahRefund}x refund</div>
              </div>

              <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5 space-y-1">
                <div className="text-[11px] font-bold text-[#8A7D70] uppercase">Pemasukan Kotor</div>
                <div className="font-display text-3xl font-bold text-[#2E7A52]">
                  {formatRupiah(report.pemasukanKotor)}
                </div>
                <div className="text-xs text-[#6B5E52]">Pelunasan &amp; perpanjangan berhasil</div>
              </div>

              <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5 space-y-1">
                <div className="text-[11px] font-bold text-[#8A7D70] uppercase">Total Refund</div>
                <div className="font-display text-3xl font-bold text-[#B5523B]">
                  {formatRupiah(report.totalRefund)}
                </div>
                <div className="text-xs text-[#6B5E52]">{report.jumlahRefund} transaksi dibatalkan</div>
              </div>

              <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-5 space-y-1">
                <div className="text-[11px] font-bold text-[#8A7D70] uppercase flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Total Tamu &amp; Malam
                </div>
                <div className="font-display text-3xl font-bold text-[#111111]">{report.totalTamu} Org</div>
                <div className="text-xs text-[#6B5E52]">
                  {report.malamTerisi} dari {report.maxTotal} malam tersedia
                </div>
              </div>
            </div>

            {/* Occupancy Progress Bars by Room Type */}
            <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#111111]">TINGKAT HUNIAN PER TIPE KAMAR</h2>
                <span className="px-3 py-1 rounded-full bg-[#111111] text-[#F7FA8C] text-xs font-bold">
                  Okupansi Total: {report.okupansiTotalPct}%
                </span>
              </div>

              <div className="space-y-4">
                {[
                  {
                    label: "Kamar Kecil (Kipas Angin)",
                    pct: report.okupansiKecilPct,
                    detail: `${report.malamKecil} / ${report.maxKecil} malam kamar`,
                  },
                  {
                    label: "Kamar Keluarga (Besar · AC / Non-AC)",
                    pct: report.okupansiKeluargaPct,
                    detail: `${report.malamKeluarga} / ${report.maxKeluarga} malam kamar`,
                  },
                  {
                    label: "Gabungan Seluruh 7 Pintu Stayo",
                    pct: report.okupansiTotalPct,
                    detail: `${report.malamTerisi} / ${report.maxTotal} malam kamar (${report.daysInMonth} hari)`,
                  },
                ].map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#111111]">{row.label}</span>
                      <span className="text-[#6B5E52]">
                        {row.detail} · <strong className="text-[#111111]">{row.pct}%</strong>
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-[#F3ECDD] overflow-hidden border border-[#E6DEC8]">
                      <div
                        className="h-full rounded-full bg-[#111111] transition-all"
                        style={{ width: `${Math.min(100, row.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Itemized Transactions Table */}
            <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-[#E6DEC8] flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#111111]">
                  RINCIAN PEMESANAN PERIODE INI ({report.transactions?.length || 0})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F3ECDD]/70 text-[#6B5E52] text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Kode</th>
                      <th className="px-5 py-3">Pintu</th>
                      <th className="px-5 py-3">Tamu</th>
                      <th className="px-5 py-3">Jadwal Menginap</th>
                      <th className="px-5 py-3">Jenis</th>
                      <th className="px-5 py-3">Total</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DEC8]">
                    {(report.transactions || []).map((tx) => (
                      <tr key={tx.kode_pemesanan}>
                        <td className="px-5 py-3 font-bold text-[#111111]">{tx.kode_pemesanan}</td>
                        <td className="px-5 py-3">Pintu {tx.no_kamar}</td>
                        <td className="px-5 py-3">
                          {tx.nama_tamu} <span className="text-xs text-[#6B5E52]">({tx.jumlah_tamu} org)</span>
                        </td>
                        <td className="px-5 py-3 text-xs text-[#6B5E52]">
                          {formatDateId(tx.tgl_checkin)} – {formatDateId(tx.tgl_checkout)}
                        </td>
                        <td className="px-5 py-3">{tx.jenis_pemesanan}</td>
                        <td className="px-5 py-3 font-bold">{formatRupiah(tx.total_biaya)}</td>
                        <td className="px-5 py-3">
                          <BookingStatusPill status={tx.status_pemesanan} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

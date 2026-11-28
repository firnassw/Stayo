import React from "react";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings } from "@/lib/db";
import { RoleNavbar } from "@/components/RoleNavbar";
import { BookingStatusPill } from "@/components/StatusPill";
import { PENJAGA_NAV_ITEMS } from "@/lib/penjagaNav";
import { formatRupiah } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function PenjagaPembayaranPage() {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    redirect("/login?redirect=/penjaga/pembayaran");
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const payments = await db.queryAll<{
    id_pembayaran: number;
    kode_pemesanan: string;
    jenis_pembayaran: string;
    metode: string;
    jumlah: number;
    id_transaksi_gateway: string | null;
    status_transaksi: string;
    waktu_bayar: string;
    nama_tamu: string;
    no_kamar: string;
    jenis_pemesanan: string;
    status_pemesanan: string;
  }>(
    `SELECT pb.id_pembayaran, pb.kode_pemesanan, pb.jenis_pembayaran, pb.metode, pb.jumlah,
            pb.id_transaksi_gateway, pb.status_transaksi, pb.waktu_bayar,
            pm.nama_tamu, pm.no_kamar, pm.jenis_pemesanan, pm.status_pemesanan
     FROM pembayaran pb
     JOIN pemesanan pm ON pm.kode_pemesanan = pb.kode_pemesanan
     ORDER BY pb.id_pembayaran DESC`
  );

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PENJAGA" items={PENJAGA_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
              MONITORING OTOMATIS GATEWAY (ATURAN R-03)
            </span>
            <h1 className="font-display text-3xl font-bold text-[#111111]">RIWAYAT &amp; STATUS PEMBAYARAN</h1>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-[#F3ECDD] border border-[#E6DEC8] text-xs font-semibold text-[#6B5E52] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#111111]" />
            <span>Hanya-baca: Verifikasi pembayaran daring berjalan otomatis oleh Payment Gateway</span>
          </div>
        </div>

        <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F3ECDD]/70 text-[#6B5E52] text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Kode</th>
                  <th className="px-5 py-3">Tamu &amp; Pintu</th>
                  <th className="px-5 py-3">Jenis / Metode</th>
                  <th className="px-5 py-3">ID Gateway</th>
                  <th className="px-5 py-3">Nominal</th>
                  <th className="px-5 py-3">Status Transaksi</th>
                  <th className="px-5 py-3">Status Pesanan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC8]">
                {payments.map((p) => (
                  <tr key={p.id_pembayaran} className="hover:bg-[#FBF7EF]">
                    <td className="px-5 py-3.5 font-bold text-[#111111]">{p.kode_pemesanan}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#111111]">{p.nama_tamu}</div>
                      <div className="text-[11px] text-[#6B5E52]">
                        Pintu {p.no_kamar} · {p.jenis_pemesanan}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold">{p.jenis_pembayaran}</div>
                      <div className="text-[11px] text-[#6B5E52]">{p.metode}</div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#6B5E52]">
                      {p.id_transaksi_gateway || "—"}
                    </td>
                    <td className={`px-5 py-3.5 font-bold ${p.jumlah < 0 ? "text-[#B5523B]" : "text-[#111111]"}`}>
                      {formatRupiah(p.jumlah)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${
                          p.status_transaksi === "Berhasil"
                            ? "bg-[#DDF1E3] text-[#2E7A52] border-[#7BC8A0]"
                            : p.status_transaksi === "Pending" || p.status_transaksi === "Menunggu Refund Manual"
                              ? "bg-[#FBF0C4] text-[#86680A] border-[#E9C437]"
                              : "bg-[#F6E3DC] text-[#B5523B] border-[#E2B5A7]"
                        }`}
                      >
                        {p.status_transaksi}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <BookingStatusPill status={p.status_pemesanan} />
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

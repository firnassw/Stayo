import { NextRequest, NextResponse } from "next/server";
import { getDb, todayWib } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { diffNights } from "@/lib/pricing";

export async function GET(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const t0 = todayWib();
  const [defY, defM] = t0.split("-").map(Number);

  const year = Number(sp.get("year") || defY);
  const month = Number(sp.get("month") || defM);
  const monthStr = `${year}-${String(month).padStart(2, "0")}`;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthStart = `${monthStr}-01`;
  const monthEnd = `${monthStr}-${String(daysInMonth).padStart(2, "0")}`;

  const db = await getDb();

  const rooms = await db.queryAll<{ no_kamar: string; id_tipe: number; nama_tipe: string }>(
    `SELECT k.no_kamar, k.id_tipe, tk.nama_tipe
     FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe`
  );

  const kecilRooms = rooms.filter((r) => r.id_tipe === 1).length;
  const keluargaRooms = rooms.filter((r) => r.id_tipe === 2).length;

  const bookings = await db.queryAll<{
    kode_pemesanan: string;
    no_kamar: string;
    nama_tamu: string;
    id_tipe: number;
    jumlah_tamu: number;
    tgl_checkin: string;
    tgl_checkout: string;
    jenis_pemesanan: string;
    total_biaya: number;
    status_pemesanan: string;
  }>(
    `SELECT p.kode_pemesanan, p.no_kamar, p.nama_tamu, p.jumlah_tamu,
            p.tgl_checkin, p.tgl_checkout, p.jenis_pemesanan, p.total_biaya,
            p.status_pemesanan, k.id_tipe
     FROM pemesanan p JOIN kamar k ON k.no_kamar = p.no_kamar
     WHERE p.status_pemesanan IN ('Lunas', 'Selesai')
       AND p.tgl_checkin <= ? AND p.tgl_checkout > ?
     ORDER BY p.tgl_checkin DESC`,
    [monthEnd, monthStart]
  );

  let totalTamu = 0;
  let malamKecil = 0;
  let malamKeluarga = 0;

  for (const b of bookings) {
    totalTamu += b.jumlah_tamu;
    const effStart = b.tgl_checkin < monthStart ? monthStart : b.tgl_checkin;
    const nextMonthDay = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
    const effEnd = b.tgl_checkout > nextMonthDay ? nextMonthDay : b.tgl_checkout;
    const n = Math.max(0, diffNights(effStart, effEnd));
    if (b.id_tipe === 1) malamKecil += n;
    else malamKeluarga += n;
  }

  const payments = await db.queryAll<{ jenis_pembayaran: string; jumlah: number; status_transaksi: string }>(
    `SELECT jenis_pembayaran, jumlah, status_transaksi
     FROM pembayaran
     WHERE substr(waktu_bayar, 1, 7) = ?`,
    [monthStr]
  );

  let pemasukanKotor = 0;
  let totalRefund = 0;
  let jumlahRefund = 0;

  for (const pay of payments) {
    if ((pay.jenis_pembayaran === "Pelunasan" || pay.jenis_pembayaran === "Perpanjangan") && pay.status_transaksi === "Berhasil") {
      pemasukanKotor += pay.jumlah;
    } else if (pay.jenis_pembayaran === "Refund" && pay.status_transaksi !== "Gagal") {
      totalRefund += Math.abs(pay.jumlah);
      jumlahRefund += 1;
    }
  }

  const pemasukanBersih = pemasukanKotor - totalRefund;
  const maxKecil = kecilRooms * daysInMonth;
  const maxKeluarga = keluargaRooms * daysInMonth;
  const malamTerisi = malamKecil + malamKeluarga;
  const maxTotal = maxKecil + maxKeluarga;

  const okupansiKecilPct = maxKecil > 0 ? Math.round((malamKecil / maxKecil) * 100) : 0;
  const okupansiKeluargaPct = maxKeluarga > 0 ? Math.round((malamKeluarga / maxKeluarga) * 100) : 0;
  const okupansiTotalPct = maxTotal > 0 ? Math.round((malamTerisi / maxTotal) * 100) : 0;

  const isEmpty = bookings.length === 0 && pemasukanKotor === 0 && totalRefund === 0;

  return NextResponse.json({
    year,
    month,
    daysInMonth,
    totalKamar: rooms.length,
    kecilRooms,
    keluargaRooms,
    isEmpty,
    totalTamu,
    malamTerisi,
    maxTotal,
    malamKecil,
    maxKecil,
    malamKeluarga,
    maxKeluarga,
    okupansiKecilPct,
    okupansiKeluargaPct,
    okupansiTotalPct,
    pemasukanKotor,
    totalRefund,
    jumlahRefund,
    pemasukanBersih,
    transaksiCount: bookings.length,
    transactions: bookings,
  });
}

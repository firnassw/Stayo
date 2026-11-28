import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { canFreeCancel } from "@/lib/pricing";

export async function POST(req: NextRequest, context: { params: Promise<{ kode: string }> }) {
  const { kode } = await context.params;
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const refundMode = body.refundMode === "MANUAL" ? "MANUAL" : "AUTO";
  const rekeningTujuan = body.rekening_tujuan ? String(body.rekening_tujuan).trim() : null;

  const db = await getDb();
  await expirePendingBookings(db);

  const booking = await db.queryOne<{
    kode_pemesanan: string;
    no_kamar: string;
    id_pengguna: number | null;
    total_biaya: number;
    tgl_checkin: string;
    status_pemesanan: string;
  }>("SELECT * FROM pemesanan WHERE kode_pemesanan = ?", [kode]);

  if (!booking) {
    return NextResponse.json({ error: "Pemesanan tidak ditemukan." }, { status: 404 });
  }
  if (user.peran === "TAMU" && booking.id_pengguna !== user.id_pengguna) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
  if (booking.status_pemesanan === "Dibatalkan" || booking.status_pemesanan === "Selesai") {
    return NextResponse.json({ error: `Pemesanan berstatus ${booking.status_pemesanan} tidak dapat dibatalkan.` }, { status: 400 });
  }

  if (booking.status_pemesanan === "Menunggu Pembayaran") {
    await db.transaction(async (tx) => {
      await tx.run("UPDATE pemesanan SET status_pemesanan = 'Dibatalkan' WHERE kode_pemesanan = ?", [kode]);
      await tx.run("UPDATE pembayaran SET status_transaksi = 'Gagal' WHERE kode_pemesanan = ? AND status_transaksi = 'Pending'", [kode]);
      const active = await tx.queryOne<{ c: number }>(
        "SELECT COUNT(*) as c FROM pemesanan WHERE no_kamar = ? AND status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')",
        [booking.no_kamar]
      );
      if ((active?.c ?? 0) === 0) {
        await tx.run("UPDATE kamar SET status_kamar = 'Tersedia' WHERE no_kamar = ? AND status_kamar = 'Dipesan'", [
          booking.no_kamar,
        ]);
      }
    });
    return NextResponse.json({ ok: true, mode: "CANCEL_UNPAID", message: "Pemesanan belum dibayar berhasil dibatalkan." });
  }

  const policy = canFreeCancel(booking.tgl_checkin);
  if (!policy.allowed) {
    return NextResponse.json(
      {
        error: "Pembatalan ditolak karena kurang dari 24 jam sebelum jadwal check-in (pukul 13.00 WIB). Pengembalian dana tidak tersedia.",
        rejected: true,
      },
      { status: 400 }
    );
  }

  if (refundMode === "MANUAL" && !rekeningTujuan) {
    return NextResponse.json(
      { error: "Nomor rekening tujuan wajib diisi untuk pengembalian dana manual." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  await db.transaction(async (tx) => {
    await tx.run("UPDATE pemesanan SET status_pemesanan = 'Dibatalkan' WHERE kode_pemesanan = ?", [kode]);
    if (refundMode === "MANUAL") {
      await tx.run(
        `INSERT INTO pembayaran (
          kode_pemesanan, id_pengguna, jenis_pembayaran, metode, jumlah,
          id_transaksi_gateway, status_transaksi, rekening_tujuan, waktu_bayar
        ) VALUES (?, NULL, 'Refund', 'Refund Manual Rekening', ?, NULL, 'Menunggu Refund Manual', ?, ?)`,
        [kode, -booking.total_biaya, rekeningTujuan, nowIso]
      );
    } else {
      const rfId = `PG-RF-${Math.floor(10000 + Math.random() * 89999)}`;
      await tx.run(
        `INSERT INTO pembayaran (
          kode_pemesanan, id_pengguna, jenis_pembayaran, metode, jumlah,
          id_transaksi_gateway, status_transaksi, rekening_tujuan, waktu_bayar
        ) VALUES (?, NULL, 'Refund', 'API Refund Gateway', ?, ?, 'Berhasil', NULL, ?)`,
        [kode, -booking.total_biaya, rfId, nowIso]
      );
    }

    const active = await tx.queryOne<{ c: number }>(
      "SELECT COUNT(*) as c FROM pemesanan WHERE no_kamar = ? AND status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')",
      [booking.no_kamar]
    );
    if ((active?.c ?? 0) === 0) {
      await tx.run("UPDATE kamar SET status_kamar = 'Tersedia' WHERE no_kamar = ? AND status_kamar = 'Dipesan'", [
        booking.no_kamar,
      ]);
    }
  });

  return NextResponse.json({
    ok: true,
    mode: refundMode,
    message:
      refundMode === "MANUAL"
        ? "Pembatalan diterima & rekening terkirim. Menunggu transfer manual oleh penjaga Stayo."
        : "Pembatalan diterima. Pengembalian dana penuh (100%) berhasil diajukan melalui API Payment Gateway.",
  });
}

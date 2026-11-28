import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { isMidtransConfigured, verifyMidtransSignature } from "@/lib/midtrans";

/**
 * Production Payment Gateway Webhook (Midtrans Snap HTTP Notification)
 * Verifies SHA-512 signature_key against MIDTRANS_SERVER_KEY.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.order_id || !body.transaction_status) {
      return NextResponse.json({ error: "Payload webhook Midtrans tidak valid." }, { status: 400 });
    }

    if (!isMidtransConfigured()) {
      return NextResponse.json({ error: "MIDTRANS_SERVER_KEY belum dikonfigurasi di server." }, { status: 503 });
    }

    const validSig = verifyMidtransSignature(
      String(body.order_id || ""),
      String(body.status_code || ""),
      String(body.gross_amount || ""),
      String(body.signature_key || "")
    );
    if (!validSig) {
      return NextResponse.json({ error: "Signature Midtrans tidak valid." }, { status: 403 });
    }

    const kode = String(body.order_id).trim();
    const txStatus = String(body.transaction_status || "").toLowerCase();
    const fraud = String(body.fraud_status || "accept").toLowerCase();
    const metode = `${String(body.payment_type || "midtrans").toUpperCase()} · Midtrans Snap`;
    const gatewayTxId = body.transaction_id ? String(body.transaction_id) : `MD-${Date.now()}`;

    let status: "SETTLEMENT" | "FAILED" | "PENDING" = "PENDING";
    if ((txStatus === "capture" && fraud === "accept") || txStatus === "settlement") {
      status = "SETTLEMENT";
    } else if (["deny", "cancel", "expire", "failure"].includes(txStatus)) {
      status = "FAILED";
    }

    if (status === "PENDING") {
      return NextResponse.json({ ok: true, status_pemesanan: "Menunggu Pembayaran" });
    }

    const db = await getDb();
    await expirePendingBookings(db);

    const booking = await db.queryOne<{
      kode_pemesanan: string;
      no_kamar: string;
      status_pemesanan: string;
      total_biaya: number;
    }>("SELECT kode_pemesanan, no_kamar, status_pemesanan, total_biaya FROM pemesanan WHERE kode_pemesanan = ?", [kode]);

    if (!booking) {
      return NextResponse.json({ error: "Pemesanan tidak ditemukan." }, { status: 404 });
    }
    if (booking.status_pemesanan === "Dibatalkan") {
      return NextResponse.json({ error: "Pemesanan sudah dibatalkan." }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    if (status === "SETTLEMENT") {
      await db.run("UPDATE pemesanan SET status_pemesanan = 'Lunas', batas_bayar = NULL WHERE kode_pemesanan = ?", [kode]);
      const pending = await db.queryOne<{ id_pembayaran: number }>(
        "SELECT id_pembayaran FROM pembayaran WHERE kode_pemesanan = ? AND status_transaksi = 'Pending' LIMIT 1",
        [kode]
      );

      if (pending) {
        await db.run(
          "UPDATE pembayaran SET metode = ?, id_transaksi_gateway = ?, status_transaksi = 'Berhasil', waktu_bayar = ? WHERE id_pembayaran = ?",
          [metode, gatewayTxId, nowIso, pending.id_pembayaran]
        );
      } else {
        await db.run(
          `INSERT INTO pembayaran (kode_pemesanan, id_pengguna, jenis_pembayaran, metode, jumlah, id_transaksi_gateway, status_transaksi, waktu_bayar)
           VALUES (?, NULL, 'Pelunasan', ?, ?, ?, 'Berhasil', ?)`,
          [kode, metode, booking.total_biaya, gatewayTxId, nowIso]
        );
      }

      return NextResponse.json({ ok: true, status_pemesanan: "Lunas", id_transaksi_gateway: gatewayTxId });
    }

    await db.run("UPDATE pemesanan SET status_pemesanan = 'Dibatalkan' WHERE kode_pemesanan = ?", [kode]);
    await db.run(
      "UPDATE pembayaran SET status_transaksi = 'Gagal', waktu_bayar = ? WHERE kode_pemesanan = ? AND status_transaksi = 'Pending'",
      [nowIso, kode]
    );
    const active = await db.queryOne<{ c: number }>(
      "SELECT COUNT(*) as c FROM pemesanan WHERE no_kamar = ? AND status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')",
      [booking.no_kamar]
    );
    if ((active?.c ?? 0) === 0) {
      await db.run("UPDATE kamar SET status_kamar = 'Tersedia' WHERE no_kamar = ? AND status_kamar = 'Dipesan'", [
        booking.no_kamar,
      ]);
    }
    return NextResponse.json({ ok: false, status_pemesanan: "Dibatalkan" });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Gagal memproses webhook Midtrans." }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb, expirePendingBookings } from "@/lib/db";
import { createMidtransSnapTransaction, isMidtransConfigured } from "@/lib/midtrans";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const body = await req.json();
  const kode = String(body.kode_pemesanan || "").trim();
  if (!kode) {
    return NextResponse.json({ error: "kode_pemesanan wajib diisi." }, { status: 400 });
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const booking = await db.queryOne<{
    kode_pemesanan: string;
    no_kamar: string;
    id_pengguna: number | null;
    nama_tamu: string;
    no_hp: string;
    total_biaya: number;
    status_pemesanan: string;
    nama_kamar: string;
  }>(
    `SELECT p.kode_pemesanan, p.no_kamar, p.id_pengguna, p.nama_tamu, p.no_hp, p.total_biaya, p.status_pemesanan, k.nama_kamar
     FROM pemesanan p JOIN kamar k ON k.no_kamar = p.no_kamar
     WHERE p.kode_pemesanan = ?`,
    [kode]
  );

  if (!booking) {
    return NextResponse.json({ error: "Pemesanan tidak ditemukan." }, { status: 404 });
  }
  if (user.peran === "TAMU" && booking.id_pengguna !== user.id_pengguna) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
  if (booking.status_pemesanan !== "Menunggu Pembayaran") {
    return NextResponse.json({ error: `Pemesanan berstatus ${booking.status_pemesanan}.` }, { status: 400 });
  }

  if (!isMidtransConfigured()) {
    return NextResponse.json({ mode: "UNCONFIGURED" });
  }

  try {
    const snap = await createMidtransSnapTransaction({
      orderId: booking.kode_pemesanan,
      grossAmount: booking.total_biaya,
      customerName: booking.nama_tamu,
      customerEmail: user.email,
      customerPhone: booking.no_hp,
      itemName: `Stayo Pintu ${booking.no_kamar} - ${booking.nama_kamar}`,
    });
    return NextResponse.json({ mode: "MIDTRANS", token: snap.token, redirect_url: snap.redirect_url });
  } catch (err) {
    console.error("Midtrans Snap token error:", err);
    return NextResponse.json({ error: "Gagal membuat token pembayaran Midtrans." }, { status: 502 });
  }
}

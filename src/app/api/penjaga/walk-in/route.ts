import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { calculateStayPrice, isRoomAvailable, isValidDateRange } from "@/lib/pricing";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const noKamar = String(body.no_kamar || "").trim();
    const namaTamu = String(body.nama_tamu || "").trim();
    const noHp = String(body.no_hp || "").trim();
    const opsi: "AC" | "Non-AC" = body.opsi === "AC" ? "AC" : "Non-AC";
    const guests = Math.max(1, Math.min(5, Number(body.jumlah_tamu || 2)));
    const checkIn = String(body.tgl_checkin || "").trim();
    const checkOut = String(body.tgl_checkout || "").trim();
    const metode = body.metode === "Transfer" ? "Transfer (Walk-in)" : "Tunai (Walk-in)";

    if (!noKamar || !namaTamu || !noHp) {
      return NextResponse.json({ error: "Kamar, nama tamu, dan nomor HP wajib diisi." }, { status: 400 });
    }
    const valid = isValidDateRange(checkIn, checkOut);
    if (!valid.ok) {
      return NextResponse.json({ error: valid.error }, { status: 400 });
    }

    const db = await getDb();
    await expirePendingBookings(db);

    const room = await db.queryOne<{ no_kamar: string; id_tipe: number; kapasitas: number }>(
      "SELECT k.no_kamar, k.id_tipe, tk.kapasitas FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe WHERE k.no_kamar = ?",
      [noKamar]
    );

    if (!room) return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
    if (guests > room.kapasitas) {
      return NextResponse.json(
        { error: `Kapasitas maksimal kamar ${noKamar} adalah ${room.kapasitas} orang.` },
        { status: 400 }
      );
    }

    const quote = await calculateStayPrice(db, room.id_tipe, opsi, guests, checkIn, checkOut);
    if (!quote) return NextResponse.json({ error: "Tarif belum tersedia." }, { status: 400 });

    const res = await db.transaction(async (tx) => {
      const avail = await isRoomAvailable(tx, noKamar, checkIn, checkOut);
      if (!avail.available) {
        return { conflict: true as const, reason: avail.reason };
      }

      const kode = `STY-WK${Math.floor(100 + Math.random() * 899)}`;
      const nowIso = new Date().toISOString();

      await tx.run(
        `INSERT INTO pemesanan (
          kode_pemesanan, no_kamar, id_tarif, id_pengguna, nama_tamu, no_hp,
          jumlah_tamu, catatan, tgl_checkin, tgl_checkout, jenis_pemesanan,
          total_biaya, status_pemesanan, waktu_pesan, batas_bayar
        ) VALUES (?, ?, ?, NULL, ?, ?, ?, 'Pemesanan Walk-in', ?, ?, 'Walk-in', ?, 'Lunas', ?, NULL)`,
        [kode, noKamar, quote.idTarif, namaTamu, noHp, guests, checkIn, checkOut, quote.totalBiaya, nowIso]
      );

      await tx.run(
        `INSERT INTO pembayaran (
          kode_pemesanan, id_pengguna, jenis_pembayaran, metode, jumlah,
          id_transaksi_gateway, status_transaksi, rekening_tujuan, waktu_bayar
        ) VALUES (?, ?, 'Pelunasan', ?, ?, NULL, 'Berhasil', NULL, ?)`,
        [kode, user.id_pengguna, metode, quote.totalBiaya, nowIso]
      );

      await tx.run("UPDATE kamar SET status_kamar = 'Ditempati' WHERE no_kamar = ?", [noKamar]);
      return { conflict: false as const, kode, totalBiaya: quote.totalBiaya };
    });

    if (res.conflict) {
      return NextResponse.json({ error: res.reason, conflict: true }, { status: 409 });
    }

    return NextResponse.json({ ok: true, kode_pemesanan: res.kode, total_biaya: res.totalBiaya }, { status: 201 });
  } catch (err) {
    console.error("Walk-in error:", err);
    return NextResponse.json({ error: "Gagal menyimpan pemesanan walk-in." }, { status: 500 });
  }
}

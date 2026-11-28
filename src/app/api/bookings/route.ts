import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { calculateStayPrice, isRoomAvailable, isValidDateRange } from "@/lib/pricing";

function generateBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "STY-";
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function GET() {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const rows = await db.queryAll(
    `SELECT p.*, k.nama_kamar, k.foto_url, k.lantai, t.opsi_tarif, tk.nama_tipe
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     WHERE p.id_pengguna = ?
     ORDER BY p.waktu_pesan DESC`,
    [user.id_pengguna]
  );

  return NextResponse.json({ bookings: rows });
}

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu untuk memesan." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const noKamar = String(body.no_kamar || "").trim();
    const opsiRaw = String(body.opsi || "Non-AC");
    const opsi: "AC" | "Non-AC" = opsiRaw === "AC" ? "AC" : "Non-AC";
    const guests = Math.max(1, Math.min(5, Number(body.jumlah_tamu || 2)));
    const checkIn = String(body.tgl_checkin || "").trim();
    const checkOut = String(body.tgl_checkout || "").trim();
    const namaTamu = String(body.nama_tamu || user.nama).trim();
    const noHp = String(body.no_hp || user.no_hp).trim();
    const catatan = body.catatan ? String(body.catatan).trim() : null;

    if (!noKamar || !namaTamu || !noHp) {
      return NextResponse.json({ error: "Data kamar, nama tamu, dan nomor HP wajib diisi." }, { status: 400 });
    }

    const valid = isValidDateRange(checkIn, checkOut);
    if (!valid.ok) {
      return NextResponse.json({ error: valid.error }, { status: 400 });
    }

    const db = await getDb();
    await expirePendingBookings(db);

    const room = await db.queryOne<{ no_kamar: string; id_tipe: number; kapasitas: number; status_kamar: string }>(
      `SELECT k.no_kamar, k.id_tipe, tk.kapasitas, k.status_kamar
       FROM kamar k JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
       WHERE k.no_kamar = ?`,
      [noKamar]
    );

    if (!room) {
      return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
    }
    if (guests > room.kapasitas) {
      return NextResponse.json({ error: `Kapasitas maksimal kamar ${room.kapasitas} orang.` }, { status: 400 });
    }

    const quote = await calculateStayPrice(db, room.id_tipe, opsi, guests, checkIn, checkOut);
    if (!quote) {
      return NextResponse.json({ error: "Tarif kamar belum dikonfigurasi." }, { status: 400 });
    }

    const result = await db.transaction(async (tx) => {
      const avail = await isRoomAvailable(tx, noKamar, checkIn, checkOut);
      if (!avail.available) {
        return { conflict: true as const, reason: avail.reason };
      }

      const kode = generateBookingCode();
      const nowIso = new Date().toISOString();
      const batasBayar = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      await tx.run(
        `INSERT INTO pemesanan (
          kode_pemesanan, no_kamar, id_tarif, id_pengguna, nama_tamu, no_hp,
          jumlah_tamu, catatan, tgl_checkin, tgl_checkout, jenis_pemesanan,
          total_biaya, status_pemesanan, waktu_pesan, batas_bayar
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Online', ?, 'Menunggu Pembayaran', ?, ?)`,
        [
          kode,
          noKamar,
          quote.idTarif,
          user.id_pengguna,
          namaTamu,
          noHp,
          guests,
          catatan,
          checkIn,
          checkOut,
          quote.totalBiaya,
          nowIso,
          batasBayar,
        ]
      );

      await tx.run(
        `INSERT INTO pembayaran (
          kode_pemesanan, id_pengguna, jenis_pembayaran, metode, jumlah,
          id_transaksi_gateway, status_transaksi, rekening_tujuan, waktu_bayar
        ) VALUES (?, NULL, 'Pelunasan', 'Menunggu Gateway', ?, NULL, 'Pending', NULL, ?)`,
        [kode, quote.totalBiaya, nowIso]
      );

      await tx.run("UPDATE kamar SET status_kamar = 'Dipesan' WHERE no_kamar = ? AND status_kamar = 'Tersedia'", [
        noKamar,
      ]);

      return { conflict: false as const, kode, totalBiaya: quote.totalBiaya, batasBayar };
    });

    if (result.conflict) {
      return NextResponse.json({ error: result.reason, conflict: true }, { status: 409 });
    }

    return NextResponse.json(
      { kode_pemesanan: result.kode, total_biaya: result.totalBiaya, batas_bayar: result.batasBayar },
      { status: 201 }
    );
  } catch (err) {
    console.error("Booking error:", err);
    return NextResponse.json({ error: "Gagal membuat pemesanan." }, { status: 500 });
  }
}

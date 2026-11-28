import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings, addDays } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { calculateStayPrice, isRoomAvailable } from "@/lib/pricing";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || !["PENJAGA", "PEMILIK"].includes(user.peran)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const kode = String(body.kode_pemesanan || "").trim();
  const tambahMalam = Math.max(1, Math.min(14, Number(body.tambah_malam || 1)));
  const metode = body.metode === "Transfer" ? "Transfer (Perpanjangan)" : "Tunai (Perpanjangan)";
  const dryRun = Boolean(body.dry_run);

  const db = await getDb();
  await expirePendingBookings(db);

  const b = await db.queryOne<{
    kode_pemesanan: string;
    no_kamar: string;
    id_tipe: number;
    opsi_tarif: "AC" | "Non-AC";
    jumlah_tamu: number;
    tgl_checkout: string;
    total_biaya: number;
  }>(
    `SELECT p.*, k.id_tipe, t.opsi_tarif
     FROM pemesanan p
     JOIN kamar k ON k.no_kamar = p.no_kamar
     JOIN tarif t ON t.id_tarif = p.id_tarif
     WHERE p.kode_pemesanan = ?`,
    [kode]
  );

  if (!b) return NextResponse.json({ error: "Pemesanan tidak ditemukan." }, { status: 404 });

  const oldOut = b.tgl_checkout;
  const newOut = addDays(oldOut, tambahMalam);
  const quote = await calculateStayPrice(db, b.id_tipe, b.opsi_tarif, b.jumlah_tamu, oldOut, newOut);
  const extraCost = quote?.totalBiaya ?? 0;

  if (dryRun) {
    const avail = await isRoomAvailable(db, b.no_kamar, oldOut, newOut, b.kode_pemesanan);
    if (!avail.available) {
      return NextResponse.json({
        ok: false,
        conflict: true,
        conflictCode: avail.conflictCode,
        oldCheckout: oldOut,
        newCheckout: newOut,
        reason: avail.reason,
      });
    }
    return NextResponse.json({ ok: true, conflict: false, oldCheckout: oldOut, newCheckout: newOut, extraCost });
  }

  const nowIso = new Date().toISOString();
  const result = await db.transaction(async (tx) => {
    const avail = await isRoomAvailable(tx, b.no_kamar, oldOut, newOut, b.kode_pemesanan);
    if (!avail.available) {
      return { conflict: true as const, conflictCode: avail.conflictCode, reason: avail.reason };
    }
    await tx.run("UPDATE pemesanan SET tgl_checkout = ?, total_biaya = total_biaya + ? WHERE kode_pemesanan = ?", [
      newOut,
      extraCost,
      kode,
    ]);
    await tx.run(
      `INSERT INTO pembayaran (
        kode_pemesanan, id_pengguna, jenis_pembayaran, metode, jumlah,
        id_transaksi_gateway, status_transaksi, rekening_tujuan, waktu_bayar
      ) VALUES (?, ?, 'Perpanjangan', ?, ?, NULL, 'Berhasil', NULL, ?)`,
      [kode, user.id_pengguna, metode, extraCost, nowIso]
    );
    return { conflict: false as const };
  });

  if (result.conflict) {
    return NextResponse.json(
      {
        ok: false,
        conflict: true,
        conflictCode: result.conflictCode,
        oldCheckout: oldOut,
        newCheckout: newOut,
        reason: result.reason,
      },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true, newCheckout: newOut, extraCost });
}

import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Hanya Pemilik yang berwenang mengakses pengelolaan kamar." }, { status: 403 });
  }

  const db = await getDb();
  await expirePendingBookings(db);

  const rooms = await db.queryAll(
    `SELECT k.*, tk.nama_tipe, tk.kapasitas,
            (SELECT kode_pemesanan FROM pemesanan p
             WHERE p.no_kamar = k.no_kamar AND p.status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')
             ORDER BY p.tgl_checkin ASC LIMIT 1) as active_booking
     FROM kamar k
     JOIN tipe_kamar tk ON tk.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const types = await db.queryAll("SELECT * FROM tipe_kamar ORDER BY id_tipe ASC");
  const tariffs = await db.queryAll(
    `SELECT t.*, tk.nama_tipe, tk.kapasitas
     FROM tarif t JOIN tipe_kamar tk ON tk.id_tipe = t.id_tipe
     ORDER BY t.id_tarif ASC`
  );
  const holidays = await db.queryAll("SELECT * FROM musim_libur ORDER BY tgl_mulai ASC");

  return NextResponse.json({ rooms, types, tariffs, holidays });
}

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const noKamar = String(body.no_kamar || "").trim().padStart(2, "0");
  const idTipe = Number(body.id_tipe || 2);
  const namaKamar = String(body.nama_kamar || "").trim();
  const lantai = Number(body.lantai || 1);
  const fotoUrl = String(body.foto_url || (idTipe === 1 ? "/images/kamar-kecil-01.jpg" : "/images/kamar-besar-04.jpg"));

  if (!noKamar || !namaKamar) {
    return NextResponse.json({ error: "Data tidak lengkap: nomor kamar dan nama kamar wajib diisi." }, { status: 400 });
  }

  const db = await getDb();
  const exists = await db.queryOne("SELECT no_kamar FROM kamar WHERE no_kamar = ?", [noKamar]);
  if (exists) {
    return NextResponse.json({ error: `Kamar ${noKamar} sudah terdaftar.` }, { status: 409 });
  }

  await db.run(
    "INSERT INTO kamar (no_kamar, id_tipe, nama_kamar, lantai, foto_url, status_kamar) VALUES (?, ?, ?, ?, ?, 'Tersedia')",
    [noKamar, idTipe, namaKamar, lantai, fotoUrl]
  );

  return NextResponse.json({ ok: true, no_kamar: noKamar }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const noKamar = String(body.no_kamar || "").trim();
  const idTipe = Number(body.id_tipe);
  const namaKamar = String(body.nama_kamar || "").trim();
  const lantai = Number(body.lantai || 1);
  const statusKamar = body.status_kamar ? String(body.status_kamar) : undefined;
  const fotoUrl = body.foto_url ? String(body.foto_url).trim() : undefined;

  if (!noKamar || !namaKamar || !idTipe) {
    return NextResponse.json({ error: "Data tidak lengkap." }, { status: 400 });
  }

  const db = await getDb();
  if (statusKamar && fotoUrl) {
    await db.run(
      "UPDATE kamar SET id_tipe = ?, nama_kamar = ?, lantai = ?, status_kamar = ?, foto_url = ? WHERE no_kamar = ?",
      [idTipe, namaKamar, lantai, statusKamar, fotoUrl, noKamar]
    );
  } else if (fotoUrl) {
    await db.run("UPDATE kamar SET id_tipe = ?, nama_kamar = ?, lantai = ?, foto_url = ? WHERE no_kamar = ?", [
      idTipe,
      namaKamar,
      lantai,
      fotoUrl,
      noKamar,
    ]);
  } else if (statusKamar) {
    await db.run("UPDATE kamar SET id_tipe = ?, nama_kamar = ?, lantai = ?, status_kamar = ? WHERE no_kamar = ?", [
      idTipe,
      namaKamar,
      lantai,
      statusKamar,
      noKamar,
    ]);
  } else {
    await db.run("UPDATE kamar SET id_tipe = ?, nama_kamar = ?, lantai = ? WHERE no_kamar = ?", [
      idTipe,
      namaKamar,
      lantai,
      noKamar,
    ]);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const noKamar = req.nextUrl.searchParams.get("no") || "";
  if (!noKamar) return NextResponse.json({ error: "Nomor kamar wajib diisi." }, { status: 400 });

  const db = await getDb();
  const active = await db.queryOne<{ kode_pemesanan: string }>(
    "SELECT kode_pemesanan FROM pemesanan WHERE no_kamar = ? AND status_pemesanan IN ('Menunggu Pembayaran', 'Lunas') LIMIT 1",
    [noKamar]
  );

  if (active) {
    return NextResponse.json(
      { error: `Kamar ${noKamar} tidak dapat dihapus karena masih memiliki pemesanan aktif (${active.kode_pemesanan}).` },
      { status: 409 }
    );
  }

  const hist = await db.queryOne<{ c: number }>("SELECT COUNT(*) as c FROM pemesanan WHERE no_kamar = ?", [noKamar]);
  if ((hist?.c ?? 0) > 0) {
    return NextResponse.json(
      { error: `Kamar ${noKamar} memiliki riwayat transaksi di laporan bulanan sehingga tidak dapat dihapus permanen.` },
      { status: 409 }
    );
  }

  await db.run("DELETE FROM kerusakan WHERE no_kamar = ?", [noKamar]);
  await db.run("DELETE FROM kamar WHERE no_kamar = ?", [noKamar]);
  return NextResponse.json({ ok: true });
}

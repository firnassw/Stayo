import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const db = await getDb();
  const staff = await db.queryAll(
    `SELECT id_pengguna, nama, username, email, no_hp, peran
     FROM pengguna
     WHERE peran IN ('PENJAGA', 'PETUGAS')
     ORDER BY peran ASC, nama ASC`
  );

  return NextResponse.json({ staff });
}

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const nama = String(body.nama || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const noHp = String(body.no_hp || "").trim().replace(/\s+/g, "");
    const password = String(body.password || "");
    const peran = body.peran === "PETUGAS" ? "PETUGAS" : "PENJAGA";

    if (!nama || !email || !noHp || !password) {
      return NextResponse.json({ error: "Semua field wajib diisi." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Kata sandi minimal 6 karakter." }, { status: 400 });
    }

    const db = await getDb();
    const dup = await db.queryOne("SELECT id_pengguna FROM pengguna WHERE lower(email) = ? OR no_hp = ? LIMIT 1", [
      email,
      noHp,
    ]);
    if (dup) {
      return NextResponse.json({ error: "Email atau nomor HP sudah digunakan." }, { status: 409 });
    }

    const username = email.split("@")[0] + "_" + Math.floor(100 + Math.random() * 900);
    const pwHash = hashPassword(password);
    const info = await db.run(
      "INSERT INTO pengguna (nama, username, email, no_hp, password, peran, email_verified) VALUES (?, ?, ?, ?, ?, ?, 1)",
      [nama, username, email, noHp, pwHash, peran]
    );

    return NextResponse.json({ ok: true, id_pengguna: info.lastInsertRowid }, { status: 201 });
  } catch (err) {
    console.error("Create staff error:", err);
    return NextResponse.json({ error: "Gagal menambah akun staf." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const body = await req.json();
  const id = Number(body.id_pengguna);
  const nama = String(body.nama || "").trim();
  const noHp = String(body.no_hp || "").trim().replace(/\s+/g, "");
  const peran = body.peran === "PETUGAS" ? "PETUGAS" : "PENJAGA";
  const newPassword = String(body.password || "");

  if (!id || !nama || !noHp) {
    return NextResponse.json({ error: "Data staf tidak lengkap." }, { status: 400 });
  }

  const db = await getDb();
  if (newPassword) {
    if (newPassword.length < 6) {
      return NextResponse.json({ error: "Kata sandi baru minimal 6 karakter." }, { status: 400 });
    }
    const pwHash = hashPassword(newPassword);
    await db.run(
      "UPDATE pengguna SET nama = ?, no_hp = ?, peran = ?, password = ? WHERE id_pengguna = ? AND peran IN ('PENJAGA', 'PETUGAS')",
      [nama, noHp, peran, pwHash, id]
    );
  } else {
    await db.run(
      "UPDATE pengguna SET nama = ?, no_hp = ?, peran = ? WHERE id_pengguna = ? AND peran IN ('PENJAGA', 'PETUGAS')",
      [nama, noHp, peran, id]
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getSession();
  if (!user || user.peran !== "PEMILIK") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID staf wajib diisi." }, { status: 400 });

  const db = await getDb();
  const hasPay = await db.queryOne<{ c: number }>("SELECT COUNT(*) as c FROM pembayaran WHERE id_pengguna = ?", [id]);
  const hasDmg = await db.queryOne<{ c: number }>("SELECT COUNT(*) as c FROM kerusakan WHERE id_pengguna = ?", [id]);
  if ((hasPay?.c ?? 0) > 0 || (hasDmg?.c ?? 0) > 0) {
    return NextResponse.json(
      { error: "Akun staf memiliki riwayat transaksi atau laporan kerusakan sehingga tidak dapat dihapus." },
      { status: 409 }
    );
  }

  await db.run("DELETE FROM pengguna WHERE id_pengguna = ? AND peran IN ('PENJAGA', 'PETUGAS')", [id]);
  return NextResponse.json({ ok: true });
}

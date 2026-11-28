import fs from "node:fs";
import path from "node:path";
import { createClient as createWebClient, type Client, type InArgs, type Transaction } from "@libsql/client/web";
import { hashPassword } from "./auth";

export interface RunResult {
  lastInsertRowid: number;
  changes: number;
}

export interface DbExecutor {
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  queryAll<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  run(sql: string, params?: unknown[]): Promise<RunResult>;
}

export interface DbClient extends DbExecutor {
  transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
}

const globalForDb = globalThis as unknown as {
  __stayoLibsqlClient?: Client;
  __stayoInitPromise?: Promise<void>;
};

export function todayWib(): string {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function sanitizeArgs(params: unknown[] = []): InArgs {
  return params.map((p) => (p === undefined ? null : p)) as InArgs;
}

function rowToPlain<T>(row: Record<string, unknown> | undefined): T | undefined {
  if (!row) return undefined;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(row)) {
    const val = row[key];
    out[key] = typeof val === "bigint" ? Number(val) : val;
  }
  return out as T;
}

function wrapExecutor(execTarget: Pick<Client | Transaction, "execute">): DbExecutor {
  return {
    async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | undefined> {
      const res = await execTarget.execute({ sql, args: sanitizeArgs(params) });
      return rowToPlain<T>(res.rows[0] as Record<string, unknown> | undefined);
    },
    async queryAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const res = await execTarget.execute({ sql, args: sanitizeArgs(params) });
      return res.rows.map((r) => rowToPlain<T>(r as Record<string, unknown>)!);
    },
    async run(sql: string, params: unknown[] = []): Promise<RunResult> {
      const res = await execTarget.execute({ sql, args: sanitizeArgs(params) });
      return {
        lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : 0,
        changes: res.rowsAffected ?? 0,
      };
    },
  };
}

async function createRawClient(): Promise<Client> {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (tursoUrl) {
    // Use pure-JS HTTP client (@libsql/client/web) so Vercel serverless never loads native sqlite bindings
    const httpUrl = tursoUrl.replace(/^libsql:\/\//i, "https://");
    return createWebClient({
      url: httpUrl,
      authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
    });
  }

  if (process.env.VERCEL) {
    throw new Error(
      "TURSO_DATABASE_URL belum dikonfigurasi di Vercel Environment Variables."
    );
  }

  const dataDir = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const filePath = path.join(dataDir, "stayo.db").replace(/\\/g, "/");
  const { createClient } = await import("@libsql/client");
  return createClient({ url: `file:${filePath}` });
}

export async function getDb(): Promise<DbClient> {
  if (!globalForDb.__stayoLibsqlClient) {
    globalForDb.__stayoLibsqlClient = await createRawClient();
  }

  const client = globalForDb.__stayoLibsqlClient;

  if (!globalForDb.__stayoInitPromise) {
    globalForDb.__stayoInitPromise = initSchemaAndSeed(client).catch((err) => {
      console.error("[Stayo DB Init Error]", err);
      globalForDb.__stayoInitPromise = undefined;
      throw err;
    });
  }
  await globalForDb.__stayoInitPromise;

  const base = wrapExecutor(client);
  return {
    ...base,
    async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      const tx = await client.transaction("write");
      try {
        const result = await fn(wrapExecutor(tx));
        await tx.commit();
        return result;
      } catch (err) {
        try {
          await tx.rollback();
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    },
  };
}

async function initSchemaAndSeed(client: Client) {
  try {
    await client.execute("PRAGMA foreign_keys = ON;");
  } catch {
    // Ignore on remote Turso HTTP endpoints that enforce foreign keys natively
  }

  const ddl = [
    `CREATE TABLE IF NOT EXISTS pengguna (
      id_pengguna INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      username TEXT UNIQUE,
      email TEXT UNIQUE NOT NULL,
      no_hp TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      peran TEXT NOT NULL CHECK (peran IN ('TAMU', 'PENJAGA', 'PETUGAS', 'PEMILIK')),
      email_verified INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS otp_tokens (
      id_otp INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      kode_otp TEXT NOT NULL,
      tujuan TEXT NOT NULL CHECK (tujuan IN ('VERIFY_EMAIL', 'RESET_PASSWORD')),
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS tipe_kamar (
      id_tipe INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_tipe TEXT NOT NULL,
      kapasitas INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS tarif (
      id_tarif INTEGER PRIMARY KEY AUTOINCREMENT,
      id_tipe INTEGER NOT NULL REFERENCES tipe_kamar(id_tipe) ON DELETE CASCADE,
      opsi_tarif TEXT NOT NULL,
      min_tamu INTEGER NOT NULL DEFAULT 1,
      max_tamu INTEGER NOT NULL DEFAULT 5,
      harga_biasa INTEGER NOT NULL,
      harga_musim_libur INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS musim_libur (
      id_musim INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_musim TEXT NOT NULL,
      tgl_mulai TEXT NOT NULL,
      tgl_selesai TEXT NOT NULL,
      id_pengguna INTEGER NOT NULL REFERENCES pengguna(id_pengguna)
    )`,
    `CREATE TABLE IF NOT EXISTS kamar (
      no_kamar TEXT PRIMARY KEY,
      id_tipe INTEGER NOT NULL REFERENCES tipe_kamar(id_tipe),
      nama_kamar TEXT NOT NULL,
      lantai INTEGER NOT NULL DEFAULT 1,
      foto_url TEXT NOT NULL,
      status_kamar TEXT NOT NULL CHECK (status_kamar IN ('Tersedia', 'Dipesan', 'Ditempati', 'Dibersihkan', 'Diperbaiki'))
    )`,
    `CREATE TABLE IF NOT EXISTS pemesanan (
      kode_pemesanan TEXT PRIMARY KEY,
      no_kamar TEXT NOT NULL REFERENCES kamar(no_kamar),
      id_tarif INTEGER NOT NULL REFERENCES tarif(id_tarif),
      id_pengguna INTEGER REFERENCES pengguna(id_pengguna),
      nama_tamu TEXT NOT NULL,
      no_hp TEXT NOT NULL,
      jumlah_tamu INTEGER NOT NULL DEFAULT 1,
      catatan TEXT,
      tgl_checkin TEXT NOT NULL,
      tgl_checkout TEXT NOT NULL,
      jenis_pemesanan TEXT NOT NULL CHECK (jenis_pemesanan IN ('Online', 'Walk-in')),
      total_biaya INTEGER NOT NULL,
      status_pemesanan TEXT NOT NULL CHECK (status_pemesanan IN ('Menunggu Pembayaran', 'Lunas', 'Dibatalkan', 'Selesai')),
      waktu_pesan TEXT NOT NULL,
      batas_bayar TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS pembayaran (
      id_pembayaran INTEGER PRIMARY KEY AUTOINCREMENT,
      kode_pemesanan TEXT NOT NULL REFERENCES pemesanan(kode_pemesanan),
      id_pengguna INTEGER REFERENCES pengguna(id_pengguna),
      jenis_pembayaran TEXT NOT NULL CHECK (jenis_pembayaran IN ('Pelunasan', 'Perpanjangan', 'Refund')),
      metode TEXT NOT NULL,
      jumlah INTEGER NOT NULL,
      id_transaksi_gateway TEXT,
      status_transaksi TEXT NOT NULL CHECK (status_transaksi IN ('Pending', 'Berhasil', 'Gagal', 'Menunggu Refund Manual')),
      rekening_tujuan TEXT,
      waktu_bayar TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS kerusakan (
      id_kerusakan INTEGER PRIMARY KEY AUTOINCREMENT,
      no_kamar TEXT NOT NULL REFERENCES kamar(no_kamar),
      id_pengguna INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
      deskripsi TEXT NOT NULL,
      foto_url TEXT,
      tgl_lapor TEXT NOT NULL,
      status_perbaikan TEXT NOT NULL CHECK (status_perbaikan IN ('Dilaporkan', 'Selesai')),
      tgl_selesai TEXT
    )`,
  ];

  for (const stmt of ddl) {
    await client.execute(stmt);
  }

  try {
    await client.execute("ALTER TABLE kerusakan ADD COLUMN foto_url TEXT");
  } catch {
    // Column already exists
  }

  try {
    await client.execute("ALTER TABLE pengguna ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1");
  } catch {
    // Column already exists
  }

  const exec = wrapExecutor(client);
  const countRow = await exec.queryOne<{ c: number }>("SELECT COUNT(*) as c FROM pengguna");
  if ((countRow?.c ?? 0) > 0) return;

  const adminName = process.env.ADMIN_NAME || "Pemilik Stayo";
  const adminEmail = (process.env.ADMIN_EMAIL || "pemilik@stayo.id").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "stayo123";
  const pw = hashPassword(adminPassword);

  const ownerRes = await exec.run(
    "INSERT INTO pengguna (nama, username, email, no_hp, password, peran, email_verified) VALUES (?, ?, ?, ?, ?, ?, 1)",
    [adminName, "pemilik", adminEmail, "081200000001", pw, "PEMILIK"]
  );
  const idPemilik = ownerRes.lastInsertRowid;

  const tipeKecil = (await exec.run("INSERT INTO tipe_kamar (nama_tipe, kapasitas) VALUES (?, ?)", ["Kecil (Kipas)", 2])).lastInsertRowid;
  const tipeKeluarga = (await exec.run("INSERT INTO tipe_kamar (nama_tipe, kapasitas) VALUES (?, ?)", ["Keluarga", 5])).lastInsertRowid;

  await exec.run(
    "INSERT INTO tarif (id_tipe, opsi_tarif, min_tamu, max_tamu, harga_biasa, harga_musim_libur) VALUES (?, ?, ?, ?, ?, ?)",
    [tipeKecil, "Non-AC", 1, 1, 70000, 100000]
  );
  await exec.run(
    "INSERT INTO tarif (id_tipe, opsi_tarif, min_tamu, max_tamu, harga_biasa, harga_musim_libur) VALUES (?, ?, ?, ?, ?, ?)",
    [tipeKecil, "Non-AC", 2, 2, 100000, 100000]
  );
  await exec.run(
    "INSERT INTO tarif (id_tipe, opsi_tarif, min_tamu, max_tamu, harga_biasa, harga_musim_libur) VALUES (?, ?, ?, ?, ?, ?)",
    [tipeKeluarga, "Non-AC", 1, 5, 150000, 190000]
  );
  await exec.run(
    "INSERT INTO tarif (id_tipe, opsi_tarif, min_tamu, max_tamu, harga_biasa, harga_musim_libur) VALUES (?, ?, ?, ?, ?, ?)",
    [tipeKeluarga, "AC", 1, 5, 200000, 250000]
  );

  await exec.run("INSERT INTO musim_libur (nama_musim, tgl_mulai, tgl_selesai, id_pengguna) VALUES (?, ?, ?, ?)", [
    "Natal & Tahun Baru",
    "2026-12-24",
    "2027-01-02",
    idPemilik,
  ]);
  await exec.run("INSERT INTO musim_libur (nama_musim, tgl_mulai, tgl_selesai, id_pengguna) VALUES (?, ?, ?, ?)", [
    "Libur Lebaran",
    "2027-03-08",
    "2027-03-16",
    idPemilik,
  ]);
  await exec.run("INSERT INTO musim_libur (nama_musim, tgl_mulai, tgl_selesai, id_pengguna) VALUES (?, ?, ?, ?)", [
    "Libur Sekolah",
    "2027-06-26",
    "2027-07-11",
    idPemilik,
  ]);

  const rooms: [string, number, string, number, string][] = [
    ["01", tipeKecil, "Kamar Kecil 01", 1, "/images/kamar-kecil-01.jpg"],
    ["02", tipeKeluarga, "Kamar Besar 02", 1, "/images/kamar-1.jpg"],
    ["03", tipeKeluarga, "Kamar Besar 03", 1, "/images/kamar-besar-04.jpg"],
    ["04", tipeKeluarga, "Kamar Besar 04", 1, "/images/kamar-besar-04.jpg"],
    ["05", tipeKeluarga, "Kamar Besar 05", 2, "/images/kamar-1.jpg"],
    ["06", tipeKeluarga, "Kamar Besar 06", 2, "/images/kamar-besar-04.jpg"],
    ["07", tipeKeluarga, "Kamar Besar 07", 2, "/images/kamar-1.jpg"],
  ];
  for (const r of rooms) {
    await exec.run(
      "INSERT INTO kamar (no_kamar, id_tipe, nama_kamar, lantai, foto_url, status_kamar) VALUES (?, ?, ?, ?, ?, 'Tersedia')",
      r
    );
  }
}

export async function expirePendingBookings(db: DbExecutor): Promise<void> {
  const nowIso = new Date().toISOString();
  const expired = await db.queryAll<{ kode_pemesanan: string; no_kamar: string }>(
    `SELECT kode_pemesanan, no_kamar FROM pemesanan
     WHERE status_pemesanan = 'Menunggu Pembayaran' AND batas_bayar IS NOT NULL AND batas_bayar < ?`,
    [nowIso]
  );

  if (expired.length === 0) return;

  for (const row of expired) {
    await db.run("UPDATE pemesanan SET status_pemesanan = 'Dibatalkan' WHERE kode_pemesanan = ?", [row.kode_pemesanan]);
    await db.run(
      "UPDATE pembayaran SET status_transaksi = 'Gagal' WHERE kode_pemesanan = ? AND status_transaksi = 'Pending'",
      [row.kode_pemesanan]
    );
    const other = await db.queryOne<{ c: number }>(
      "SELECT COUNT(*) as c FROM pemesanan WHERE no_kamar = ? AND status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')",
      [row.no_kamar]
    );
    if ((other?.c ?? 0) === 0) {
      await db.run("UPDATE kamar SET status_kamar = 'Tersedia' WHERE no_kamar = ? AND status_kamar = 'Dipesan'", [
        row.no_kamar,
      ]);
    }
  }
}

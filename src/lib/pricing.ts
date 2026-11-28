import type { DbExecutor } from "./db";

export interface NightRateDetail {
  date: string;
  isHoliday: boolean;
  holidayName: string | null;
  rate: number;
}

export interface PriceQuote {
  idTarif: number;
  opsiTarif: "AC" | "Non-AC";
  nights: number;
  baseRate: number;
  totalBiaya: number;
  hasHolidayRate: boolean;
  breakdown: NightRateDetail[];
}

export function formatRupiah(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return amount < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return "-";
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function diffNights(checkIn: string, checkOut: string): number {
  const a = new Date(`${checkIn}T00:00:00Z`).getTime();
  const b = new Date(`${checkOut}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function isValidDateRange(checkIn: string, checkOut: string): { ok: boolean; error?: string; nights: number } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut)) {
    return { ok: false, error: "Format tanggal tidak valid.", nights: 0 };
  }
  const nights = diffNights(checkIn, checkOut);
  if (!Number.isFinite(nights) || nights <= 0) {
    return { ok: false, error: "Tanggal check-out harus lebih dari tanggal check-in (minimal 1 malam).", nights: 0 };
  }
  if (nights > 30) {
    return { ok: false, error: "Maksimal pemesanan daring adalah 30 malam.", nights: 0 };
  }
  return { ok: true, nights };
}

export async function calculateStayPrice(
  db: DbExecutor,
  idTipe: number,
  opsi: "AC" | "Non-AC",
  guests: number,
  checkIn: string,
  checkOut: string
): Promise<PriceQuote | null> {
  const effectiveOpsi: "AC" | "Non-AC" = idTipe === 1 ? "Non-AC" : opsi;
  const g = Math.max(1, guests);

  const tarif = await db.queryOne<{
    id_tarif: number;
    opsi_tarif: "AC" | "Non-AC";
    harga_biasa: number;
    harga_musim_libur: number;
  }>(
    `SELECT id_tarif, opsi_tarif, harga_biasa, harga_musim_libur FROM tarif
     WHERE id_tipe = ? AND opsi_tarif = ? AND ? BETWEEN min_tamu AND max_tamu
     LIMIT 1`,
    [idTipe, effectiveOpsi, g]
  );

  const fallbackTarif =
    tarif ||
    (await db.queryOne<{
      id_tarif: number;
      opsi_tarif: "AC" | "Non-AC";
      harga_biasa: number;
      harga_musim_libur: number;
    }>("SELECT id_tarif, opsi_tarif, harga_biasa, harga_musim_libur FROM tarif WHERE id_tipe = ? LIMIT 1", [idTipe]));

  if (!fallbackTarif) return null;

  const holidays = await db.queryAll<{ nama_musim: string; tgl_mulai: string; tgl_selesai: string }>(
    "SELECT nama_musim, tgl_mulai, tgl_selesai FROM musim_libur"
  );

  const nights = diffNights(checkIn, checkOut);
  const breakdown: NightRateDetail[] = [];
  let total = 0;
  let hasHoliday = false;

  const startMs = new Date(`${checkIn}T00:00:00Z`).getTime();
  for (let i = 0; i < nights; i++) {
    const dt = new Date(startMs + i * 86400000).toISOString().slice(0, 10);
    const hol = holidays.find((h) => dt >= h.tgl_mulai && dt <= h.tgl_selesai);
    const rate = hol ? fallbackTarif.harga_musim_libur : fallbackTarif.harga_biasa;
    if (hol) hasHoliday = true;
    total += rate;
    breakdown.push({
      date: dt,
      isHoliday: Boolean(hol),
      holidayName: hol ? hol.nama_musim : null,
      rate,
    });
  }

  return {
    idTarif: fallbackTarif.id_tarif,
    opsiTarif: fallbackTarif.opsi_tarif,
    nights,
    baseRate: fallbackTarif.harga_biasa,
    totalBiaya: total,
    hasHolidayRate: hasHoliday,
    breakdown,
  };
}

export async function isRoomAvailable(
  db: DbExecutor,
  noKamar: string,
  checkIn: string,
  checkOut: string,
  excludeKode?: string
): Promise<{ available: boolean; reason?: string; conflictCode?: string }> {
  const room = await db.queryOne<{ no_kamar: string; status_kamar: string }>(
    "SELECT no_kamar, status_kamar FROM kamar WHERE no_kamar = ?",
    [noKamar]
  );

  if (!room) return { available: false, reason: "Kamar tidak ditemukan." };
  if (room.status_kamar === "Diperbaiki") {
    return { available: false, reason: `Kamar ${noKamar} sedang berstatus Diperbaiki dan tidak dapat dipesan.` };
  }

  const conflict = excludeKode
    ? await db.queryOne<{ kode_pemesanan: string; tgl_checkin: string; tgl_checkout: string }>(
        `SELECT kode_pemesanan, tgl_checkin, tgl_checkout FROM pemesanan
         WHERE no_kamar = ? AND kode_pemesanan != ?
           AND status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')
           AND tgl_checkin < ? AND tgl_checkout > ?
         LIMIT 1`,
        [noKamar, excludeKode, checkOut, checkIn]
      )
    : await db.queryOne<{ kode_pemesanan: string; tgl_checkin: string; tgl_checkout: string }>(
        `SELECT kode_pemesanan, tgl_checkin, tgl_checkout FROM pemesanan
         WHERE no_kamar = ?
           AND status_pemesanan IN ('Menunggu Pembayaran', 'Lunas')
           AND tgl_checkin < ? AND tgl_checkout > ?
         LIMIT 1`,
        [noKamar, checkOut, checkIn]
      );

  if (conflict) {
    return {
      available: false,
      conflictCode: conflict.kode_pemesanan,
      reason: `Kamar ${noKamar} tidak tersedia pada ${formatDateId(checkIn)} – ${formatDateId(checkOut)} karena sudah dipesan (${conflict.kode_pemesanan}).`,
    };
  }

  return { available: true };
}

/** R-05: Free cancellation >= 24 hours before 13:00 WIB on check-in date */
export function canFreeCancel(tglCheckin: string): { allowed: boolean; hoursLeft: number; deadlineIso: string } {
  const checkinMs = new Date(`${tglCheckin}T13:00:00+07:00`).getTime();
  const deadlineMs = checkinMs - 24 * 3600 * 1000;
  const nowMs = Date.now();
  const hoursLeft = Math.round(((checkinMs - nowMs) / 3600000) * 10) / 10;
  return {
    allowed: nowMs <= deadlineMs,
    hoursLeft,
    deadlineIso: new Date(deadlineMs).toISOString(),
  };
}

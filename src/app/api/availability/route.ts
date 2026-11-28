import { NextRequest, NextResponse } from "next/server";
import { getDb, expirePendingBookings, todayWib, addDays } from "@/lib/db";
import { calculateStayPrice, isRoomAvailable, isValidDateRange } from "@/lib/pricing";

export async function GET(req: NextRequest) {
  const db = await getDb();
  await expirePendingBookings(db);

  const sp = req.nextUrl.searchParams;
  const defaultIn = todayWib();
  const defaultOut = addDays(defaultIn, 1);

  const checkIn = sp.get("checkIn") || defaultIn;
  const checkOut = sp.get("checkOut") || defaultOut;
  const guests = Math.max(1, Math.min(5, Number(sp.get("guests") || 2)));
  const opsiParam = (sp.get("opsi") || "SEMUA").toUpperCase();
  const opsi: "AC" | "Non-AC" = opsiParam === "AC" ? "AC" : "Non-AC";

  const valid = isValidDateRange(checkIn, checkOut);
  if (!valid.ok) {
    return NextResponse.json({ error: valid.error, availableRooms: [], allDoors: [] }, { status: 400 });
  }

  const rooms = await db.queryAll<{
    no_kamar: string;
    id_tipe: number;
    nama_kamar: string;
    lantai: number;
    foto_url: string;
    status_kamar: string;
    nama_tipe: string;
    kapasitas: number;
  }>(
    `SELECT k.no_kamar, k.id_tipe, k.nama_kamar, k.lantai, k.foto_url, k.status_kamar,
            t.nama_tipe, t.kapasitas
     FROM kamar k
     JOIN tipe_kamar t ON t.id_tipe = k.id_tipe
     ORDER BY k.no_kamar ASC`
  );

  const allDoors = await Promise.all(
    rooms.map(async (rm) => {
      const avail = await isRoomAvailable(db, rm.no_kamar, checkIn, checkOut);
      const fitsGuests = guests <= rm.kapasitas;
      const opsiMatches =
        opsiParam === "SEMUA" ||
        (opsiParam === "KECIL" && rm.id_tipe === 1) ||
        (opsiParam === "AC" && rm.id_tipe === 2) ||
        (opsiParam === "NON-AC" && (rm.id_tipe === 1 || rm.id_tipe === 2));

      const quote = await calculateStayPrice(
        db,
        rm.id_tipe,
        rm.id_tipe === 1 ? "Non-AC" : opsi,
        guests,
        checkIn,
        checkOut
      );
      const quoteAc =
        rm.id_tipe === 2 ? await calculateStayPrice(db, rm.id_tipe, "AC", guests, checkIn, checkOut) : null;
      const quoteNonAc = await calculateStayPrice(db, rm.id_tipe, "Non-AC", guests, checkIn, checkOut);

      return {
        ...rm,
        available: avail.available && fitsGuests,
        unavailableReason: !avail.available
          ? avail.reason
          : !fitsGuests
            ? `Kapasitas maksimal kamar ${rm.kapasitas} orang.`
            : null,
        matchesFilter: opsiMatches,
        quote,
        priceNonAc: quoteNonAc?.totalBiaya ?? 0,
        priceAc: quoteAc?.totalBiaya ?? null,
      };
    })
  );

  const availableRooms = allDoors.filter((r) => r.available && r.matchesFilter);

  return NextResponse.json({
    checkIn,
    checkOut,
    nights: valid.nights,
    guests,
    opsi: opsiParam,
    availableRooms,
    allDoors,
  });
}

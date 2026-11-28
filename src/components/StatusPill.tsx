import React from "react";

const ROOM_STYLES: Record<string, string> = {
  Tersedia: "bg-[#DDF1E3] text-[#2E7A52] border-[#7BC8A0]/50",
  Dipesan: "bg-[#DCEAF8] text-[#2D5F99] border-[#5B8FD1]/40",
  Ditempati: "bg-[#111111] text-[#F7FA8C] border-[#111111]",
  Dibersihkan: "bg-[#FBF0C4] text-[#86680A] border-[#E9C437]/50",
  Diperbaiki: "bg-[#F6E3DC] text-[#B5523B] border-[#E2B5A7]",
};

const BOOKING_STYLES: Record<string, string> = {
  Lunas: "bg-[#DDF1E3] text-[#2E7A52] border-[#7BC8A0]/50",
  "Menunggu Pembayaran": "bg-[#FBF0C4] text-[#86680A] border-[#E9C437]/60",
  Dibatalkan: "bg-[#F6E3DC] text-[#B5523B] border-[#E2B5A7]",
  Selesai: "bg-[#EAE5DC] text-[#6B5E52] border-[#D9CEB8]",
};

export function RoomStatusPill({ status }: { status: string }) {
  const cls = ROOM_STYLES[status] || "bg-[#F3ECDD] text-[#6B5E52] border-[#E6DEC8]";
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />
      {status}
    </span>
  );
}

export function BookingStatusPill({ status }: { status: string }) {
  const cls = BOOKING_STYLES[status] || "bg-[#F3ECDD] text-[#6B5E52] border-[#E6DEC8]";
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />
      {status}
    </span>
  );
}

import React from "react";
import Link from "next/link";

export interface DoorSummary {
  no_kamar: string;
  id_tipe: number;
  status_kamar: string;
  available?: boolean;
}

export function SevenDoorsPanel({
  doors,
  selectedDoor,
  onSelectDoor,
  linkBase,
  dark = true,
}: {
  doors: DoorSummary[];
  selectedDoor?: string;
  onSelectDoor?: (no: string) => void;
  linkBase?: string;
  dark?: boolean;
}) {
  const readyCount = doors.filter((d) => (d.available !== undefined ? d.available : d.status_kamar === "Tersedia")).length;

  return (
    <div
      className={`rounded-2xl p-5 border ${
        dark
          ? "bg-[#141412]/90 border-white/15 text-white shadow-2xl"
          : "bg-[#FFFDF8] border-[#E6DEC8] text-[#111111] shadow-sm"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <span className={`text-[11px] font-bold tracking-[0.12em] uppercase ${dark ? "text-[#F7FA8C]" : "text-[#8A7D70]"}`}>
          7 PINTU STAYO · HARI INI
        </span>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
            dark
              ? "bg-[#1D3326] border-[#407E5B] text-[#7BC8A0]"
              : "bg-[#DDF1E3] border-[#7BC8A0] text-[#2E7A52]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          {readyCount} pintu tersedia
        </span>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {doors.map((d) => {
          const isAvail = d.available !== undefined ? d.available : d.status_kamar === "Tersedia";
          const isSel = selectedDoor === d.no_kamar;
          const subLabel =
            d.available !== undefined
              ? isAvail
                ? d.id_tipe === 1
                  ? "Kecil"
                  : "Siap"
                : d.status_kamar === "Diperbaiki"
                  ? "Rusak"
                  : "Penuh"
              : d.status_kamar;

          const cardInner = (
            <div className="flex flex-col items-center gap-1.5 group">
              <div
                className={`w-full h-16 sm:h-[72px] arch-frame flex items-center justify-center border transition-all font-display text-xl font-bold ${
                  isSel
                    ? "bg-[#F7FA8C] text-[#111111] border-[#F7FA8C] scale-[1.03]"
                    : dark
                      ? isAvail
                        ? "bg-[#1F1F1C] text-[#F7FA8C] border-[#F7FA8C]/70 group-hover:bg-[#F7FA8C] group-hover:text-[#111111]"
                        : "bg-[#191917] text-[#6F6A62] border-[#2E2D29]"
                      : isAvail
                        ? "bg-[#DDF1E3] text-[#2E7A52] border-[#7BC8A0] group-hover:bg-[#111111] group-hover:text-[#F7FA8C]"
                        : d.status_kamar === "Dipesan"
                          ? "bg-[#DCEAF8] text-[#2D5F99] border-[#5B8FD1]/50"
                          : d.status_kamar === "Ditempati"
                            ? "bg-[#111111] text-[#F7FA8C] border-[#111111]"
                            : d.status_kamar === "Dibersihkan"
                              ? "bg-[#FBF0C4] text-[#86680A] border-[#E9C437]"
                              : "bg-[#F6E3DC] text-[#B5523B] border-[#E2B5A7]"
                }`}
              >
                {d.no_kamar}
              </div>
              <span
                className={`text-[10px] truncate max-w-full ${
                  dark ? (isAvail ? "text-[#EAE5DC] font-semibold" : "text-[#8A8277]") : "text-[#6B5E52] font-medium"
                }`}
              >
                {subLabel}
              </span>
            </div>
          );

          if (onSelectDoor) {
            return (
              <button
                key={d.no_kamar}
                type="button"
                onClick={() => onSelectDoor(d.no_kamar)}
                className="text-left cursor-pointer"
              >
                {cardInner}
              </button>
            );
          }

          if (linkBase) {
            return (
              <Link key={d.no_kamar} href={`${linkBase}${d.no_kamar}`}>
                {cardInner}
              </Link>
            );
          }

          return <div key={d.no_kamar}>{cardInner}</div>;
        })}
      </div>

      <div
        className={`mt-4 pt-3 border-t text-[11px] font-medium ${
          dark ? "border-[#2B2A26] text-[#B8B0A4]" : "border-[#E6DEC8] text-[#6B5E52]"
        }`}
      >
        Kecil Kipas Rp70rb–100rb · Keluarga Non-AC Rp150rb · Keluarga AC Rp200rb
      </div>
    </div>
  );
}

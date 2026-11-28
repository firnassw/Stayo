"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];
const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const MAX_GUESTS = 5;

// Parse as UTC so server and browser render the same day regardless of timezone.
function parseDate(value: string) {
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "2026-11-28" → { dm: "28 NOV", day: "Sabtu" } */
export function shortDate(value: string) {
  const d = parseDate(value.slice(0, 10));
  if (!d) return { dm: value, day: "" };
  return { dm: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`, day: DAYS[d.getUTCDay()] };
}

export function countNights(checkIn: string, checkOut: string) {
  const a = parseDate(checkIn);
  const b = parseDate(checkOut);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function DateTile({
  label,
  hint,
  value,
  min,
  onChange,
  alignRight = false,
  dark = false,
}: {
  label: string;
  hint: string;
  value: string;
  min?: string;
  onChange: (v: string) => void;
  alignRight?: boolean;
  dark?: boolean;
}) {
  const d = parseDate(value);
  return (
    <label
      className={`relative block rounded-2xl px-4 py-3 cursor-pointer transition-colors focus-within:ring-2 ${
        dark
          ? "bg-white/[0.06] border border-white/10 hover:bg-white/10 focus-within:ring-[#F7FA8C]"
          : "bg-[#F6F0E3] hover:bg-[#EFE6D3] focus-within:ring-[#111111]"
      } ${alignRight ? "text-right" : ""}`}
    >
      <span className={`block text-[10.5px] font-bold tracking-[0.12em] uppercase ${dark ? "text-[#9E9689]" : "text-[#8A7D70]"}`}>
        {label}
      </span>
      <span
        className={`block font-display text-3xl font-bold leading-none mt-1 tabular-nums ${dark ? "text-white" : "text-[#111111]"}`}
      >
        {d ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` : "Pilih"}
      </span>
      <span className={`block text-xs font-medium mt-1 ${dark ? "text-[#C8C1B5]" : "text-[#6B5E52]"}`}>
        {d ? DAYS[d.getUTCDay()] : "tanggal"} · {hint}
      </span>
      <input
        type="date"
        aria-label={`Tanggal ${label.toLowerCase()}`}
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => e.currentTarget.showPicker?.()}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </label>
  );
}

export function NightsBadge({ nights, dark = false }: { nights: number; dark?: boolean }) {
  return (
    <div
      aria-live="polite"
      className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wide whitespace-nowrap border-4 pointer-events-none ${
        dark ? "bg-[#F7FA8C] text-[#111111] border-[#111111]" : "bg-[#111111] text-[#F7FA8C] border-[#FFFDF8]"
      }`}
    >
      {nights > 0 ? `${nights} MALAM` : "—"}
    </div>
  );
}

export function TicketDates({
  checkIn,
  checkOut,
  dark = false,
  size = "md",
}: {
  checkIn: string;
  checkOut: string;
  dark?: boolean;
  size?: "md" | "lg";
}) {
  const a = shortDate(checkIn);
  const b = shortDate(checkOut);
  const nights = countNights(checkIn.slice(0, 10), checkOut.slice(0, 10));
  const main = `${dark ? "text-white" : "text-[#111111]"} ${size === "lg" ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"}`;
  const sub = dark ? "text-[#9E9689]" : "text-[#8A7D70]";
  const line = dark ? "border-white/20" : "border-[#D9CEB8]";
  return (
    <div className="flex items-center gap-3">
      <div>
        <div className={`font-display font-bold leading-none ${main}`}>{a.dm}</div>
        <div className={`text-[11px] font-medium mt-1 ${sub}`}>{a.day} · 13.00</div>
      </div>
      <div className="flex-1 flex items-center gap-1.5 min-w-8">
        <span className={`flex-1 border-t-2 border-dashed ${line}`} />
        <span
          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            dark ? "bg-[#F7FA8C] text-[#111111]" : "bg-[#111111] text-[#F7FA8C]"
          }`}
        >
          {nights > 0 ? `${nights} MLM` : "—"}
        </span>
        <span className={`flex-1 border-t-2 border-dashed ${line}`} />
      </div>
      <div className="text-right">
        <div className={`font-display font-bold leading-none ${main}`}>{b.dm}</div>
        <div className={`text-[11px] font-medium mt-1 ${sub}`}>{b.day} · 12.00</div>
      </div>
    </div>
  );
}

export function GuestStepper({
  value,
  onChange,
  dark = false,
  max = MAX_GUESTS,
}: {
  value: number;
  onChange: (v: number) => void;
  dark?: boolean;
  max?: number;
}) {
  const btn = `w-9 h-9 rounded-full border flex items-center justify-center disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer ${
    dark
      ? "border-white/15 bg-white/5 text-white hover:bg-[#F7FA8C] hover:text-[#111111] hover:border-[#F7FA8C]"
      : "border-[#D9CEB8] bg-[#FFFDF8] text-[#111111] hover:bg-[#111111] hover:text-[#F7FA8C] hover:border-[#111111]"
  }`;
  return (
    <div
      className={`rounded-2xl px-4 py-3 flex items-center justify-between gap-3 ${
        dark ? "bg-white/[0.06] border border-white/10" : "bg-[#F6F0E3]"
      }`}
    >
      <div>
        <div className={`text-[10.5px] font-bold tracking-[0.12em] uppercase ${dark ? "text-[#9E9689]" : "text-[#8A7D70]"}`}>
          Tamu
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className={`font-display text-3xl font-bold leading-none tabular-nums ${dark ? "text-white" : "text-[#111111]"}`}>
            {value}
          </span>
          <span className={`text-xs font-semibold ${dark ? "text-[#C8C1B5]" : "text-[#6B5E52]"}`}>orang</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Kurangi tamu"
          disabled={value <= 1}
          onClick={() => onChange(Math.max(1, value - 1))}
          className={btn}
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Tambah tamu"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className={btn}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BedDouble, CheckCircle2, Clock, History, QrCode, Users } from "lucide-react";
import { GuestNavbar } from "./GuestNavbar";
import { BookingStatusPill } from "./StatusPill";
import { StayoArchMark } from "./StayoLogo";
import { TicketDates } from "./BookingFields";
import { formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface BookingSummary {
  kode_pemesanan: string;
  no_kamar: string;
  nama_kamar: string;
  nama_tipe: string;
  opsi_tarif: string;
  foto_url: string;
  lantai: number;
  tgl_checkin: string;
  tgl_checkout: string;
  jumlah_tamu: number;
  total_biaya: number;
  status_pemesanan: string;
}

type TabKey = "AKTIF" | "PENDING" | "RIWAYAT";

const EMPTY_COPY: Record<TabKey, { title: string; body: string }> = {
  AKTIF: {
    title: "BELUM ADA KAMAR YANG MENUNGGUMU",
    body: "Pilih satu dari 7 pintu Stayo, bayar online, dan e-tiketmu langsung muncul di sini.",
  },
  PENDING: {
    title: "TIDAK ADA TAGIHAN TERTUNDA",
    body: "Semua pesananmu sudah beres. Pesanan yang belum dibayar akan tampil di sini selama 10 menit.",
  },
  RIWAYAT: {
    title: "RIWAYAT MASIH KOSONG",
    body: "Pesanan yang sudah selesai atau dibatalkan akan tersimpan di sini.",
  },
};

export function PesananListClient({
  user,
  bookings,
}: {
  user: SessionUser;
  bookings: BookingSummary[];
}) {
  const activeList = bookings.filter((b) => b.status_pemesanan === "Lunas");
  const pendingList = bookings.filter((b) => b.status_pemesanan === "Menunggu Pembayaran");
  const historyList = bookings.filter((b) => ["Selesai", "Dibatalkan"].includes(b.status_pemesanan));

  // Open on the first tab that has something in it.
  const [tab, setTab] = useState<TabKey>(
    pendingList.length && !activeList.length ? "PENDING" : !activeList.length && historyList.length ? "RIWAYAT" : "AKTIF"
  );

  const shown = tab === "AKTIF" ? activeList : tab === "PENDING" ? pendingList : historyList;
  const heroBooking = activeList[0];
  const firstName = user.nama.split(" ")[0];

  const tabs = [
    { key: "AKTIF" as const, label: "Aktif / Lunas", count: activeList.length, icon: CheckCircle2 },
    { key: "PENDING" as const, label: "Menunggu bayar", count: pendingList.length, icon: Clock },
    { key: "RIWAYAT" as const, label: "Riwayat", count: historyList.length, icon: History },
  ];

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-24 md:pb-12">
      <GuestNavbar user={user} variant="light" />

      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {/* Dark header with stat tabs */}
        <section className="relative overflow-hidden bg-[#111111] text-white rounded-[28px] p-5 sm:p-7 shadow-xl">
          <img
            src="/images/hero-login.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(110deg, rgba(17,17,17,0.97) 40%, rgba(17,17,17,0.7) 100%)" }}
          />

          <div className="relative space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[#F7FA8C] text-[11px] font-bold tracking-[0.14em] uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#F7FA8C]" />
                  Pesanan saya
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[0.95] mt-2 uppercase">
                  Halo, <span className="text-[#F7FA8C]">{firstName}</span>
                </h1>
                <p className="text-xs sm:text-sm text-[#C8C1B5] mt-2">
                  {bookings.length === 0
                    ? "Belum ada pesanan. Pintu mana yang mau kamu buka duluan?"
                    : `${bookings.length} pesanan tersimpan di akunmu.`}
                </p>
              </div>
              <Link
                href="/kamar"
                className="group self-start sm:self-auto inline-flex items-center gap-2 pl-5 pr-1.5 py-1.5 rounded-full bg-[#F7FA8C] text-[#111111] text-sm font-bold hover:bg-[#EEF272] transition-colors"
              >
                <BedDouble className="w-4 h-4" /> Pesan kamar baru
                <span className="w-8 h-8 rounded-full bg-[#111111] text-[#F7FA8C] flex items-center justify-center transition-transform group-hover:rotate-45">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </Link>
            </div>

            <div role="tablist" aria-label="Status pesanan" className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {tabs.map((t) => {
                const active = tab === t.key;
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.key)}
                    className={`text-left rounded-2xl px-3 sm:px-4 py-3 transition-colors cursor-pointer ${
                      active
                        ? "bg-[#F7FA8C] text-[#111111]"
                        : "bg-white/[0.06] border border-white/10 text-white hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] sm:text-[10.5px] font-bold tracking-[0.1em] uppercase leading-tight ${
                          active ? "text-[#4A4238]" : "text-[#9E9689]"
                        }`}
                      >
                        {t.label}
                      </span>
                      <Icon className={`hidden sm:block w-4 h-4 shrink-0 ${active ? "text-[#111111]" : "text-[#9E9689]"}`} />
                    </div>
                    <div className="font-display text-4xl sm:text-5xl font-bold leading-none mt-1.5 tabular-nums">{t.count}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Digital keycard for the current paid stay */}
        {heroBooking && tab === "AKTIF" && (
          <section className="relative bg-[#FFFDF8] border border-[#E6DEC8] rounded-[28px] overflow-hidden shadow-[0_14px_34px_rgba(17,17,17,0.08)] grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-4 relative h-48 md:h-auto bg-[#111111]">
              <img src={heroBooking.foto_url} alt={heroBooking.nama_kamar} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/85 to-transparent" />
              <div className="absolute bottom-4 left-5 text-[#F7FA8C] leading-none">
                <span className="block text-[10px] font-bold tracking-[0.2em] text-white/80">PINTU</span>
                <span className="block font-display text-6xl font-bold">{heroBooking.no_kamar}</span>
              </div>
            </div>
            <div className="md:col-span-8 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111111] text-[#F7FA8C] text-[10px] font-bold tracking-[0.14em] uppercase">
                  <StayoArchMark className="w-3.5 h-3.5" color="#F7FA8C" /> Digital keycard aktif
                </span>
                <span className="text-xs font-bold tracking-wider text-[#8A7D70]">{heroBooking.kode_pemesanan}</span>
              </div>
              <div>
                <h2 className="font-display text-3xl font-bold text-[#111111] leading-none">{heroBooking.nama_kamar}</h2>
                <p className="text-xs text-[#6B5E52] mt-1">
                  {heroBooking.nama_tipe} · {heroBooking.opsi_tarif} · {heroBooking.jumlah_tamu} tamu · Lantai {heroBooking.lantai}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F6F0E3] p-4">
                <TicketDates checkIn={heroBooking.tgl_checkin} checkOut={heroBooking.tgl_checkout} />
              </div>
              <Link
                href={`/pesanan/${heroBooking.kode_pemesanan}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#111111] text-[#F7FA8C] text-sm font-bold hover:bg-[#23221F] transition-colors"
              >
                <QrCode className="w-4 h-4" /> Buka bukti &amp; e-tiket
              </Link>
            </div>
          </section>
        )}

        {/* List or empty state */}
        {shown.length === 0 ? (
          <section className="relative overflow-hidden bg-[#FFFDF8] border border-[#E6DEC8] rounded-[28px] px-6 py-12 text-center">
            <div className="flex justify-center items-end gap-1.5 sm:gap-2 mb-6" aria-hidden="true">
              {["01", "02", "03", "04", "05", "06", "07"].map((n, i) => (
                <div
                  key={n}
                  className={`w-8 sm:w-10 rounded-t-full rounded-b-md flex items-end justify-center pb-1 font-display text-xs sm:text-sm font-bold ${
                    i === 3
                      ? "h-14 sm:h-16 bg-[#111111] text-[#F7FA8C]"
                      : "h-11 sm:h-12 border-2 border-dashed border-[#D9CEB8] text-[#C4B8A6]"
                  }`}
                >
                  {n}
                </div>
              ))}
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">{EMPTY_COPY[tab].title}</h3>
            <p className="text-sm text-[#6B5E52] max-w-md mx-auto mt-2">{EMPTY_COPY[tab].body}</p>
            <Link
              href="/kamar"
              className="group inline-flex items-center gap-2 mt-6 pl-5 pr-1.5 py-1.5 rounded-full bg-[#111111] text-white text-sm font-bold hover:bg-[#23221F] transition-colors"
            >
              Lihat kamar tersedia
              <span className="w-8 h-8 rounded-full bg-[#F7FA8C] text-[#111111] flex items-center justify-center transition-transform group-hover:rotate-45">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </Link>
          </section>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {shown.map((b) => {
              const pending = b.status_pemesanan === "Menunggu Pembayaran";
              const muted = b.status_pemesanan === "Dibatalkan";
              return (
                <Link
                  key={b.kode_pemesanan}
                  href={pending ? `/bayar/${b.kode_pemesanan}` : `/pesanan/${b.kode_pemesanan}`}
                  className={`group bg-[#FFFDF8] border rounded-[28px] overflow-hidden flex flex-col shadow-sm hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(17,17,17,0.1)] transition duration-300 ${
                    pending ? "border-[#E8C77A]" : "border-[#E6DEC8]"
                  }`}
                >
                  <div className="flex gap-4 p-4 sm:p-5">
                    <div className="relative w-20 h-24 sm:w-24 sm:h-28 shrink-0 arch-frame overflow-hidden bg-[#111111]">
                      <img
                        src={b.foto_url}
                        alt={b.nama_kamar}
                        className={`w-full h-full object-cover ${muted ? "grayscale opacity-70" : ""}`}
                      />
                      <span className="absolute bottom-1.5 inset-x-0 text-center font-display text-xl font-bold text-[#F7FA8C] drop-shadow">
                        {b.no_kamar}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold tracking-wider text-[#8A7D70]">{b.kode_pemesanan}</span>
                        <BookingStatusPill status={b.status_pemesanan} />
                      </div>
                      <h3 className="font-bold text-base text-[#111111] truncate">{b.nama_kamar}</h3>
                      <p className="text-xs text-[#6B5E52] flex items-center gap-1.5">
                        {b.opsi_tarif} · <Users className="w-3.5 h-3.5" /> {b.jumlah_tamu} tamu
                      </p>
                    </div>
                  </div>

                  <div className="px-4 sm:px-5 pb-4">
                    <TicketDates checkIn={b.tgl_checkin} checkOut={b.tgl_checkout} />
                  </div>

                  {/* Perforated tear line */}
                  <div className="relative h-0 border-t-2 border-dashed border-[#E6DEC8] mx-5">
                    <span className="absolute -left-[30px] -top-[11px] w-5 h-5 rounded-full bg-[#FBF7EF] border border-[#E6DEC8]" />
                    <span className="absolute -right-[30px] -top-[11px] w-5 h-5 rounded-full bg-[#FBF7EF] border border-[#E6DEC8]" />
                  </div>

                  <div
                    className={`mt-auto px-4 sm:px-5 py-4 flex items-center justify-between gap-3 transition-colors ${
                      pending ? "bg-[#FFF6DD]" : "group-hover:bg-[#F7FA8C]"
                    }`}
                  >
                    <div>
                      <div className="text-[10.5px] font-bold tracking-[0.12em] text-[#8A7D70] uppercase">Total</div>
                      <div className="font-display text-2xl font-bold text-[#111111] leading-none">
                        {formatRupiah(b.total_biaya)}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 pl-4 pr-1.5 py-1.5 rounded-full text-xs font-bold ${
                        pending ? "bg-[#111111] text-[#F7FA8C]" : "bg-[#111111] text-white"
                      }`}
                    >
                      {pending ? "Bayar sekarang" : "Detail & bukti"}
                      <span className="w-7 h-7 rounded-full bg-[#F7FA8C] text-[#111111] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

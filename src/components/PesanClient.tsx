"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Fan,
  Lock,
  MessageSquare,
  Phone,
  ShieldCheck,
  Snowflake,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { GuestNavbar } from "./GuestNavbar";
import { StayoArchMark } from "./StayoLogo";
import { DateTile, GuestStepper, NightsBadge, TicketDates, countNights } from "./BookingFields";
import { formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";
import type { RoomDetailData } from "./KamarDetailClient";

const inputCls =
  "w-full bg-transparent text-sm font-semibold text-[#111111] placeholder:text-[#B5A898] placeholder:font-medium focus:outline-none";

function SectionTitle({ n, title }: { n: number; title: string }) {
  return (
    <legend className="flex items-center gap-2.5 mb-3">
      <span className="w-7 h-7 rounded-full bg-[#111111] text-[#F7FA8C] font-display text-sm font-bold flex items-center justify-center">
        {n}
      </span>
      <span className="font-display text-xl font-bold text-[#111111] uppercase tracking-wide">{title}</span>
    </legend>
  );
}

function Field({
  icon: Icon,
  label,
  hint,
  children,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-start gap-3 rounded-2xl bg-[#F6F0E3] px-4 py-3 border-2 border-transparent focus-within:border-[#111111] focus-within:bg-[#FFFDF8] transition-colors cursor-text">
      <Icon className="w-4 h-4 mt-1 text-[#8A7D70] shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[10.5px] font-bold tracking-[0.12em] text-[#8A7D70] uppercase">{label}</span>
          <span className="text-[10.5px] text-[#A89A8B] truncate">{hint}</span>
        </span>
        {children}
      </span>
    </label>
  );
}

export function PesanClient({
  user,
  room,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  initialOpsi,
}: {
  user: SessionUser;
  room: RoomDetailData;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  initialOpsi: "AC" | "Non-AC";
}) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(Math.min(room.kapasitas, Math.max(1, initialGuests)));
  const [opsi, setOpsi] = useState<"AC" | "Non-AC">(room.id_tipe === 1 ? "Non-AC" : initialOpsi);
  const [namaTamu, setNamaTamu] = useState(user.nama);
  const [noHp, setNoHp] = useState(user.no_hp);
  const [catatan, setCatatan] = useState("");
  const [nights, setNights] = useState(1);
  const [totalBiaya, setTotalBiaya] = useState(0);
  const [prices, setPrices] = useState<{ nonAc: number; ac: number | null }>({ nonAc: 0, ac: null });
  const [hasHoliday, setHasHoliday] = useState(false);
  const [conflictModal, setConflictModal] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=${opsi}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || "Rentang tanggal tidak valid.");
          return;
        }
        setError("");
        setNights(data.nights || 1);
        const door = (data.allDoors || []).find((d: { no_kamar: string }) => d.no_kamar === room.no_kamar);
        if (door) {
          setTotalBiaya(opsi === "AC" && door.priceAc != null ? door.priceAc : door.priceNonAc);
          setPrices({ nonAc: door.priceNonAc, ac: door.priceAc ?? null });
          setHasHoliday(Boolean(door.quote?.hasHolidayRate));
        }
      } catch {
        if (!cancelled) setError("Gagal menghitung total biaya.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [checkIn, checkOut, guests, opsi, room.no_kamar]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          no_kamar: room.no_kamar,
          opsi,
          jumlah_tamu: guests,
          tgl_checkin: checkIn,
          tgl_checkout: checkOut,
          nama_tamu: namaTamu,
          no_hp: noHp,
          catatan,
        }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setConflictModal(data.error || `Kamar ${room.no_kamar} baru saja dipesan oleh tamu lain pada tanggal tersebut.`);
      } else if (!res.ok) {
        setError(data.error || "Gagal membuat pemesanan.");
      } else {
        router.push(`/bayar/${data.kode_pemesanan}`);
      }
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-24 md:pb-12">
      <GuestNavbar user={user} variant="light" />

      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            href={`/kamar/${room.no_kamar}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&opsi=${opsi}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B5E52] hover:text-[#111111]"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke detail kamar
          </Link>

          {/* 3-step progress */}
          <ol className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold" aria-label="Langkah pemesanan">
            {[
              { n: 1, label: "Pilih kamar", state: "done" },
              { n: 2, label: "Data & konfirmasi", state: "current" },
              { n: 3, label: "Pembayaran", state: "todo" },
            ].map((s, i) => (
              <li key={s.n} className="flex items-center gap-2" aria-current={s.state === "current" ? "step" : undefined}>
                {i > 0 && <span className={`w-5 sm:w-8 h-0.5 rounded ${s.state === "todo" ? "bg-[#E6DEC8]" : "bg-[#111111]"}`} />}
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    s.state === "todo" ? "text-[#A89A8B]" : "text-[#111111]"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      s.state === "done"
                        ? "bg-[#111111] text-[#F7FA8C]"
                        : s.state === "current"
                          ? "bg-[#F7FA8C] text-[#111111] ring-2 ring-[#111111]"
                          : "bg-[#F3ECDD] text-[#A89A8B]"
                    }`}
                  >
                    {s.state === "done" ? <Check className="w-3.5 h-3.5" /> : s.n}
                  </span>
                  <span className={s.state === "current" ? "" : "hidden sm:inline"}>{s.label}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: form */}
          <div className="lg:col-span-7 bg-[#FFFDF8] border border-[#E6DEC8] rounded-[28px] p-5 sm:p-8 space-y-8 shadow-sm">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#111111]" /> Pintu {room.no_kamar} · {room.nama_kamar}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111111] leading-none mt-2">
                LENGKAPI DATA MENGINAP
              </h1>
              <p className="text-xs sm:text-sm text-[#6B5E52] mt-2">
                Setelah konfirmasi, kamar dikunci 10 menit khusus untukmu sambil menyelesaikan pembayaran.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-semibold text-[#B5523B] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            {/* Step 1: schedule */}
            <fieldset className="space-y-3">
              <SectionTitle n={1} title="Jadwal menginap" />
              <div className="relative grid grid-cols-2 gap-2.5">
                <DateTile label="Check-in" hint="mulai 13.00" value={checkIn} onChange={setCheckIn} />
                <DateTile label="Check-out" hint="maks. 12.00" value={checkOut} min={checkIn} onChange={setCheckOut} alignRight />
                <NightsBadge nights={countNights(checkIn, checkOut)} />
              </div>
              <GuestStepper value={guests} onChange={setGuests} max={room.kapasitas} />
              <p className="text-[11px] text-[#8A7D70]">Kamar ini muat maksimal {room.kapasitas} orang.</p>
            </fieldset>

            {/* Step 2: cooling option */}
            <fieldset className="space-y-3">
              <SectionTitle n={2} title="Pilihan pendingin" />
              {room.id_tipe === 2 ? (
                <div role="radiogroup" aria-label="Tipe pendingin" className="grid grid-cols-2 gap-2.5">
                  {([
                    { value: "Non-AC", label: "Non-AC", desc: "Kipas angin & ventilasi", icon: Fan, price: prices.nonAc },
                    { value: "AC", label: "AC", desc: "Sejuk sepanjang malam", icon: Snowflake, price: prices.ac },
                  ] as const).map((o) => {
                    const active = opsi === o.value;
                    const Icon = o.icon;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setOpsi(o.value)}
                        className={`relative text-left rounded-2xl p-4 border-2 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#111111] border-[#111111] text-white"
                            : "bg-[#FFFDF8] border-[#E6DEC8] text-[#111111] hover:border-[#111111]"
                        }`}
                      >
                        <span
                          className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            active ? "border-[#F7FA8C] bg-[#F7FA8C]" : "border-[#D9CEB8]"
                          }`}
                        >
                          {active && <Check className="w-3 h-3 text-[#111111]" />}
                        </span>
                        <Icon className={`w-6 h-6 ${active ? "text-[#F7FA8C]" : "text-[#8A7D70]"}`} />
                        <div className="font-display text-2xl font-bold mt-2 leading-none">{o.label}</div>
                        <div className={`text-[11px] mt-1 ${active ? "text-[#C8C1B5]" : "text-[#8A7D70]"}`}>{o.desc}</div>
                        <div className={`text-sm font-bold mt-2 ${active ? "text-[#F7FA8C]" : "text-[#111111]"}`}>
                          {o.price ? formatRupiah(o.price) : "—"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl bg-[#F6F0E3] p-4">
                  <Fan className="w-6 h-6 text-[#8A7D70]" />
                  <div>
                    <div className="text-sm font-bold text-[#111111]">Kipas angin</div>
                    <div className="text-[11px] text-[#8A7D70]">Kamar Kecil hanya tersedia dengan kipas angin.</div>
                  </div>
                </div>
              )}
            </fieldset>

            {/* Step 3: guest data */}
            <fieldset className="space-y-3">
              <SectionTitle n={3} title="Data tamu utama" />
              <Field icon={User} label="Nama lengkap" hint="Sesuai KTP, dicek saat check-in">
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={namaTamu}
                  onChange={(e) => setNamaTamu(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field icon={Phone} label="Nomor HP / WhatsApp" hint="Untuk info kedatangan dari penjaga">
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  inputMode="tel"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field icon={MessageSquare} label="Catatan" hint="Opsional">
                <textarea
                  rows={2}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: rencana tiba pukul 16.00"
                  className={`${inputCls} resize-none`}
                />
              </Field>
            </fieldset>

            <button
              type="submit"
              disabled={submitting || Boolean(error)}
              className="group w-full min-h-[72px] rounded-2xl bg-[#F7FA8C] text-[#111111] px-5 flex items-center justify-between gap-3 hover:bg-[#EEF272] active:scale-[0.99] transition cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <span className="text-left">
                <span className="block font-display text-2xl font-bold leading-none tracking-wide">
                  {submitting ? "MENGUNCI KAMAR..." : "LANJUT KE PEMBAYARAN"}
                </span>
                <span className="block text-[11px] font-semibold text-[#4A4238] mt-1">
                  Total {formatRupiah(totalBiaya)} · kamar dikunci 10 menit
                </span>
              </span>
              <span className="w-11 h-11 rounded-full bg-[#111111] text-[#F7FA8C] flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-1">
                <ArrowRight className="w-5 h-5" />
              </span>
            </button>
          </div>

          {/* Right: ticket summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-[#111111] text-white rounded-[28px] overflow-hidden shadow-2xl">
              <div className="relative h-44">
                <img src={room.foto_url} alt={room.nama_kamar} className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/40 to-transparent" />
                <div className="absolute top-4 left-5 inline-flex items-center gap-2 text-[10.5px] font-bold tracking-[0.14em] text-[#F7FA8C] uppercase">
                  <StayoArchMark className="w-4 h-4" color="#F7FA8C" /> Tiket menginap
                </div>
                <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display text-3xl font-bold leading-none">{room.nama_kamar}</h2>
                    <p className="text-xs text-[#C8C1B5] mt-1">
                      {room.nama_tipe} · {opsi} · Lantai {room.lantai}
                    </p>
                  </div>
                  <div className="text-right leading-none text-[#F7FA8C]">
                    <span className="block text-[10px] font-bold tracking-[0.2em] text-white/70">PINTU</span>
                    <span className="block font-display text-5xl font-bold">{room.no_kamar}</span>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <TicketDates dark size="lg" checkIn={checkIn} checkOut={checkOut} />
                <div className="flex items-center gap-2 text-xs text-[#C8C1B5]">
                  <Users className="w-4 h-4 text-[#F7FA8C]" /> {guests} tamu · {namaTamu || "Nama tamu"}
                </div>
              </div>

              <div className="relative flex items-center" aria-hidden="true">
                <div className="w-6 h-6 rounded-full bg-[#FBF7EF] -ml-3 shrink-0" />
                <div className="flex-1 border-t-2 border-dashed border-white/15" />
                <div className="w-6 h-6 rounded-full bg-[#FBF7EF] -mr-3 shrink-0" />
              </div>

              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#C8C1B5]">
                  <span>
                    Tarif {opsi} · {nights} malam
                  </span>
                  <span className="text-white font-semibold">{formatRupiah(totalBiaya)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#C8C1B5]">
                  <span>Biaya layanan &amp; pajak</span>
                  <span className="text-[#7BC8A0] font-semibold">Gratis</span>
                </div>
                {hasHoliday && (
                  <div className="text-[11px] text-[#F7FA8C]">Termasuk penyesuaian tarif musim libur.</div>
                )}
                <div className="flex items-end justify-between pt-3 border-t border-white/10">
                  <span className="text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#9E9689]">Total bayar</span>
                  <span className="font-display text-4xl font-bold text-[#F7FA8C] leading-none">{formatRupiah(totalBiaya)}</span>
                </div>
              </div>
            </div>

            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 text-[11px] text-[#6B5E52]">
              <li className="flex items-center gap-2 rounded-2xl bg-[#FFFDF8] border border-[#E6DEC8] px-3.5 py-2.5">
                <Lock className="w-4 h-4 text-[#2E7A52] shrink-0" /> Kamar dikunci eksklusif 10 menit, tidak bisa direbut tamu lain.
              </li>
              <li className="flex items-center gap-2 rounded-2xl bg-[#FFFDF8] border border-[#E6DEC8] px-3.5 py-2.5">
                <ShieldCheck className="w-4 h-4 text-[#2E7A52] shrink-0" /> Gratis batal &amp; refund 100% hingga 24 jam sebelum check-in.
              </li>
            </ul>
          </aside>
        </form>
      </main>

      {/* FR-008 Double Booking Conflict Modal */}
      {conflictModal && (
        <div className="fixed inset-0 z-50 bg-[#111111]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#FFFDF8] border border-[#E2B5A7] rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F6E3DC] text-[#B5523B] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#111111]">KAMAR BARU SAJA DIPESAN</h2>
            <p className="text-sm text-[#6B5E52] leading-relaxed">{conflictModal}</p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConflictModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#D9CEB8] text-xs font-bold text-[#111111] cursor-pointer"
              >
                Ubah Tanggal
              </button>
              <Link
                href="/kamar"
                className="flex-1 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-bold text-center inline-flex items-center justify-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#F7FA8C]" /> Cari Pintu Lain
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

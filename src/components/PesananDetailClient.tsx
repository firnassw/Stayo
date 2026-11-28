"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  DoorOpen,
  IdCard,
  KeyRound,
  MessageSquare,
  Phone,
  Printer,
  Receipt,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { GuestNavbar } from "./GuestNavbar";
import { BookingStatusPill } from "./StatusPill";
import { StayoArchMark, StayoBarcode, StayoStampSeal } from "./StayoLogo";
import { TicketDates, shortDate } from "./BookingFields";
import { formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

const STEPS = [
  { n: 1, title: "Dipesan", icon: CalendarCheck },
  { n: 2, title: "Lunas", icon: CreditCard },
  { n: 3, title: "Check-in", icon: KeyRound },
  { n: 4, title: "Selesai", icon: DoorOpen },
];

function paymentTone(status: string) {
  const s = status.toLowerCase();
  if (/(gagal|batal|expire|tolak|deny)/.test(s)) return "bg-[#F6E3DC] text-[#B5523B]";
  if (/(berhasil|sukses|lunas|settle|selesai|capture)/.test(s)) return "bg-[#DDF1E3] text-[#2E7A52]";
  return "bg-[#FFF1C7] text-[#8A6A12]";
}

export interface BookingDetailFull {
  kode_pemesanan: string;
  no_kamar: string;
  nama_kamar: string;
  nama_tipe: string;
  opsi_tarif: string;
  lantai: number;
  status_kamar: string;
  foto_url: string;
  nama_tamu: string;
  no_hp: string;
  jumlah_tamu: number;
  catatan: string | null;
  tgl_checkin: string;
  tgl_checkout: string;
  jenis_pemesanan: string;
  total_biaya: number;
  status_pemesanan: string;
  waktu_pesan: string;
}

export interface PaymentRecord {
  id_pembayaran: number;
  jenis_pembayaran: string;
  metode: string;
  jumlah: number;
  id_transaksi_gateway: string | null;
  status_transaksi: string;
  rekening_tujuan: string | null;
  waktu_bayar: string;
}

export function PesananDetailClient({
  user,
  booking,
  payments,
  cancelAllowed,
  hoursLeft,
}: {
  user: SessionUser;
  booking: BookingDetailFull;
  payments: PaymentRecord[];
  cancelAllowed: boolean;
  hoursLeft: number;
}) {
  const router = useRouter();
  const [cancelModal, setCancelModal] = useState(false);
  const [refundMode, setRefundMode] = useState<"AUTO" | "MANUAL">("AUTO");
  const [rekening, setRekening] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const canAttemptCancel = ["Menunggu Pembayaran", "Lunas"].includes(booking.status_pemesanan);
  const isCancelled = booking.status_pemesanan === "Dibatalkan";
  const isPending = booking.status_pemesanan === "Menunggu Pembayaran";
  const stepDone =
    booking.status_pemesanan === "Selesai"
      ? 4
      : booking.status_pemesanan === "Lunas"
        ? booking.status_kamar === "Ditempati"
          ? 3
          : 2
        : 1;

  async function submitCancel() {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/bookings/${booking.kode_pemesanan}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refundMode,
          rekening_tujuan: refundMode === "MANUAL" ? rekening : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || "Pembatalan tidak dapat diproses." });
      } else {
        setFeedback({ ok: true, msg: data.message });
        setCancelModal(false);
        router.refresh();
      }
    } catch {
      setFeedback({ ok: false, msg: "Koneksi gagal. Silakan coba lagi." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-24 md:pb-12">
      <GuestNavbar user={user} variant="light" />

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/pesanan"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B5E52] hover:text-[#111111]"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke pesanan saya
          </Link>
          <div className="flex items-center gap-2">
            {canAttemptCancel && (
              <button
                type="button"
                onClick={() => setCancelModal(true)}
                className="px-4 py-2.5 rounded-full border border-[#E2B5A7] text-[#B5523B] text-xs font-bold hover:bg-[#F6E3DC] transition-colors cursor-pointer"
              >
                Ajukan pembatalan
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-[#23221F] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#F7FA8C]" /> Cetak / simpan PDF
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`no-print p-4 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center gap-2 ${
              feedback.ok
                ? "bg-[#DDF1E3] border-[#7BC8A0] text-[#2E7A52]"
                : "bg-[#F6E3DC] border-[#E2B5A7] text-[#B5523B]"
            }`}
          >
            {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
            <span>{feedback.msg}</span>
          </div>
        )}

        {/* Status: cancelled / waiting for payment / progress tracker */}
        {isCancelled ? (
          <div className="no-print rounded-[28px] bg-[#F6E3DC] border border-[#E2B5A7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-[#B5523B] text-white flex items-center justify-center shrink-0">
                <XCircle className="w-5 h-5" />
              </span>
              <div>
                <div className="font-display text-2xl font-bold text-[#7A2E1E] leading-none">PESANAN DIBATALKAN</div>
                <p className="text-xs text-[#8C4A3A] mt-1">
                  Pintu {booking.no_kamar} sudah dilepas untuk tamu lain. Riwayat dana tercatat di bawah.
                </p>
              </div>
            </div>
            <Link
              href="/kamar"
              className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold"
            >
              Cari kamar lain <ArrowUpRight className="w-4 h-4 text-[#F7FA8C]" />
            </Link>
          </div>
        ) : isPending ? (
          <div className="no-print rounded-[28px] bg-[#FFF6DD] border border-[#E8C77A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-[#111111] text-[#F7FA8C] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </span>
              <div>
                <div className="font-display text-2xl font-bold text-[#111111] leading-none">MENUNGGU PEMBAYARAN</div>
                <p className="text-xs text-[#6B5E52] mt-1">Selesaikan pembayaran sebelum kunci 10 menit habis.</p>
              </div>
            </div>
            <Link
              href={`/bayar/${booking.kode_pemesanan}`}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-[#F7FA8C] text-xs font-bold"
            >
              Bayar sekarang <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <ol className="no-print rounded-[28px] bg-[#FFFDF8] border border-[#E6DEC8] p-5 sm:p-6 grid grid-cols-4" aria-label="Progres menginap">
            {STEPS.map((s, i) => {
              const done = stepDone >= s.n;
              const current = stepDone + 1 === s.n;
              const Icon = s.icon;
              return (
                <li key={s.n} className="relative flex flex-col items-center text-center" aria-current={current ? "step" : undefined}>
                  {i > 0 && (
                    <span
                      className={`absolute top-5 right-1/2 w-full h-0.5 -translate-y-1/2 ${
                        done ? "bg-[#111111]" : "bg-[#E6DEC8]"
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center ${
                      done
                        ? "bg-[#111111] text-[#F7FA8C]"
                        : current
                          ? "bg-[#F7FA8C] text-[#111111] ring-2 ring-[#111111]"
                          : "bg-[#F3ECDD] text-[#A89A8B]"
                    }`}
                  >
                    {done ? <Check className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                  </span>
                  <span
                    className={`mt-2 text-[11px] sm:text-xs font-semibold leading-tight ${
                      done || current ? "text-[#111111]" : "text-[#A89A8B]"
                    }`}
                  >
                    {s.title}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        {/* Official booking proof (printable) */}
        <article className="print-sheet bg-[#FFFDF8] border border-[#E6DEC8] rounded-[28px] shadow-[0_18px_44px_rgba(17,17,17,0.12)] overflow-hidden">
          {/* Dark ticket header */}
          <header className="relative bg-[#111111] text-white px-5 sm:px-8 py-6 overflow-hidden">
            <img
              src={booking.foto_url}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover opacity-25 ${isCancelled ? "grayscale" : ""}`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#111111] via-[#111111]/90 to-[#111111]/50" />
            <div className="relative flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 text-[10.5px] font-bold tracking-[0.16em] text-[#F7FA8C] uppercase">
                  <StayoArchMark className="w-4 h-4" color="#F7FA8C" /> Bukti pemesanan resmi
                </div>
                <h1
                  className={`font-display text-4xl sm:text-6xl font-bold tracking-tight leading-none mt-2 ${
                    isCancelled ? "text-white/60 line-through decoration-[#B5523B] decoration-4" : "text-white"
                  }`}
                >
                  {booking.kode_pemesanan}
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <BookingStatusPill status={booking.status_pemesanan} />
                  <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-white text-xs font-semibold">
                    Pesan {booking.jenis_pemesanan.toLowerCase()}
                  </span>
                  <span className="text-[11px] text-[#9E9689]">
                    Dibuat {shortDate(booking.waktu_pesan).dm} · {booking.waktu_pesan.slice(11, 16)}
                  </span>
                </div>
              </div>
              <div className="hidden sm:block shrink-0">
                <StayoStampSeal className={isCancelled ? "grayscale opacity-60" : ""} />
              </div>
            </div>
          </header>

          <div className="p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Room */}
            <div className="md:col-span-4 flex md:flex-col gap-4">
              <div className="relative w-28 h-32 md:w-full md:h-44 shrink-0 arch-frame overflow-hidden bg-[#111111]">
                <img
                  src={booking.foto_url}
                  alt={booking.nama_kamar}
                  className={`w-full h-full object-cover ${isCancelled ? "grayscale opacity-70" : ""}`}
                />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#111111]/85 to-transparent" />
                <span className="absolute bottom-2 left-3 font-display text-3xl md:text-4xl font-bold text-[#F7FA8C] leading-none">
                  {booking.no_kamar}
                </span>
              </div>
              <div>
                <div className="text-[10.5px] font-bold tracking-[0.12em] text-[#8A7D70] uppercase">Kamar</div>
                <div className="font-display text-2xl font-bold text-[#111111] leading-tight">{booking.nama_kamar}</div>
                <div className="text-xs text-[#6B5E52] mt-0.5">
                  {booking.nama_tipe} · {booking.opsi_tarif} · Lantai {booking.lantai}
                </div>
              </div>
            </div>

            {/* Schedule + guest */}
            <div className="md:col-span-8 space-y-4">
              <div className="rounded-2xl bg-[#F6F0E3] p-4 sm:p-5">
                <div className="text-[10.5px] font-bold tracking-[0.12em] text-[#8A7D70] uppercase mb-3">Jadwal menginap</div>
                <TicketDates size="lg" checkIn={booking.tgl_checkin} checkOut={booking.tgl_checkout} />
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { icon: User, label: "Tamu utama", value: booking.nama_tamu },
                  { icon: Phone, label: "No. HP", value: booking.no_hp },
                  { icon: Users, label: "Jumlah tamu", value: `${booking.jumlah_tamu} orang` },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="rounded-2xl border border-[#E6DEC8] px-3.5 py-3 min-w-0">
                    <dt className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.1em] text-[#8A7D70] uppercase">
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </dt>
                    <dd className="text-sm font-bold text-[#111111] mt-1 truncate">{value}</dd>
                  </div>
                ))}
              </dl>
              {booking.catatan && (
                <div className="flex items-start gap-2 rounded-2xl border border-dashed border-[#D9CEB8] px-3.5 py-3 text-xs text-[#6B5E52]">
                  <MessageSquare className="w-4 h-4 shrink-0 text-[#8A7D70]" />
                  <span>
                    <strong className="text-[#111111]">Catatan:</strong> {booking.catatan}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Perforated tear line */}
          <div className="relative flex items-center" aria-hidden="true">
            <div className="w-7 h-7 rounded-full bg-[#FBF7EF] border border-[#E6DEC8] -ml-3.5 shrink-0" />
            <div className="flex-1 border-t-2 border-dashed border-[#D9CEB8]" />
            <div className="w-7 h-7 rounded-full bg-[#FBF7EF] border border-[#E6DEC8] -mr-3.5 shrink-0" />
          </div>

          {/* Stub: payments + total + barcode */}
          <div className="p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 space-y-2.5">
              <div className="text-[10.5px] font-bold tracking-[0.12em] text-[#8A7D70] uppercase">Riwayat transaksi &amp; refund</div>
              {payments.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">Belum ada catatan pembayaran.</p>
              ) : (
                <ul className="space-y-2">
                  {payments.map((p) => (
                    <li key={p.id_pembayaran} className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F0E3] px-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-[#FFFDF8] flex items-center justify-center shrink-0">
                          <Receipt className="w-4 h-4 text-[#8A7D70]" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#111111]">{p.jenis_pembayaran}</div>
                          <div className="text-[11px] text-[#6B5E52] truncate">
                            {p.metode}
                            {p.rekening_tujuan ? ` · Rek: ${p.rekening_tujuan}` : ""}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-[#111111]">{formatRupiah(p.jumlah)}</div>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${paymentTone(p.status_transaksi)}`}
                        >
                          {p.status_transaksi}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="md:col-span-5 space-y-3">
              <div className="rounded-2xl bg-[#111111] text-white px-5 py-4 flex items-end justify-between gap-3">
                <span className="text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#9E9689]">Total tagihan</span>
                <span className="font-display text-4xl font-bold text-[#F7FA8C] leading-none">
                  {formatRupiah(booking.total_biaya)}
                </span>
              </div>
              <StayoBarcode code={booking.kode_pemesanan} doorNo={booking.no_kamar} />
            </div>
          </div>

          <footer className="flex items-start gap-2 px-5 sm:px-8 py-4 bg-[#F6F0E3] text-[11px] text-[#6B5E52]">
            <IdCard className="w-4 h-4 shrink-0 text-[#8A7D70]" />
            <span>
              Tunjukkan bukti ini beserta <strong className="text-[#111111]">KTP asli</strong> atas nama tamu utama kepada
              penjaga Stayo saat check-in.
            </span>
          </footer>
        </article>
      </main>

      {/* Cancellation & Refund Modal (FR-009, R-05) */}
      {cancelModal && (
        <div className="no-print fixed inset-0 z-50 bg-[#111111]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 shadow-2xl space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#111111]">KONFIRMASI PEMBATALAN PESANAN</h2>

            {booking.status_pemesanan === "Menunggu Pembayaran" ? (
              <p className="text-sm text-[#6B5E52]">
                Pesanan ini belum dibayar. Membatalkan akan segera melepas kunci Pintu {booking.no_kamar}.
              </p>
            ) : !cancelAllowed ? (
              <div className="p-4 rounded-2xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs text-[#B5523B] space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Di Luar Batas Pembatalan Gratis (Aturan R-05)
                </div>
                <p>
                  Sisa waktu menuju jadwal check-in (13.00 WIB) adalah <strong>{hoursLeft} jam</strong> (kurang dari
                  24 jam). Pengajuan pembatalan &amp; pengembalian dana tidak tersedia.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs text-[#2E7A52]">
                  Memenuhi syarat pembatalan gratis (&ge; 24 jam sebelum check-in · sisa {hoursLeft} jam). Pengembalian
                  dana <strong>100% ({formatRupiah(booking.total_biaya)})</strong>.
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#111111]">Pilih Metode Pengembalian Dana:</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRefundMode("AUTO")}
                      className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                        refundMode === "AUTO"
                          ? "bg-[#111111] text-white border-[#111111]"
                          : "bg-[#FBF7EF] text-[#111111] border-[#E6DEC8]"
                      }`}
                    >
                      <div className="font-bold">API Refund Gateway</div>
                      <div className="opacity-75 text-[11px]">Otomatis ke sumber bayar</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefundMode("MANUAL")}
                      className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                        refundMode === "MANUAL"
                          ? "bg-[#111111] text-white border-[#111111]"
                          : "bg-[#FBF7EF] text-[#111111] border-[#E6DEC8]"
                      }`}
                    >
                      <div className="font-bold">Transfer Manual Penjaga</div>
                      <div className="opacity-75 text-[11px]">Input rekening tujuan</div>
                    </button>
                  </div>
                </div>

                {refundMode === "MANUAL" && (
                  <div>
                    <label className="block text-xs font-bold text-[#111111] mb-1">
                      Nomor Rekening &amp; Bank Tujuan
                    </label>
                    <input
                      type="text"
                      value={rekening}
                      onChange={(e) => setRekening(e.target.value)}
                      placeholder="Contoh: BCA 1234567890 a.n. Andi Pratama"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm text-[#111111]"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCancelModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#D9CEB8] text-xs font-bold text-[#111111] cursor-pointer"
              >
                Tutup
              </button>
              {(booking.status_pemesanan === "Menunggu Pembayaran" || cancelAllowed) && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={submitCancel}
                  className="flex-1 py-2.5 rounded-xl bg-[#B5523B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Memproses..." : "Ya, Batalkan Pesanan"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

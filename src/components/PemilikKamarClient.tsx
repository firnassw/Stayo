"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Calendar, Camera, CheckCircle2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { RoomStatusPill } from "./StatusPill";
import { PEMILIK_NAV_ITEMS } from "@/lib/pemilikNav";
import { formatDateId, formatRupiah } from "@/lib/pricing";
import type { SessionUser } from "@/lib/auth";

export interface PemilikRoomItem {
  no_kamar: string;
  id_tipe: number;
  nama_kamar: string;
  lantai: number;
  foto_url: string;
  status_kamar: string;
  nama_tipe: string;
  kapasitas: number;
  active_booking: string | null;
}

export interface RoomTypeItem {
  id_tipe: number;
  nama_tipe: string;
  kapasitas: number;
}

export interface TariffItem {
  id_tarif: number;
  id_tipe: number;
  opsi_tarif: string;
  min_tamu: number;
  max_tamu: number;
  harga_biasa: number;
  harga_musim_libur: number;
  nama_tipe: string;
}

export interface HolidayItem {
  id_musim: number;
  nama_musim: string;
  tgl_mulai: string;
  tgl_selesai: string;
}

export function PemilikKamarClient({
  user,
  rooms,
  types,
  initialTariffs,
  holidays,
}: {
  user: SessionUser;
  rooms: PemilikRoomItem[];
  types: RoomTypeItem[];
  initialTariffs: TariffItem[];
  holidays: HolidayItem[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"KAMAR" | "TARIF" | "LIBUR">("KAMAR");
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Tariff editor state
  const [tariffs, setTariffs] = useState<TariffItem[]>(initialTariffs);

  // Holiday form
  const [holNama, setHolNama] = useState("");
  const [holStart, setHolStart] = useState("");
  const [holEnd, setHolEnd] = useState("");

  // Add / Edit Room form
  const [newNo, setNewNo] = useState("");
  const [newNama, setNewNama] = useState("");
  const [newTipe, setNewTipe] = useState(types[1]?.id_tipe || 2);
  const [newLantai, setNewLantai] = useState(2);
  const [newFotoUrl, setNewFotoUrl] = useState<string>("");
  const [editRoom, setEditRoom] = useState<PemilikRoomItem | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  async function uploadRoomPhoto(file: File | undefined, onDone: (url: string) => void) {
    if (!file) return;
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || "Gagal mengunggah foto kamar." });
      } else {
        onDone(data.url);
      }
    } catch {
      setFeedback({ ok: false, msg: "Gagal mengunggah foto kamar." });
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function addRoom(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/pemilik/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        no_kamar: newNo,
        nama_kamar: newNama,
        id_tipe: newTipe,
        lantai: newLantai,
        foto_url: newFotoUrl || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ ok: false, msg: data.error || "Gagal menambah kamar." });
    } else {
      setFeedback({ ok: true, msg: `Kamar ${data.no_kamar} berhasil ditambahkan.` });
      setNewNo("");
      setNewNama("");
      setNewFotoUrl("");
      router.refresh();
    }
  }

  async function saveEditRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!editRoom) return;
    setFeedback(null);
    const res = await fetch("/api/pemilik/rooms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        no_kamar: editRoom.no_kamar,
        nama_kamar: editRoom.nama_kamar,
        id_tipe: editRoom.id_tipe,
        lantai: editRoom.lantai,
        foto_url: editRoom.foto_url,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ ok: false, msg: data.error || "Gagal memperbarui kamar." });
    } else {
      setFeedback({ ok: true, msg: `Pintu ${editRoom.no_kamar} berhasil diperbarui.` });
      setEditRoom(null);
      router.refresh();
    }
  }

  async function deleteRoom(noKamar: string) {
    setFeedback(null);
    const res = await fetch(`/api/pemilik/rooms?no=${encodeURIComponent(noKamar)}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ ok: false, msg: data.error || "Kamar tidak dapat dihapus." });
    } else {
      setFeedback({ ok: true, msg: `Kamar ${noKamar} berhasil dihapus.` });
      router.refresh();
    }
  }

  async function saveTariffs() {
    setFeedback(null);
    const res = await fetch("/api/pemilik/tariffs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tariffs }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ ok: false, msg: data.error || "Gagal menyimpan tarif." });
    } else {
      setFeedback({ ok: true, msg: "Semua tarif harian & musim libur berhasil diperbarui." });
      router.refresh();
    }
  }

  async function addHoliday(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/pemilik/holidays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama_musim: holNama, tgl_mulai: holStart, tgl_selesai: holEnd }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ ok: false, msg: data.error || "Gagal menambah periode musim libur." });
    } else {
      setFeedback({ ok: true, msg: `Periode libur "${holNama}" ditambahkan.` });
      setHolNama("");
      setHolStart("");
      setHolEnd("");
      router.refresh();
    }
  }

  async function deleteHoliday(id: number) {
    setFeedback(null);
    const res = await fetch(`/api/pemilik/holidays?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setFeedback({ ok: true, msg: "Periode musim libur dihapus." });
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PEMILIK" items={PEMILIK_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
              PENGATURAN INVENTORI &amp; HARGA
            </span>
            <h1 className="font-display text-3xl font-bold text-[#111111]">KELOLA KAMAR, TARIF &amp; MUSIM LIBUR</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: "KAMAR" as const, label: `Kamar (${rooms.length})` },
              { key: "TARIF" as const, label: `Tarif (${tariffs.length})` },
              { key: "LIBUR" as const, label: `Musim Libur (${holidays.length})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                  tab === t.key
                    ? "bg-[#111111] text-[#F7FA8C] border-[#111111]"
                    : "bg-[#FFFDF8] text-[#6B5E52] border-[#E6DEC8]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center gap-2 ${
              feedback.ok
                ? "bg-[#DDF1E3] border-[#7BC8A0] text-[#2E7A52]"
                : "bg-[#F6E3DC] border-[#E2B5A7] text-[#B5523B]"
            }`}
          >
            {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{feedback.msg}</span>
          </div>
        )}

        {tab === "KAMAR" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-[#E6DEC8]">
                <h2 className="font-display text-xl font-bold text-[#111111]">DAFTAR KAMAR TERDAFTAR</h2>
              </div>
              <div className="divide-y divide-[#E6DEC8]">
                {rooms.map((rm) => (
                  <div key={rm.no_kamar} className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={rm.foto_url}
                        alt={rm.nama_kamar}
                        className="w-14 h-14 rounded-2xl object-cover border border-[#E6DEC8]"
                      />
                      <div>
                        <div className="font-bold text-sm text-[#111111]">
                          Pintu {rm.no_kamar} · {rm.nama_kamar}
                        </div>
                        <div className="text-xs text-[#6B5E52]">
                          {rm.nama_tipe} (Maks. {rm.kapasitas} org) · Lt. {rm.lantai}
                        </div>
                        {rm.active_booking && (
                          <span className="inline-block mt-1 text-[10px] font-bold text-[#2D5F99]">
                            Ada pesanan aktif: {rm.active_booking}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <RoomStatusPill status={rm.status_kamar} />
                      <button
                        type="button"
                        onClick={() => setEditRoom(rm)}
                        title="Edit & ganti foto"
                        className="p-2 rounded-xl border border-[#D9CEB8] bg-[#FBF7EF] text-[#111111] hover:bg-[#F3ECDD] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRoom(rm.no_kamar)}
                        title="Hapus kamar"
                        className="p-2 rounded-xl border border-[#E2B5A7] bg-[#F6E3DC]/60 text-[#B5523B] hover:bg-[#F6E3DC] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={addRoom}
              className="lg:col-span-4 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm"
            >
              <h2 className="font-display text-xl font-bold text-[#111111]">TAMBAH KAMAR BARU</h2>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Nomor Pintu (misal: 08)</label>
                <input
                  type="text"
                  required
                  value={newNo}
                  onChange={(e) => setNewNo(e.target.value)}
                  placeholder="08"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Nama Kamar</label>
                <input
                  type="text"
                  required
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  placeholder="Kamar Besar 08"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#111111] mb-1">Tipe</label>
                  <select
                    value={newTipe}
                    onChange={(e) => setNewTipe(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-xs font-semibold"
                  >
                    {types.map((t) => (
                      <option key={t.id_tipe} value={t.id_tipe}>
                        {t.nama_tipe}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#111111] mb-1">Lantai</label>
                  <select
                    value={newLantai}
                    onChange={(e) => setNewLantai(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-xs font-semibold"
                  >
                    <option value={1}>Lantai 1</option>
                    <option value={2}>Lantai 2</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Foto Kamar (Opsional)</label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F3ECDD] border border-[#D9CEB8] text-xs font-bold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? "Mengunggah..." : newFotoUrl ? "Ganti Foto" : "Unggah Foto"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => uploadRoomPhoto(e.target.files?.[0], setNewFotoUrl)}
                    />
                  </label>
                  {newFotoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={newFotoUrl} alt="Preview" className="w-10 h-10 rounded-xl object-cover border border-[#E6DEC8]" />
                  )}
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-[#111111] text-[#F7FA8C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tambah Kamar
              </button>
            </form>
          </div>
        )}

        {tab === "TARIF" && (
          <div className="bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#111111]">ATUR TARIF HARIAN &amp; MUSIM LIBUR</h2>
                <p className="text-xs text-[#6B5E52]">Perubahan tarif langsung berlaku untuk pemesanan baru.</p>
              </div>
              <button
                type="button"
                onClick={saveTariffs}
                className="px-5 py-2.5 rounded-full bg-[#111111] text-[#F7FA8C] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Simpan Semua Tarif
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tariffs.map((t, idx) => (
                <div key={t.id_tarif} className="p-4 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-sm text-[#111111]">
                      {t.nama_tipe} · {t.opsi_tarif}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F3ECDD] text-[11px] font-semibold">
                      {t.min_tamu === t.max_tamu ? `${t.min_tamu} Tamu` : `${t.min_tamu}–${t.max_tamu} Tamu`}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#6B5E52] mb-1">Harga Biasa (Rp)</label>
                      <input
                        type="number"
                        value={t.harga_biasa}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setTariffs((prev) => prev.map((x, i) => (i === idx ? { ...x, harga_biasa: val } : x)));
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#D9CEB8] text-sm font-bold"
                      />
                      <span className="text-[10px] text-[#8A7D70]">{formatRupiah(t.harga_biasa)}</span>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#6B5E52] mb-1">Harga Musim Libur (Rp)</label>
                      <input
                        type="number"
                        value={t.harga_musim_libur}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setTariffs((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, harga_musim_libur: val } : x))
                          );
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#D9CEB8] text-sm font-bold"
                      />
                      <span className="text-[10px] text-[#8A7D70]">{formatRupiah(t.harga_musim_libur)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "LIBUR" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-3 shadow-sm">
              <h2 className="font-display text-xl font-bold text-[#111111]">PERIODE MUSIM LIBUR AKTIF</h2>
              <div className="space-y-2.5">
                {holidays.map((h) => (
                  <div
                    key={h.id_musim}
                    className="p-4 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-[#111111] flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#86680A]" /> {h.nama_musim}
                      </div>
                      <div className="text-xs text-[#6B5E52] mt-0.5">
                        {formatDateId(h.tgl_mulai)} – {formatDateId(h.tgl_selesai)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteHoliday(h.id_musim)}
                      className="p-2 rounded-xl border border-[#E2B5A7] text-[#B5523B] hover:bg-[#F6E3DC] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={addHoliday}
              className="lg:col-span-5 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm"
            >
              <h2 className="font-display text-xl font-bold text-[#111111]">TAMBAH MUSIM LIBUR</h2>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Nama Periode Libur</label>
                <input
                  type="text"
                  required
                  value={holNama}
                  onChange={(e) => setHolNama(e.target.value)}
                  placeholder="Contoh: Libur Long Weekend"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#111111] mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    required
                    value={holStart}
                    onChange={(e) => setHolStart(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#111111] mb-1">Tanggal Selesai</label>
                  <input
                    type="date"
                    required
                    value={holEnd}
                    onChange={(e) => setHolEnd(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-[#111111] text-[#F7FA8C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Simpan Periode Libur
              </button>
            </form>
          </div>
        )}
      </main>

      {editRoom && (
        <div className="fixed inset-0 z-50 bg-[#111111]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={saveEditRoom}
            className="max-w-md w-full bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-3">
              <h2 className="font-display text-xl font-bold text-[#111111]">EDIT PINTU {editRoom.no_kamar}</h2>
              <button
                type="button"
                onClick={() => setEditRoom(null)}
                className="text-[#6B5E52] hover:text-[#111111] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Nama Kamar</label>
              <input
                type="text"
                required
                value={editRoom.nama_kamar}
                onChange={(e) => setEditRoom({ ...editRoom, nama_kamar: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Tipe</label>
                <select
                  value={editRoom.id_tipe}
                  onChange={(e) => setEditRoom({ ...editRoom, id_tipe: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-xs font-semibold"
                >
                  {types.map((t) => (
                    <option key={t.id_tipe} value={t.id_tipe}>
                      {t.nama_tipe}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Lantai</label>
                <select
                  value={editRoom.lantai}
                  onChange={(e) => setEditRoom({ ...editRoom, lantai: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-xs font-semibold"
                >
                  <option value={1}>Lantai 1</option>
                  <option value={2}>Lantai 2</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Foto Kamar</label>
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={editRoom.foto_url}
                  alt={editRoom.nama_kamar}
                  className="w-16 h-12 rounded-xl object-cover border border-[#E6DEC8]"
                />
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F3ECDD] border border-[#D9CEB8] text-xs font-bold cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? "Mengunggah..." : "Ganti Foto Baru"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) =>
                      uploadRoomPhoto(e.target.files?.[0], (url) => setEditRoom({ ...editRoom, foto_url: url }))
                    }
                  />
                </label>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditRoom(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#D9CEB8] text-xs font-bold text-[#111111] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

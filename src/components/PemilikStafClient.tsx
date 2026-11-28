"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Pencil, Plus, Trash2, UserCheck, X } from "lucide-react";
import { RoleNavbar } from "./RoleNavbar";
import { PEMILIK_NAV_ITEMS } from "@/lib/pemilikNav";
import type { SessionUser } from "@/lib/auth";

export interface StaffMember {
  id_pengguna: number;
  nama: string;
  username: string | null;
  email: string;
  no_hp: string;
  peran: "PENJAGA" | "PETUGAS";
}

export function PemilikStafClient({ user, staff }: { user: SessionUser; staff: StaffMember[] }) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [peran, setPeran] = useState<"PENJAGA" | "PETUGAS">("PENJAGA");
  const [password, setPassword] = useState("");
  const [editItem, setEditItem] = useState<(StaffMember & { newPassword?: string }) | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/pemilik/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, email, no_hp: noHp, peran, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || "Gagal menambah staf." });
      } else {
        setFeedback({ ok: true, msg: `Akun ${peran} untuk ${nama} berhasil dibuat.` });
        setNama("");
        setEmail("");
        setNoHp("");
        setPassword("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editItem) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/pemilik/staff", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_pengguna: editItem.id_pengguna,
          nama: editItem.nama,
          no_hp: editItem.no_hp,
          peran: editItem.peran,
          password: editItem.newPassword || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || "Gagal menyimpan perubahan." });
      } else {
        setFeedback({ ok: true, msg: `Data staf ${editItem.nama} berhasil diperbarui.` });
        setEditItem(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteStaff(id: number, staffName: string) {
    setFeedback(null);
    const res = await fetch(`/api/pemilik/staff?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ ok: false, msg: data.error || "Akun staf tidak dapat dihapus." });
    } else {
      setFeedback({ ok: true, msg: `Akun ${staffName} berhasil dihapus.` });
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-12">
      <RoleNavbar user={user} roleLabel="PEMILIK" items={PEMILIK_NAV_ITEMS} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#8A7D70] uppercase">
            MANAJEMEN AKUN OPERASIONAL STAYO
          </span>
          <h1 className="font-display text-3xl font-bold text-[#111111]">KELOLA AKUN PENJAGA &amp; PETUGAS</h1>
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-[#E6DEC8]">
              <h2 className="font-display text-xl font-bold text-[#111111]">DAFTAR STAF AKTIF ({staff.length})</h2>
            </div>

            {staff.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <UserCheck className="w-8 h-8 mx-auto text-[#8A7D70]" />
                <p className="text-sm font-semibold text-[#111111]">Belum ada akun Penjaga atau Petugas Kebersihan.</p>
                <p className="text-xs text-[#6B5E52]">Gunakan formulir di sebelah kanan untuk menambahkan akun staf.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#E6DEC8]">
                {staff.map((st) => (
                  <div key={st.id_pengguna} className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#111111]">{st.nama}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#111111] text-[#F7FA8C] text-[10px] font-bold">
                          {st.peran}
                        </span>
                      </div>
                      <div className="text-xs text-[#6B5E52] mt-0.5">
                        {st.email} · {st.no_hp}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditItem({ ...st, newPassword: "" })}
                        className="p-2 rounded-xl border border-[#D9CEB8] bg-[#FBF7EF] text-[#111111] hover:bg-[#F3ECDD] cursor-pointer"
                        title="Edit staf"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteStaff(st.id_pengguna, st.nama)}
                        className="p-2 rounded-xl border border-[#E2B5A7] bg-[#F6E3DC]/60 text-[#B5523B] hover:bg-[#F6E3DC] cursor-pointer"
                        title="Hapus staf"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={addStaff}
            className="lg:col-span-5 bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 space-y-4 shadow-sm"
          >
            <h2 className="font-display text-xl font-bold text-[#111111]">TAMBAH AKUN STAF BARU</h2>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Peran Staf</label>
              <select
                value={peran}
                onChange={(e) => setPeran(e.target.value === "PETUGAS" ? "PETUGAS" : "PENJAGA")}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm font-semibold"
              >
                <option value="PENJAGA">Penjaga (Meja Depan &amp; Check-in)</option>
                <option value="PETUGAS">Petugas Kebersihan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Sari Wulandari"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Email Login</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staf@stayo.id"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111111] mb-1">Nomor HP / WA</label>
                <input
                  type="tel"
                  required
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Kata Sandi Awal</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-2xl bg-[#111111] text-[#F7FA8C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> {busy ? "Menyimpan..." : "Buat Akun Staf"}
            </button>
          </form>
        </div>
      </main>

      {editItem && (
        <div className="fixed inset-0 z-50 bg-[#111111]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={saveEdit}
            className="max-w-md w-full bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-3">
              <h2 className="font-display text-xl font-bold text-[#111111]">EDIT STAF · {editItem.email}</h2>
              <button type="button" onClick={() => setEditItem(null)} className="text-[#6B5E52] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Peran</label>
              <select
                value={editItem.peran}
                onChange={(e) => setEditItem({ ...editItem, peran: e.target.value === "PETUGAS" ? "PETUGAS" : "PENJAGA" })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm font-semibold"
              >
                <option value="PENJAGA">PENJAGA</option>
                <option value="PETUGAS">PETUGAS</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={editItem.nama}
                onChange={(e) => setEditItem({ ...editItem, nama: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Nomor HP / WA</label>
              <input
                type="tel"
                required
                value={editItem.no_hp}
                onChange={(e) => setEditItem({ ...editItem, no_hp: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">Reset Kata Sandi (Opsional)</label>
              <input
                type="password"
                value={editItem.newPassword || ""}
                onChange={(e) => setEditItem({ ...editItem, newPassword: e.target.value })}
                placeholder="Biarkan kosong jika tidak diganti"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditItem(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#D9CEB8] text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-2.5 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

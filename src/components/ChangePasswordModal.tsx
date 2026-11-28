"use client";

import React, { useState } from "react";
import { CheckCircle2, KeyRound, X } from "lucide-react";

export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [okMsg, setOkMsg] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOkMsg("");
    if (newPassword.length < 6) {
      setError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengganti kata sandi.");
      } else {
        setOkMsg(data.message || "Kata sandi diperbarui.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#111111]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#FFFDF8] border border-[#E6DEC8] rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#111111]" />
            <h2 className="font-display text-xl font-bold text-[#111111]">GANTI KATA SANDI AKUN</h2>
          </div>
          <button type="button" onClick={onClose} className="text-[#6B5E52] hover:text-[#111111] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#F6E3DC] border border-[#E2B5A7] text-xs font-semibold text-[#B5523B]">
            {error}
          </div>
        )}
        {okMsg && (
          <div className="p-3 rounded-xl bg-[#DDF1E3] border border-[#7BC8A0] text-xs font-semibold text-[#2E7A52] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{okMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">Kata Sandi Saat Ini</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">Kata Sandi Baru</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">Ulangi Kata Sandi Baru</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7EF] border border-[#D9CEB8] text-sm"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[#D9CEB8] text-xs font-bold text-[#111111] cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-[#111111] text-[#F7FA8C] text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Sandi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

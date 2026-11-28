"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, KeyRound, LogOut, Sparkles } from "lucide-react";
import { StayoLogo } from "./StayoLogo";
import { ChangePasswordModal } from "./ChangePasswordModal";
import type { SessionUser } from "@/lib/auth";

export function PetugasShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pwModalOpen, setPwModalOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#FBF7EF] pb-24">
      <header className="sticky top-0 z-30 bg-[#FFFDF8]/95 backdrop-blur-md border-b border-[#E6DEC8]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link href="/petugas">
              <StayoLogo showSubtitle={false} />
            </Link>
            <span className="px-2.5 py-1 rounded-full bg-[#111111] text-[#F7FA8C] text-[10px] font-bold tracking-wider uppercase">
              PETUGAS
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#111111] hidden sm:inline">{user.nama}</span>
            <button
              type="button"
              onClick={() => setPwModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#D9CEB8] bg-[#FFFDF8] text-[#111111] text-xs font-semibold cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E2B5A7] bg-[#F6E3DC]/60 text-[#B5523B] text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-5">{children}</main>

      {/* Mobile-first Bottom Navigation Pill: Kamar | Lapor Kerusakan */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-[#111111] border border-white/15 rounded-full p-1.5 shadow-2xl flex items-center gap-1">
        <Link
          href="/petugas"
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
            pathname === "/petugas" ? "bg-[#F7FA8C] text-[#111111]" : "text-white/85"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Kamar</span>
        </Link>
        <Link
          href="/petugas/kerusakan"
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
            pathname.startsWith("/petugas/kerusakan") ? "bg-[#F7FA8C] text-[#111111]" : "text-white/85"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Lapor Kerusakan</span>
        </Link>
      </nav>
    </div>
  );
}

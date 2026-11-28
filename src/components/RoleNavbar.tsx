"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ExternalLink, KeyRound } from "lucide-react";
import { StayoLogo } from "./StayoLogo";
import { ChangePasswordModal } from "./ChangePasswordModal";
import type { SessionUser } from "@/lib/auth";

export interface RoleNavItem {
  href: string;
  label: string;
}

export function RoleNavbar({
  user,
  roleLabel,
  items,
}: {
  user: SessionUser;
  roleLabel: string;
  items: RoleNavItem[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pwModalOpen, setPwModalOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initials = user.nama
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="no-print sticky top-0 z-30 bg-[#FFFDF8]/95 backdrop-blur-md border-b border-[#E6DEC8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={items[0]?.href || "/"}>
            <StayoLogo showSubtitle={false} />
          </Link>
          <span className="px-2.5 py-1 rounded-full bg-[#111111] text-[#F7FA8C] text-[11px] font-bold tracking-wider uppercase">
            {roleLabel}
          </span>
        </div>

        <nav className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
          {items.map((it) => {
            const active = pathname === it.href;
            return (
              <Link
                key={it.href}
                href={it.href}
                className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#111111] text-[#FFFDF8] font-semibold"
                    : "text-[#6B5E52] hover:bg-[#F3ECDD] font-medium"
                }`}
              >
                {it.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[#E6DEC8] text-[#6B5E52] hover:bg-[#F3ECDD]"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Web Tamu
          </Link>
          <div className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#F3ECDD] border border-[#E6DEC8]">
            <span className="w-7 h-7 rounded-full bg-[#111111] text-[#F7FA8C] text-[11px] font-bold flex items-center justify-center">
              {initials}
            </span>
            <span className="text-xs font-semibold text-[#111111] hidden sm:inline">{user.nama}</span>
          </div>
          <button
            type="button"
            onClick={() => setPwModalOpen(true)}
            title="Ganti kata sandi"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D9CEB8] bg-[#FFFDF8] text-[#111111] text-xs font-semibold hover:bg-[#F3ECDD] cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Sandi</span>
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E2B5A7] bg-[#F6E3DC]/60 text-[#B5523B] text-xs font-semibold hover:bg-[#F6E3DC] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </header>
  );
}

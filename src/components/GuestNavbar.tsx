"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, BedDouble, FileText, LogOut, User } from "lucide-react";
import { StayoLogo } from "./StayoLogo";
import type { SessionUser } from "@/lib/auth";

export function GuestNavbar({
  user,
  variant = "light",
}: {
  user: SessionUser | null;
  variant?: "light" | "transparent";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isTransparent = variant === "transparent";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "Beranda", match: (p: string) => p === "/" },
    { href: "/kamar", label: "Kamar", match: (p: string) => p.startsWith("/kamar") || p.startsWith("/pesan/") || p.startsWith("/bayar") },
    { href: "/pesanan", label: "Pesanan Saya", match: (p: string) => p.startsWith("/pesanan") },
  ];

  const initials = user
    ? user.nama
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  return (
    <>
      <header
        className={`no-print w-full z-30 ${
          isTransparent
            ? "bg-transparent"
            : "bg-[#FFFDF8]/95 backdrop-blur-md border-b border-[#E6DEC8] sticky top-0"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 h-[72px] flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <StayoLogo variant={isTransparent ? "dark" : "light"} />
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            {navItems.map((it) => {
              const active = it.match(pathname);
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className={`px-4 py-2 rounded-full text-sm transition-colors ${
                    isTransparent
                      ? active
                        ? "bg-white/15 text-[#F7FA8C] font-semibold"
                        : "text-[#EAE5DC] hover:bg-white/10 font-medium"
                      : active
                        ? "bg-[#111111] text-[#FFFDF8] font-semibold"
                        : "text-[#6B5E52] hover:bg-[#F3ECDD] font-medium"
                  }`}
                >
                  {it.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <div className="flex items-center gap-2">
                {user.peran !== "TAMU" && (
                  <Link
                    href={user.peran === "PENJAGA" ? "/penjaga" : user.peran === "PETUGAS" ? "/petugas" : "/pemilik"}
                    className="hidden sm:inline-flex px-3 py-1.5 rounded-full text-xs font-semibold bg-[#111111] text-[#F7FA8C]"
                  >
                    Dashboard {user.peran}
                  </Link>
                )}
                <Link
                  href="/pesanan"
                  className={`inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full border text-xs sm:text-sm font-semibold ${
                    isTransparent
                      ? "bg-white/15 border-white/25 text-white"
                      : "bg-[#F3ECDD] border-[#E6DEC8] text-[#111111]"
                  }`}
                >
                  <span className="w-7 h-7 rounded-full bg-[#111111] text-[#F7FA8C] text-[11px] font-bold flex items-center justify-center">
                    {initials}
                  </span>
                  <span className="hidden sm:inline max-w-[130px] truncate">{user.nama}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Keluar akun"
                  className={`p-2 rounded-full border transition-colors cursor-pointer ${
                    isTransparent
                      ? "border-white/25 text-white hover:bg-white/15"
                      : "border-[#E6DEC8] text-[#6B5E52] hover:bg-[#F3ECDD]"
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                    isTransparent
                      ? "border-white/30 text-white hover:bg-white/15"
                      : "bg-[#FFFDF8] border-[#D9CEB8] text-[#111111] hover:bg-[#F3ECDD]"
                  }`}
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                    isTransparent
                      ? "bg-[#F7FA8C] text-[#111111] hover:bg-[#eef272]"
                      : "bg-[#111111] text-white hover:bg-[#2a2824]"
                  }`}
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Floating Navigation Pill */}
      <nav className="no-print md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-[#111111] border border-white/15 rounded-full p-1.5 shadow-2xl flex items-center gap-1">
        <Link
          href="/"
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
            pathname === "/" ? "bg-[#F7FA8C] text-[#111111]" : "text-white/85"
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Beranda</span>
        </Link>
        <Link
          href="/kamar"
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
            pathname.startsWith("/kamar") ? "bg-[#F7FA8C] text-[#111111]" : "text-white/85"
          }`}
        >
          <BedDouble className="w-4 h-4" />
          <span>Kamar</span>
        </Link>
        <Link
          href={user ? "/pesanan" : "/login"}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
            pathname.startsWith("/pesanan") ? "bg-[#F7FA8C] text-[#111111]" : "text-white/85"
          }`}
        >
          {user ? <FileText className="w-4 h-4" /> : <User className="w-4 h-4" />}
          <span>{user ? "Pesanan" : "Masuk"}</span>
        </Link>
      </nav>
    </>
  );
}

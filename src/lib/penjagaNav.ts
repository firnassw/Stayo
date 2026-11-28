import type { RoleNavItem } from "@/components/RoleNavbar";

export const PENJAGA_NAV_ITEMS: RoleNavItem[] = [
  { href: "/penjaga", label: "Beranda" },
  { href: "/penjaga/ketersediaan", label: "Ketersediaan" },
  { href: "/penjaga/pembayaran", label: "Pembayaran" },
  { href: "/penjaga/walk-in", label: "Walk-in" },
  { href: "/penjaga/checkin", label: "Check-in/out" },
  { href: "/penjaga/perpanjangan", label: "Perpanjangan" },
  { href: "/penjaga/refund", label: "Refund" },
];

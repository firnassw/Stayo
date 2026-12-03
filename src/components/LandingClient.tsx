"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Compass,
  FileText,
  Home,
  KeyRound,
  LogOut,
  MapPin,
  MoreVertical,
  Navigation,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { formatRupiah } from "@/lib/pricing";

export interface LandingDoorData {
  no_kamar: string;
  id_tipe: number;
  nama_kamar: string;
  lantai: number;
  foto_url: string;
  status_kamar: string;
  nama_tipe: string;
  kapasitas: number;
  available: boolean;
  priceSolo: number | null;
  priceNonAc: number;
  priceAc: number | null;
}

const STAYO_ADDRESS =
  "Gg. Hansip Karno Waluyo No.681, Tegal Panggung, Kec. Danurejan, Kota Yogyakarta, DI Yogyakarta 55212";

const STATEMENT_WORDS =
  "Stayo menyatukan kehangatan penginapan kayu jati, pemesanan langsung tanpa biaya perantara, dan check-in digital dalam satu pengalaman menginap yang tenang di Yogyakarta.".split(
    " "
  );

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function smoothRange(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0;
  return easeInOutCubic(clamp01((p - start) / (end - start)));
}

function setElementInert(el: HTMLElement | null, isInert: boolean) {
  if (!el) return;
  if (isInert) {
    el.setAttribute("inert", "");
    el.setAttribute("aria-hidden", "true");
  } else {
    el.removeAttribute("inert");
    el.removeAttribute("aria-hidden");
  }
}

export function LandingClient({
  user,
  defaultCheckIn,
  defaultCheckOut,
  allDoors,
}: {
  user: SessionUser | null;
  defaultCheckIn: string;
  defaultCheckOut: string;
  allDoors: LandingDoorData[];
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [mobileActiveIdx, setMobileActiveIdx] = useState(0);

  // Structural / container refs
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileSlideRef = useRef<HTMLDivElement>(null);
  const statementRef = useRef<HTMLElement>(null);
  const howRef = useRef<HTMLElement>(null);
  const showcaseRef = useRef<HTMLElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const bannerScaleRef = useRef<HTMLDivElement>(null);

  // Section 2 word refs (direct color updates only on state flip)
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Section 3 scroll-linked tilt & badge refs
  const howCard1Ref = useRef<HTMLDivElement>(null);
  const howThumbRef = useRef<HTMLAnchorElement>(null);
  const howCard2Ref = useRef<HTMLDivElement>(null);
  const howQrRef = useRef<HTMLSpanElement>(null);
  const howCard3Ref = useRef<HTMLDivElement>(null);
  const howDoorBadgeRef = useRef<HTMLAnchorElement>(null);

  // Section 4 Phase 1 & Phase 2 simultaneously mounted DOM refs
  const phase1Ref = useRef<HTMLDivElement>(null);
  const phase2Ref = useRef<HTMLDivElement>(null);

  const p1LeftRef = useRef<HTMLDivElement>(null);
  const p1RightRef = useRef<HTMLDivElement>(null);
  const p1GlideRef = useRef<HTMLDivElement>(null);
  const p1GlideOutRef = useRef<HTMLDivElement>(null);
  const p1GlideInRef = useRef<HTMLDivElement>(null);

  const p2LeftRef = useRef<HTMLDivElement>(null);
  const p2RightRef = useRef<HTMLDivElement>(null);
  const p2GlideRef = useRef<HTMLDivElement>(null);
  const p2GlideOutRef = useRef<HTMLDivElement>(null);
  const p2GlideInRef = useRef<HTMLDivElement>(null);

  const availableDoors = allDoors.filter((d) => d.available);
  const availableCount = availableDoors.length;
  const totalDoors = allDoors.length || 7;

  const door01 = allDoors.find((d) => d.no_kamar === "01") || allDoors[0];
  const door02 = allDoors.find((d) => d.no_kamar === "02") || allDoors[1] || allDoors[0];
  const door04 =
    allDoors.find((d) => d.no_kamar === "04") ||
    allDoors.find((d) => d.id_tipe === 2) ||
    allDoors[0];
  const firstAvailableDoor = availableDoors[0] || allDoors[0];

  const minSoloPrice = door01?.priceSolo ?? door01?.priceNonAc ?? 70000;
  const smallTwoPrice = door01?.priceNonAc ?? 100000;
  const familyNonAcPrice = door02?.priceNonAc ?? 150000;
  const familyAcPrice = door04?.priceAc ?? door04?.priceNonAc ?? 200000;
  const minK = Math.round(minSoloPrice / 1000);

  const kamarSearchHref = `/kamar?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}`;

  useEffect(() => {
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    const syncPrefs = () => {
      setReducedMotion(mqMotion.matches);
      setIsDesktop(mqDesktop.matches);
    };
    syncPrefs();
    mqMotion.addEventListener("change", syncPrefs);
    mqDesktop.addEventListener("change", syncPrefs);
    return () => {
      mqMotion.removeEventListener("change", syncPrefs);
      mqDesktop.removeEventListener("change", syncPrefs);
    };
  }, []);

  // Direct DOM + GPU transform scroll choreography loop (zero React re-renders)
  useEffect(() => {
    const p1RightLines = Array.from(
      p1RightRef.current?.querySelectorAll<HTMLElement>("[data-line]") ?? []
    );
    const p2RightLines = Array.from(
      p2RightRef.current?.querySelectorAll<HTMLElement>("[data-line]") ?? []
    );
    const p1OutOverlays = Array.from(
      p1GlideOutRef.current?.querySelectorAll<HTMLElement>("[data-overlay]") ?? []
    );
    const p1InOverlays = Array.from(
      p1GlideInRef.current?.querySelectorAll<HTMLElement>("[data-overlay]") ?? []
    );
    const p2InOverlays = Array.from(
      p2GlideInRef.current?.querySelectorAll<HTMLElement>("[data-overlay]") ?? []
    );

    const wordActiveState: boolean[] = STATEMENT_WORDS.map(() => false);
    let lastIsPhase2: boolean | null = null;
    let lastP1LeftInert: boolean | null = null;
    let lastP1OutInert: boolean | null = null;
    let lastP1InInert: boolean | null = null;
    let lastP2LeftInert: boolean | null = null;
    let lastP2OutInert: boolean | null = null;
    let lastP2InInert: boolean | null = null;

    const target = { reveal: 0.25, how: 1, showcase: 0, banner: 0.35 };
    const curr = { reveal: 0.25, how: 1, showcase: 0, banner: 0.35 };
    let rafId = 0;
    let lastTime = 0;

    function measureTargets() {
      if (reducedMotion) {
        target.reveal = 1;
        target.how = 1;
        target.showcase = 0;
        target.banner = 1;
        return;
      }

      const vh = window.innerHeight || 800;

      if (statementRef.current) {
        const rect = statementRef.current.getBoundingClientRect();
        target.reveal = clamp01((vh * 0.85 - rect.top) / (vh * 0.55));
      }

      if (howRef.current) {
        const rect = howRef.current.getBoundingClientRect();
        target.how = clamp01((vh * 0.85 - rect.top) / (rect.height + vh * 0.25));
      }

      if (showcaseRef.current) {
        const rect = showcaseRef.current.getBoundingClientRect();
        const scrollable = rect.height - vh;
        if (scrollable > 0) {
          target.showcase = clamp01(-rect.top / scrollable);
        }
      }

      if (bannerRef.current) {
        const rect = bannerRef.current.getBoundingClientRect();
        target.banner = clamp01((vh * 0.95 - rect.top) / (vh * 0.65));
      }
    }

    function applyStyles(s: typeof curr) {
      // 1. Section 2 word-by-word reveal (mutate color only when flipped)
      const wordCount = STATEMENT_WORDS.length;
      for (let i = 0; i < wordCount; i++) {
        const active = reducedMotion || s.reveal >= i / wordCount;
        if (wordActiveState[i] !== active) {
          wordActiveState[i] = active;
          const el = wordRefs.current[i];
          if (el) {
            el.style.color = active ? "var(--lp-ink)" : "#6F706B";
          }
        }
      }

      // 2. Section 3 desktop scroll-linked tilt & staggered micro-badges
      if (isDesktop && !reducedMotion) {
        const h = s.how;
        const s1Thumb = smoothRange(h, 0.08, 0.30);
        const c2Swing = smoothRange(h, 0.22, 0.62);
        const b2Badge = smoothRange(h, 0.45, 0.70);
        const c3Swing = smoothRange(h, 0.42, 0.78);
        const b3Badge = smoothRange(h, 0.60, 0.85);

        if (howCard1Ref.current) {
          howCard1Ref.current.style.transform = `translate3d(0, ${(0.5 - h) * 18}px, 0) rotate(3deg)`;
        }
        if (howThumbRef.current) {
          howThumbRef.current.style.opacity = String(s1Thumb);
          howThumbRef.current.style.transform = `scale3d(${0.65 + s1Thumb * 0.35}, ${0.65 + s1Thumb * 0.35}, 1)`;
        }
        if (howCard2Ref.current) {
          howCard2Ref.current.style.opacity = String(0.55 + c2Swing * 0.45);
          howCard2Ref.current.style.transform = `rotate(${6 - c2Swing * 10.5}deg)`;
        }
        if (howQrRef.current) {
          howQrRef.current.style.opacity = String(b2Badge);
          howQrRef.current.style.transform = `scale3d(${0.4 + b2Badge * 0.6}, ${0.4 + b2Badge * 0.6}, 1)`;
        }
        if (howCard3Ref.current) {
          howCard3Ref.current.style.opacity = String(0.55 + c3Swing * 0.45);
          howCard3Ref.current.style.transform = `rotate(${-6 + c3Swing * 9.5}deg)`;
        }
        if (howDoorBadgeRef.current) {
          howDoorBadgeRef.current.style.opacity = String(b3Badge);
          howDoorBadgeRef.current.style.transform = `scale3d(${0.5 + b3Badge * 0.5}, ${0.5 + b3Badge * 0.5}, 1)`;
        }
      } else {
        if (howCard1Ref.current) howCard1Ref.current.style.transform = "";
        if (howThumbRef.current) {
          howThumbRef.current.style.opacity = "";
          howThumbRef.current.style.transform = "";
        }
        if (howCard2Ref.current) {
          howCard2Ref.current.style.opacity = "";
          howCard2Ref.current.style.transform = "";
        }
        if (howQrRef.current) {
          howQrRef.current.style.opacity = "";
          howQrRef.current.style.transform = "";
        }
        if (howCard3Ref.current) {
          howCard3Ref.current.style.opacity = "";
          howCard3Ref.current.style.transform = "";
        }
        if (howDoorBadgeRef.current) {
          howDoorBadgeRef.current.style.opacity = "";
          howDoorBadgeRef.current.style.transform = "";
        }
      }

      // 3. Section 4 desktop 4-part Right-to-Left Morphing Curtain-Slide
      if (isDesktop && !reducedMotion) {
        const p = s.showcase;
        const isPhase2 = p >= 0.56;

        if (lastIsPhase2 !== isPhase2) {
          lastIsPhase2 = isPhase2;
          if (phase1Ref.current) {
            phase1Ref.current.style.visibility = isPhase2 ? "hidden" : "visible";
            phase1Ref.current.style.pointerEvents = isPhase2 ? "none" : "auto";
          }
          if (phase2Ref.current) {
            phase2Ref.current.style.visibility = isPhase2 ? "visible" : "hidden";
            phase2Ref.current.style.pointerEvents = isPhase2 ? "auto" : "none";
          }
        }

        if (!isPhase2) {
          const t1 = smoothRange(p, 0.14, 0.44);
          const r1 = smoothRange(p, 0.24, 0.46);
          const b1 = smoothRange(p, 0.36, 0.48);

          const leftOp = clamp01(1 - t1 * 1.35);
          if (p1LeftRef.current) {
            p1LeftRef.current.style.transform = `scale3d(${1 - t1 * 0.08}, ${1 - t1 * 0.08}, 1)`;
            p1LeftRef.current.style.opacity = String(leftOp);
            p1LeftRef.current.style.pointerEvents = t1 > 0.05 ? "none" : "auto";
          }
          const leftInert = leftOp < 0.08;
          if (lastP1LeftInert !== leftInert) {
            lastP1LeftInert = leftInert;
            setElementInert(p1LeftRef.current, leftInert);
          }

          if (p1RightRef.current) {
            p1RightRef.current.style.transform = `translate3d(0, ${(1 - r1) * 72}px, 0)`;
            p1RightRef.current.style.opacity = String(r1);
            p1RightRef.current.style.pointerEvents = r1 > 0.8 ? "auto" : "none";
          }
          for (const lineEl of p1RightLines) {
            lineEl.style.transform = `translate3d(0, ${(1 - r1) * 24}px, 0)`;
            lineEl.style.opacity = String(r1);
          }

          if (p1GlideRef.current) {
            p1GlideRef.current.style.transform = `translate3d(calc((100% + 20px) * ${-t1}), 0, 0)`;
          }
          if (p1GlideOutRef.current) {
            p1GlideOutRef.current.style.transform = `translate3d(0, ${t1 * 100}%, 0)`;
            p1GlideOutRef.current.style.pointerEvents = t1 > 0.1 ? "none" : "auto";
          }
          const outOp = 1 - clamp01(t1 * 2.5);
          for (const ov of p1OutOverlays) {
            ov.style.opacity = String(outOp);
            ov.style.transform = `translate3d(0, ${(1 - outOp) * 14}px, 0) scale3d(${0.92 + outOp * 0.08}, ${0.92 + outOp * 0.08}, 1)`;
          }
          const outInert = t1 > 0.25;
          if (lastP1OutInert !== outInert) {
            lastP1OutInert = outInert;
            setElementInert(p1GlideOutRef.current, outInert);
          }

          if (p1GlideInRef.current) {
            p1GlideInRef.current.style.transform = `translate3d(0, ${(t1 - 1) * 100}%, 0)`;
            p1GlideInRef.current.style.pointerEvents = t1 < 0.9 ? "none" : "auto";
          }
          for (const ov of p1InOverlays) {
            ov.style.opacity = String(b1);
            ov.style.transform = `translate3d(0, ${(1 - b1) * 14}px, 0) scale3d(${0.92 + b1 * 0.08}, ${0.92 + b1 * 0.08}, 1)`;
          }
          const inInert = t1 < 0.75;
          if (lastP1InInert !== inInert) {
            lastP1InInert = inInert;
            setElementInert(p1GlideInRef.current, inInert);
          }
        } else {
          const t2 = smoothRange(p, 0.56, 0.86);
          const r2 = smoothRange(p, 0.66, 0.88);
          const b2 = smoothRange(p, 0.78, 0.90);

          const leftOp = clamp01(1 - t2 * 1.35);
          if (p2LeftRef.current) {
            p2LeftRef.current.style.transform = `scale3d(${1 - t2 * 0.08}, ${1 - t2 * 0.08}, 1)`;
            p2LeftRef.current.style.opacity = String(leftOp);
            p2LeftRef.current.style.pointerEvents = t2 > 0.05 ? "none" : "auto";
          }
          const leftInert = leftOp < 0.08;
          if (lastP2LeftInert !== leftInert) {
            lastP2LeftInert = leftInert;
            setElementInert(p2LeftRef.current, leftInert);
          }

          if (p2RightRef.current) {
            p2RightRef.current.style.transform = `translate3d(0, ${(1 - r2) * 72}px, 0)`;
            p2RightRef.current.style.opacity = String(r2);
            p2RightRef.current.style.pointerEvents = r2 > 0.8 ? "auto" : "none";
          }
          for (const lineEl of p2RightLines) {
            lineEl.style.transform = `translate3d(0, ${(1 - r2) * 24}px, 0)`;
            lineEl.style.opacity = String(r2);
          }

          if (p2GlideRef.current) {
            p2GlideRef.current.style.transform = `translate3d(calc((100% + 20px) * ${-t2}), 0, 0)`;
          }
          if (p2GlideOutRef.current) {
            p2GlideOutRef.current.style.transform = `translate3d(0, ${t2 * 100}%, 0)`;
            p2GlideOutRef.current.style.pointerEvents = t2 > 0.1 ? "none" : "auto";
          }
          const outInert = t2 > 0.25;
          if (lastP2OutInert !== outInert) {
            lastP2OutInert = outInert;
            setElementInert(p2GlideOutRef.current, outInert);
          }

          if (p2GlideInRef.current) {
            p2GlideInRef.current.style.transform = `translate3d(0, ${(t2 - 1) * 100}%, 0)`;
            p2GlideInRef.current.style.pointerEvents = t2 < 0.9 ? "none" : "auto";
          }
          for (const ov of p2InOverlays) {
            ov.style.opacity = String(b2);
            ov.style.transform = `translate3d(0, ${(1 - b2) * 14}px, 0) scale3d(${0.92 + b2 * 0.08}, ${0.92 + b2 * 0.08}, 1)`;
          }
          const inInert = t2 < 0.75;
          if (lastP2InInert !== inInert) {
            lastP2InInert = inInert;
            setElementInert(p2GlideInRef.current, inInert);
          }
        }
      }

      // 4. Section 6 expanding banner over marquee (pure GPU scale3d — zero clip-path repaint)
      if (bannerScaleRef.current) {
        if (reducedMotion) {
          bannerScaleRef.current.style.transform = "scale3d(1, 1, 1)";
        } else {
          const bp = s.banner;
          const scaleX = 0.78 + bp * 0.22;
          const scaleY = 0.90 + bp * 0.10;
          bannerScaleRef.current.style.transform = `scale3d(${scaleX}, ${scaleY}, 1)`;
        }
      }
    }

    function tick(now: number) {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      const alpha = 1 - Math.exp(-dt * 14);

      curr.reveal += (target.reveal - curr.reveal) * alpha;
      curr.how += (target.how - curr.how) * alpha;
      curr.showcase += (target.showcase - curr.showcase) * alpha;
      curr.banner += (target.banner - curr.banner) * alpha;

      const maxDelta = Math.max(
        Math.abs(target.reveal - curr.reveal),
        Math.abs(target.how - curr.how),
        Math.abs(target.showcase - curr.showcase),
        Math.abs(target.banner - curr.banner)
      );

      if (maxDelta < 0.0006) {
        curr.reveal = target.reveal;
        curr.how = target.how;
        curr.showcase = target.showcase;
        curr.banner = target.banner;
        applyStyles(curr);
        rafId = 0;
        lastTime = 0;
        return;
      }

      applyStyles(curr);
      rafId = window.requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!rafId && !reducedMotion) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function onScrollOrResize() {
      measureTargets();
      if (reducedMotion) {
        curr.reveal = target.reveal;
        curr.how = target.how;
        curr.showcase = target.showcase;
        curr.banner = target.banner;
        applyStyles(curr);
      } else {
        startLoop();
      }
    }

    // Immediate snap on mount so page opens in exact scroll position with 0 jump
    measureTargets();
    curr.reveal = target.reveal;
    curr.how = target.how;
    curr.showcase = target.showcase;
    curr.banner = target.banner;
    applyStyles(curr);

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [isDesktop, reducedMotion]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMenuOpen(false);
    router.refresh();
  }

  const staffHref =
    user?.peran === "PENJAGA"
      ? "/penjaga"
      : user?.peran === "PETUGAS"
        ? "/petugas"
        : "/pemilik";

  const slides = [
    {
      index: 0 as const,
      number: "01",
      bgClass: "bg-[var(--lp-mint)]",
      titleLines: ["Pesan langsung ke", "penginapan — tarif jujur", "tanpa komisi OTA."],
      description:
        "Anda terhubung langsung dengan sistem penginapan Stayo. Harga yang tampil sudah final sesuai tanggal menginap dan kebutuhan AC atau Non-AC.",
      reverseLayout: false,
      photo: door04?.foto_url || "/images/kamar-besar-04.jpg",
      photoAlt: "Kamar Keluarga Jati dengan pencahayaan hangat",
      badgeTopLeft: null,
      badgeTopRight: null,
      badgeBottomRight: "Tarif langsung",
      floatingCard: {
        price: formatRupiah(familyAcPrice),
        title: door04?.nama_kamar || "Kamar Besar 04",
        specs: `Pintu ${door04?.no_kamar || "04"}  |  AC  |  1–${door04?.kapasitas || 5} tamu`,
      },
    },
    {
      index: 1 as const,
      number: "02",
      bgClass: "bg-[var(--lp-stone)]",
      titleLines: ["Dekat Malioboro & Stasiun", "Lempuyangan, tetap tenang", "untuk beristirahat."],
      description:
        "Berlokasi di Gang Hansip Karno Waluyo, Danurejan — cukup 5 menit ke kawasan Malioboro dan 7 menit menuju Stasiun Lempuyangan.",
      reverseLayout: true,
      photo: "/images/hero-registrasi.jpg",
      photoAlt: "Teras kayu jati asri Stayo Yogyakarta",
      badgeTopLeft: `${totalDoors} pintu jati`,
      badgeTopRight: "Danurejan, Yogya",
      badgeBottomRight: "Check-in 13.00 WIB",
      floatingCard: null,
    },
    {
      index: 2 as const,
      number: "03",
      bgClass: "bg-[var(--lp-mint)]",
      titleLines: ["Check-in digital cepat,", "batal gratis hingga 24 jam", "sebelumnya."],
      description:
        "Setelah lunas via QRIS, VA, atau kartu, Anda langsung mendapat Kunci Digital. Verifikasi KTP dilakukan secara fisik saat tiba tanpa disimpan sistem.",
      reverseLayout: true,
      photo: "/images/hero-login.jpg",
      photoAlt: "Lobi lengkung kayu jati Stayo",
      badgeTopLeft: "Privasi terjaga",
      badgeTopRight: null,
      badgeBottomRight: "Batal gratis ≥24 jam",
      floatingCard: {
        price: formatRupiah(minSoloPrice),
        title: door01?.nama_kamar || "Kamar Kecil 01",
        specs: `Pintu ${door01?.no_kamar || "01"}  |  Kipas  |  1–${door01?.kapasitas || 2} tamu`,
      },
    },
  ];

  function renderTextCardContent(slide: (typeof slides)[number]) {
    return (
      <div
        className={`rounded-[22px] ${slide.bgClass} p-7 sm:p-10 h-full min-h-[380px] sm:min-h-[470px] flex flex-col justify-between`}
      >
        <h3 className="text-[26px] sm:text-[34px] font-medium tracking-[-0.025em] leading-[1.18] text-[var(--lp-ink)] max-w-[440px]">
          {slide.titleLines.map((line, i) => (
            <span key={i} className="block overflow-hidden">
              <span data-line="true" className="block">
                {line}
              </span>
            </span>
          ))}
        </h3>

        <div className="mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="flex items-center gap-2" aria-label={`Poin ${slide.number} dari 03`}>
            <span className="w-10 h-10 rounded-full border-[1.5px] border-[var(--lp-ink)] text-xs font-semibold tabular-nums flex items-center justify-center text-[var(--lp-ink)]">
              {slide.number}
            </span>
            <span className="w-10 h-10 rounded-full border border-black/15 text-xs font-medium tabular-nums flex items-center justify-center text-[var(--lp-body)]">
              03
            </span>
          </div>

          <p className="text-[13.5px] sm:text-[14px] text-[#35322C] leading-[1.6] max-w-[270px]">
            {slide.description}
          </p>
        </div>
      </div>
    );
  }

  function renderPhotoCardContent(slide: (typeof slides)[number]) {
    return (
      <div className="relative rounded-[22px] overflow-hidden h-full min-h-[340px] sm:min-h-[470px] bg-[var(--lp-stone)]">
        <img
          src={slide.photo}
          alt={slide.photoAlt}
          decoding="async"
          className="w-full h-full object-cover absolute inset-0"
        />

        {/* Top pills */}
        <div
          data-overlay="true"
          className="relative z-10 p-5 sm:p-6 flex items-start justify-between gap-2"
        >
          {slide.badgeTopLeft ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lp-dark)] text-white px-3.5 py-2 text-xs font-medium shadow-md">
              <Building2 className="w-3.5 h-3.5 text-[var(--lp-lime)]" aria-hidden="true" />
              {slide.badgeTopLeft}
            </span>
          ) : (
            <span />
          )}

          {slide.badgeTopRight && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] px-3.5 py-2 text-xs font-semibold shadow-md">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {slide.badgeTopRight}
            </span>
          )}
        </div>

        {/* Bottom floating room card or link pill */}
        <div
          data-overlay="true"
          className="absolute inset-x-5 sm:inset-x-6 bottom-5 sm:bottom-6 z-10 flex items-end justify-between gap-3 flex-wrap"
        >
          {slide.floatingCard ? (
            <Link
              href={kamarSearchHref}
              className="lp-focus group flex items-center gap-3 rounded-2xl bg-white p-2.5 pr-4 shadow-[0_18px_40px_rgba(14,13,10,0.22)] hover:-translate-y-0.5 transition-transform"
            >
              <div className="w-16 h-14 rounded-xl overflow-hidden bg-[var(--lp-stone)] shrink-0">
                <img
                  src={slide.photo}
                  alt=""
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--lp-ink)] tabular-nums">
                  {slide.floatingCard.price}
                </div>
                <div className="text-[11px] text-[var(--lp-body)] mt-0.5">
                  {slide.floatingCard.specs}
                </div>
              </div>
              <span className="w-8 h-8 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] flex items-center justify-center shrink-0 ml-1">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </Link>
          ) : (
            <Link
              href={kamarSearchHref}
              className="lp-focus inline-flex items-center gap-2 rounded-full bg-white text-[var(--lp-ink)] px-4 py-2 text-xs font-semibold shadow-md hover:bg-[var(--lp-surface)] transition-colors"
            >
              <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cek kamar sekarang</span>
            </Link>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#161716]/85 text-white px-4 py-2 text-xs font-medium shadow-md">
            {slide.index === 2 && (
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--lp-lime)]" aria-hidden="true" />
            )}
            <span>{slide.badgeBottomRight}</span>
          </span>
        </div>
      </div>
    );
  }

  function renderSlidePair(slide: (typeof slides)[number]) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className={slide.reverseLayout ? "lg:order-2" : "lg:order-1"}>
          {renderTextCardContent(slide)}
        </div>
        <div className={slide.reverseLayout ? "lg:order-1" : "lg:order-2"}>
          {renderPhotoCardContent(slide)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--lp-canvas)] text-[var(--lp-ink)] selection:bg-[var(--lp-lime)] selection:text-[var(--lp-ink)]">
      <main>
        {/* ============================================================
            SECTION 1: INSET ROUNDED PHOTO HERO + FLOATING NAVBAR
        ============================================================ */}
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 pt-3 sm:pt-5">
          <section
            aria-label="Pengenalan Stayo Yogyakarta"
            className="relative rounded-[24px] sm:rounded-[28px] overflow-hidden min-h-[600px] sm:min-h-[680px] lg:min-h-[720px] flex flex-col justify-between bg-[#ECE8DD]"
          >
            {/* Background architectural photograph */}
            <img
              src="/images/landing-hero.jpg"
              alt="Arsitektur kayu jati Stayo Yogyakarta di pagi hari"
              className="absolute inset-0 w-full h-full object-cover object-left sm:object-center"
            />

            {/* Floating minimalist transparent navbar */}
            <header className="relative z-30 flex items-center justify-between px-5 sm:px-9 lg:px-12 pt-5 sm:pt-7">
              <Link
                href="/"
                className="lp-focus inline-flex items-center gap-2 text-[22px] sm:text-[24px] font-medium tracking-[-0.03em] text-[var(--lp-ink)] rounded-lg py-1"
              >
                <span>Stayo</span>
              </Link>

              <div className="relative flex items-center gap-2.5" ref={menuRef}>
                <Link
                  href={kamarSearchHref}
                  className="lp-focus inline-flex items-center justify-center rounded-[10px] bg-[var(--lp-dark)] text-white px-4 sm:px-5 py-2.5 text-[13px] sm:text-sm font-medium hover:bg-[#2a2b29] transition-colors"
                >
                  Pesan kamar
                </Link>

                <button
                  type="button"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="lp-focus inline-flex items-center gap-1.5 rounded-[10px] bg-white/95 text-[var(--lp-ink)] px-3.5 sm:px-4 py-2.5 text-[13px] sm:text-sm font-medium shadow-sm hover:bg-white transition-colors cursor-pointer"
                >
                  <span>Menu</span>
                  <MoreVertical className="w-3.5 h-3.5 text-[var(--lp-body)]" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Navigasi utama Stayo"
                    className="absolute right-0 top-full mt-2.5 w-64 rounded-2xl bg-white border border-[var(--lp-border)] shadow-[0_20px_50px_rgba(14,13,10,0.16)] p-2 z-50 text-sm"
                  >
                    <div className="px-3 py-2 border-b border-[var(--lp-border)] mb-1">
                      <div className="text-xs font-medium text-[var(--lp-muted)]">
                        {user ? `Masuk sebagai ${user.nama}` : "Stayo Yogyakarta"}
                      </div>
                    </div>

                    <Link
                      role="menuitem"
                      href={kamarSearchHref}
                      onClick={() => setMenuOpen(false)}
                      className="lp-focus flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-[var(--lp-ink)] hover:bg-[var(--lp-surface)] transition-colors"
                    >
                      <span>Cek &amp; pesan kamar</span>
                      <ArrowUpRight className="w-4 h-4 text-[var(--lp-muted)]" />
                    </Link>
                    <a
                      role="menuitem"
                      href="#cara-kerja"
                      onClick={() => setMenuOpen(false)}
                      className="lp-focus flex items-center justify-between px-3 py-2 rounded-xl text-[var(--lp-body)] hover:bg-[var(--lp-surface)] transition-colors"
                    >
                      <span>Cara kerjanya</span>
                    </a>
                    <a
                      role="menuitem"
                      href="#keunggulan"
                      onClick={() => setMenuOpen(false)}
                      className="lp-focus flex items-center justify-between px-3 py-2 rounded-xl text-[var(--lp-body)] hover:bg-[var(--lp-surface)] transition-colors"
                    >
                      <span>Keunggulan menginap</span>
                    </a>
                    <a
                      role="menuitem"
                      href="#lokasi"
                      onClick={() => setMenuOpen(false)}
                      className="lp-focus flex items-center justify-between px-3 py-2 rounded-xl text-[var(--lp-body)] hover:bg-[var(--lp-surface)] transition-colors"
                    >
                      <span>Lokasi &amp; akses</span>
                    </a>
                    <Link
                      role="menuitem"
                      href={user ? "/pesanan" : "/login"}
                      onClick={() => setMenuOpen(false)}
                      className="lp-focus flex items-center justify-between px-3 py-2 rounded-xl text-[var(--lp-body)] hover:bg-[var(--lp-surface)] transition-colors"
                    >
                      <span>Pesanan saya</span>
                    </Link>

                    <div className="border-t border-[var(--lp-border)] mt-1.5 pt-1.5 space-y-1">
                      {user ? (
                        <>
                          {user.peran !== "TAMU" && (
                            <Link
                              role="menuitem"
                              href={staffHref}
                              onClick={() => setMenuOpen(false)}
                              className="lp-focus flex items-center justify-between px-3 py-2 rounded-xl font-medium bg-[var(--lp-mint)] text-[var(--lp-ink)]"
                            >
                              <span>Dashboard {user.peran.toLowerCase()}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleLogout}
                            className="lp-focus w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-[#B5523B] hover:bg-[#F6E3DC]/60 transition-colors cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Keluar akun</span>
                          </button>
                        </>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5 p-1">
                          <Link
                            role="menuitem"
                            href="/login"
                            onClick={() => setMenuOpen(false)}
                            className="lp-focus text-center py-2 rounded-xl border border-[var(--lp-border)] font-medium text-[var(--lp-ink)] hover:bg-[var(--lp-surface)]"
                          >
                            Masuk
                          </Link>
                          <Link
                            role="menuitem"
                            href="/register"
                            onClick={() => setMenuOpen(false)}
                            className="lp-focus text-center py-2 rounded-xl bg-[var(--lp-dark)] text-white font-medium hover:bg-[#2a2b29]"
                          >
                            Daftar
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </header>

            {/* Hero foreground content + spatial floating UI */}
            <div className="relative z-10 flex-1 flex flex-col justify-between px-5 sm:px-9 lg:px-12 pb-8 sm:pb-12 pt-10 sm:pt-14">
              <div className="max-w-[500px]">
                <h1 className="text-[40px] sm:text-[56px] lg:text-[64px] font-medium tracking-[-0.03em] leading-[1.06] text-[var(--lp-ink)] break-words">
                  Singgah Hangat di Jantung Jogja
                </h1>
                <p className="mt-4 sm:mt-5 text-[15px] sm:text-[16px] text-[#35322C] leading-[1.58] max-w-[390px]">
                  Penginapan kayu jati 7 kamar dekat Malioboro dan Stasiun Lempuyangan. Cek ketersediaan langsung dan pesan kamar tanpa perantara.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href={kamarSearchHref}
                    className="lp-focus inline-flex items-center gap-2 rounded-[10px] bg-[var(--lp-dark)] text-white px-6 py-3.5 text-sm font-medium hover:bg-[#2a2b29] transition-colors shadow-sm"
                  >
                    <span>Pesan kamar sekarang</span>
                  </Link>
                  <a
                    href="#cara-kerja"
                    className="lp-focus inline-flex items-center gap-1.5 rounded-[10px] bg-white/90 text-[var(--lp-ink)] px-5 py-3.5 text-sm font-medium hover:bg-white transition-colors"
                  >
                    <span>Pelajari alurnya</span>
                  </a>
                </div>
              </div>

              {/* Mobile compact availability summary */}
              <div className="mt-10 md:hidden">
                <Link
                  href={kamarSearchHref}
                  className="lp-focus inline-flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-lg border border-white"
                >
                  <span className="w-8 h-8 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] flex items-center justify-center shrink-0">
                    <Home className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-[var(--lp-ink)] tabular-nums">
                      {availableCount} dari {totalDoors} pintu siap huni hari ini
                    </div>
                    <div className="text-[11px] text-[var(--lp-body)] tabular-nums">
                      Mulai {formatRupiah(minSoloPrice)} per malam
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--lp-ink)] ml-1" />
                </Link>
              </div>

              {/* Desktop tilted preview cards anchored above lower-right teak house */}
              <div className="hidden md:block">
                <div className="absolute right-8 lg:right-14 bottom-8 lg:bottom-11 flex items-end">
                  {/* Back card */}
                  <Link
                    href={`/kamar/${door01?.no_kamar || "01"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}&opsi=Non-AC&guests=2`}
                    className="lp-focus hidden lg:block w-44 rounded-2xl bg-white p-2 shadow-[0_20px_44px_rgba(14,13,10,0.2)] rotate-[9deg] -mr-8 mb-6 hover:rotate-[5deg] transition-transform"
                  >
                    <div className="h-24 rounded-xl overflow-hidden bg-[var(--lp-stone)]">
                      <img
                        src={door01?.foto_url || "/images/kamar-kecil-01.jpg"}
                        alt={door01?.nama_kamar || "Kamar Kecil 01"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="pt-2 px-1 pb-0.5">
                      <div className="text-xs font-semibold text-[var(--lp-ink)] tabular-nums">
                        {formatRupiah(smallTwoPrice)}
                      </div>
                      <div className="text-[11px] text-[var(--lp-muted)] mt-0.5">
                        Pintu {door01?.no_kamar || "01"} · Kipas
                      </div>
                    </div>
                  </Link>

                  {/* Front card */}
                  <Link
                    href={`/kamar/${door04?.no_kamar || "04"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}&opsi=AC&guests=2`}
                    className="lp-focus relative z-20 w-52 lg:w-56 rounded-2xl bg-white p-2.5 shadow-[0_24px_56px_rgba(14,13,10,0.24)] -rotate-[6deg] hover:rotate-0 transition-transform"
                  >
                    <div className="h-28 lg:h-32 rounded-xl overflow-hidden bg-[var(--lp-stone)]">
                      <img
                        src={door04?.foto_url || "/images/kamar-besar-04.jpg"}
                        alt={door04?.nama_kamar || "Kamar Besar 04"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="pt-2.5 px-1 pb-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--lp-ink)] tabular-nums">
                          {formatRupiah(familyAcPrice)}
                        </span>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--lp-mint)] text-[var(--lp-ink)]">
                          {door04?.available ? "Tersedia" : "Cek tanggal"}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--lp-muted)] mt-1">
                        Pintu {door04?.no_kamar || "04"} · AC · 1–{door04?.kapasitas || 5} tamu · Lt.{" "}
                        {door04?.lantai || 1}
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ============================================================
            SECTION 2: EDITORIAL SCROLL-REVEAL STATEMENT + OVAL PILL CUTOUTS
        ============================================================ */}
        <section
          ref={statementRef}
          aria-label="Filosofi menginap di Stayo"
          className="max-w-[1220px] mx-auto px-5 sm:px-10 py-20 sm:py-28 lg:py-32"
        >
          <p className="text-[28px] sm:text-[38px] lg:text-[46px] font-normal tracking-[-0.025em] leading-[1.22] max-w-[980px]">
            {STATEMENT_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                ref={(el) => {
                  wordRefs.current[idx] = el;
                }}
                style={{ color: "#6F706B" }}
              >
                {word}{" "}
              </span>
            ))}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end mt-14 sm:mt-20">
            {/* Two oval/pill photo frames with floating spatial pills */}
            <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-7">
              <div className="relative pt-3 sm:pt-4">
                <div className="aspect-[16/10] rounded-[999px] overflow-hidden bg-[var(--lp-stone)]">
                  <img
                    src={door04?.foto_url || "/images/kamar-besar-04.jpg"}
                    alt="Interior hangat kamar kayu jati Stayo"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
                <Link
                  href={kamarSearchHref}
                  className="lp-focus absolute top-0 left-1 sm:left-0 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] pl-1 pr-2.5 sm:pl-1.5 sm:pr-4 py-1 sm:py-1.5 text-[10.5px] sm:text-xs font-semibold shadow-md hover:brightness-95 transition-[transform,filter]"
                >
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                    <Home className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[var(--lp-ink)]" aria-hidden="true" />
                  </span>
                  <span className="tabular-nums">Mulai Rp {minK} rb</span>
                </Link>
              </div>

              <div className="relative pb-2 sm:pb-3">
                <div className="aspect-[16/10] rounded-[999px] overflow-hidden bg-[var(--lp-stone)]">
                  <img
                    src="/images/hero-login.jpg"
                    alt="Pintu lengkung kayu jati menuju taman Stayo"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="absolute -bottom-1 left-1 sm:left-2 inline-flex items-center rounded-full bg-[var(--lp-dark)] text-white px-2.5 sm:px-4 py-1 sm:py-2 text-[10.5px] sm:text-xs font-medium -rotate-3 shadow-md tabular-nums">
                  <span className="sm:hidden">{availableCount}/{totalDoors} pintu</span>
                  <span className="hidden sm:inline">
                    {availableCount} dari {totalDoors} pintu tersedia
                  </span>
                </div>

                <Link
                  href={kamarSearchHref}
                  aria-label="Lihat semua kamar tersedia"
                  className="lp-focus absolute bottom-0 sm:bottom-1 right-1 sm:right-2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white border border-[var(--lp-border)] text-[var(--lp-ink)] flex items-center justify-center shadow-md hover:scale-105 transition-transform"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 lg:pl-8">
              <p className="text-[15px] sm:text-[16px] text-[var(--lp-body)] leading-[1.68] max-w-[360px] lg:ml-auto">
                Tanpa biaya platform tambahan dan tanpa antre lama di resepsionis. Pilih pintu favorit Anda, bayar aman, dan langsung beristirahat setibanya di Jogja.
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 3: DARK INSET FRAME — "Cara kerjanya?" VERTICAL BUILDING
        ============================================================ */}
        <div id="cara-kerja" className="max-w-[1380px] mx-auto px-3 sm:px-6 scroll-mt-6">
          <section
            ref={howRef}
            aria-labelledby="heading-cara-kerja"
            className="relative rounded-[24px] sm:rounded-[28px] bg-[var(--lp-dark)] text-white py-12 sm:py-24 px-5 sm:px-10 lg:px-14 overflow-hidden"
          >
            <div className="text-center max-w-lg mx-auto relative z-20">
              <h2
                id="heading-cara-kerja"
                className="text-[36px] sm:text-[48px] font-medium tracking-[-0.03em] leading-[1.1] text-white"
              >
                Cara kerjanya?
              </h2>
              <p className="mt-3 text-[15px] text-[#A2A39E]">
                Cek langsung. Bayar transparan. Check-in tanpa repot.
              </p>
            </div>

            {/* Vertical symmetrical architectural centerpiece + floating tilted step cards */}
            <div className="relative max-w-[1040px] mx-auto mt-8 sm:mt-16">
              <div className="lg:mx-auto lg:w-[440px] relative rounded-[24px] overflow-hidden bg-[#1D1E1D]">
                <img
                  src="/images/landing-facade.jpg"
                  alt="Fasad dua lantai penginapan Stayo pada senja hari"
                  decoding="async"
                  className="w-full h-[250px] sm:h-[420px] lg:h-[760px] object-cover object-center"
                />
              </div>

              {/* Step 1 — Upper-left Lime card */}
              <div className="mt-6 lg:mt-0 lg:absolute lg:top-[7%] lg:left-0 lg:w-[320px] z-20">
                <div
                  ref={howCard1Ref}
                  className="rounded-[20px] bg-[var(--lp-lime)] text-[var(--lp-ink)] p-6 sm:p-7 shadow-[0_24px_56px_rgba(0,0,0,0.35)] will-change-transform"
                >
                  <h3 className="text-[20px] font-medium tracking-[-0.02em] leading-[1.2]">
                    Pilih pintu &amp; tanggal real-time
                  </h3>
                  <p className="mt-3 text-[13.5px] text-[#2A3018] leading-[1.58]">
                    Lihat ketersediaan 7 kamar Stayo secara langsung sesuai tanggal menginap, jumlah tamu, dan pilihan kipas atau AC.
                  </p>
                  <Link
                    href={kamarSearchHref}
                    className="lp-focus mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--lp-ink)] hover:opacity-75 transition-opacity"
                  >
                    <span>Lihat ketersediaan</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Opposite right small speech-bubble room thumbnail (desktop only) */}
              <Link
                ref={howThumbRef}
                href={`/kamar/${door01?.no_kamar || "01"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}`}
                aria-label="Lihat foto Kamar Kecil 01"
                className="lp-focus-dark hidden lg:block absolute top-[15%] right-[14%] z-20 group"
              >
                <div className="relative rounded-2xl bg-white p-1.5 shadow-xl w-32 group-hover:-translate-y-1 transition-transform">
                  <img
                    src={door01?.foto_url || "/images/kamar-kecil-01.jpg"}
                    alt="Cuplikan interior Kamar Kecil 01"
                    decoding="async"
                    className="w-full h-20 object-cover rounded-xl"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1.5 left-6 w-3 h-3 bg-white rotate-45"
                  />
                </div>
              </Link>

              {/* Step 2 — Mid-right White card + circular lime icon badge */}
              <div className="mt-5 lg:mt-0 lg:absolute lg:top-[40%] lg:right-0 lg:w-[320px] z-20">
                <div
                  ref={howCard2Ref}
                  className="relative rounded-[20px] bg-white text-[var(--lp-ink)] p-6 sm:p-7 shadow-[0_24px_56px_rgba(0,0,0,0.35)] will-change-transform"
                >
                  <h3 className="text-[20px] font-medium tracking-[-0.02em] leading-[1.2]">
                    Bayar aman dalam hitungan menit
                  </h3>
                  <p className="mt-3 text-[13.5px] text-[var(--lp-body)] leading-[1.58]">
                    Selesaikan pembayaran lewat QRIS, Virtual Account, atau kartu melalui Midtrans dengan penguncian kamar otomatis agar bebas bentrok.
                  </p>
                  <Link
                    href={kamarSearchHref}
                    className="lp-focus mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--lp-ink)] hover:opacity-75 transition-opacity"
                  >
                    <span>Cek tarif kamar</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>

                  <span
                    ref={howQrRef}
                    aria-hidden="true"
                    className="hidden sm:flex absolute -bottom-4 -right-3 w-12 h-12 rounded-full bg-[var(--lp-lime)] border-4 border-[var(--lp-dark)] items-center justify-center text-[var(--lp-ink)] shadow-lg"
                  >
                    <QrCode className="w-5 h-5" />
                  </span>
                </div>
              </div>

              {/* Step 3 — Lower-left White card */}
              <div className="mt-5 lg:mt-0 lg:absolute lg:bottom-[10%] lg:left-2 lg:w-[320px] z-20">
                <div
                  ref={howCard3Ref}
                  className="rounded-[20px] bg-white text-[var(--lp-ink)] p-6 sm:p-7 shadow-[0_24px_56px_rgba(0,0,0,0.35)] will-change-transform"
                >
                  <h3 className="text-[20px] font-medium tracking-[-0.02em] leading-[1.2]">
                    Datang &amp; tunjukkan kunci digital
                  </h3>
                  <p className="mt-3 text-[13.5px] text-[var(--lp-body)] leading-[1.58]">
                    Cukup tunjukkan bukti pemesanan dan KTP fisik saat check-in. Data identitas Anda tidak pernah difoto atau disimpan di sistem.
                  </p>
                  <Link
                    href={kamarSearchHref}
                    className="lp-focus mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--lp-ink)] hover:opacity-75 transition-opacity"
                  >
                    <span>Mulai pesan kamar</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Lower-right glowing hotspot badge anchored on ground-floor facade */}
              <Link
                ref={howDoorBadgeRef}
                href={`/kamar/${firstAvailableDoor?.no_kamar || "02"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}`}
                className="lp-focus-dark hidden lg:inline-flex items-center gap-2.5 absolute bottom-[11%] right-[16%] z-20 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] pl-1.5 pr-4 py-1.5 text-xs font-semibold shadow-[0_0_32px_rgba(200,230,99,0.55)] hover:scale-105 transition-transform"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <KeyRound className="w-3.5 h-3.5 text-[var(--lp-ink)]" aria-hidden="true" />
                </span>
                <span>Pintu {firstAvailableDoor?.no_kamar || "02"} · Tersedia</span>
              </Link>
            </div>
          </section>
        </div>

        {/* ============================================================
            SECTION 4: "Menginap lebih tenang" — 60FPS MORPHING CURTAIN-SLIDE
        ============================================================ */}
        <section
          id="keunggulan"
          ref={showcaseRef}
          aria-labelledby="heading-keunggulan"
          className={`max-w-[1220px] mx-auto px-5 sm:px-10 py-20 sm:py-24 scroll-mt-6 ${
            reducedMotion ? "" : "lg:py-0 lg:min-h-[340vh]"
          }`}
        >
          <div
            className={
              reducedMotion
                ? ""
                : "lg:sticky lg:top-0 lg:min-h-screen lg:flex lg:flex-col lg:justify-center lg:py-10"
            }
          >
            <div className="text-center max-w-xl mx-auto">
              <h2
                id="heading-keunggulan"
                className="text-[36px] sm:text-[48px] font-medium tracking-[-0.03em] leading-[1.1] text-[var(--lp-ink)]"
              >
                Menginap lebih tenang
              </h2>
              <p className="mt-3 text-[15px] text-[var(--lp-body)]">
                Tiga alasan tamu memilih memesan langsung di situs resmi Stayo Yogyakarta.
              </p>
            </div>

            {/* Desktop sticky stage with BOTH Phase 1 and Phase 2 pre-mounted for zero-flicker atomic flip */}
            {!reducedMotion && (
              <div className="hidden lg:block relative mt-10 h-[480px]">
                {/* PHASE 1 (01 -> 02) */}
                <div ref={phase1Ref} className="grid grid-cols-2 gap-5 h-full relative">
                  <div
                    ref={p1LeftRef}
                    className="col-start-1 row-start-1 h-full relative z-10 origin-center will-change-transform"
                  >
                    {renderTextCardContent(slides[0])}
                  </div>

                  <div
                    ref={p1RightRef}
                    className="col-start-2 row-start-1 h-full relative z-20 will-change-transform"
                  >
                    {renderTextCardContent(slides[1])}
                  </div>

                  <div
                    ref={p1GlideRef}
                    className="col-start-2 row-start-1 h-full relative z-30 rounded-[22px] overflow-hidden will-change-transform"
                  >
                    <div ref={p1GlideOutRef} className="absolute inset-0 will-change-transform">
                      {renderPhotoCardContent(slides[0])}
                    </div>
                    <div ref={p1GlideInRef} className="absolute inset-0 will-change-transform">
                      {renderPhotoCardContent(slides[1])}
                    </div>
                  </div>
                </div>

                {/* PHASE 2 (02 -> 03) */}
                <div
                  ref={phase2Ref}
                  className="grid grid-cols-2 gap-5 h-full absolute inset-0"
                  style={{ visibility: "hidden", pointerEvents: "none" }}
                >
                  <div
                    ref={p2LeftRef}
                    className="col-start-1 row-start-1 h-full relative z-10 origin-center will-change-transform"
                  >
                    {renderPhotoCardContent(slides[1])}
                  </div>

                  <div
                    ref={p2RightRef}
                    className="col-start-2 row-start-1 h-full relative z-20 will-change-transform"
                  >
                    {renderTextCardContent(slides[2])}
                  </div>

                  <div
                    ref={p2GlideRef}
                    className="col-start-2 row-start-1 h-full relative z-30 rounded-[22px] overflow-hidden will-change-transform"
                  >
                    <div ref={p2GlideOutRef} className="absolute inset-0 will-change-transform">
                      {renderTextCardContent(slides[1])}
                    </div>
                    <div ref={p2GlideInRef} className="absolute inset-0 will-change-transform">
                      {renderPhotoCardContent(slides[2])}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Desktop reduced-motion fallback */}
            {reducedMotion && (
              <div className="hidden lg:block mt-10 space-y-6">
                {slides.map((s) => (
                  <div key={s.number}>{renderSlidePair(s)}</div>
                ))}
              </div>
            )}

            {/* Mobile Horizontal Snap Carousel of Unified Compact Cards */}
            <div className="lg:hidden mt-8">
              <div
                ref={mobileSlideRef}
                onScroll={() => {
                  const el = mobileSlideRef.current;
                  if (!el) return;
                  const center = el.scrollLeft + el.clientWidth / 2;
                  let best = 0;
                  let bestDist = Infinity;
                  for (let i = 0; i < el.children.length; i++) {
                    const child = el.children[i] as HTMLElement;
                    const childCenter = child.offsetLeft + child.offsetWidth / 2;
                    const dist = Math.abs(childCenter - center);
                    if (dist < bestDist) {
                      bestDist = dist;
                      best = i;
                    }
                  }
                  setMobileActiveIdx((prev) => (prev === best ? prev : best));
                }}
                className="-mx-5 px-5 flex gap-3.5 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-2"
              >
                {slides.map((s) => {
                  const cardPillText = s.floatingCard
                    ? `${s.floatingCard.price} · Pintu ${s.index === 0 ? door04?.no_kamar || "04" : door01?.no_kamar || "01"}`
                    : "Danurejan · 5 mnt Malioboro";
                  return (
                    <article
                      key={s.number}
                      className={`w-[86vw] max-w-[360px] shrink-0 snap-center rounded-[22px] overflow-hidden ${s.bgClass} flex flex-col`}
                    >
                      <div className="relative h-[200px] bg-[var(--lp-stone)]">
                        <img
                          src={s.photo}
                          alt={s.photoAlt}
                          decoding="async"
                          className="w-full h-full object-cover"
                        />

                        <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#161716]/85 text-white px-3 py-1.5 text-[11px] font-medium shadow-md">
                          {s.index === 2 && (
                            <ShieldCheck className="w-3 h-3 text-[var(--lp-lime)]" aria-hidden="true" />
                          )}
                          <span>{s.badgeBottomRight}</span>
                        </span>

                        <Link
                          href={kamarSearchHref}
                          className="lp-focus absolute bottom-3.5 left-3.5 inline-flex items-center gap-2 rounded-full bg-white text-[var(--lp-ink)] pl-3 pr-1.5 py-1 text-xs font-semibold shadow-md"
                        >
                          <span className="tabular-nums">{cardPillText}</span>
                          <span className="w-6 h-6 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] flex items-center justify-center shrink-0">
                            {s.floatingCard ? (
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>
                        </Link>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5" aria-label={`Poin ${s.number} dari 03`}>
                              <span className="w-8 h-8 rounded-full border-[1.5px] border-[var(--lp-ink)] text-[11px] font-semibold tabular-nums flex items-center justify-center text-[var(--lp-ink)]">
                                {s.number}
                              </span>
                              <span className="w-8 h-8 rounded-full border border-black/15 text-[11px] font-medium tabular-nums flex items-center justify-center text-[var(--lp-body)]">
                                03
                              </span>
                            </div>

                            {s.index < 2 ? (
                              <span className="text-[11px] font-medium text-[var(--lp-body)]">
                                Geser →
                              </span>
                            ) : (
                              <Link
                                href={kamarSearchHref}
                                className="lp-focus text-[11px] font-semibold text-[var(--lp-ink)] underline underline-offset-4"
                              >
                                Cek kamar →
                              </Link>
                            )}
                          </div>

                          <h3 className="text-[21px] font-medium tracking-[-0.02em] leading-[1.22] text-[var(--lp-ink)] mt-4">
                            {s.titleLines.join(" ")}
                          </h3>
                        </div>

                        <p className="text-[13.5px] text-[#35322C] leading-[1.55] mt-2.5">
                          {s.description}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Interactive mobile pagination dots/pills */}
              <div className="mt-4 flex items-center justify-center gap-2" role="tablist" aria-label="Pilih poin keunggulan">
                {slides.map((s, idx) => {
                  const active = mobileActiveIdx === idx;
                  return (
                    <button
                      key={s.number}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Lihat poin ${s.number}`}
                      onClick={() => {
                        const el = mobileSlideRef.current;
                        const child = el?.children[idx] as HTMLElement | undefined;
                        if (el && child) {
                          el.scrollTo({
                            left: Math.max(0, child.offsetLeft - 20),
                            behavior: reducedMotion ? "auto" : "smooth",
                          });
                        }
                        setMobileActiveIdx(idx);
                      }}
                      className={`lp-focus h-8 px-3 rounded-full text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        active
                          ? "bg-[var(--lp-dark)] text-white"
                          : "bg-[var(--lp-stone)] text-[var(--lp-body)] hover:text-[var(--lp-ink)]"
                      }`}
                    >
                      {s.number}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 5: DARK INTERACTIVE MAP — "Jelajahi sekitar Stayo"
        ============================================================ */}
        <div id="lokasi" className="max-w-[1380px] mx-auto px-3 sm:px-6 scroll-mt-6">
          <section
            aria-labelledby="heading-lokasi"
            className="relative rounded-[24px] sm:rounded-[28px] bg-[var(--lp-dark-map)] text-white min-h-[540px] sm:min-h-[620px] overflow-hidden flex flex-col items-center justify-center px-6 py-16 sm:py-20"
          >
            {/* Stylized Yogyakarta dark street grid SVG */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 640"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
            >
              <g stroke="#292B29" strokeWidth="2.5" fill="none">
                <path d="M-40 120 L420 90 L760 190 L1240 130" />
                <path d="M-40 310 L360 280 L680 340 L1240 290" />
                <path d="M-40 500 L310 460 L790 540 L1240 470" />
                <path d="M160 -20 L220 340 L180 680" />
                <path d="M440 -20 L480 290 L420 680" />
                <path d="M770 -20 L730 330 L810 680" />
                <path d="M1010 -20 L970 300 L1050 680" />
                <path d="M100 180 L380 420 L620 460 L980 220" strokeDasharray="6 8" />
              </g>
              <g stroke="#232523" strokeWidth="1.2" fill="none">
                <circle cx="600" cy="320" r="145" />
                <circle cx="600" cy="320" r="260" />
                <circle cx="600" cy="320" r="390" />
              </g>
            </svg>

            {/* Radial center spotlight for crisp text contrast */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at 50% 48%, rgba(25,26,25,0.94) 0%, rgba(25,26,25,0.68) 48%, rgba(25,26,25,0.35) 100%)",
              }}
            />

            {/* Ambient landmark pills (lg+ perimeter) */}
            <div className="hidden lg:block" aria-hidden="true">
              <span className="absolute top-[16%] left-[22%] rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-1.5 text-xs text-white/70">
                Stasiun Tugu · 10 mnt
              </span>
              <span className="absolute top-[19%] right-[23%] rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-1.5 text-xs text-white/70">
                Tugu Jogja · 9 mnt
              </span>
              <span className="absolute bottom-[19%] left-[27%] rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-1.5 text-xs text-white/70">
                Malioboro · 5 mnt
              </span>
              <span className="absolute bottom-[17%] right-[28%] rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-1.5 text-xs text-white/70">
                St. Lempuyangan · 7 mnt
              </span>
            </div>

            {/* 3 Highlighted Lime Room Pins + Photo Callouts (lg+ perimeter) */}
            <div className="hidden lg:block">
              <Link
                href={`/kamar/${door01?.no_kamar || "01"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}&opsi=Non-AC&guests=1`}
                className="lp-focus-dark group absolute top-[20%] left-[6%] flex items-end gap-2.5"
              >
                <div className="w-24 h-20 rounded-xl bg-white p-1 shadow-2xl group-hover:-translate-y-1 transition-transform">
                  <img
                    src={door01?.foto_url || "/images/kamar-kecil-01.jpg"}
                    alt="Kamar Kecil 01"
                    decoding="async"
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] pl-1.5 pr-3.5 py-1.5 text-xs font-semibold shadow-lg tabular-nums">
                  <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center">
                    <Home className="w-3 h-3" aria-hidden="true" />
                  </span>
                  {formatRupiah(minSoloPrice)}
                </span>
              </Link>

              <Link
                href={`/kamar/${door02?.no_kamar || "02"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}&opsi=Non-AC&guests=2`}
                className="lp-focus-dark group absolute top-[34%] right-[5%] flex items-start gap-2.5"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] pl-1.5 pr-3.5 py-1.5 text-xs font-semibold shadow-lg tabular-nums">
                  <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center">
                    <Home className="w-3 h-3" aria-hidden="true" />
                  </span>
                  {formatRupiah(familyNonAcPrice)}
                </span>
                <div className="w-24 h-20 rounded-xl bg-white p-1 shadow-2xl group-hover:-translate-y-1 transition-transform">
                  <img
                    src={door02?.foto_url || "/images/kamar-1.jpg"}
                    alt="Kamar Besar 02"
                    decoding="async"
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>
              </Link>

              <Link
                href={`/kamar/${door04?.no_kamar || "04"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}&opsi=AC&guests=2`}
                className="lp-focus-dark group absolute bottom-[16%] left-[8%] flex items-center gap-2.5"
              >
                <div className="w-24 h-20 rounded-xl bg-white p-1 shadow-2xl group-hover:-translate-y-1 transition-transform">
                  <img
                    src={door04?.foto_url || "/images/kamar-besar-04.jpg"}
                    alt="Kamar Besar 04"
                    decoding="async"
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lp-lime)] text-[var(--lp-ink)] pl-1.5 pr-3.5 py-1.5 text-xs font-semibold shadow-lg tabular-nums">
                  <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center">
                    <Home className="w-3 h-3" aria-hidden="true" />
                  </span>
                  {formatRupiah(familyAcPrice)}
                </span>
              </Link>
            </div>

            {/* Central Headline + Real Address + CTA */}
            <div className="relative z-20 text-center max-w-md mx-auto">
              <h2
                id="heading-lokasi"
                className="text-[36px] sm:text-[48px] font-medium tracking-[-0.03em] leading-[1.08] text-white"
              >
                Jelajahi sekitar Stayo
              </h2>
              <p className="mt-4 text-[14px] sm:text-[15px] text-[#B8B9B4] leading-[1.6]">
                {STAYO_ADDRESS}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={kamarSearchHref}
                  className="lp-focus-dark inline-flex items-center gap-2 rounded-[10px] bg-white text-[var(--lp-ink)] px-6 py-3.5 text-sm font-medium hover:bg-[var(--lp-lime)] transition-colors shadow-lg"
                >
                  <span>Lihat kamar tersedia</span>
                </Link>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(STAYO_ADDRESS)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lp-focus-dark inline-flex items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/[0.06] text-white px-5 py-3.5 text-sm font-medium hover:bg-white/15 transition-colors"
                >
                  <Navigation className="w-4 h-4 text-[var(--lp-lime)]" aria-hidden="true" />
                  <span>Buka Google Maps</span>
                </a>
              </div>

              {/* Glowing chartreuse map pulse below CTA */}
              <div className="mt-8 flex justify-center" aria-hidden="true">
                <span className="relative flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--lp-lime)] opacity-60" />
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-[var(--lp-lime)] shadow-[0_0_24px_var(--lp-lime)]" />
                </span>
              </div>
            </div>

            {/* Mobile room pins & landmark pills */}
            <div className="relative z-20 mt-8 w-full lg:hidden space-y-3">
              <div className="flex flex-wrap justify-center gap-2 text-xs text-white/80">
                <span className="rounded-full bg-white/[0.08] px-3 py-1.5">Malioboro · 5 mnt</span>
                <span className="rounded-full bg-white/[0.08] px-3 py-1.5">St. Lempuyangan · 7 mnt</span>
                <span className="rounded-full bg-white/[0.08] px-3 py-1.5">Tugu Jogja · 9 mnt</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                {[
                  { door: door01, price: minSoloPrice, opsi: "Non-AC", guests: 1 },
                  { door: door02, price: familyNonAcPrice, opsi: "Non-AC", guests: 2 },
                  { door: door04, price: familyAcPrice, opsi: "AC", guests: 2 },
                ].map((item, idx) => (
                  <Link
                    key={item.door?.no_kamar || idx}
                    href={`/kamar/${item.door?.no_kamar || "01"}?checkIn=${defaultCheckIn}&checkOut=${defaultCheckOut}&opsi=${item.opsi}&guests=${item.guests}`}
                    className="lp-focus-dark rounded-2xl bg-white p-1.5 text-left text-[var(--lp-ink)]"
                  >
                    <img
                      src={item.door?.foto_url || "/images/kamar-kecil-01.jpg"}
                      alt={item.door?.nama_kamar || "Kamar Stayo"}
                      decoding="async"
                      className="w-full h-16 object-cover rounded-xl"
                    />
                    <div className="px-1 pt-1.5 pb-0.5">
                      <div className="text-[11px] font-bold tabular-nums">{formatRupiah(item.price)}</div>
                      <div className="text-[10px] text-[var(--lp-muted)]">Pintu {item.door?.no_kamar}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* ============================================================
            SECTION 6: EDITORIAL CLOSING CTA + GPU-SCALING BANNER OVER MARQUEE
        ============================================================ */}
        <section aria-labelledby="heading-closing" className="pt-20 sm:pt-28 pb-6">
          <div className="max-w-[1220px] mx-auto px-5 sm:px-10 pb-10 sm:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7">
              <h2
                id="heading-closing"
                className="text-[38px] sm:text-[52px] lg:text-[58px] font-medium tracking-[-0.03em] leading-[1.06] text-[var(--lp-ink)] max-w-[540px]"
              >
                Siap beristirahat di Yogyakarta?
              </h2>
            </div>

            <div className="lg:col-span-5 lg:max-w-[380px] lg:ml-auto">
              <p className="text-[15px] text-[var(--lp-body)] leading-[1.62]">
                Cek tanggal menginap Anda, lihat kamar yang tersedia secara langsung, dan selesaikan pemesanan dalam hitungan menit.
              </p>
              <div className="mt-6">
                <Link
                  href={kamarSearchHref}
                  className="lp-focus inline-flex items-center gap-2 rounded-[10px] bg-[var(--lp-dark)] text-white px-6 py-3.5 text-sm font-medium hover:bg-[#2a2b29] transition-colors"
                >
                  <span>Pesan kamar sekarang</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Pure GPU-scaling architectural banner over subtle Stayo repeating marquee */}
          <div ref={bannerRef} className="relative py-2 sm:py-4 overflow-x-clip">
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center pointer-events-none select-none overflow-hidden"
            >
              <div className="stayo-marquee-track text-[clamp(76px,13vw,176px)] font-medium tracking-[-0.04em] text-[#ECECE7] whitespace-nowrap">
                <span className="pr-14">Stayo</span>
                <span className="pr-14">Stayo</span>
                <span className="pr-14">Stayo</span>
                <span className="pr-14">Stayo</span>
                <span className="pr-14">Stayo</span>
                <span className="pr-14">Stayo</span>
              </div>
            </div>

            <div className="relative z-10 max-w-[1380px] mx-auto px-3 sm:px-6">
              <div
                ref={bannerScaleRef}
                className="h-[300px] sm:h-[440px] lg:h-[520px] w-full rounded-[28px] overflow-hidden bg-[var(--lp-stone)] origin-center will-change-transform"
              >
                <img
                  src="/images/landing-hero.jpg"
                  alt="Suasana pagi penginapan Stayo Yogyakarta"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ============================================================
          SECTION 7: ULTRA-MINIMALIST GIANT WORDMARK FOOTER
      ============================================================ */}
      <footer className="max-w-[1380px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-10">
        <div className="flex items-center justify-between gap-4 sm:gap-8">
          <div
            aria-hidden="true"
            className="text-[clamp(78px,18vw,220px)] font-normal tracking-[-0.048em] leading-[0.86] text-[#4A4A46] select-none"
          >
            Stayo
          </div>

          <div className="h-[clamp(54px,11.5vw,148px)] flex-1 max-w-[440px] rounded-full overflow-hidden bg-[var(--lp-stone)]">
            <img
              src={door04?.foto_url || "/images/kamar-besar-04.jpg"}
              alt="Kamar kayu jati Stayo"
              decoding="async"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="mt-8 sm:mt-12 pt-6 border-t border-[var(--lp-border)] flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-2.5">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(STAYO_ADDRESS)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Google Maps Stayo Yogyakarta"
              className="lp-focus w-9 h-9 rounded-full bg-[#F2F2F0] text-[var(--lp-ink)] flex items-center justify-center hover:bg-[var(--lp-lime)] transition-colors"
            >
              <MapPin className="w-4 h-4" />
            </a>
            <Link
              href={kamarSearchHref}
              aria-label="Pesan kamar Stayo"
              className="lp-focus w-9 h-9 rounded-full bg-[#F2F2F0] text-[var(--lp-ink)] flex items-center justify-center hover:bg-[var(--lp-lime)] transition-colors"
            >
              <Compass className="w-4 h-4" />
            </Link>
            <Link
              href="/pesanan"
              aria-label="Cek pesanan saya"
              className="lp-focus w-9 h-9 rounded-full bg-[#F2F2F0] text-[var(--lp-ink)] flex items-center justify-center hover:bg-[var(--lp-lime)] transition-colors"
            >
              <FileText className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              aria-label="Masuk akun atau staf Stayo"
              className="lp-focus w-9 h-9 rounded-full bg-[#F2F2F0] text-[var(--lp-ink)] flex items-center justify-center hover:bg-[var(--lp-lime)] transition-colors"
            >
              <KeyRound className="w-4 h-4" />
            </Link>
            <span className="text-xs text-[var(--lp-muted)] ml-2">
              © 2026 Stayo Yogyakarta
            </span>
          </div>

          <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--lp-body)]">
            <Link href={kamarSearchHref} className="lp-focus hover:text-[var(--lp-ink)] transition-colors font-medium text-[var(--lp-ink)]">
              Pesan Kamar
            </Link>
            <a href="#cara-kerja" className="lp-focus hover:text-[var(--lp-ink)] transition-colors">
              Cara Kerja
            </a>
            <a href="#keunggulan" className="lp-focus hover:text-[var(--lp-ink)] transition-colors">
              Keunggulan
            </a>
            <a href="#lokasi" className="lp-focus hover:text-[var(--lp-ink)] transition-colors">
              Lokasi
            </a>
            <Link href="/pesanan" className="lp-focus hover:text-[var(--lp-ink)] transition-colors">
              Pesanan Saya
            </Link>
            <Link href="/login" className="lp-focus hover:text-[var(--lp-ink)] transition-colors">
              Login Staf
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

import React from "react";

export function StayoArchMark({ className = "w-5 h-5", color = "#F7FA8C" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 32 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 33V15C5 8.92487 9.92487 4 16 4C22.0751 4 27 8.92487 27 15V33"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="28" r="3.5" fill={color} />
    </svg>
  );
}

export function StayoLogo({
  variant = "light",
  showSubtitle = true,
}: {
  variant?: "light" | "dark";
  showSubtitle?: boolean;
}) {
  const isDarkBg = variant === "dark";
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-xl bg-[#111111] border border-white/15 flex items-center justify-center shadow-sm">
        <StayoArchMark className="w-5 h-5" color="#F7FA8C" />
      </div>
      <span className={`text-[21px] font-bold tracking-tight ${isDarkBg ? "text-white" : "text-[#111111]"}`}>
        stayo
      </span>
      {showSubtitle && (
        <span className="hidden sm:inline-flex items-center gap-2.5">
          <span className={`h-4 w-px ${isDarkBg ? "bg-white/25" : "bg-[#E6DEC8]"}`} />
          <span className={`text-xs font-medium ${isDarkBg ? "text-[#D8D2C8]" : "text-[#8A7D70]"}`}>
            Yogyakarta
          </span>
        </span>
      )}
    </div>
  );
}

export function StayoStampSeal({ className = "" }: { className?: string }) {
  return (
    <div
      className={`w-20 h-20 rounded-full bg-[#111111] border-2 border-[#F7FA8C]/60 flex flex-col items-center justify-center text-center shadow-md -rotate-12 select-none ${className}`}
    >
      <StayoArchMark className="w-4 h-4 mb-0.5" color="#F7FA8C" />
      <span className="text-[8px] font-bold tracking-[0.14em] text-[#F7FA8C] leading-none">STAYO YOGYA</span>
      <span className="text-[7px] font-medium tracking-[0.12em] text-white/80 mt-0.5 leading-none">TERVERIFIKASI</span>
    </div>
  );
}

export function StayoBarcode({ code, doorNo }: { code: string; doorNo: string }) {
  const widths = [3, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 1, 2, 3];
  return (
    <div className="flex flex-col items-center gap-2 py-3 px-4 rounded-2xl bg-[#FBF7EF] border border-[#E6DEC8]">
      <div className="flex items-stretch gap-[2.5px] h-10" aria-hidden="true">
        {widths.map((w, i) => (
          <div
            key={i}
            className="bg-[#111111] rounded-[0.5px]"
            style={{ width: `${w}px` }}
          />
        ))}
      </div>
      <div className="text-[11px] font-semibold tracking-[0.2em] text-[#6B5E52] uppercase">
        {code} · PINTU {doorNo} · YOGYA
      </div>
    </div>
  );
}

import type { ReactNode } from "react";

export type Fighter = {
  alias: string;
  icon: ReactNode;
  cardBorder: string;
  cardGlow: string;
  iconBadge: string;
  accentText: string;
  meterFill: string;
  pickerDot: string;
};

function icon(path: ReactNode) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {path}
    </svg>
  );
}

const FIGHTERS: Record<string, Fighter> = {
  "target-user": {
    alias: "The Daily Reality Check",
    icon: icon(
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
      </>
    ),
    cardBorder: "border-cyan-400/40",
    cardGlow: "shadow-[0_0_24px_rgba(34,211,238,0.08)]",
    iconBadge: "bg-cyan-400/15 text-cyan-300",
    accentText: "text-cyan-300",
    meterFill: "bg-gradient-to-r from-cyan-600 to-cyan-400",
    pickerDot: "bg-cyan-400"
  },
  exec: {
    alias: "The Bottom Line",
    icon: icon(
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </>
    ),
    cardBorder: "border-orange-400/40",
    cardGlow: "shadow-[0_0_24px_rgba(251,146,60,0.08)]",
    iconBadge: "bg-orange-400/15 text-orange-300",
    accentText: "text-orange-300",
    meterFill: "bg-gradient-to-r from-orange-600 to-orange-400",
    pickerDot: "bg-orange-400"
  },
  engineer: {
    alias: "The Shipstopper",
    icon: icon(
      <>
        <path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18v3h3l5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7z" />
      </>
    ),
    cardBorder: "border-violet-400/40",
    cardGlow: "shadow-[0_0_24px_rgba(167,139,250,0.08)]",
    iconBadge: "bg-violet-400/15 text-violet-300",
    accentText: "text-violet-300",
    meterFill: "bg-gradient-to-r from-violet-600 to-violet-400",
    pickerDot: "bg-violet-400"
  },
  designer: {
    alias: "The Flow Wrecker",
    icon: icon(
      <>
        <path d="M12 19l7-7 3 3-7 7-3-3z" />
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        <path d="M2 2l7.586 7.586" />
        <circle cx="11" cy="11" r="2" />
      </>
    ),
    cardBorder: "border-pink-400/40",
    cardGlow: "shadow-[0_0_24px_rgba(244,114,182,0.08)]",
    iconBadge: "bg-pink-400/15 text-pink-300",
    accentText: "text-pink-300",
    meterFill: "bg-gradient-to-r from-pink-600 to-pink-400",
    pickerDot: "bg-pink-400"
  },
  legal: {
    alias: "The Fine Print",
    icon: icon(
      <>
        <path d="M12 3v18" />
        <path d="M5 21h14" />
        <path d="M12 6l-5 2 5-2 5 2" />
        <path d="M7 8l-3 6a3 3 0 0 0 6 0L7 8z" />
        <path d="M17 8l-3 6a3 3 0 0 0 6 0l-3-6z" />
      </>
    ),
    cardBorder: "border-emerald-400/40",
    cardGlow: "shadow-[0_0_24px_rgba(52,211,153,0.08)]",
    iconBadge: "bg-emerald-400/15 text-emerald-300",
    accentText: "text-emerald-300",
    meterFill: "bg-gradient-to-r from-emerald-600 to-emerald-400",
    pickerDot: "bg-emerald-400"
  }
};

const FALLBACK: Fighter = {
  alias: "The Unknown Challenger",
  icon: icon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 10h.01M15 10h.01M9 15c1 1 5 1 6 0" />
    </>
  ),
  cardBorder: "border-slate-400/40",
  cardGlow: "",
  iconBadge: "bg-slate-400/15 text-slate-300",
  accentText: "text-slate-300",
  meterFill: "bg-gradient-to-r from-slate-600 to-slate-400",
  pickerDot: "bg-slate-400"
};

export function getFighter(personaKey: string): Fighter {
  return FIGHTERS[personaKey] ?? FALLBACK;
}

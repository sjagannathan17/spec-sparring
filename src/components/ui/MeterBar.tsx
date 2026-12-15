import type { ReactNode } from "react";

export function MeterBar({
  value,
  tone = "health",
  label
}: {
  value: number;
  tone?: "health" | "conviction";
  label?: ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fillClass =
    tone === "conviction"
      ? "bg-gradient-to-r from-rose-600 to-rose-400"
      : clamped >= 80
        ? "bg-gradient-to-r from-emerald-600 to-emerald-400"
        : clamped >= 40
          ? "bg-gradient-to-r from-amber-600 to-amber-400"
          : "bg-gradient-to-r from-red-600 to-red-400";
  return (
    <div>
      {label ? <div className="mb-1 flex justify-between text-[11px] text-white/50">{label}</div> : null}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`h-full rounded-full transition-all duration-500 ${fillClass}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}

import type { ReactNode } from "react";

export function MeterBar({
  value,
  tone = "health",
  fillClass,
  label
}: {
  value: number;
  tone?: "health" | "conviction";
  fillClass?: string;
  label?: ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill =
    fillClass ??
    (tone === "conviction"
      ? "bg-gradient-to-r from-rose-600 to-rose-400"
      : clamped >= 80
        ? "bg-gradient-to-r from-emerald-600 to-emerald-400"
        : clamped >= 40
          ? "bg-gradient-to-r from-amber-600 to-amber-400"
          : "bg-gradient-to-r from-red-600 to-red-400");
  const glow =
    clamped > 0 && clamped <= 100 && (tone === "health" ? clamped : 0) >= 100
      ? "shadow-[0_0_18px_rgba(52,211,153,0.55)]"
      : undefined;
  return (
    <div>
      {label ? (
        <div className="mb-1.5 flex justify-between text-[11px] font-semibold uppercase tracking-wider text-white/50">
          {label}
        </div>
      ) : null}
      <div
        className="h-4 w-full overflow-hidden rounded-md border border-white/10 bg-black/40 p-[2px]"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`relative h-full overflow-hidden rounded-sm transition-[width] duration-700 ease-out ${fill} ${glow ?? ""}`}
          style={{ width: `${clamped}%` }}
        >
          <span className="meter-stripes absolute inset-0" />
        </div>
      </div>
    </div>
  );
}

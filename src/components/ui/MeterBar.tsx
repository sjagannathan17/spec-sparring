import type { ReactNode } from "react";

export function MeterBar({
  value,
  fillClass,
  label
}: {
  value: number;
  fillClass?: string;
  label?: ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div>
      {label ? (
        <div className="mb-1.5 flex justify-between text-sm font-medium text-white/40">{label}</div>
      ) : null}
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${fillClass ?? "bg-amber-400"}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

import { VerdictBadge } from "@/components/ui/badges";
import type { Verdict } from "@/lib/types";

export function VerdictBanner({
  verdict,
  reason,
  unresolvedBlockers
}: {
  verdict: Verdict;
  reason?: string | null;
  unresolvedBlockers?: number;
}) {
  if (verdict === "BUILD") {
    return (
      <div className="rounded-2xl border border-emerald-500/60 bg-gradient-to-r from-emerald-500/25 via-emerald-500/10 to-transparent p-6 shadow-[0_0_40px_rgba(16,185,129,0.15)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-emerald-400/80">
              Final verdict
            </p>
            <p className="mt-1 text-3xl font-black uppercase tracking-wide text-emerald-300">
              KO, ready to build
            </p>
            <p className="mt-2 text-sm text-emerald-200/70">
              Every blocker survived cross-examination. Lace up.
            </p>
          </div>
          <VerdictBadge verdict={verdict} />
        </div>
      </div>
    );
  }
  if (verdict === "DONT_BUILD") {
    return (
      <div className="rounded-2xl border border-sky-500/60 bg-gradient-to-r from-sky-500/25 via-sky-500/10 to-transparent p-6 shadow-[0_0_40px_rgba(14,165,233,0.15)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-sky-400/80">
              Final verdict
            </p>
            <p className="mt-1 text-3xl font-black uppercase tracking-wide text-sky-300">
              Saved yourself a month
            </p>
            <p className="mt-2 text-sm text-sky-200/70">Reason: {reason}</p>
          </div>
          <VerdictBadge verdict={verdict} />
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-amber-500/60 bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-amber-400/80">
            In the ring
          </p>
          <p className="mt-1 text-2xl font-black uppercase tracking-wide text-amber-300">
            {unresolvedBlockers
              ? `${unresolvedBlockers} blocker${unresolvedBlockers === 1 ? "" : "s"} still standing`
              : "No open blockers — call the verdict"}
          </p>
        </div>
        <VerdictBadge verdict={verdict} />
      </div>
    </div>
  );
}

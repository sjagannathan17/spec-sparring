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
      <div className="rounded-xl border border-emerald-500/50 bg-gradient-to-r from-emerald-500/20 to-emerald-500/5 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-lg font-black uppercase tracking-wide text-emerald-300">
              KO, ready to build
            </p>
            <p className="mt-1 text-sm text-emerald-200/70">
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
      <div className="rounded-xl border border-sky-500/50 bg-gradient-to-r from-sky-500/20 to-sky-500/5 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-black uppercase tracking-wide text-sky-300">
              Saved yourself a month
            </p>
            <p className="mt-1 text-sm text-sky-200/70">Reason: {reason}</p>
          </div>
          <VerdictBadge verdict={verdict} />
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-amber-500/50 bg-gradient-to-r from-amber-500/15 to-amber-500/5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-lg font-black uppercase tracking-wide text-amber-300">
            In the ring
          </p>
          <p className="mt-1 text-sm text-amber-200/70">
            {unresolvedBlockers
              ? `${unresolvedBlockers} open blocker${unresolvedBlockers === 1 ? "" : "s"} still standing between you and a Build verdict.`
              : "No open blockers — the verdict is yours to call."}
          </p>
        </div>
        <VerdictBadge verdict={verdict} />
      </div>
    </div>
  );
}

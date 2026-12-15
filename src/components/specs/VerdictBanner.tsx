import { VerdictBadge } from "@/components/ui/badges";
import type { Verdict } from "@/lib/types";

export function VerdictBanner({
  verdict,
  reason
}: {
  verdict: Verdict;
  reason?: string | null;
}) {
  if (verdict === "BUILD") {
    return (
      <div className="rise-in rounded-2xl bg-emerald-500/10 p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-3xl font-semibold text-emerald-300">KO, ready to build</p>
            <p className="mt-2 text-sm text-emerald-200/70">
              Every blocker survived cross-examination. Lace up.
            </p>
          </div>
          <VerdictBadge verdict={verdict} />
        </div>
      </div>
    );
  }
  return (
    <div className="rise-in rounded-2xl bg-sky-500/10 p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-3xl font-semibold text-sky-300">Saved yourself a month</p>
          {reason ? <p className="mt-2 text-sm text-sky-200/70">Reason: {reason}</p> : null}
        </div>
        <VerdictBadge verdict={verdict} />
      </div>
    </div>
  );
}

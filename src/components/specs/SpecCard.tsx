import Link from "next/link";
import { MeterBar } from "@/components/ui/MeterBar";
import { VerdictBadge } from "@/components/ui/badges";
import type { SpecSummary } from "@/lib/types";

export function SpecCard({ spec }: { spec: SpecSummary }) {
  return (
    <Link
      href={`/specs/${spec.id}`}
      className="rise-in block rounded-xl border border-white/10 bg-white/[0.04] p-5 transition hover:border-amber-500/40 hover:bg-white/[0.07]"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold leading-snug">{spec.title}</h2>
        <VerdictBadge verdict={spec.verdict} />
      </div>
      <div className="mb-2">
        {spec.readiness === null ? (
          <p className="text-xs text-white/40">Not reviewed yet — no sparring rounds</p>
        ) : (
          <MeterBar value={spec.readiness} label={<><span>Readiness</span><span>{spec.readiness}%</span></>} />
        )}
      </div>
      <div className="flex items-center justify-between text-xs text-white/50">
        <span>
          {spec.roundCount} round{spec.roundCount === 1 ? "" : "s"} · {spec.questionCount} question
          {spec.questionCount === 1 ? "" : "s"}
        </span>
        {spec.unresolvedBlockers > 0 ? (
          <span className="font-semibold text-red-300">
            {spec.unresolvedBlockers} open blocker{spec.unresolvedBlockers === 1 ? "" : "s"}
          </span>
        ) : (
          <span className="text-emerald-300/80">no open blockers</span>
        )}
      </div>
    </Link>
  );
}

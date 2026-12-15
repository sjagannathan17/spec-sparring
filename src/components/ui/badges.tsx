import type { QuestionStatus, Severity, Verdict } from "@/lib/types";

const VERDICT_STYLES: Record<Verdict, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  BUILD: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  DONT_BUILD: "bg-sky-500/15 text-sky-300 border-sky-500/40"
};

const VERDICT_LABELS: Record<Verdict, string> = {
  PENDING: "In the ring",
  BUILD: "KO — ready to build",
  DONT_BUILD: "Saved yourself a month"
};

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${VERDICT_STYLES[verdict]}`}
    >
      {VERDICT_LABELS[verdict]}
    </span>
  );
}

const SEVERITY_STYLES: Record<Severity, string> = {
  BLOCKER: "bg-red-500/15 text-red-300 border-red-500/40",
  MAJOR: "bg-orange-500/15 text-orange-300 border-orange-500/40",
  MINOR: "bg-yellow-500/10 text-yellow-200 border-yellow-500/30"
};

const SEVERITY_LABELS: Record<Severity, string> = {
  BLOCKER: "Blocker",
  MAJOR: "Major",
  MINOR: "Minor"
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${SEVERITY_STYLES[severity]}`}
    >
      {SEVERITY_LABELS[severity]}
    </span>
  );
}

const STATUS_STYLES: Record<QuestionStatus, string> = {
  OPEN: "text-red-300",
  ANSWERED: "text-emerald-300",
  DEFERRED: "text-sky-300"
};

const STATUS_LABELS: Record<QuestionStatus, string> = {
  OPEN: "Open",
  ANSWERED: "Answered",
  DEFERRED: "Deferred"
};

export function StatusPill({ status }: { status: QuestionStatus }) {
  return (
    <span className={`text-[11px] font-semibold uppercase tracking-wide ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

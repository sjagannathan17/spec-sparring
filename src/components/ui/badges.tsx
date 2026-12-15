import type { QuestionStatus, Severity, Verdict } from "@/lib/types";

const VERDICT_STYLES: Record<Verdict, string> = {
  PENDING: "bg-amber-500/15 text-amber-300",
  BUILD: "bg-emerald-500/15 text-emerald-300",
  DONT_BUILD: "bg-sky-500/15 text-sky-300"
};

const VERDICT_LABELS: Record<Verdict, string> = {
  PENDING: "In the ring",
  BUILD: "KO — ready to build",
  DONT_BUILD: "Saved yourself a month"
};

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-medium ${VERDICT_STYLES[verdict]}`}
    >
      {VERDICT_LABELS[verdict]}
    </span>
  );
}

const SEVERITY_STYLES: Record<Severity, string> = {
  BLOCKER: "bg-red-500/15 text-red-300",
  MAJOR: "bg-amber-500/15 text-amber-300",
  MINOR: "bg-white/10 text-white/60"
};

const SEVERITY_LABELS: Record<Severity, string> = {
  BLOCKER: "Blocker",
  MAJOR: "Major",
  MINOR: "Minor"
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`whitespace-nowrap rounded px-1.5 py-0.5 text-sm font-medium ${SEVERITY_STYLES[severity]}`}
    >
      {SEVERITY_LABELS[severity]}
    </span>
  );
}

const STATUS_STYLES: Record<QuestionStatus, string> = {
  OPEN: "text-red-300",
  ANSWERED: "text-emerald-300",
  DEFERRED: "text-amber-300"
};

const STATUS_LABELS: Record<QuestionStatus, string> = {
  OPEN: "Open",
  ANSWERED: "Answered",
  DEFERRED: "Deferred"
};

export function StatusPill({ status }: { status: QuestionStatus }) {
  return (
    <span className={`whitespace-nowrap text-sm font-medium ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

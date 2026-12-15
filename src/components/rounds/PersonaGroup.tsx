import { QuestionCard } from "./QuestionCard";
import { getFighter } from "@/components/personas";
import { MeterBar } from "@/components/ui/MeterBar";
import { convictionLevel } from "@/lib/score";
import type { Question } from "@/lib/types";

const SEVERITY_ORDER = { BLOCKER: 0, MAJOR: 1, MINOR: 2 } as const;

export function PersonaGroup({
  personaKey,
  personaName,
  personaDescription,
  questions,
  onChanged,
  highlightId
}: {
  personaKey: string;
  personaName: string;
  personaDescription: string;
  questions: Question[];
  onChanged: () => void;
  highlightId?: string | null;
}) {
  const fighter = getFighter(personaKey);
  const sorted = [...questions].sort((a, b) => {
    const bySeverity = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (bySeverity !== 0) return bySeverity;
    return a.createdAt.localeCompare(b.createdAt);
  });
  const conviction = convictionLevel(questions);
  const resolved = questions.filter((q) => q.status === "ANSWERED").length;
  const knockedOut = conviction === 0;

  return (
    <section className="rise-in border-t border-white/5 pt-6">
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${fighter.iconBadge}`}
        >
          {fighter.icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`flex items-center gap-2 text-sm font-semibold ${fighter.accentText}`}>
            {fighter.alias}
            {knockedOut ? (
              <span
                className={`rounded px-1.5 py-px text-sm font-bold ${fighter.koBadge}`}
              >
                KO
              </span>
            ) : null}
          </p>
          <h2 className="text-xl font-semibold leading-tight">{personaName}</h2>
          <p className="mt-0.5 text-sm text-white/50">{personaDescription}</p>
        </div>
        {conviction !== null ? (
          <div className="w-full max-w-xs">
            <MeterBar
              value={conviction}
              fillClass={fighter.meterFill}
              label={
                <>
                  <span>Objections left</span>
                  <span>
                    {knockedOut
                      ? "Knocked out"
                      : `${conviction}% · ${questions.length - resolved}/${questions.length} standing`}
                  </span>
                </>
              }
            />
          </div>
        ) : null}
      </div>
      <div className="space-y-5">
        {sorted.map((question) => (
          <div
            key={question.id}
            id={`q-${question.id}`}
            className={`scroll-mt-48 border-l-2 py-1 pl-4 ${fighter.questionAccent} ${highlightId === question.id ? "rounded-r-lg bg-amber-400/[0.06]" : ""}`}
          >
            <QuestionCard question={question} onChanged={onChanged} />
          </div>
        ))}
      </div>
    </section>
  );
}

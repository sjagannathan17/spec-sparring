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
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/70">
          {fighter.icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-medium text-white/40">
            {fighter.alias}
            {knockedOut ? (
              <span className="rounded bg-red-500/15 px-1.5 py-px text-sm font-medium text-red-300">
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
      <div className="divide-y divide-white/5">
        {sorted.map((question) => (
          <div
            key={question.id}
            id={`q-${question.id}`}
            className={`scroll-mt-48 py-5 first:pt-0 ${highlightId === question.id ? "rounded-lg bg-amber-400/[0.06] ring-1 ring-amber-400/60" : ""}`}
          >
            <QuestionCard question={question} onChanged={onChanged} />
          </div>
        ))}
      </div>
    </section>
  );
}

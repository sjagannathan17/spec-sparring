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
    <section
      className={`rise-in relative rounded-2xl border bg-white/[0.04] p-6 ${fighter.cardBorder} ${fighter.cardGlow}`}
    >
      {knockedOut ? (
        <div className="ko-stamp pointer-events-none absolute right-6 -top-3 rounded-lg border-4 border-red-300 bg-red-500 px-4 py-1 text-3xl font-black uppercase tracking-widest text-white shadow-[0_4px_24px_rgba(239,68,68,0.45)]">
          KO
        </div>
      ) : null}
      <div className={`mb-6 flex flex-wrap items-center gap-5 ${knockedOut ? "pr-24" : ""}`}>
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${fighter.iconBadge}`}
        >
          {fighter.icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${fighter.accentText}`}>
            {fighter.alias}
          </p>
          <h2 className="text-xl font-black leading-tight">{personaName}</h2>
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
      <div className="space-y-4">
        {sorted.map((question) => (
          <div
            key={question.id}
            id={`q-${question.id}`}
            className="scroll-mt-48 rounded-xl transition-shadow"
          >
            <QuestionCard
              question={question}
              onChanged={onChanged}
              highlighted={highlightId === question.id}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

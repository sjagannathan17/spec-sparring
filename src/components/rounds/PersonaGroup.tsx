import { QuestionCard } from "./QuestionCard";
import { MeterBar } from "@/components/ui/MeterBar";
import { convictionLevel } from "@/lib/score";
import type { Question } from "@/lib/types";

const SEVERITY_ORDER = { BLOCKER: 0, MAJOR: 1, MINOR: 2 } as const;

export function PersonaGroup({
  personaName,
  personaDescription,
  questions,
  onChanged
}: {
  personaName: string;
  personaDescription: string;
  questions: Question[];
  onChanged: () => void;
}) {
  const sorted = [...questions].sort((a, b) => {
    const bySeverity = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (bySeverity !== 0) return bySeverity;
    return a.createdAt.localeCompare(b.createdAt);
  });
  const conviction = convictionLevel(questions);
  const resolved = questions.filter((q) => q.status === "ANSWERED").length;

  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold">{personaName}</h2>
          <p className="text-xs text-white/50">{personaDescription}</p>
        </div>
        {conviction !== null ? (
          <div className="w-48">
            <MeterBar
              value={conviction}
              tone="conviction"
              label={
                <>
                  <span>Conviction</span>
                  <span>
                    {conviction}% · {resolved}/{questions.length} answered
                  </span>
                </>
              }
            />
          </div>
        ) : null}
      </div>
      <div className="space-y-3">
        {sorted.map((question) => (
          <QuestionCard key={question.id} question={question} onChanged={onChanged} />
        ))}
      </div>
    </section>
  );
}

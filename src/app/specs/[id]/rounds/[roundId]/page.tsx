"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PersonaGroup } from "@/components/rounds/PersonaGroup";
import { ErrorBanner, Spinner } from "@/components/ui/Feedback";
import { useApi } from "@/lib/client/api";
import type { Question, RoundResponse } from "@/lib/types";

export default function RoundPage() {
  const params = useParams<{ id: string; roundId: string }>();
  const { id, roundId } = params ?? {};
  const { data, error, loading, reload } = useApi<RoundResponse>(
    id && roundId ? `/api/rounds/${roundId}` : ""
  );

  if (!id || !roundId || loading) return <Spinner label="Loading sparring round…" />;
  if (error || !data) return <ErrorBanner message={error ?? "Round not found."} onRetry={reload} />;

  const { round } = data;

  const groups = new Map<string, { name: string; description: string; questions: Question[] }>();
  for (const question of round.questions) {
    const group = groups.get(question.persona.key) ?? {
      name: question.persona.name,
      description: question.persona.description,
      questions: []
    };
    group.questions.push(question);
    groups.set(question.persona.key, group);
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/specs/${id}`} className="text-xs text-white/40 transition hover:text-white/70">
          ← Back to spec
        </Link>
        <h1 className="mt-2 text-3xl font-black">Sparring round</h1>
        <p className="text-sm text-white/50">
          {new Date(round.createdAt).toLocaleString()} · Answer or defer every challenge. Blockers
          must be answered before you can call Build.
        </p>
      </div>
      {round.questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-12 text-center text-white/50">
          This round came back empty.
        </div>
      ) : (
        <div className="space-y-8">
          {[...groups.entries()].map(([key, group]) => (
            <PersonaGroup
              key={key}
              personaKey={key}
              personaName={group.name}
              personaDescription={group.description}
              questions={group.questions}
              onChanged={reload}
            />
          ))}
        </div>
      )}
    </div>
  );
}

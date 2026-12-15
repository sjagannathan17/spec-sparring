"use client";

import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PersonaPicker, usePersonaPicker } from "@/components/specs/PersonaPicker";
import { VerdictBanner } from "@/components/specs/VerdictBanner";
import { VerdictPanel } from "@/components/specs/VerdictPanel";
import { getFighter } from "@/components/personas";
import { ErrorBanner, Spinner } from "@/components/ui/Feedback";
import { MeterBar } from "@/components/ui/MeterBar";
import { apiRequest, ApiError, useApi } from "@/lib/client/api";
import type { PersonaListResponse, RoundResponse, SpecDetailResponse } from "@/lib/types";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

export default function SpecPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const specQuery = useApi<SpecDetailResponse>(id ? `/api/specs/${id}` : "");
  const personasQuery = useApi<PersonaListResponse>(id ? "/api/personas" : "");
  const { selected, toggle } = usePersonaPicker();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!id || specQuery.loading) return <Spinner label="Loading spec…" />;
  if (specQuery.error || !specQuery.data)
    return <ErrorBanner message={specQuery.error ?? "Spec not found."} onRetry={specQuery.reload} />;

  const { spec, readiness, unresolvedBlockers } = specQuery.data;
  const personas = personasQuery.data?.personas ?? [];

  async function startRound(event: FormEvent) {
    event.preventDefault();
    if (selected.length === 0 || !id) return;
    setStarting(true);
    setStartError(null);
    try {
      const { round } = await apiRequest<RoundResponse>(`/api/specs/${id}/rounds`, "POST", {
        personaKeys: selected
      });
      router.push(`/specs/${id}/rounds/${round.id}`);
    } catch (err) {
      setStartError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setStarting(false);
    }
  }

  async function deleteSpec() {
    if (!id) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/specs/${id}`, "DELETE");
      router.push("/");
    } catch (err) {
      setStartError(err instanceof ApiError ? err.message : "Delete failed.");
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/" className="text-xs text-white/40 transition hover:text-white/70">
          ← All specs
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-black leading-tight">{spec.title}</h1>
            <p className="mt-2 text-xs text-white/40">
              Created {formatDate(spec.createdAt)} · Updated {formatDate(spec.updatedAt)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/specs/${spec.id}/edit`}
              className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:bg-white/10"
            >
              Edit
            </Link>
            {confirmingDelete ? (
              <>
                <button
                  onClick={() => void deleteSpec()}
                  disabled={deleting}
                  className="rounded-md bg-red-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-400 disabled:opacity-50"
                >
                  {deleting ? "Deleting…" : "Confirm delete"}
                </button>
                <button
                  onClick={() => setConfirmingDelete(false)}
                  className="text-xs text-white/50 hover:text-white/80"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                onClick={() => setConfirmingDelete(true)}
                className="rounded-md border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/10"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      <VerdictBanner verdict={spec.verdict} reason={spec.verdictReason} unresolvedBlockers={unresolvedBlockers} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
              The spec
            </h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-widest text-white/40">Problem</dt>
                <dd className="mt-1">{spec.problem}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-widest text-white/40">Target user</dt>
                <dd className="mt-1">{spec.targetUser}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] font-bold uppercase tracking-widest text-white/40">Goals</dt>
                <dd className="mt-1">{spec.goals || <span className="text-white/30">—</span>}</dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-white/10 pt-5">
              <dt className="mb-2 text-[11px] font-bold uppercase tracking-widest text-white/40">
                Spec body
              </dt>
              <p className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-white/80">
                {spec.body}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
              Round history
            </h2>
            {spec.rounds.length === 0 ? (
              <p className="text-sm text-white/40">No rounds yet — pick your sparring partners below.</p>
            ) : (
              <ul className="space-y-3">
                {spec.rounds.map((round, index) => {
                  const seen = new Set<string>();
                  const fighters = round.questions
                    .filter((q) => !seen.has(q.persona.key) && seen.add(q.persona.key))
                    .map((q) => getFighter(q.persona.key));
                  return (
                    <li key={round.id}>
                      <Link
                        href={`/specs/${spec.id}/rounds/${round.id}`}
                        className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4 text-sm transition hover:border-amber-500/40"
                      >
                        <span>
                          <span className="font-bold">Round {index + 1}</span>
                          <span className="ml-3 text-xs text-white/40">
                            {formatDate(round.createdAt)} · {round.questions.length} questions
                          </span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            {fighters.map((fighter, dot) => (
                              <span
                                key={dot}
                                className={`h-2.5 w-2.5 rounded-full ${fighter.pickerDot}`}
                              />
                            ))}
                          </span>
                          <span className="text-xs font-semibold text-amber-400">View sparring →</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
              Start sparring
            </h2>
            <p className="mb-5 text-xs text-white/40">
              Pick at least one reviewer. Each generates 2–4 challenges with severities.
            </p>
            {personasQuery.loading ? (
              <Spinner label="Loading personas…" />
            ) : personasQuery.error ? (
              <ErrorBanner message={personasQuery.error} onRetry={personasQuery.reload} />
            ) : (
              <form onSubmit={startRound} className="space-y-4">
                <PersonaPicker
                  personas={personas}
                  selected={selected}
                  onToggle={toggle}
                  disabled={starting}
                />
                {startError ? (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                    {startError}
                  </div>
                ) : null}
                <button
                  type="submit"
                  disabled={selected.length === 0 || starting}
                  className="rounded-md bg-amber-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {starting
                    ? "Personas are entering the ring…"
                    : `Start sparring (${selected.length} selected)`}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
              Spec health
            </h2>
            {readiness === null ? (
              <p className="text-sm text-white/40">Not reviewed yet.</p>
            ) : (
              <MeterBar
                value={readiness}
                label={
                  <>
                    <span>Readiness</span>
                    <span>{readiness}%</span>
                  </>
                }
              />
            )}
            <p className="mt-4 text-xs text-white/50">
              {unresolvedBlockers > 0 ? (
                <span className="font-semibold text-red-300">
                  {unresolvedBlockers} open blocker{unresolvedBlockers === 1 ? "" : "s"} — Build is
                  locked
                </span>
              ) : (
                <span className="text-emerald-300/80">No open blockers</span>
              )}
            </p>
          </div>
          <VerdictPanel
            spec={spec}
            readiness={readiness}
            unresolvedBlockers={unresolvedBlockers}
            onDecided={specQuery.reload}
          />
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-xs leading-relaxed text-white/40">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
              House rules
            </p>
            <p>Blockers must be answered before a Build verdict — deferred still counts as standing.</p>
            <p className="mt-2">Don&apos;t Build is always allowed, but write down why.</p>
            <p className="mt-2">Killing a bad idea early counts as a win.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

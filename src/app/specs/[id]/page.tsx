"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { getFighter } from "@/components/personas";
import { PersonaGroup } from "@/components/rounds/PersonaGroup";
import { PersonaPicker, usePersonaPicker } from "@/components/specs/PersonaPicker";
import { VerdictBanner } from "@/components/specs/VerdictBanner";
import { VerdictPanel, VerdictFlash } from "@/components/specs/VerdictPanel";
import { ErrorBanner, Spinner } from "@/components/ui/Feedback";
import { MeterBar } from "@/components/ui/MeterBar";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiError, useApi } from "@/lib/client/api";
import type { PersonaListResponse, RoundResponse, SpecDetail, SpecDetailResponse } from "@/lib/types";

type StepState = "complete" | "current" | "upcoming";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function buildGroups(spec: SpecDetail) {
  return spec.rounds.map((round, index) => {
    const groups = new Map<
      string,
      { name: string; description: string; questions: typeof round.questions }
    >();
    for (const question of round.questions) {
      const group = groups.get(question.persona.key) ?? {
        name: question.persona.name,
        description: question.persona.description,
        questions: []
      };
      group.questions.push(question);
      groups.set(question.persona.key, group);
    }
    return { round, index: index + 1, groups: [...groups.entries()] };
  });
}

export default function WorkspacePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const toast = useToast();
  const specQuery = useApi<SpecDetailResponse>(id ? `/api/specs/${id}` : "");
  const personasQuery = useApi<PersonaListResponse>(id ? "/api/personas" : "");
  const { selected, toggle } = usePersonaPicker(personasQuery.data?.personas ?? []);
  const [starting, setStarting] = useState(false);
  const [verdictBusy, setVerdictBusy] = useState(false);
  const [flash, setFlash] = useState<"BUILD" | "DONT_BUILD" | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const blockerCursor = useRef(-1);
  const highlightTimer = useRef<number | null>(null);

  const spec = specQuery.data?.spec;
  const readiness = specQuery.data?.readiness ?? null;
  const unresolvedBlockers = specQuery.data?.unresolvedBlockers ?? 0;

  const rounds = useMemo(() => (spec ? buildGroups(spec) : []), [spec]);
  const blockerIds = useMemo(
    () =>
      spec
        ? rounds.flatMap((entry) =>
            entry.groups.flatMap(([, group]) =>
              group.questions
                .filter((q) => q.severity === "BLOCKER" && q.status !== "ANSWERED")
                .map((q) => q.id)
            )
          )
        : [],
    [spec, rounds]
  );

  if (!id || specQuery.loading) return <Spinner label="Loading workspace…" />;
  if (specQuery.error || !spec)
    return <ErrorBanner message={specQuery.error ?? "Spec not found."} onRetry={specQuery.reload} />;

  const hasRounds = spec.rounds.length > 0;
  const decided = spec.verdict !== "PENDING";
  const sparComplete = hasRounds && unresolvedBlockers === 0;

  const steps: { key: string; label: string; state: StepState; target: string }[] = [
    { key: "write", label: "Write", state: "complete", target: "step-write" },
    {
      key: "spar",
      label: "Spar",
      state: sparComplete ? "complete" : "current",
      target: "step-spar"
    },
    {
      key: "decide",
      label: "Decide",
      state: decided ? "complete" : sparComplete ? "current" : "upcoming",
      target: "step-decide"
    }
  ];

  function scrollToStep(target: string) {
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function flashHighlight(questionId: string) {
    if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
    setHighlightId(questionId);
    highlightTimer.current = window.setTimeout(() => setHighlightId(null), 1800);
  }

  function nextBlocker() {
    if (blockerIds.length === 0) return;
    blockerCursor.current = (blockerCursor.current + 1) % blockerIds.length;
    const questionId = blockerIds[blockerCursor.current];
    document
      .getElementById(`q-${questionId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    flashHighlight(questionId);
  }

  async function startRound() {
    if (selected.length === 0 || !id) return;
    setStarting(true);
    try {
      await apiRequest<RoundResponse>(`/api/specs/${id}/rounds`, "POST", { personaKeys: selected });
      toast("success", "Round ready — spar away");
      specQuery.reload();
    } catch (err) {
      toast("error", err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setStarting(false);
    }
  }

  async function decide(verdict: "Build" | "Dont_Build", reason?: string) {
    setVerdictBusy(true);
    try {
      await apiRequest(`/api/specs/${id}/verdict`, "POST", {
        verdict,
        ...(verdict === "Dont_Build" ? { reason } : {})
      });
      setFlash(verdict === "Build" ? "BUILD" : "DONT_BUILD");
      toast("success", verdict === "Build" ? "Verdict recorded: Build" : "Verdict recorded: Don't Build");
      window.setTimeout(() => {
        setFlash(null);
        setVerdictBusy(false);
        specQuery.reload();
      }, 2400);
    } catch (err) {
      toast("error", err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setVerdictBusy(false);
    }
  }

  async function deleteSpec() {
    if (!id) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/specs/${id}`, "DELETE");
      router.push("/");
    } catch (err) {
      toast("error", err instanceof ApiError ? err.message : "Delete failed.");
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  const stepChipClass = (state: StepState) =>
    state === "complete"
      ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
      : state === "current"
        ? "border-amber-400/70 bg-amber-400/10 text-amber-300"
        : "border-white/10 bg-white/[0.02] text-white/30";

  const primaryAction = decided ? null : !hasRounds ? (
    <button
      onClick={() => void startRound()}
      disabled={selected.length === 0 || starting}
      className="rounded-md bg-amber-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {starting
        ? "Personas are entering the ring…"
        : selected.length === 0
          ? "Select a persona to start"
          : `Start sparring (${selected.length} selected)`}
    </button>
  ) : !sparComplete ? (
    <button
      onClick={nextBlocker}
      className="rounded-md bg-red-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-400"
    >
      Next blocker ({blockerIds.length})
    </button>
  ) : (
    <button
      onClick={() => void decide("Build")}
      disabled={verdictBusy}
      className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {verdictBusy ? "Calling it…" : "Call Build"}
    </button>
  );

  return (
    <div className="space-y-8">
      <div className="sticky top-16 z-40 -mx-6 border-y border-white/10 bg-[#0b0d12]/90 px-6 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ol className="flex items-center gap-2 text-sm">
            {steps.map((step, index) => (
              <li key={step.key} className="flex items-center gap-2">
                {index > 0 ? <span className="h-px w-5 bg-white/20" /> : null}
                <button
                  onClick={() => scrollToStep(step.target)}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1 font-semibold transition ${stepChipClass(step.state)}`}
                >
                  <span className="font-mono text-xs">{step.state === "complete" ? "✓" : index + 1}</span>
                  {step.label}
                </button>
              </li>
            ))}
          </ol>
          {primaryAction}
        </div>
      </div>

      {flash ? <VerdictFlash verdict={flash} onDismiss={() => setFlash(null)} /> : null}

      <div>
        <Link href="/" className="text-xs text-white/40 transition hover:text-white/70">
          ← All specs
        </Link>
        <p className="mt-2 text-xs text-white/40">
          Created {formatDate(spec.createdAt)} · Updated {formatDate(spec.updatedAt)}
        </p>
      </div>

      <VerdictBanner
        verdict={spec.verdict}
        reason={spec.verdictReason}
        unresolvedBlockers={unresolvedBlockers}
      />

      <div className="items-start lg:grid lg:grid-cols-[minmax(340px,5fr)_7fr] lg:gap-10">
        <aside className="space-y-6 lg:sticky lg:top-36">
          <div id="step-write" className="scroll-mt-44 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <h1 className="text-2xl font-black leading-tight">{spec.title}</h1>
              <div className="flex shrink-0 items-center gap-2">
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
                      {deleting ? "Deleting…" : "Confirm"}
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
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-widest text-white/40">Problem</dt>
                <dd className="mt-0.5">{spec.problem}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-widest text-white/40">Target user</dt>
                <dd className="mt-0.5">{spec.targetUser}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-widest text-white/40">Goals</dt>
                <dd className="mt-0.5">{spec.goals || <span className="text-white/30">—</span>}</dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-white/10 pt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-white/40">
                Spec body
              </p>
              <p className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/5 bg-black/20 p-3 font-mono text-[12px] leading-relaxed text-white/75">
                {spec.body}
              </p>
            </div>
          </div>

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
            <p className="mt-3 text-xs text-white/50">
              {unresolvedBlockers > 0 ? (
                <span className="font-semibold text-red-300">
                  {unresolvedBlockers} open blocker{unresolvedBlockers === 1 ? "" : "s"} — Build is
                  locked
                </span>
              ) : hasRounds ? (
                <span className="text-emerald-300/80">No open blockers</span>
              ) : (
                <span>No rounds yet</span>
              )}
            </p>
          </div>

          <div id="step-spar" className="scroll-mt-44 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
              {hasRounds ? "Another round" : "Start sparring"}
            </h2>
            <p className="mb-4 text-xs text-white/40">
              Pick at least one reviewer. Each generates 2–4 challenges with severities.
            </p>
            {personasQuery.loading ? (
              <Spinner label="Loading personas…" />
            ) : personasQuery.error ? (
              <ErrorBanner message={personasQuery.error} onRetry={personasQuery.reload} />
            ) : (
              <div className="space-y-4">
                <PersonaPicker
                  personas={personasQuery.data?.personas ?? []}
                  selected={selected}
                  onToggle={toggle}
                  disabled={starting}
                />
                <button
                  onClick={() => void startRound()}
                  disabled={selected.length === 0 || starting}
                  className="w-full rounded-md bg-amber-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {starting
                    ? "Personas are entering the ring…"
                    : hasRounds
                      ? `Spar again (${selected.length} of ${personasQuery.data?.personas.length ?? 0} selected)`
                      : `Start sparring (${selected.length} of ${personasQuery.data?.personas.length ?? 0} selected)`}
                </button>
              </div>
            )}
          </div>

          <div id="step-decide" className="scroll-mt-44">
            <VerdictPanel
              spec={spec}
              readiness={readiness}
              unresolvedBlockers={unresolvedBlockers}
              busy={verdictBusy}
              onBuild={() => void decide("Build")}
              onDontBuild={(reason) => void decide("Dont_Build", reason)}
            />
          </div>

          {hasRounds ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
                Rounds
              </h2>
              <ul className="space-y-2 text-sm">
                {spec.rounds.map((round, index) => (
                  <li key={round.id} className="flex items-center justify-between gap-3">
                    <span>
                      <span className="font-bold">Round {index + 1}</span>
                      <span className="ml-2 text-xs text-white/40">{formatDate(round.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      {[...new Set(round.questions.map((q) => q.persona.key))].map((key) => (
                        <span key={key} className={`h-2.5 w-2.5 rounded-full ${getFighter(key).pickerDot}`} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>

        <div id="questions" className="mt-10 space-y-10 lg:mt-0">
          {rounds.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center text-white/50">
              No sparring yet. Pick your reviewers on the left and start the round — the personas
              will tear into this spec right here.
            </div>
          ) : (
            rounds.map((entry) => (
              <section key={entry.round.id} className="space-y-6">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-black uppercase tracking-wide">
                    Round {entry.index}
                  </h2>
                  <span className="text-xs text-white/40">{formatDate(entry.round.createdAt)}</span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
                {entry.groups.map(([key, group]) => (
                  <PersonaGroup
                    key={key}
                    personaKey={key}
                    personaName={group.name}
                    personaDescription={group.description}
                    questions={group.questions}
                    onChanged={specQuery.reload}
                    highlightId={highlightId}
                  />
                ))}
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

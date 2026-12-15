"use client";

import { useState, type FormEvent } from "react";
import type { SpecDetail } from "@/lib/types";

export function VerdictPanel({
  spec,
  readiness,
  unresolvedBlockers,
  busy,
  onBuild,
  onDontBuild
}: {
  spec: SpecDetail;
  readiness: number | null;
  unresolvedBlockers: number;
  busy: boolean;
  onBuild: () => void;
  onDontBuild: (reason: string) => void;
}) {
  const [mode, setMode] = useState<"idle" | "dont-build">("idle");
  const [reason, setReason] = useState("");

  const blocked = unresolvedBlockers > 0;

  function handleDontBuild(event: FormEvent) {
    event.preventDefault();
    if (reason.trim() !== "") onDontBuild(reason.trim());
  }

  if (spec.verdict !== "PENDING") {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-white/60">
        {spec.verdict === "DONT_BUILD" && spec.verdictReason ? (
          <p>
            <span className="font-semibold text-white/80">Reason on record:</span>{" "}
            {spec.verdictReason}
          </p>
        ) : null}
        <p className="mt-2">
          This verdict is locked in. Edit the spec to reset it to Pending and spar again.
        </p>
      </div>
    );
  }

  const questions = spec.rounds.flatMap((round) => round.questions);
  const blockers = questions.filter((question) => question.severity === "BLOCKER");
  const blockersResolved = blockers.filter((question) => question.status === "ANSWERED").length;
  const deferred = questions.filter((question) => question.status === "DEFERRED");

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
      <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
        The verdict
      </h2>

      <div className="mb-5 rounded-xl border border-white/10 bg-black/20 p-4">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-white/40">
          Decision summary
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-white/40">Readiness</p>
            <p className="text-xl font-black">
              {readiness === null ? "—" : `${readiness}%`}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-white/40">Blockers resolved</p>
            <p className="text-xl font-black">
              {blockersResolved}/{blockers.length}
            </p>
          </div>
        </div>
        <div className="mt-4 border-t border-white/10 pt-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300/80">
            Known risks you&apos;re accepting
          </p>
          {deferred.length === 0 ? (
            <p className="mt-1 text-xs text-white/40">
              None — nothing was deferred. Nothing swept under the rug.
            </p>
          ) : (
            <ul className="mt-1.5 space-y-1.5">
              {deferred.map((question) => (
                <li key={question.id} className="text-xs leading-relaxed text-amber-100/75">
                  <span className="mr-1.5 rounded border border-amber-400/40 px-1 py-px text-[9px] font-bold uppercase text-amber-300">
                    Deferred
                  </span>
                  {question.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {mode === "idle" ? (
        <div className="space-y-3">
          <button
            onClick={onBuild}
            disabled={blocked || busy || readiness === null}
            title={
              blocked
                ? `${unresolvedBlockers} Blocker question(s) are still open or deferred`
                : readiness === null
                  ? "Start a sparring round first"
                  : undefined
            }
            className="w-full rounded-md bg-emerald-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {busy ? "Calling it…" : "Build"}
          </button>
          <button
            onClick={() => setMode("dont-build")}
            disabled={busy}
            className="w-full rounded-md border border-sky-500/50 px-4 py-2.5 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/10 disabled:opacity-40"
          >
            Don&apos;t Build
          </button>
          {blocked ? (
            <p className="text-xs text-red-300/90">
              Build is locked: {unresolvedBlockers} Blocker question
              {unresolvedBlockers === 1 ? " is" : "s are"} still open or deferred across all
              rounds. Answer every Blocker first.
            </p>
          ) : readiness === null ? (
            <p className="text-xs text-amber-300/80">
              No sparring rounds yet — start one below before calling Build.
            </p>
          ) : (
            <p className="text-xs text-emerald-300/80">All blockers are resolved. Call it.</p>
          )}
        </div>
      ) : (
        <form onSubmit={handleDontBuild} className="space-y-3">
          <label
            htmlFor="reason"
            className="block text-xs font-semibold uppercase tracking-wide text-white/50"
          >
            Why are you walking away? <span className="normal-case text-white/30">(required)</span>
          </label>
          <textarea
            id="reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Exec sparring showed no evidence anyone would pay for this."
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none transition focus:border-sky-400/60"
          />
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={busy || reason.trim() === ""}
              className="rounded-md bg-sky-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Saving…" : "Don't Build"}
            </button>
            <button
              type="button"
              onClick={() => setMode("idle")}
              className="text-sm text-white/50 transition hover:text-white/80"
            >
              Back
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function VerdictFlash({
  verdict,
  onDismiss
}: {
  verdict: "BUILD" | "DONT_BUILD";
  onDismiss: () => void;
}) {
  const build = verdict === "BUILD";
  return (
    <button
      type="button"
      onClick={onDismiss}
      aria-label="Dismiss verdict banner"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <div
        className={`verdict-flash mx-6 max-w-2xl rounded-2xl border-4 p-10 text-center ${
          build ? "border-emerald-400 bg-emerald-950/80" : "border-sky-400 bg-sky-950/80"
        }`}
      >
        <p
          className={`text-4xl font-black uppercase tracking-[0.15em] sm:text-6xl ${
            build ? "text-emerald-300" : "text-sky-300"
          }`}
        >
          {build ? "KO, ready to build" : "Saved yourself a month"}
        </p>
        <p className="mt-4 text-sm uppercase tracking-[0.3em] text-white/50">
          {build ? "The spec survived the ring" : "The ring did its job"}
        </p>
        <p className="mt-6 text-xs text-white/30">click anywhere to continue</p>
      </div>
    </button>
  );
}

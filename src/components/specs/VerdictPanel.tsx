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

  const questions = spec.rounds.flatMap((round) => round.questions);
  const blockers = questions.filter((question) => question.severity === "BLOCKER");
  const blockersResolved = blockers.filter((question) => question.status === "ANSWERED").length;
  const deferred = questions.filter((question) => question.status === "DEFERRED");

  const summary = (
    <div className="mb-5">
      <p className="mb-3 text-sm font-medium text-white/40">Decision summary</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-sm font-medium text-white/40">Readiness</p>
          <p className="text-xl font-semibold">{readiness === null ? "—" : `${readiness}%`}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-white/40">Blockers resolved</p>
          <p className="text-xl font-semibold">
            {blockersResolved}/{blockers.length}
          </p>
        </div>
      </div>
      <div className="mt-4 border-t border-white/5 pt-3">
        <p className="mb-1.5 text-sm font-medium text-white/40">Known risks you&apos;re accepting</p>
        {deferred.length === 0 ? (
          <p className="text-sm text-white/40">
            None — nothing was deferred. Nothing swept under the rug.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {deferred.map((question) => (
              <li
                key={question.id}
                className="flex items-start gap-2 text-sm leading-relaxed text-white/70"
              >
                <span className="mt-0.5 shrink-0 whitespace-nowrap rounded bg-amber-500/15 px-1.5 py-px text-sm font-medium text-amber-300">
                  Deferred
                </span>
                {question.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  if (spec.verdict !== "PENDING") {
    return (
      <div className="border-t border-white/5 pt-6">
        <h2 className="mb-4 text-sm font-medium text-white/40">The verdict</h2>
        {summary}
        {spec.verdict === "DONT_BUILD" && spec.verdictReason ? (
          <p className="text-sm text-white/60">
            <span className="font-medium text-white/80">Reason on record:</span>{" "}
            {spec.verdictReason}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="border-t border-white/5 pt-6">
      <h2 className="mb-4 text-sm font-medium text-white/40">The verdict</h2>

      {summary}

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
            className="w-full rounded-md bg-amber-500 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {busy ? "Calling it…" : "Build"}
          </button>
          <button
            onClick={() => setMode("dont-build")}
            disabled={busy}
            className="w-full rounded-md bg-white/10 px-4 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/[0.16] disabled:opacity-40"
          >
            Don&apos;t Build
          </button>
        </div>
      ) : (
        <form onSubmit={handleDontBuild} className="space-y-3">
          <label htmlFor="reason" className="block text-sm font-medium text-white/40">
            Why are you walking away? <span className="text-white/30">(required)</span>
          </label>
          <textarea
            id="reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Exec sparring showed no evidence anyone would pay for this."
            className="w-full rounded-md border border-white/10 bg-transparent px-3 py-2 text-sm outline-none transition placeholder:text-white/30 focus:border-amber-500/60"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busy || reason.trim() === ""}
              className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Saving…" : "Don't Build"}
            </button>
            <button
              type="button"
              onClick={() => setMode("idle")}
              className="text-sm font-medium text-white/50 transition hover:text-white/90"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
    >
      <div className="verdict-flash mx-6 max-w-2xl rounded-2xl bg-[#15171c] p-10 text-center shadow-2xl">
        <p className={`text-3xl font-semibold ${build ? "text-emerald-300" : "text-sky-300"}`}>
          {build ? "KO, ready to build" : "Saved yourself a month"}
        </p>
        <p className="mt-3 text-sm text-white/50">
          {build ? "The spec survived the ring" : "The ring did its job"}
        </p>
        <p className="mt-6 text-sm text-white/30">click anywhere to continue</p>
      </div>
    </button>
  );
}

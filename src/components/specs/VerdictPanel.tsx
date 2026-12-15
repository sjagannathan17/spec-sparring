"use client";

import { useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "@/lib/client/api";
import type { SpecDetail, SpecDetailResponse } from "@/lib/types";

export function VerdictPanel({
  spec,
  readiness,
  unresolvedBlockers,
  onDecided
}: {
  spec: SpecDetail;
  readiness: number | null;
  unresolvedBlockers: number;
  onDecided: () => void;
}) {
  const [mode, setMode] = useState<"idle" | "dont-build">("idle");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const blocked = unresolvedBlockers > 0;

  async function decide(verdict: "Build" | "Dont_Build") {
    setPending(true);
    setError(null);
    try {
      const response = await apiRequest<SpecDetailResponse>(`/api/specs/${spec.id}/verdict`, "POST", {
        verdict,
        ...(verdict === "Dont_Build" ? { reason } : {})
      });
      onDecided();
      return response;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      return null;
    } finally {
      setPending(false);
    }
  }

  function handleDontBuild(event: FormEvent) {
    event.preventDefault();
    void decide("Dont_Build");
  }

  if (spec.verdict !== "PENDING") {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5 text-sm text-white/60">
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

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
      <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-white/60">
        The verdict
      </h3>
      {error ? (
        <div className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
          {error}
        </div>
      ) : null}
      {mode === "idle" ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => void decide("Build")}
            disabled={blocked || pending}
            title={
              blocked
                ? `${unresolvedBlockers} Blocker question(s) are still open or deferred`
                : readiness === null
                  ? "Start a sparring round first"
                  : undefined
            }
            className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {pending ? "Calling it…" : "Build"}
          </button>
          <button
            onClick={() => setMode("dont-build")}
            disabled={pending}
            className="rounded-md border border-sky-500/50 px-4 py-2 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/10 disabled:opacity-40"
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
            <p className="text-xs text-emerald-300/80">
              All blockers are resolved. Call it.
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleDontBuild} className="space-y-3">
          <label htmlFor="reason" className="block text-xs font-semibold uppercase tracking-wide text-white/50">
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
              disabled={pending || reason.trim() === ""}
              className="rounded-md bg-sky-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {pending ? "Saving…" : "Don't Build"}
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

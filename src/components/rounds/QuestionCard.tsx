"use client";

import { useState, type FormEvent } from "react";
import { getFighter } from "@/components/personas";
import { SeverityBadge, StatusPill } from "@/components/ui/badges";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiError } from "@/lib/client/api";
import type { Question } from "@/lib/types";

export function QuestionCard({
  question,
  onChanged,
  onBusyChange,
  highlighted
}: {
  question: Question;
  onChanged: () => void;
  onBusyChange?: (busy: boolean) => void;
  highlighted?: boolean;
}) {
  const toast = useToast();
  const fighter = getFighter(question.persona.key);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(successMessage: string, action: () => Promise<unknown>) {
    setBusy(true);
    onBusyChange?.(true);
    try {
      await action();
      toast("success", successMessage);
      onChanged();
      return true;
    } catch (err) {
      toast("error", err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      return false;
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  const answer = () =>
    run("Answer added", async () => {
      await apiRequest(`/api/questions/${question.id}/answers`, "POST", { text: draft });
      setDraft("");
    });
  const defer = () =>
    run("Question deferred", () =>
      apiRequest(`/api/questions/${question.id}`, "PATCH", { status: "Deferred" })
    );
  const reopen = () =>
    run("Question reopened", () =>
      apiRequest(`/api/questions/${question.id}`, "PATCH", { status: "Open" })
    );

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim() !== "") void answer();
  }

  return (
    <div
      className={`rounded-xl border border-white/10 bg-white/[0.03] p-5 transition-shadow ${
        question.severity === "BLOCKER"
          ? "border-l-4 border-l-red-500/70"
          : question.severity === "MAJOR"
            ? "border-l-4 border-l-orange-500/60"
            : "border-l-4 border-l-yellow-500/40"
      } ${highlighted ? "ring-2 ring-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.35)]" : ""}`}
    >
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <SeverityBadge severity={question.severity} />
        <StatusPill status={question.status} />
        <span className={`text-[11px] font-semibold uppercase tracking-wider ${fighter.accentText}`}>
          {fighter.alias}
        </span>
      </div>
      <p className="text-[15px] leading-relaxed text-white/90">{question.text}</p>

      {question.answers.length > 0 ? (
        <ul className="mt-3 space-y-2 border-l-2 border-emerald-500/30 pl-3">
          {question.answers.map((entry) => (
            <li key={entry.id} className="text-sm text-emerald-100/80">
              <span className="text-[11px] uppercase tracking-wide text-emerald-300/60">
                your answer
              </span>
              <p className="whitespace-pre-wrap">{entry.text}</p>
            </li>
          ))}
        </ul>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            question.status === "ANSWERED"
              ? "Add another answer to the thread…"
              : "Answer the challenge…"
          }
          disabled={busy}
          className="flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm outline-none transition focus:border-emerald-400/60"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy || draft.trim() === ""}
            className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-bold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "…" : "Answer"}
          </button>
          {question.status === "DEFERRED" ? (
            <button
              type="button"
              onClick={() => void reopen()}
              disabled={busy}
              className="rounded-md border border-sky-500/50 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/10 disabled:opacity-40"
            >
              Reopen
            </button>
          ) : question.status !== "ANSWERED" ? (
            <button
              type="button"
              onClick={() => void defer()}
              disabled={busy}
              title="Park it — half credit, still blocks if it's a Blocker"
              className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:bg-white/10 disabled:opacity-40"
            >
              Defer
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}

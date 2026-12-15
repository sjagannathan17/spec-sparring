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
  onBusyChange
}: {
  question: Question;
  onChanged: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const toast = useToast();
  const fighter = getFighter(question.persona.key);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [composing, setComposing] = useState(question.status !== "ANSWERED");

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
      setComposing(false);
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

  const neutralButton =
    "rounded-md bg-white/10 px-3 py-1.5 text-sm font-medium text-white/80 transition hover:bg-white/[0.16] disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <SeverityBadge severity={question.severity} />
        <StatusPill status={question.status} />
        <span className="text-sm text-white/40">{fighter.alias}</span>
      </div>
      <p className="text-base leading-relaxed text-white/90">{question.text}</p>

      {question.answers.length > 0 ? (
        <ul className="mt-3 space-y-2 border-l border-white/10 pl-3">
          {question.answers.map((entry) => (
            <li key={entry.id} className="text-sm text-white/70">
              <p className="whitespace-pre-wrap">{entry.text}</p>
            </li>
          ))}
        </ul>
      ) : null}

      {composing ? (
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Answer the challenge…"
            disabled={busy}
            className="flex-1 rounded-md border border-white/10 bg-transparent px-3 py-1.5 text-sm outline-none transition placeholder:text-white/30 focus:border-amber-500/60"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={busy || draft.trim() === ""} className={neutralButton}>
              {busy ? "…" : "Answer"}
            </button>
            {question.status === "DEFERRED" ? (
              <button type="button" onClick={() => void reopen()} disabled={busy} className={neutralButton}>
                Reopen
              </button>
            ) : question.status !== "ANSWERED" ? (
              <button
                type="button"
                onClick={() => void defer()}
                disabled={busy}
                title="Park it — half credit, still blocks if it's a Blocker"
                className={neutralButton}
              >
                Defer
              </button>
            ) : null}
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setComposing(true)}
          className="mt-3 text-sm font-medium text-white/50 transition hover:text-white/90"
        >
          Add to thread
        </button>
      )}
    </div>
  );
}

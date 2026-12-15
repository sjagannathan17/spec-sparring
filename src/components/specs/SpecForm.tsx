"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "@/lib/client/api";
import type { SpecDetail } from "@/lib/types";

export function SpecForm({ spec }: { spec?: SpecDetail }) {
  const router = useRouter();
  const [title, setTitle] = useState(spec?.title ?? "");
  const [problem, setProblem] = useState(spec?.problem ?? "");
  const [targetUser, setTargetUser] = useState(spec?.targetUser ?? "");
  const [goals, setGoals] = useState(spec?.goals ?? "");
  const [body, setBody] = useState(spec?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(spec);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const payload = { title, problem, targetUser, goals, body };
    try {
      if (isEdit && spec) {
        await apiRequest(`/api/specs/${spec.id}`, "PATCH", payload);
        router.push(`/specs/${spec.id}`);
      } else {
        const { spec: created } = await apiRequest<{ spec: SpecDetail }>("/api/specs", "POST", payload);
        router.push(`/specs/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none transition focus:border-amber-500/60 focus:bg-white/[0.07]";
  const labelClass = "mb-1 block text-xs font-semibold uppercase tracking-wide text-white/50";
  const helperClass = "mt-1 text-[11px] text-white/35";

  function fillExample() {
    setTitle("Cold Email Autopilot");
    setProblem("Outbound reply rates collapsed after spam filters tightened");
    setTargetUser("Seed-stage founders doing their own sales");
    setGoals("Ten qualified conversations a week");
    setBody(
      "An agent that researches prospects, drafts personalized cold emails from CRM notes and recent news, sends through rotating inboxes, and books replies straight into the founder's calendar. Weekly analytics digest included.\n\nOut of scope: auto-follow-up sequences in v1, non-English prospects."
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error ? (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
          {error}
        </div>
      ) : null}
      {!isEdit ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={fillExample}
            className="text-xs font-semibold text-amber-400/90 underline decoration-dotted underline-offset-4 transition hover:text-amber-300"
          >
            Fill with example
          </button>
        </div>
      ) : null}
      <div>
        <label htmlFor="title" className={labelClass}>
          Title *
        </label>
        <input
          id="title"
          className={inputClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="AI Meeting Notes"
          required
        />
      </div>
      <div>
        <label htmlFor="problem" className={labelClass}>
          Problem * <span className="normal-case text-white/30">(min 10 characters)</span>
        </label>
        <textarea
          id="problem"
          rows={2}
          className={inputClass}
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder="What is broken today, in the user's world?"
        />
        <p className={helperClass}>
          A good answer names the moment of pain, who feels it, and how they cope today.
        </p>
      </div>
      <div>
        <label htmlFor="targetUser" className={labelClass}>
          Target user * <span className="normal-case text-white/30">(min 10 characters)</span>
        </label>
        <input
          id="targetUser"
          className={inputClass}
          value={targetUser}
          onChange={(e) => setTargetUser(e.target.value)}
          placeholder="Who exactly is this for?"
        />
        <p className={helperClass}>
          A good answer describes a specific person in a specific situation — not a demographic.
        </p>
      </div>
      <div>
        <label htmlFor="goals" className={labelClass}>
          Goals
        </label>
        <input
          id="goals"
          className={inputClass}
          value={goals}
          onChange={(e) => setGoals(e.target.value)}
          placeholder="What does success look like?"
        />
      </div>
      <div>
        <label htmlFor="body" className={labelClass}>
          Spec body * <span className="normal-case text-white/30">(min 50 characters)</span>
        </label>
        <textarea
          id="body"
          rows={8}
          className={`${inputClass} font-mono text-[13px] leading-relaxed`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="The full spec: scope, flows, edge cases, what is out of scope…"
        />
        <p className={`mt-1 text-xs ${body.trim().length >= 50 ? "text-emerald-300/80" : "text-white/40"}`}>
          {body.trim().length}/50 characters
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving || title.trim() === "" || body.trim() === ""}
          className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "Saving…" : isEdit ? "Save changes" : "Create spec"}
        </button>
        <Link
          href={isEdit && spec ? `/specs/${spec.id}` : "/"}
          className="text-sm text-white/50 transition hover:text-white/80"
        >
          Cancel
        </Link>
        {isEdit ? (
          <span className="ml-auto text-xs text-amber-300/70">
            Saving resets any verdict to Pending.
          </span>
        ) : null}
      </div>
    </form>
  );
}

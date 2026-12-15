"use client";

import Link from "next/link";
import { useState } from "react";
import { SpecCard } from "@/components/specs/SpecCard";
import { ErrorBanner, Spinner } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";
import { apiRequest, ApiError, useApi } from "@/lib/client/api";
import type { SpecListResponse, SpecSummary } from "@/lib/types";

function actionRank(spec: SpecSummary): number {
  if (spec.verdict !== "PENDING") return 3;
  if (spec.unresolvedBlockers > 0) return 0;
  if (spec.questionCount === 0) return 1;
  return 2;
}

function sortForAction(specs: SpecSummary[]): SpecSummary[] {
  return [...specs].sort(
    (a, b) => actionRank(a) - actionRank(b) || b.updatedAt.localeCompare(a.updatedAt)
  );
}

const HOW_IT_WORKS = [
  {
    title: "Write a spec",
    text: "Problem, target user, goals, and the full body. Ten minutes, in plain language."
  },
  {
    title: "Spar with personas",
    text: "Five AI reviewers — user, exec, engineer, designer, legal — hit it with 2–4 challenges each."
  },
  {
    title: "Answer blockers and decide",
    text: "Resolve every Blocker, then earn the verdict: Build, or Don't Build — in writing."
  }
];

function HowItWorks() {
  return (
    <section className="border-t border-white/5 pt-8">
      <p className="mb-6 text-sm font-medium text-white/40">How it works</p>
      <div className="grid gap-8 sm:grid-cols-3">
        {HOW_IT_WORKS.map((step, index) => (
          <div key={step.title}>
            <span className="font-mono text-sm font-medium text-amber-400/80">0{index + 1}</span>
            <h2 className="mt-2 text-base font-semibold">{step.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-white/50">{step.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const { data, error, loading, reload } = useApi<SpecListResponse>("/api/specs");
  const toast = useToast();
  const [demoLoading, setDemoLoading] = useState(false);

  async function tryDemo() {
    setDemoLoading(true);
    try {
      const result = await apiRequest<{ created: string[]; skipped: string[] }>("/api/demo", "POST");
      toast(
        "success",
        result.created.length > 0
          ? `Demo ready — ${result.created.length} specs in the ring`
          : "Demo specs were already here — look around"
      );
      reload();
    } catch (err) {
      toast("error", err instanceof ApiError ? err.message : "Demo seed failed. Try again.");
    } finally {
      setDemoLoading(false);
    }
  }

  if (loading) return <Spinner label="Loading your specs…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  const specs = sortForAction(data?.specs ?? []);

  if (specs.length === 0) {
    return (
      <div className="space-y-14">
        <div className="pt-8 text-center">
          <p className="text-sm font-medium text-amber-400/90">Spec Sparring Partner</p>
          <h1 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold leading-tight">
            Kill bad specs before they cost you a sprint
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/50">
            AI made building cheap. Deciding what to build is now the expensive part. Put your spec
            in the ring, let five personas beat on it, and earn a verdict before you commit.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => void tryDemo()}
              disabled={demoLoading}
              className="rounded-md bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {demoLoading ? "Setting up the ring…" : "Try a demo spec"}
            </button>
            <Link
              href="/specs/new"
              className="rounded-md bg-white/10 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/[0.16]"
            >
              Write your first spec
            </Link>
          </div>
        </div>
        <HowItWorks />
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-3xl font-semibold">Your specs</h1>
        <p className="mt-1 text-sm text-white/50">
          Sorted by what needs you next — blockers first, settled specs last.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {specs.map((spec) => (
          <SpecCard key={spec.id} spec={spec} />
        ))}
      </div>
      <HowItWorks />
    </div>
  );
}

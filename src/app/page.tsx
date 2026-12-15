"use client";

import Link from "next/link";
import { SpecCard } from "@/components/specs/SpecCard";
import { ErrorBanner, Spinner } from "@/components/ui/Feedback";
import { useApi } from "@/lib/client/api";
import type { SpecListResponse } from "@/lib/types";

export default function DashboardPage() {
  const { data, error, loading, reload } = useApi<SpecListResponse>("/api/specs");

  if (loading) return <Spinner label="Loading your specs…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  const specs = data?.specs ?? [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Your specs</h1>
          <p className="text-sm text-white/50">
            Every spec enters the ring before a line of code gets written.
          </p>
        </div>
      </div>
      {specs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-12 text-center">
          <p className="text-white/60">No specs yet. Write the first one and let the personas loose.</p>
          <Link
            href="/specs/new"
            className="mt-4 inline-block rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-400"
          >
            Write your first spec
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {specs.map((spec) => (
            <SpecCard key={spec.id} spec={spec} />
          ))}
        </div>
      )}
    </div>
  );
}

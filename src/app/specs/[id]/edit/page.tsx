"use client";

import { ErrorBanner, Spinner } from "@/components/ui/Feedback";
import { SpecForm } from "@/components/specs/SpecForm";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/client/api";
import type { SpecDetailResponse } from "@/lib/types";

export default function EditSpecPage() {
  const params = useParams<{ id: string }>();
  const { data, error, loading } = useApi<SpecDetailResponse>(
    params?.id ? `/api/specs/${params.id}` : ""
  );

  if (loading) return <Spinner label="Loading spec…" />;
  if (error || !data)
    return <ErrorBanner message={error ?? "Spec not found."} />;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-xl font-semibold">Edit spec</h1>
      <p className="mb-6 text-sm text-white/50">
        Changing the spec re-opens the debate: the verdict resets to Pending.
      </p>
      <SpecForm spec={data.spec} />
    </div>
  );
}

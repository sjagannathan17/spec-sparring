import { SpecForm } from "@/components/specs/SpecForm";

export default function NewSpecPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-xl font-semibold">New spec</h1>
      <p className="mb-6 text-sm text-white/50">
        Fill this in once — then the personas tear into it before you commit a sprint.
      </p>
      <SpecForm />
    </div>
  );
}

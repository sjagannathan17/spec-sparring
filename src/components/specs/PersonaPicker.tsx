"use client";

import { useState } from "react";
import type { PersonaSummary } from "@/lib/types";

export function PersonaPicker({
  personas,
  selected,
  onToggle,
  disabled
}: {
  personas: PersonaSummary[];
  selected: string[];
  onToggle: (key: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {personas.map((persona) => {
        const isSelected = selected.includes(persona.key);
        return (
          <label
            key={persona.key}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
              isSelected
                ? "border-amber-500/60 bg-amber-500/10"
                : "border-white/10 bg-white/[0.03] hover:border-white/25"
            } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
          >
            <input
              type="checkbox"
              checked={isSelected}
              disabled={disabled}
              onChange={() => onToggle(persona.key)}
              className="mt-1 h-4 w-4 accent-amber-500"
            />
            <span>
              <span className="block text-sm font-semibold">{persona.name}</span>
              <span className="block text-xs text-white/50">{persona.description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function usePersonaPicker() {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (key: string) =>
    setSelected((current) =>
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key]
    );
  return { selected, toggle };
}

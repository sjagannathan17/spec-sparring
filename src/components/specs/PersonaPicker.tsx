"use client";

import { useState } from "react";
import { getFighter } from "@/components/personas";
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
    <div className="grid gap-3 sm:grid-cols-2">
      {personas.map((persona) => {
        const isSelected = selected.includes(persona.key);
        const fighter = getFighter(persona.key);
        return (
          <label
            key={persona.key}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
              isSelected
                ? `${fighter.cardBorder} bg-white/[0.06]`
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
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className={`h-2.5 w-2.5 rounded-full ${fighter.pickerDot}`} />
                {persona.name}
              </span>
              <span className="mt-0.5 block text-xs text-white/50">{persona.description}</span>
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

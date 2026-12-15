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
    <div className="grid gap-2">
      {personas.map((persona) => {
        const isSelected = selected.includes(persona.key);
        const fighter = getFighter(persona.key);
        return (
          <label
            key={persona.key}
            className={`flex cursor-pointer items-center gap-3 rounded-lg p-3 transition ${
              isSelected ? "bg-white/[0.06]" : "opacity-50 hover:bg-white/[0.03] hover:opacity-90"
            } ${disabled ? "cursor-not-allowed" : ""}`}
          >
            <input
              type="checkbox"
              checked={isSelected}
              disabled={disabled}
              onChange={() => onToggle(persona.key)}
              className="sr-only"
            />
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${fighter.iconBadge}`}
            >
              {fighter.icon}
            </span>
            <span className="min-w-0">
              <span className={`block text-sm font-semibold ${fighter.accentText}`}>
                {fighter.alias}
              </span>
              <span className="block text-sm font-semibold text-white/90">{persona.name}</span>
              <span className="block text-sm text-white/50">{persona.description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function usePersonaPicker(personas: PersonaSummary[]) {
  const [deselected, setDeselected] = useState<string[]>([]);
  const selected = personas
    .map((persona) => persona.key)
    .filter((key) => !deselected.includes(key));
  const toggle = (key: string) =>
    setDeselected((current) =>
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key]
    );
  return { selected, toggle };
}

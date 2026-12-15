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
    <div className="grid gap-3">
      {personas.map((persona) => {
        const isSelected = selected.includes(persona.key);
        const fighter = getFighter(persona.key);
        return (
          <label
            key={persona.key}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
              isSelected
                ? `${fighter.cardBorder} bg-white/[0.06]`
                : "border-white/10 bg-white/[0.02] opacity-55 hover:opacity-90"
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
              <span className={`block text-[10px] font-bold uppercase tracking-[0.2em] ${fighter.accentText}`}>
                {fighter.alias}
              </span>
              <span className="block text-sm font-bold">{persona.name}</span>
              <span className="block text-xs text-white/50">{persona.description}</span>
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

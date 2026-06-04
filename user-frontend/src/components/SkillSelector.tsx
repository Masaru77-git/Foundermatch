"use client";

import { useMemo, useState } from "react";
import type { Skill } from "@/lib/api";

// Searchable multi-select for skills. Choices come from the backend; selected
// skills render as removable chips.
export function SkillSelector({
  skills,
  selected,
  onChange,
}: {
  skills: Skill[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const [query, setQuery] = useState("");

  const selectedSet = new Set(selected);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter(
      (s) => !selectedSet.has(s.id) && (!q || s.name.toLowerCase().includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skills, query, selected]);

  const toggle = (id: number) => {
    if (selectedSet.has(id)) onChange(selected.filter((x) => x !== id));
    else onChange([...selected, id]);
  };

  const byId = (id: number) => skills.find((s) => s.id === id);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {selected.length === 0 && (
          <span className="text-xs text-slate-400">No skills selected yet.</span>
        )}
        {selected.map((id) => (
          <span
            key={id}
            className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
          >
            {byId(id)?.name}
            <button
              type="button"
              onClick={() => toggle(id)}
              className="text-brand-400 hover:text-brand-700"
              aria-label={`Remove ${byId(id)?.name}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search skills…"
        className="field"
      />

      <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <p className="px-3 py-2 text-xs text-slate-400">No more skills.</p>
        ) : (
          filtered.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => toggle(s.id)}
              className="block w-full px-3 py-1.5 text-left text-sm hover:bg-brand-50"
            >
              {s.name}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

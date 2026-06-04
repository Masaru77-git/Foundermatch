"use client";

import { useState } from "react";

// Controlled tag editor. Keeps a real <input type="hidden" name=...> in sync as
// a comma-joined string so the server action receives it via FormData.
export function SkillTagInput({
  name,
  label,
  hint,
  initial,
  tone,
}: {
  name: string;
  label: string;
  hint: string;
  initial: string[];
  tone: "offer" | "need";
}) {
  const [tags, setTags] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");

  const add = () => {
    const v = draft.trim();
    if (!v) return;
    if (!tags.some((t) => t.toLowerCase() === v.toLowerCase())) {
      setTags([...tags, v]);
    }
    setDraft("");
  };

  const remove = (t: string) => setTags(tags.filter((x) => x !== t));

  const chip =
    tone === "offer"
      ? "bg-sky-50 text-sky-700"
      : "bg-violet-50 text-violet-700";

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <p className="-mt-1 text-xs text-slate-400">{hint}</p>

      <input type="hidden" name={name} value={tags.join(",")} />

      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <span
            key={t}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${chip}`}
          >
            {t}
            <button
              type="button"
              onClick={() => remove(t)}
              className="text-slate-400 hover:text-slate-700"
              aria-label={`Remove ${t}`}
            >
              ×
            </button>
          </span>
        ))}
        {tags.length === 0 && (
          <span className="text-xs text-slate-400">No skills added yet.</span>
        )}
      </div>

      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Type a skill and press Enter"
          className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={add}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Add
        </button>
      </div>
    </div>
  );
}

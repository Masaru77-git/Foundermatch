"use client";

import { useState } from "react";
import { saveOnboarding } from "@/app/actions";
import {
  COMMITMENTS,
  ROLE_TYPES,
  type Profile,
} from "@/lib/types";
import { SkillTagInput } from "./SkillTagInput";

const STEPS = ["Basics", "Location", "Skills", "Pitch"] as const;

// A couple of preset cities so the geo tiebreaker has coordinates without a
// maps integration in the MVP. Free-typed locations still work (lat/lng null).
const CITY_PRESETS: Record<string, { lat: number; lng: number }> = {
  "Berlin, DE": { lat: 52.52, lng: 13.405 },
  "Munich, DE": { lat: 48.135, lng: 11.582 },
  "London, UK": { lat: 51.507, lng: -0.127 },
  "Amsterdam, NL": { lat: 52.37, lng: 4.895 },
  "Paris, FR": { lat: 48.857, lng: 2.352 },
  "Lisbon, PT": { lat: 38.722, lng: -9.139 },
};

export function OnboardingWizard({ existing }: { existing: Profile | null }) {
  const [step, setStep] = useState(0);
  const [location, setLocation] = useState(existing?.locationLabel ?? "");

  const preset = CITY_PRESETS[location];
  const lat = preset?.lat ?? existing?.lat ?? "";
  const lng = preset?.lng ?? existing?.lng ?? "";

  return (
    <form action={saveOnboarding} className="space-y-6">
      {existing && <input type="hidden" name="id" value={existing.id} />}
      <input
        type="hidden"
        name="avatarColor"
        value={existing?.avatarColor ?? "#6366f1"}
      />
      {/* lat/lng resolved from the chosen preset (or carried over when editing). */}
      <input type="hidden" name="lat" value={String(lat)} />
      <input type="hidden" name="lng" value={String(lng)} />

      <Stepper step={step} />

      {/* All fieldsets stay mounted so FormData captures every field on submit;
          we just toggle visibility per step. */}
      <section className={step === 0 ? "block space-y-4" : "hidden"}>
        <Field label="Full name">
          <input
            name="name"
            required
            defaultValue={existing?.name ?? ""}
            className="input"
            placeholder="Ada Lovelace"
          />
        </Field>
        <Field label="Headline">
          <input
            name="headline"
            defaultValue={existing?.headline ?? ""}
            className="input"
            placeholder="Backend engineer, ex-fintech"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Primary role">
            <select name="role" defaultValue={existing?.role ?? "technical"} className="input">
              {ROLE_TYPES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Commitment">
            <select
              name="commitment"
              defaultValue={existing?.commitment ?? "exploring"}
              className="input"
            >
              {COMMITMENTS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className={step === 1 ? "block space-y-4" : "hidden"}>
        <Field label="Where are you based?">
          <input
            list="city-presets"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            name="locationLabel"
            className="input"
            placeholder="Berlin, DE"
          />
          <datalist id="city-presets">
            {Object.keys(CITY_PRESETS).map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <p className="mt-1 text-xs text-slate-400">
            Pick a preset city for distance ranking, or type your own.
          </p>
        </Field>
      </section>

      <section className={step === 2 ? "block space-y-6" : "hidden"}>
        <SkillTagInput
          name="skillsOffered"
          label="Skills you offer"
          hint="What you bring to a co-founding team."
          initial={existing?.skillsOffered ?? []}
          tone="offer"
        />
        <SkillTagInput
          name="skillsNeeded"
          label="Skills you need"
          hint="What you're looking for in a co-founder."
          initial={existing?.skillsNeeded ?? []}
          tone="need"
        />
      </section>

      <section className={step === 3 ? "block space-y-4" : "hidden"}>
        <Field label="Your pitch">
          <textarea
            name="pitch"
            rows={5}
            defaultValue={existing?.pitch ?? ""}
            className="input"
            placeholder="What are you building, and who are you looking for?"
          />
        </Field>
      </section>

      <div className="flex items-center justify-between border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
        >
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            className="rounded-md bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Continue
          </button>
        ) : (
          <button
            type="submit"
            className="rounded-md bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {existing ? "Save profile" : "Finish & explore"}
          </button>
        )}
      </div>

      <style>{`.input{width:100%;border-radius:0.5rem;border:1px solid rgb(203 213 225);padding:0.5rem 0.75rem;font-size:0.875rem}`}</style>
    </form>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2 text-xs font-medium">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={`grid h-6 w-6 place-items-center rounded-full ${
              i <= step ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-500"
            }`}
          >
            {i + 1}
          </span>
          <span className={i <= step ? "text-slate-900" : "text-slate-400"}>
            {label}
          </span>
          {i < STEPS.length - 1 && <span className="text-slate-300">→</span>}
        </li>
      ))}
    </ol>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

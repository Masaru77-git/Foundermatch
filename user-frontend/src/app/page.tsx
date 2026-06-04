"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, type Role, type Skill } from "@/lib/api";
import { saveUser } from "@/lib/session";
import { SkillSelector } from "@/components/SkillSelector";

export default function SignupPage() {
  const router = useRouter();

  const [roles, setRoles] = useState<Role[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [roleId, setRoleId] = useState<number | "">("");
  const [skillIds, setSkillIds] = useState<number[]>([]);
  const [location, setLocation] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Load the role + skill choices from the backend.
  useEffect(() => {
    Promise.all([api.listRoles(), api.listSkills()])
      .then(([r, s]) => {
        setRoles(r);
        setSkills(s);
      })
      .catch(() =>
        setLoadError(
          "Couldn't reach the backend. Make sure it's running on port 8000.",
        ),
      );
  }, []);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Please enter your name.";
    else if (name.trim().length < 2) e.name = "Name must be at least 2 characters.";
    if (roleId === "") e.role = "Please select a role.";
    if (skillIds.length === 0) e.skills = "Select at least one skill.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setSubmitError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const user = await api.signup({
        name: name.trim(),
        role_id: Number(roleId),
        skill_ids: skillIds,
        location: location.trim() || null,
      });
      saveUser({ id: user.id, name: user.name });
      router.push("/search");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Signup failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold">Create your profile</h1>
      <p className="mt-1 text-sm text-slate-500">
        Tell us about yourself, then find other founders similar to you.
      </p>

      {loadError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <Field label="Name" error={errors.name}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            className="field"
          />
        </Field>

        <Field label="Role" error={errors.role}>
          <select
            value={roleId}
            onChange={(e) =>
              setRoleId(e.target.value === "" ? "" : Number(e.target.value))
            }
            className="field"
          >
            <option value="">Select a role…</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Skills" error={errors.skills}>
          <SkillSelector skills={skills} selected={skillIds} onChange={setSkillIds} />
        </Field>

        <Field label="Location (optional)">
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Berlin, DE"
            className="field"
          />
        </Field>

        {submitError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {submitError}
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Creating…" : "Sign up & find matches"}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </label>
  );
}

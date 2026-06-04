"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type SimilarUser, type User } from "@/lib/api";
import { loadUser, clearUser, type StoredUser } from "@/lib/session";

export default function SearchPage() {
  const [stored, setStored] = useState<StoredUser | null | undefined>(undefined);
  const [me, setMe] = useState<User | null>(null);
  const [matches, setMatches] = useState<SimilarUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = loadUser();
    setStored(u);
    if (!u) {
      setLoading(false);
      return;
    }
    Promise.all([api.getUser(u.id), api.similar(u.id)])
      .then(([profile, similar]) => {
        setMe(profile);
        setMatches(similar);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load matches."),
      )
      .finally(() => setLoading(false));
  }, []);

  if (stored === undefined || loading) {
    return <p className="text-slate-500">Loading…</p>;
  }

  // Not signed up yet on this device.
  if (!stored) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="font-medium text-slate-700">You haven&apos;t signed up yet.</p>
        <p className="mt-1 text-sm text-slate-500">
          Create a profile first to see founders similar to you.
        </p>
        <Link href="/" className="btn-primary mt-4 inline-block">
          Go to sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Your matches</h1>
          {me && (
            <p className="mt-1 text-sm text-slate-500">
              Showing founders similar to{" "}
              <span className="font-medium text-slate-700">{me.name}</span> (
              {me.role.name}) — ranked by shared skills and role.
            </p>
          )}
        </div>
        <button
          onClick={() => {
            clearUser();
            window.location.href = "/";
          }}
          className="btn-secondary shrink-0"
        >
          Sign out
        </button>
      </div>

      {me && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Your skills
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {me.skills.map((s) => (
              <span
                key={s.id}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
              >
                {s.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {matches.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No similar founders found yet. Check back as more people sign up.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {matches.map((u) => (
            <MatchCard key={u.id} user={u} mySkillIds={new Set(me?.skills.map((s) => s.id))} />
          ))}
        </div>
      )}
    </div>
  );
}

function MatchCard({
  user,
  mySkillIds,
}: {
  user: SimilarUser;
  mySkillIds: Set<number>;
}) {
  const shared = new Set(user.shared_skills);
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 font-semibold text-brand-700">
          {user.name
            .split(" ")
            .slice(0, 2)
            .map((p) => p[0])
            .join("")
            .toUpperCase()}
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{user.name}</h3>
          <p className="text-sm text-slate-500">{user.role.name}</p>
        </div>
        <span className="ml-auto rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
          {user.score} pts
        </span>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {user.same_role && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-700">
            Same role
          </span>
        )}
        {user.location && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-500">
            {user.location}
          </span>
        )}
      </div>

      <div>
        <p className="mb-1 text-xs font-medium text-slate-400">Skills</p>
        <div className="flex flex-wrap gap-1.5">
          {user.skills.map((s) => {
            const isShared = shared.has(s.name) || mySkillIds.has(s.id);
            return (
              <span
                key={s.id}
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  isShared
                    ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {s.name}
              </span>
            );
          })}
        </div>
      </div>

      {user.shared_skills.length > 0 && (
        <p className="text-xs text-slate-400">
          You share{" "}
          <span className="font-medium text-emerald-600">
            {user.shared_skills.join(", ")}
          </span>
          .
        </p>
      )}
    </article>
  );
}

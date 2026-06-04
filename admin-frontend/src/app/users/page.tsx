"use client";

import { useEffect, useState } from "react";
import { api, type User } from "@/lib/api";

type View = "table" | "card";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [view, setView] = useState<View>("table");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listUsers()
      .then(setUsers)
      .catch(() => setError("Couldn't reach the backend (port 8000)."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm text-slate-500">
            All {users.length} registered user{users.length === 1 ? "" : "s"}.
          </p>
        </div>
        <div className="inline-flex overflow-hidden rounded-lg border border-slate-300">
          {(["table", "card"] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-1.5 text-sm font-medium capitalize ${
                view === v ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}
      {loading && <p className="text-slate-500">Loading…</p>}

      {!loading && users.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-400">
          No users yet.
        </p>
      )}

      {!loading && users.length > 0 && view === "table" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-400">
                <th className="py-2 pl-5">ID</th>
                <th className="py-2">Name</th>
                <th className="py-2">Role</th>
                <th className="py-2">Skills</th>
                <th className="py-2">Location</th>
                <th className="py-2 pr-5">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-50 align-top last:border-0">
                  <td className="py-2.5 pl-5 text-slate-400">{u.id}</td>
                  <td className="py-2.5 font-medium text-slate-800">{u.name}</td>
                  <td className="py-2.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {u.role.name}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {u.skills.map((s) => (
                        <span key={s.id} className="rounded bg-brand-50 px-1.5 py-0.5 text-xs text-brand-700">
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 text-slate-500">{u.location ?? "—"}</td>
                  <td className="py-2.5 pr-5 text-slate-500">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && users.length > 0 && view === "card" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((u) => (
            <article key={u.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-slate-900 font-semibold text-white">
                  {u.name.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{u.name}</h3>
                  <p className="text-sm text-slate-500">{u.role.name}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {u.skills.map((s) => (
                  <span key={s.id} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                    {s.name}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-400">
                {u.location ?? "No location"} · Joined{" "}
                {new Date(u.created_at).toLocaleDateString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

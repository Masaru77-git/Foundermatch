"use client";

import { useCallback, useEffect, useState } from "react";
import {
  api,
  type PaginatedUsers,
  type Role,
  type SearchParams,
  type Skill,
} from "@/lib/api";

type SortBy = "name" | "created_at" | "id";

export default function AdminSearchPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);

  // filter inputs (header)
  const [roleId, setRoleId] = useState<number | "">("");
  const [skillIds, setSkillIds] = useState<number[]>([]);

  // result + query state
  const [result, setResult] = useState<PaginatedUsers | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>("name");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([api.listRoles(), api.listSkills()])
      .then(([r, s]) => {
        setRoles(r);
        setSkills(s);
      })
      .catch(() => setError("Couldn't reach the backend (port 8000)."));
  }, []);

  const runSearch = useCallback(
    async (params: SearchParams) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.search({
          role_id: roleId === "" ? undefined : Number(roleId),
          skill_ids: skillIds,
          sort_by: sortBy,
          order,
          page,
          page_size: pageSize,
          ...params,
        });
        setResult(res);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Search failed.");
      } finally {
        setLoading(false);
      }
    },
    [roleId, skillIds, sortBy, order, page],
  );

  // Refetch whenever sort or page changes (after the first search).
  useEffect(() => {
    if (result !== null) runSearch({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, order, page]);

  function onSearchClick() {
    setPage(1);
    runSearch({ page: 1 });
  }

  function toggleSkill(id: number) {
    setSkillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function changeSort(col: SortBy) {
    if (col === sortBy) setOrder((o) => (o === "asc" ? "desc" : "asc"));
    else {
      setSortBy(col);
      setOrder("asc");
    }
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Search users</h1>
        <p className="text-sm text-slate-500">
          Filter by role and skills, then sort and page through the results.
        </p>
      </div>

      {/* filter header */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
          <label className="space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Role</span>
            <select
              value={roleId}
              onChange={(e) =>
                setRoleId(e.target.value === "" ? "" : Number(e.target.value))
              }
              className="field"
            >
              <option value="">Any role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-slate-700">
              Skills{" "}
              <span className="font-normal text-slate-400">
                (matches users with any selected skill)
              </span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => {
                const on = skillIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSkill(s.id)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      on
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={onSearchClick} disabled={loading} className="btn-primary">
            {loading ? "Searching…" : "Search"}
          </button>
          {(roleId !== "" || skillIds.length > 0) && (
            <button
              onClick={() => {
                setRoleId("");
                setSkillIds([]);
              }}
              className="btn-secondary"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {/* results */}
      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 text-sm text-slate-500">
            <span>
              {result.total} result{result.total === 1 ? "" : "s"}
            </span>
            <span>
              Page {result.page} of {Math.max(result.pages, 1)}
            </span>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-400">
                <SortTh col="id" sortBy={sortBy} order={order} onClick={changeSort} className="w-16 pl-5">
                  ID
                </SortTh>
                <SortTh col="name" sortBy={sortBy} order={order} onClick={changeSort}>
                  Name
                </SortTh>
                <th className="py-2">Role</th>
                <th className="py-2">Skills</th>
                <SortTh col="created_at" sortBy={sortBy} order={order} onClick={changeSort} className="pr-5">
                  Joined
                </SortTh>
              </tr>
            </thead>
            <tbody>
              {result.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    No users match these filters.
                  </td>
                </tr>
              )}
              {result.items.map((u) => (
                <tr key={u.id} className="border-b border-slate-50 last:border-0 align-top">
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
                        <span
                          key={s.id}
                          className="rounded bg-brand-50 px-1.5 py-0.5 text-xs text-brand-700"
                        >
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 pr-5 text-slate-500">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* pagination */}
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={result.page <= 1}
              className="btn-secondary disabled:opacity-40"
            >
              ← Prev
            </button>
            <div className="flex gap-1">
              {Array.from({ length: Math.max(result.pages, 1) }, (_, i) => i + 1).map(
                (p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`h-8 w-8 rounded-md text-sm ${
                      p === result.page
                        ? "bg-brand-600 text-white"
                        : "border border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {p}
                  </button>
                ),
              )}
            </div>
            <button
              onClick={() => setPage((p) => Math.min(result.pages, p + 1))}
              disabled={result.page >= result.pages}
              className="btn-secondary disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SortTh({
  children,
  col,
  sortBy,
  order,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  col: SortBy;
  sortBy: SortBy;
  order: "asc" | "desc";
  onClick: (c: SortBy) => void;
  className?: string;
}) {
  const active = col === sortBy;
  return (
    <th className={`py-2 ${className}`}>
      <button onClick={() => onClick(col)} className="inline-flex items-center gap-1 hover:text-slate-700">
        {children}
        <span className="text-slate-300">{active ? (order === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
}

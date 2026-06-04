"use client";

import { useMemo, useState } from "react";

export interface Entity {
  id: number;
  name: string;
}

type SortKey = "id" | "name";
type SortDir = "asc" | "desc";

// Generic management table for a {id, name} resource (Roles or Skills).
// Handles client-side sorting, add, inline edit, delete-with-confirm, and
// surfaces backend validation errors (e.g. duplicate names).
export function CrudTable({
  title,
  items,
  onCreate,
  onUpdate,
  onDelete,
  reload,
}: {
  title: string;
  items: Entity[];
  onCreate: (name: string) => Promise<unknown>;
  onUpdate: (id: number, name: string) => Promise<unknown>;
  onDelete: (id: number) => Promise<unknown>;
  reload: () => void;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const singular = title.replace(/s$/, "");

  const sorted = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const av = sortKey === "id" ? a.id : a.name.toLowerCase();
      const bv = sortKey === "id" ? b.id : b.name.toLowerCase();
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [items, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  // Client-side duplicate check for instant feedback (backend also enforces it).
  function isDuplicate(name: string, exceptId?: number): boolean {
    const n = name.trim().toLowerCase();
    return items.some((i) => i.name.toLowerCase() === n && i.id !== exceptId);
  }

  async function handleCreate() {
    const name = newName.trim();
    setError(null);
    if (!name) return setError("Name cannot be empty.");
    if (isDuplicate(name)) return setError(`"${name}" already exists.`);
    setBusy(true);
    try {
      await onCreate(name);
      setNewName("");
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Create failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(id: number) {
    const name = editName.trim();
    setError(null);
    if (!name) return setError("Name cannot be empty.");
    if (isDuplicate(name, id)) return setError(`"${name}" already exists.`);
    setBusy(true);
    try {
      await onUpdate(id, name);
      setEditingId(null);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number, name: string) {
    if (!window.confirm(`Delete ${singular.toLowerCase()} "${name}"?`)) return;
    setError(null);
    setBusy(true);
    try {
      await onDelete(id);
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-5 py-3">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-xs text-slate-400">{items.length} total</p>
      </div>

      {/* add row */}
      <div className="flex gap-2 px-5 py-3">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          placeholder={`Add a ${singular.toLowerCase()}…`}
          className="field"
        />
        <button onClick={handleCreate} disabled={busy} className="btn-primary shrink-0">
          Add
        </button>
      </div>

      {error && (
        <p className="mx-5 mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <table className="w-full text-sm">
        <thead>
          <tr className="border-y border-slate-100 text-left text-xs uppercase text-slate-400">
            <Th onClick={() => toggleSort("id")} active={sortKey === "id"} dir={sortDir} className="w-16 pl-5">
              ID
            </Th>
            <Th onClick={() => toggleSort("name")} active={sortKey === "name"} dir={sortDir}>
              Name
            </Th>
            <th className="py-2 pr-5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr>
              <td colSpan={3} className="px-5 py-6 text-center text-slate-400">
                Nothing here yet.
              </td>
            </tr>
          )}
          {sorted.map((item) => (
            <tr key={item.id} className="border-b border-slate-50 last:border-0">
              <td className="py-2 pl-5 text-slate-400">{item.id}</td>
              <td className="py-2">
                {editingId === item.id ? (
                  <input
                    value={editName}
                    autoFocus
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveEdit(item.id)}
                    className="field max-w-xs py-1"
                  />
                ) : (
                  <span className="font-medium text-slate-800">{item.name}</span>
                )}
              </td>
              <td className="py-2 pr-5 text-right">
                {editingId === item.id ? (
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => handleSaveEdit(item.id)}
                      disabled={busy}
                      className="text-sm font-medium text-emerald-600 hover:underline"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-sm text-slate-400 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="inline-flex gap-3">
                    <button
                      onClick={() => {
                        setEditingId(item.id);
                        setEditName(item.name);
                        setError(null);
                      }}
                      className="text-sm font-medium text-brand-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(item.id, item.name)}
                      className="text-sm font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Th({
  children,
  onClick,
  active,
  dir,
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  active: boolean;
  dir: SortDir;
  className?: string;
}) {
  return (
    <th className={`py-2 ${className}`}>
      <button onClick={onClick} className="inline-flex items-center gap-1 hover:text-slate-700">
        {children}
        <span className="text-slate-300">{active ? (dir === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
}

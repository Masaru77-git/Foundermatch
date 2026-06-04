import { COMMITMENTS, ROLE_TYPES, type DiscoveryFilters } from "@/lib/types";

// Plain GET form — filters live in the URL, so the feed is shareable/bookmarkable
// and works without client JS. Submitting navigates to /discover?role=...&...
export function Filters({ current }: { current: DiscoveryFilters }) {
  return (
    <form
      method="get"
      action="/discover"
      className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
    >
      <label className="col-span-2 flex flex-col gap-1 text-xs font-medium text-slate-500 sm:col-span-1">
        Search
        <input
          name="search"
          defaultValue={current.search ?? ""}
          placeholder="skill, name…"
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
        Role
        <select
          name="role"
          defaultValue={current.role ?? ""}
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
        >
          <option value="">Any</option>
          {ROLE_TYPES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
        Commitment
        <select
          name="commitment"
          defaultValue={current.commitment ?? ""}
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
        >
          <option value="">Any</option>
          {COMMITMENTS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
        Location
        <input
          name="location"
          defaultValue={current.location ?? ""}
          placeholder="city…"
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
        />
      </label>

      <div className="col-span-2 flex gap-2 sm:col-span-4">
        <button
          type="submit"
          className="rounded-md bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          Apply filters
        </button>
        <a
          href="/discover"
          className="rounded-md border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Reset
        </a>
      </div>
    </form>
  );
}

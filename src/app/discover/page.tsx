import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data";
import { getCurrentUserId } from "@/lib/session";
import { Filters } from "@/components/Filters";
import { ProfileCard } from "@/components/ProfileCard";
import type { Commitment, DiscoveryFilters, RoleType } from "@/lib/types";

// Next 15 passes searchParams as a Promise.
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function str(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const meId = await getCurrentUserId();
  if (!meId) redirect("/onboarding");

  const sp = await searchParams;
  const filters: DiscoveryFilters = {
    role: (str(sp.role) as RoleType) || "",
    commitment: (str(sp.commitment) as Commitment) || "",
    location: str(sp.location),
    search: str(sp.search),
  };

  const repo = getRepo();
  const candidates = await repo.getCandidates(meId, filters);

  // Resolve the connection state for every candidate so each card shows the
  // correct CTA. (One batched fetch keeps this O(connections), not O(cards).)
  const myConnections = await repo.listConnectionsFor(meId);
  const connFor = (otherId: string) =>
    myConnections.find(
      (c) =>
        (c.fromUserId === meId && c.toUserId === otherId) ||
        (c.fromUserId === otherId && c.toUserId === meId),
    ) ?? null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Discover co-founders</h1>
        <p className="text-sm text-slate-500">
          Ranked by skill complement — who offers what you need, and needs what
          you offer. Distance breaks ties.
        </p>
      </div>

      <Filters current={filters} />

      {candidates.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No matches for these filters. Try resetting.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {candidates.map((candidate) => (
            <ProfileCard
              key={candidate.profile.id}
              candidate={candidate}
              meId={meId}
              connection={connFor(candidate.profile.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

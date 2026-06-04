import Link from "next/link";
import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data";
import { getCurrentUserId } from "@/lib/session";
import { Avatar } from "@/components/Avatar";

export default async function MessagesListPage() {
  const meId = await getCurrentUserId();
  if (!meId) redirect("/onboarding");

  const repo = getRepo();
  const [connections, profiles] = await Promise.all([
    repo.listConnectionsFor(meId),
    repo.listProfiles(),
  ]);
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const matched = connections.filter((c) => c.status === "accepted");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Messages</h1>
      {matched.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-400">
          No conversations yet. Matches unlock chat — head to{" "}
          <Link href="/discover" className="font-medium text-brand-600">
            Discover
          </Link>
          .
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {matched.map((c) => {
            const p = byId.get(c.fromUserId === meId ? c.toUserId : c.fromUserId);
            if (!p) return null;
            return (
              <li key={c.id}>
                <Link
                  href={`/messages/${c.id}`}
                  className="flex items-center gap-3 p-4 hover:bg-slate-50"
                >
                  <Avatar profile={p} size={44} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="truncate text-sm text-slate-500">{p.headline}</p>
                  </div>
                  <span className="ml-auto text-slate-300">›</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

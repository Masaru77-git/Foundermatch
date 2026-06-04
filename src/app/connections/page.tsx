import Link from "next/link";
import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data";
import { getCurrentUserId } from "@/lib/session";
import { Avatar } from "@/components/Avatar";
import { ConnectionControl } from "@/components/ConnectionControl";
import type { ConnectionRequest, Profile } from "@/lib/types";

export default async function ConnectionsPage() {
  const meId = await getCurrentUserId();
  if (!meId) redirect("/onboarding");

  const repo = getRepo();
  const [connections, profiles] = await Promise.all([
    repo.listConnectionsFor(meId),
    repo.listProfiles(),
  ]);
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const other = (c: ConnectionRequest) =>
    byId.get(c.fromUserId === meId ? c.toUserId : c.fromUserId);

  const incoming = connections.filter(
    (c) => c.status === "pending" && c.toUserId === meId,
  );
  const outgoing = connections.filter(
    (c) => c.status === "pending" && c.fromUserId === meId,
  );
  const matched = connections.filter((c) => c.status === "accepted");

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Connections</h1>

      <Section
        title="Requests to review"
        empty="No incoming requests right now."
        count={incoming.length}
      >
        {incoming.map((c) => {
          const p = other(c);
          if (!p) return null;
          return <Row key={c.id} profile={p} meId={meId} connection={c} />;
        })}
      </Section>

      <Section
        title="Matched"
        empty="No matches yet — accept a request to start chatting."
        count={matched.length}
      >
        {matched.map((c) => {
          const p = other(c);
          if (!p) return null;
          return (
            <div
              key={c.id}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
            >
              <Avatar profile={p} size={40} />
              <div className="min-w-0">
                <p className="truncate font-medium">{p.name}</p>
                <p className="truncate text-sm text-slate-500">{p.headline}</p>
              </div>
              <Link
                href={`/messages/${c.id}`}
                className="ml-auto rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Message
              </Link>
            </div>
          );
        })}
      </Section>

      <Section
        title="Sent — awaiting reply"
        empty="You haven't sent any requests."
        count={outgoing.length}
      >
        {outgoing.map((c) => {
          const p = other(c);
          if (!p) return null;
          return <Row key={c.id} profile={p} meId={meId} connection={c} />;
        })}
      </Section>
    </div>
  );
}

function Section({
  title,
  count,
  empty,
  children,
}: {
  title: string;
  count: number;
  empty: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        {title} {count > 0 && <span className="text-slate-400">({count})</span>}
      </h2>
      {count === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-400">
          {empty}
        </p>
      ) : (
        <div className="space-y-2">{children}</div>
      )}
    </section>
  );
}

function Row({
  profile,
  meId,
  connection,
}: {
  profile: Profile;
  meId: string;
  connection: ConnectionRequest;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <Avatar profile={profile} size={40} />
      <div className="min-w-0">
        <p className="truncate font-medium">{profile.name}</p>
        <p className="truncate text-sm text-slate-500">{profile.headline}</p>
      </div>
      <div className="ml-auto w-56 shrink-0">
        <ConnectionControl meId={meId} otherId={profile.id} connection={connection} />
      </div>
    </div>
  );
}

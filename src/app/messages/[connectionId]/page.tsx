import Link from "next/link";
import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data";
import { getCurrentUserId } from "@/lib/session";
import { Avatar } from "@/components/Avatar";
import { Chat } from "@/components/Chat";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ connectionId: string }>;
}) {
  const { connectionId } = await params;
  const meId = await getCurrentUserId();
  if (!meId) redirect("/onboarding");

  const repo = getRepo();
  const connections = await repo.listConnectionsFor(meId);
  const connection = connections.find((c) => c.id === connectionId);

  // Gate: must be a participant in an ACCEPTED connection (double opt-in done).
  if (!connection || connection.status !== "accepted") {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="font-medium text-slate-700">This chat isn&apos;t available.</p>
        <p className="mt-1 text-sm text-slate-500">
          Both people must accept the connection before messaging unlocks.
        </p>
        <Link
          href="/connections"
          className="mt-4 inline-block rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to connections
        </Link>
      </div>
    );
  }

  const otherId =
    connection.fromUserId === meId ? connection.toUserId : connection.fromUserId;
  const [other, initialMessages] = await Promise.all([
    repo.getProfile(otherId),
    repo.listMessages(connectionId, meId),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/messages" className="text-slate-400 hover:text-slate-700">
          ‹
        </Link>
        {other && <Avatar profile={other} size={40} />}
        <div>
          <h1 className="font-semibold">{other?.name ?? "Conversation"}</h1>
          <p className="text-xs text-slate-500">{other?.headline}</p>
        </div>
      </div>

      <Chat
        connectionId={connectionId}
        meId={meId}
        initialMessages={initialMessages}
      />
    </div>
  );
}

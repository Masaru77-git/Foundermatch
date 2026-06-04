import Link from "next/link";
import type { ConnectionRequest } from "@/lib/types";
import { respondConnect, sendConnect } from "@/app/actions";

// Renders the right call-to-action for a candidate based on the double opt-in
// state between the viewer (`meId`) and that candidate (`otherId`).
export function ConnectionControl({
  meId,
  otherId,
  connection,
}: {
  meId: string;
  otherId: string;
  connection: ConnectionRequest | null;
}) {
  // No request yet → offer to connect.
  if (!connection) {
    return (
      <form action={sendConnect}>
        <input type="hidden" name="toUserId" value={otherId} />
        <button
          type="submit"
          className="w-full rounded-md bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Connect
        </button>
      </form>
    );
  }

  if (connection.status === "accepted") {
    return (
      <Link
        href={`/messages/${connection.id}`}
        className="block w-full rounded-md bg-emerald-600 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-emerald-700"
      >
        Matched — Message
      </Link>
    );
  }

  if (connection.status === "rejected") {
    return (
      <button
        disabled
        className="w-full cursor-not-allowed rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-400"
      >
        Declined
      </button>
    );
  }

  // Pending: either I'm waiting on them, or they're waiting on me.
  const theyRequestedMe = connection.toUserId === meId;
  if (theyRequestedMe) {
    return (
      <div className="flex gap-2">
        <form action={respondConnect} className="flex-1">
          <input type="hidden" name="requestId" value={connection.id} />
          <input type="hidden" name="accept" value="true" />
          <button
            type="submit"
            className="w-full rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Accept
          </button>
        </form>
        <form action={respondConnect} className="flex-1">
          <input type="hidden" name="requestId" value={connection.id} />
          <input type="hidden" name="accept" value="false" />
          <button
            type="submit"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Decline
          </button>
        </form>
      </div>
    );
  }

  return (
    <button
      disabled
      className="w-full cursor-not-allowed rounded-md bg-amber-100 px-3 py-2 text-sm font-medium text-amber-700"
    >
      Request sent — pending
    </button>
  );
}

import { NextResponse } from "next/server";
import { getRepo } from "@/lib/data";
import { getCurrentUserId } from "@/lib/session";

// Lightweight polling endpoint backing the chat UI. The same access rules the
// RLS policies enforce are mirrored in the repo, so this only ever returns
// messages for an accepted connection the current user participates in.
//
// In Supabase mode this can be swapped for a Realtime channel subscription;
// polling keeps the mock + Supabase paths identical for the MVP.

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ connectionId: string }> },
) {
  const { connectionId } = await params;
  const me = await getCurrentUserId();
  if (!me) return NextResponse.json({ messages: [] }, { status: 401 });

  const messages = await getRepo().listMessages(connectionId, me);
  return NextResponse.json({ messages });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ connectionId: string }> },
) {
  const { connectionId } = await params;
  const me = await getCurrentUserId();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { body } = (await req.json()) as { body?: string };
  if (!body || !body.trim()) {
    return NextResponse.json({ error: "empty" }, { status: 400 });
  }

  try {
    const message = await getRepo().sendMessage(connectionId, me, body);
    return NextResponse.json({ message });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "failed" },
      { status: 403 },
    );
  }
}

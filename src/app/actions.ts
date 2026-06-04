"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getRepo } from "@/lib/data";
import { getCurrentUserId, setCurrentUserId } from "@/lib/session";
import type { Commitment, RoleType } from "@/lib/types";

// All mutations funnel through these server actions. They resolve the current
// user from the session and delegate to whichever repo (mock/Supabase) is live.

export async function switchUser(formData: FormData): Promise<void> {
  const id = String(formData.get("userId") ?? "");
  if (id) await setCurrentUserId(id);
  revalidatePath("/", "layout");
}

export async function saveOnboarding(formData: FormData): Promise<void> {
  const repo = getRepo();

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const role = String(formData.get("role") ?? "technical") as RoleType;
  const commitment = String(formData.get("commitment") ?? "exploring") as Commitment;

  const skillsOffered = parseTags(formData.get("skillsOffered"));
  const skillsNeeded = parseTags(formData.get("skillsNeeded"));

  const profile = await repo.upsertProfile({
    id: id || `u_new_${name.toLowerCase().replace(/\s+/g, "_")}`,
    name,
    headline: String(formData.get("headline") ?? "").trim(),
    role,
    commitment,
    locationLabel: String(formData.get("locationLabel") ?? "").trim(),
    lat: numOrNull(formData.get("lat")),
    lng: numOrNull(formData.get("lng")),
    skillsOffered,
    skillsNeeded,
    pitch: String(formData.get("pitch") ?? "").trim(),
    avatarColor: String(formData.get("avatarColor") ?? "#6366f1"),
  });

  await setCurrentUserId(profile.id);
  revalidatePath("/", "layout");
  redirect("/discover");
}

export async function sendConnect(formData: FormData): Promise<void> {
  const repo = getRepo();
  const me = await getCurrentUserId();
  const toUserId = String(formData.get("toUserId") ?? "");
  if (!me || !toUserId) return;
  await repo.sendConnectionRequest(me, toUserId);
  revalidatePath("/discover");
  revalidatePath("/connections");
}

export async function respondConnect(formData: FormData): Promise<void> {
  const repo = getRepo();
  const me = await getCurrentUserId();
  const requestId = String(formData.get("requestId") ?? "");
  const accept = String(formData.get("accept") ?? "") === "true";
  if (!me || !requestId) return;
  await repo.respondToConnectionRequest(requestId, me, accept);
  revalidatePath("/connections");
}

export async function sendMessageAction(formData: FormData): Promise<void> {
  const repo = getRepo();
  const me = await getCurrentUserId();
  const connectionId = String(formData.get("connectionId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!me || !connectionId || !body) return;
  await repo.sendMessage(connectionId, me, body);
  revalidatePath(`/messages/${connectionId}`);
}

function parseTags(v: FormDataEntryValue | null): string[] {
  if (!v) return [];
  return String(v)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function numOrNull(v: FormDataEntryValue | null): number | null {
  if (v == null || String(v).trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

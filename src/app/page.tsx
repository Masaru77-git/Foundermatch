import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/session";

// Entry point. Middleware seeds a default user cookie in mock mode, so by the
// time we're here there's normally a current user → straight to discovery.
// With no user (e.g. Supabase mode, signed out) we route to onboarding.
export default async function Home() {
  const me = await getCurrentUserId();
  redirect(me ? "/discover" : "/onboarding");
}

import { cookies } from "next/headers";

// In mock mode there is no real auth, so we identify the "current user" with a
// cookie and provide a switcher in the nav to demo double-opt-in + chat from
// both sides. In Supabase mode this is replaced by the authenticated user id.
const COOKIE = "cofound_uid";

export async function getCurrentUserId(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE)?.value ?? null;
}

export async function setCurrentUserId(id: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

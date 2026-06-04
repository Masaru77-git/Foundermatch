import { NextResponse, type NextRequest } from "next/server";

// In mock mode there's no auth, so we seed a default "current user" cookie on
// first visit and the app is instantly explorable. The cookie is set on BOTH
// the forwarded request (so the same render sees it) and the response (so the
// browser persists it). In Supabase mode we skip this — real auth owns the
// session — and unauthenticated visitors get routed to onboarding by the pages.
const COOKIE = "cofound_uid";
const DEFAULT_USER = "u_amara";

export function middleware(req: NextRequest) {
  const supabaseConfigured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (supabaseConfigured || req.cookies.get(COOKIE)) {
    return NextResponse.next();
  }

  req.cookies.set(COOKIE, DEFAULT_USER);
  const res = NextResponse.next({ request: { headers: req.headers } });
  res.cookies.set(COOKIE, DEFAULT_USER, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export const config = {
  // Run on everything except Next internals and static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

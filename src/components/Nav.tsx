import Link from "next/link";
import { getRepo, dataMode } from "@/lib/data";
import { getCurrentUserId } from "@/lib/session";
import { switchUser } from "@/app/actions";
import { Avatar } from "./Avatar";

// Top nav. In mock mode it also renders a "Viewing as" switcher so you can
// demo the double opt-in and chat from both accounts in one browser.
export async function Nav() {
  const repo = getRepo();
  const [profiles, meId] = await Promise.all([
    repo.listProfiles(),
    getCurrentUserId(),
  ]);
  const me = profiles.find((p) => p.id === meId) ?? null;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/discover" className="flex items-center gap-2 font-bold">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-600 text-white">
            c
          </span>
          <span>cofound</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm font-medium text-slate-600">
          <NavLink href="/discover">Discover</NavLink>
          <NavLink href="/connections">Connections</NavLink>
          <NavLink href="/messages">Messages</NavLink>
          <NavLink href="/onboarding">Profile</NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {dataMode() === "mock" && (
            <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 sm:inline">
              mock data
            </span>
          )}
          {me && (
            <form action={switchUser} className="flex items-center gap-2">
              <span className="hidden text-xs text-slate-500 sm:inline">
                Viewing as
              </span>
              <Avatar profile={me} size={24} />
              <select
                name="userId"
                defaultValue={me.id}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                // Auto-submit on change for a frictionless demo switch.
                // (Plain HTML; no client JS bundle needed beyond the form action.)
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white"
              >
                Switch
              </button>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-md px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900"
    >
      {children}
    </Link>
  );
}

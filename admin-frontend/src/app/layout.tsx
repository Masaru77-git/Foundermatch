import type { Metadata } from "next";
import "./globals.css";
import { NavLink } from "@/components/NavLink";

export const metadata: Metadata = {
  title: "Foundermatch — Admin",
  description: "Manage roles, skills, and users.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
            <span className="flex items-center gap-2 font-bold">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-900 text-white">
                A
              </span>
              Foundermatch Admin
            </span>
            <nav className="ml-auto flex gap-1 text-sm font-medium text-slate-600">
              <NavLink href="/manage">Roles &amp; Skills</NavLink>
              <NavLink href="/search">Search</NavLink>
              <NavLink href="/users">Users</NavLink>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Foundermatch — Find your match",
  description: "Sign up and discover other founders similar to you.",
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
          <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-600 text-white">
                F
              </span>
              Foundermatch
            </Link>
            <nav className="ml-auto flex gap-1 text-sm font-medium text-slate-600">
              <Link href="/" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                Sign up
              </Link>
              <Link href="/search" className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                Find matches
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}

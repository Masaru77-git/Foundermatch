# cofound — co-founder matching MVP

A professional matchmaking web app: skill-complement matching, double opt-in
connections, and in-app chat. Built with **Next.js (App Router) · React · Tailwind
CSS · Supabase (PostgreSQL + RLS + Realtime)**, deployable on **Vercel**.

It runs in two modes from the same codebase:

- **Mock mode (default).** Zero setup — an in-memory data layer with seeded
  profiles. Great for clicking through the whole product immediately.
- **Supabase mode.** Set the env vars below and run the migration; the app talks
  to live Postgres, Auth, and (optionally) Realtime instead. Row Level Security
  is the real enforcement boundary.

The app never imports a concrete data layer — it talks to a `Repo` interface
([src/lib/data/repo.ts](src/lib/data/repo.ts)) and a factory
([src/lib/data/index.ts](src/lib/data/index.ts)) picks mock vs. Supabase based on
env presence.

## Quick start (mock mode)

```bash
npm install
npm run dev
# open http://localhost:3000
```

You start as a seeded user. Use the **"Viewing as"** switcher in the top-right to
jump between seeded accounts — that's how you demo the double opt-in and chat
from both sides in one browser:

1. As **Lena**, open Discover and **Connect** with someone.
2. Switch to that person — go to **Connections** → **Accept** the request.
3. Both are now matched; **Message** unlocks for both. Chat updates live (polling).

## Features

| Area | Where |
|------|-------|
| Multi-step onboarding (role, commitment, offered/needed skill tags, pitch) | [src/components/OnboardingWizard.tsx](src/components/OnboardingWizard.tsx) |
| 3-column discovery grid + filters (role, location, commitment, search) | [src/app/discover/page.tsx](src/app/discover/page.tsx) |
| Skill-complement matching, geo tiebreaker | [src/lib/matching.ts](src/lib/matching.ts) |
| Double opt-in connection logic | [src/components/ConnectionControl.tsx](src/components/ConnectionControl.tsx), [src/app/actions.ts](src/app/actions.ts) |
| Realtime-style chat (gated on accepted connection) | [src/components/Chat.tsx](src/components/Chat.tsx), [src/app/api/messages/[connectionId]/route.ts](src/app/api/messages/%5BconnectionId%5D/route.ts) |
| Postgres schema + RLS | [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) |

## Matching algorithm (v1)

**Skills first, geo as tiebreaker** — co-founder fit is about complementarity.
For each candidate we count skills they offer that you need, plus skills you
offer that they need; two-directional ("mutual") matches are weighted to outrank
one-directional ones of equal size. Ties break by distance (haversine), then by
recency. See [src/lib/matching.ts](src/lib/matching.ts).

## Going live with Supabase

1. Create a Supabase project.
2. Run [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) in
   the SQL editor (or `supabase db push`). It creates `profiles`,
   `connection_requests`, `messages`, indexes (incl. GIN on skill arrays), the
   RLS policies, and adds the chat tables to the Realtime publication.
3. Copy `.env.local.example` → `.env.local` and fill in:

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```

4. Restart `npm run dev`. The factory now selects the Supabase data layer.

### Security model (RLS)

- **profiles** — readable by everyone (discovery), writable only by the owner
  (`auth.uid() = id`).
- **connection_requests** — visible to the two participants; you may only insert
  a request *as yourself*, and only the *recipient* may accept/reject a *pending*
  request. A generated `pair_key` + unique constraint guarantees one row per
  unordered pair, so A→B and B→A can't both exist.
- **messages** — the core gate: `SELECT`/`INSERT` allowed **only** when an
  **accepted** connection exists between the two users. This is what stops chat
  from opening before the double opt-in completes and prevents cross-user leaks.

### Swapping polling for Supabase Realtime

Chat currently uses 2s polling so the mock and Supabase paths are identical. In
Supabase mode you can subscribe to the `messages` table filtered by
`connection_id` instead — RLS still governs what each subscriber receives. The
[Chat](src/components/Chat.tsx) component is transport-agnostic; only its
effect hook changes.

## Auth / OAuth

Mock mode uses a cookie + the user switcher in place of auth. For production,
wire Supabase Auth (Google / LinkedIn OAuth providers) and set the authenticated
user's id as the `profiles.id`; every RLS policy keys off `auth.uid()`.

## Deploy (Vercel)

Import the repo, set the same env vars in the Vercel project (separate
Preview/Production values for staging vs. prod), and deploy. With no Supabase env
set, a deploy still runs in mock mode.

## Scripts

```bash
npm run dev     # local dev
npm run build   # production build
npm start       # serve the production build
npm run lint    # next lint
```

-- ===========================================================================
-- Cofound MVP — schema + Row Level Security
-- Run in the Supabase SQL editor (or `supabase db push`) to create the backend
-- that the SupabaseRepo data layer talks to.
--
-- Design notes:
--   * profiles.id == auth.users.id (1:1). RLS keys off auth.uid().
--   * connection_requests stores the double opt-in. A single row per pair of
--     users, with a canonical (least, greatest) uniqueness guard so A->B and
--     B->A can't both exist.
--   * messages are only visible/insertable when an ACCEPTED connection exists
--     between the two participants. This is the core security property.
--   * skills are text[] arrays with GIN indexes for fast overlap queries.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- --- enums -----------------------------------------------------------------
do $$ begin
  create type role_type as enum ('technical','business','operations','design','product');
exception when duplicate_object then null; end $$;

do $$ begin
  create type commitment_level as enum ('exploring','part_time','full_time');
exception when duplicate_object then null; end $$;

do $$ begin
  create type connection_status as enum ('pending','accepted','rejected');
exception when duplicate_object then null; end $$;

-- --- profiles --------------------------------------------------------------
create table if not exists profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  name           text not null,
  headline       text not null default '',
  role           role_type not null,
  commitment     commitment_level not null default 'exploring',
  location_label text not null default '',
  lat            double precision,
  lng            double precision,
  skills_offered text[] not null default '{}',
  skills_needed  text[] not null default '{}',
  pitch          text not null default '',
  avatar_color   text not null default '#6366f1',
  created_at     timestamptz not null default now()
);

create index if not exists profiles_role_idx        on profiles (role);
create index if not exists profiles_commitment_idx  on profiles (commitment);
create index if not exists profiles_location_idx    on profiles (location_label);
-- GIN indexes make "skills that overlap mine" queries fast as the table grows.
create index if not exists profiles_skills_off_idx  on profiles using gin (skills_offered);
create index if not exists profiles_skills_need_idx on profiles using gin (skills_needed);

-- --- connection_requests (double opt-in) -----------------------------------
create table if not exists connection_requests (
  id           uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references profiles(id) on delete cascade,
  to_user_id   uuid not null references profiles(id) on delete cascade,
  status       connection_status not null default 'pending',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint no_self_connection check (from_user_id <> to_user_id),
  -- Canonical pair key: guarantees a single row per unordered {A,B} pair,
  -- regardless of who initiated.
  pair_key     text generated always as (
                 least(from_user_id::text, to_user_id::text) || ':' ||
                 greatest(from_user_id::text, to_user_id::text)
               ) stored,
  constraint uniq_pair unique (pair_key)
);

create index if not exists conn_from_idx on connection_requests (from_user_id);
create index if not exists conn_to_idx   on connection_requests (to_user_id);

-- --- messages --------------------------------------------------------------
create table if not exists messages (
  id            uuid primary key default gen_random_uuid(),
  connection_id uuid not null references connection_requests(id) on delete cascade,
  sender_id     uuid not null references profiles(id) on delete cascade,
  body          text not null check (length(trim(body)) > 0),
  created_at    timestamptz not null default now()
);

create index if not exists messages_conn_idx on messages (connection_id, created_at);

-- keep updated_at fresh on status changes
create or replace function touch_updated_at() returns trigger as $$
begin
  new.updated_at := now();
  return new;
end $$ language plpgsql;

drop trigger if exists connection_requests_touch on connection_requests;
create trigger connection_requests_touch
  before update on connection_requests
  for each row execute function touch_updated_at();

-- helper: does an accepted connection exist between two users?
create or replace function is_accepted_between(a uuid, b uuid) returns boolean as $$
  select exists (
    select 1 from connection_requests c
    where c.status = 'accepted'
      and ( (c.from_user_id = a and c.to_user_id = b)
         or (c.from_user_id = b and c.to_user_id = a) )
  );
$$ language sql stable security definer;

-- ===========================================================================
-- Row Level Security
-- ===========================================================================
alter table profiles            enable row level security;
alter table connection_requests enable row level security;
alter table messages            enable row level security;

-- profiles: discovery needs everyone to read profiles, but you only edit yours.
drop policy if exists profiles_select_all on profiles;
create policy profiles_select_all on profiles
  for select using (true);

drop policy if exists profiles_insert_self on profiles;
create policy profiles_insert_self on profiles
  for insert with check (auth.uid() = id);

drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- connection_requests:
--   * you can see requests you're part of
--   * you can create a request only AS yourself (from_user_id = you)
--   * you can update (accept/reject) only a request addressed TO you, and only
--     while it is still pending
drop policy if exists conn_select_participant on connection_requests;
create policy conn_select_participant on connection_requests
  for select using (auth.uid() = from_user_id or auth.uid() = to_user_id);

drop policy if exists conn_insert_self on connection_requests;
create policy conn_insert_self on connection_requests
  for insert with check (auth.uid() = from_user_id);

drop policy if exists conn_update_recipient on connection_requests;
create policy conn_update_recipient on connection_requests
  for update
  using (auth.uid() = to_user_id and status = 'pending')
  with check (auth.uid() = to_user_id);

-- messages: the core gate. Read/write ONLY if you are a participant in the
-- connection AND that connection is accepted. This is what prevents chat from
-- opening before the double opt-in completes, and prevents cross-user leakage.
drop policy if exists messages_select_accepted on messages;
create policy messages_select_accepted on messages
  for select using (
    exists (
      select 1 from connection_requests c
      where c.id = messages.connection_id
        and c.status = 'accepted'
        and (auth.uid() = c.from_user_id or auth.uid() = c.to_user_id)
    )
  );

drop policy if exists messages_insert_accepted on messages;
create policy messages_insert_accepted on messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from connection_requests c
      where c.id = messages.connection_id
        and c.status = 'accepted'
        and (auth.uid() = c.from_user_id or auth.uid() = c.to_user_id)
    )
  );

-- ===========================================================================
-- Realtime: broadcast message inserts to subscribed (and authorized) clients.
-- RLS above still governs what each subscriber actually receives.
-- ===========================================================================
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table connection_requests;

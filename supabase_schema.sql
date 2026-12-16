-- ============================================================================
-- YNMAM (You'll Never Miss A Match) — Liverpool FC Community Rating Platform
-- Supabase PostgreSQL Schema + Row Level Security (RLS)
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- Stores public fan display name & optional admin flag linked to auth.users
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id and is_admin = false);

drop policy if exists "Users can update own display_name" on public.profiles;
create policy "Users can update own display_name"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid())
  );

-- Automatically create a profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_name text;
begin
  raw_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Kopite'
  );

  insert into public.profiles (id, display_name, email)
  values (new.id, raw_name, new.email)
  on conflict (id) do update
    set display_name = excluded.display_name,
        email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. PLAYERS
-- Liverpool FC Squad Roster (no match mock data)
-- ----------------------------------------------------------------------------
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null,
  shirt_number integer not null unique check (shirt_number >= 1 and shirt_number <= 99),
  position text not null check (position in ('GK', 'DEF', 'MID', 'FWD')),
  position_label text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.players enable row level security;

drop policy if exists "Players are viewable by everyone" on public.players;
create policy "Players are viewable by everyone"
  on public.players for select
  using (true);

drop policy if exists "Authenticated users can insert players" on public.players;
create policy "Authenticated users can insert players"
  on public.players for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can update players" on public.players;
create policy "Authenticated users can update players"
  on public.players for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 3. MATCHES
-- User-submitted Liverpool FC matches
-- ----------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  opponent text not null,
  opponent_short text not null check (char_length(opponent_short) between 2 and 5),
  competition text not null check (competition in ('Premier League', 'Champions League', 'FA Cup', 'EFL Cup')),
  match_date date not null,
  is_home boolean not null default true,
  lfc_score integer not null default 0 check (lfc_score >= 0),
  opp_score integer not null default 0 check (opp_score >= 0),
  formation text not null default '4-2-3-1',
  summary text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_matches_date on public.matches (match_date desc);

alter table public.matches enable row level security;

drop policy if exists "Matches are viewable by everyone" on public.matches;
create policy "Matches are viewable by everyone"
  on public.matches for select
  using (true);

drop policy if exists "Authenticated users can create matches" on public.matches;
create policy "Authenticated users can create matches"
  on public.matches for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can update matches" on public.matches;
create policy "Authenticated users can update matches"
  on public.matches for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Creator or admin can delete matches" on public.matches;
create policy "Creator or admin can delete matches"
  on public.matches for delete
  using (
    auth.uid() = created_by
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin = true
    )
  );

-- ----------------------------------------------------------------------------
-- 4. REAL_STATS
-- Lineup + manually entered reference stats (Sofascore / FotMob / WhoScored)
-- ----------------------------------------------------------------------------
create table if not exists public.real_stats (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  is_starter boolean not null default true,
  minutes integer not null default 90 check (minutes >= 0 and minutes <= 130),
  goals integer not null default 0 check (goals >= 0),
  assists integer not null default 0 check (assists >= 0),
  rating numeric(3,1) check (rating is null or (rating >= 1.0 and rating <= 10.0)),
  source_name text not null default 'Sofascore',
  updated_by uuid references auth.users(id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  unique (match_id, player_id)
);

create index if not exists idx_real_stats_match on public.real_stats (match_id);
create index if not exists idx_real_stats_player on public.real_stats (player_id);

alter table public.real_stats enable row level security;

drop policy if exists "Real stats are viewable by everyone" on public.real_stats;
create policy "Real stats are viewable by everyone"
  on public.real_stats for select
  using (true);

drop policy if exists "Authenticated users can insert real stats" on public.real_stats;
create policy "Authenticated users can insert real stats"
  on public.real_stats for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can update real stats" on public.real_stats;
create policy "Authenticated users can update real stats"
  on public.real_stats for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can delete real stats" on public.real_stats;
create policy "Authenticated users can delete real stats"
  on public.real_stats for delete
  using (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 5. FAN_RATINGS
-- Community ratings: 1 rating per user per player per match (upsertable)
-- ----------------------------------------------------------------------------
create table if not exists public.fan_ratings (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  rating numeric(3,1) not null check (
    rating >= 1.0
    and rating <= 10.0
    and mod((rating * 10)::integer, 5) = 0
  ),
  comment text check (char_length(comment) <= 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (match_id, player_id, user_id)
);

create index if not exists idx_fan_ratings_match on public.fan_ratings (match_id);
create index if not exists idx_fan_ratings_player on public.fan_ratings (player_id);

alter table public.fan_ratings enable row level security;

drop policy if exists "Fan ratings are viewable by everyone" on public.fan_ratings;
create policy "Fan ratings are viewable by everyone"
  on public.fan_ratings for select
  using (true);

drop policy if exists "Users can insert their own fan rating" on public.fan_ratings;
create policy "Users can insert their own fan rating"
  on public.fan_ratings for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own fan rating" on public.fan_ratings;
create policy "Users can update their own fan rating"
  on public.fan_ratings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own fan rating" on public.fan_ratings;
create policy "Users can delete their own fan rating"
  on public.fan_ratings for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 6. UPDATED_AT TIMESTAMP TRIGGER
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_matches_updated_at on public.matches;
create trigger trg_matches_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

drop trigger if exists trg_real_stats_updated_at on public.real_stats;
create trigger trg_real_stats_updated_at
  before update on public.real_stats
  for each row execute function public.set_updated_at();

drop trigger if exists trg_fan_ratings_updated_at on public.fan_ratings;
create trigger trg_fan_ratings_updated_at
  before update on public.fan_ratings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. OPTIONAL: ADMIN-ONLY MATCH MANAGEMENT AT DATABASE LEVEL
-- By default, any logged-in user can add/edit matches (and you can also limit
-- the UI via VITE_ADMIN_EMAILS). If you want strict DB-level Admin control:
--   1. Promote your user: update public.profiles set is_admin = true where email = 'you@example.com';
--   2. Replace the INSERT/UPDATE policies on matches & real_stats to check:
--      exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 8. INITIAL LIVERPOOL FC SQUAD ROSTER (Editable & extensible from the app UI)
-- Pure squad roster only — zero fake match stats or ratings.
-- ----------------------------------------------------------------------------
insert into public.players (shirt_number, name, short_name, position, position_label)
values
  (1,  'Alisson Becker',      'Alisson',      'GK',  'Goalkeeper'),
  (25, 'Giorgi Mamardashvili','Mamardashvili','GK',  'Goalkeeper'),
  (2,  'Joe Gomez',           'Gomez',        'DEF', 'Right-Back / CB'),
  (4,  'Virgil van Dijk',     'Van Dijk',     'DEF', 'Center-Back (C)'),
  (5,  'Ibrahima Konaté',     'Konaté',       'DEF', 'Center-Back'),
  (6,  'Milos Kerkez',        'Kerkez',       'DEF', 'Left-Back'),
  (21, 'Kostas Tsimikas',     'Tsimikas',     'DEF', 'Left-Back'),
  (26, 'Andrew Robertson',    'Robertson',    'DEF', 'Left-Back'),
  (30, 'Jeremie Frimpong',    'Frimpong',     'DEF', 'Right-Back'),
  (84, 'Conor Bradley',       'Bradley',      'DEF', 'Right-Back'),
  (7,  'Florian Wirtz',       'Wirtz',        'MID', 'Attacking Midfielder'),
  (8,  'Dominik Szoboszlai',  'Szoboszlai',   'MID', 'Central Midfielder'),
  (10, 'Alexis Mac Allister', 'Mac Allister', 'MID', 'Central Midfielder'),
  (17, 'Curtis Jones',        'Jones',        'MID', 'Central Midfielder'),
  (38, 'Ryan Gravenberch',    'Gravenberch',  'MID', 'Defensive Midfielder'),
  (42, 'Trey Nyoni',          'Nyoni',        'MID', 'Central Midfielder'),
  (9,  'Alexander Isak',      'Isak',         'FWD', 'Center-Forward'),
  (11, 'Mohamed Salah',       'Salah',        'FWD', 'Right Winger'),
  (18, 'Cody Gakpo',          'Gakpo',        'FWD', 'Left Winger'),
  (22, 'Hugo Ekitike',        'Ekitike',      'FWD', 'Center-Forward'),
  (73, 'Rio Ngumoha',         'Ngumoha',      'FWD', 'Left Winger')
on conflict (shirt_number) do nothing;

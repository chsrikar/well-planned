-- Burrow Supabase Schema (v1)
-- Run this migration in your Supabase SQL Editor or via `supabase db push`.

create extension if not exists pgcrypto;

-- 1. Helper trigger for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. User profiles & preferences
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  day_start text not null default '07:00',
  day_end text not null default '22:00',
  chime boolean not null default false,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  name_prompt_dismissed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Time blocks (Today & Week timeline)
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  start_time text not null,
  end_time text not null,
  title text not null,
  category text not null check (category in ('focus', 'meeting', 'personal', 'health', 'break')),
  note text,
  done boolean not null default false,
  looking_forward boolean not null default false,
  actual_minutes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blocks_user_date on public.blocks(user_id, date);

drop trigger if exists blocks_set_updated_at on public.blocks;
create trigger blocks_set_updated_at
  before update on public.blocks
  for each row execute function public.set_updated_at();

-- 4. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  duration_minutes integer,
  category text check (category in ('focus', 'meeting', 'personal', 'health', 'break')),
  important boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_created on public.tasks(user_id, created_at desc);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 5. Weekly intentions
create table if not exists public.week_intentions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  iso_week text not null,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_week_intentions_user_week on public.week_intentions(user_id, iso_week);

drop trigger if exists week_intentions_set_updated_at on public.week_intentions;
create trigger week_intentions_set_updated_at
  before update on public.week_intentions
  for each row execute function public.set_updated_at();

-- 6. Daily top three priorities ("Your three")
create table if not exists public.daily_priorities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  title text not null,
  done boolean not null default false,
  duration_minutes integer,
  category text check (category in ('focus', 'meeting', 'personal', 'health', 'break')),
  linked_block_id uuid references public.blocks(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_daily_priorities_user_date on public.daily_priorities(user_id, date);

drop trigger if exists daily_priorities_set_updated_at on public.daily_priorities;
create trigger daily_priorities_set_updated_at
  before update on public.daily_priorities
  for each row execute function public.set_updated_at();

-- 7. Little rituals & daily completion logs
create table if not exists public.rituals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  icon text not null check (icon in ('activity', 'phone-off', 'moon', 'droplets', 'book', 'coffee')),
  created_at timestamptz not null default now()
);

create index if not exists idx_rituals_user on public.rituals(user_id);

create table if not exists public.ritual_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  ritual_id uuid not null references public.rituals(id) on delete cascade,
  date date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, ritual_id, date)
);

create index if not exists idx_ritual_logs_user_date on public.ritual_logs(user_id, date);

-- 8. Notes (random thoughts)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  body text not null default '',
  pinned boolean not null default false,
  tint text not null default 'neutral' check (tint in ('neutral', 'sage', 'lavender', 'amber')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notes_user_updated on public.notes(user_id, pinned desc, updated_at desc);

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- 9. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.blocks enable row level security;
alter table public.tasks enable row level security;
alter table public.week_intentions enable row level security;
alter table public.daily_priorities enable row level security;
alter table public.rituals enable row level security;
alter table public.ritual_logs enable row level security;
alter table public.notes enable row level security;

-- Profiles policies
drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- Blocks policies
drop policy if exists "Users manage own blocks" on public.blocks;
create policy "Users manage own blocks" on public.blocks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Tasks policies
drop policy if exists "Users manage own tasks" on public.tasks;
create policy "Users manage own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Week intentions policies
drop policy if exists "Users manage own week intentions" on public.week_intentions;
create policy "Users manage own week intentions" on public.week_intentions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Daily priorities policies
drop policy if exists "Users manage own daily priorities" on public.daily_priorities;
create policy "Users manage own daily priorities" on public.daily_priorities
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Rituals policies
drop policy if exists "Users manage own rituals" on public.rituals;
create policy "Users manage own rituals" on public.rituals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Ritual logs policies
drop policy if exists "Users manage own ritual logs" on public.ritual_logs;
create policy "Users manage own ritual logs" on public.ritual_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Notes policies
drop policy if exists "Users manage own notes" on public.notes;
create policy "Users manage own notes" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 10. Auto-create profile and starter rituals on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;

  insert into public.rituals (user_id, label, icon)
  values
    (new.id, 'Movement', 'activity'),
    (new.id, 'No phone AM', 'phone-off'),
    (new.id, 'Drink water', 'droplets'),
    (new.id, 'Evening calm', 'moon');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 11. Enable Realtime replication for multi-device sync
do $$
begin
  alter publication supabase_realtime add table
    public.profiles,
    public.blocks,
    public.tasks,
    public.week_intentions,
    public.daily_priorities,
    public.rituals,
    public.ritual_logs,
    public.notes;
exception
  when duplicate_object then null;
end $$;

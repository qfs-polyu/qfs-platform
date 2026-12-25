-- Onboarding state of the intro (/welcome) and the black-gold hub.
-- One row per member. Until this migration has been run in a database, the
-- site reads and writes nothing here: the browser's cookie and localStorage
-- stand in, and the row starts syncing on its own once the table exists.
-- Run after 0001_lesson_progress.sql (which defines the progress tables).

create table if not exists public.user_onboarding (
  user_id            uuid primary key references auth.users(id) on delete cascade,
  intro_completed_at timestamptz,
  intro_skipped      boolean not null default false,
  study_path         text check (study_path in ('trading', 'coding', 'research', 'undecided')),
  hub_theme          text not null default 'dark' check (hub_theme in ('dark', 'campfire')),
  sfx_enabled        boolean not null default false,
  cave_secrets       jsonb not null default '[]'::jsonb,
  badges             jsonb not null default '[]'::jsonb,
  tape_best_streak   int not null default 0,
  placement          jsonb,
  updated_at         timestamptz not null default now()
);

alter table public.user_onboarding enable row level security;

drop policy if exists "users manage own onboarding" on public.user_onboarding;
create policy "users manage own onboarding"
  on public.user_onboarding
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Product Wars 2026: schema. Run on a fresh Supabase project, in file order.

create extension if not exists pgcrypto;

create table public.workshop_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Product Wars 2026 — 7 Industries. 1 Championship.',
  is_active boolean not null default true,
  status text not null default 'setup' check (status in ('setup','running','paused','finished')),
  registration_open boolean not null default false,
  allow_solo_teams boolean not null default false,
  max_teams int not null default 80 check (max_teams between 1 and 300),
  current_round int not null default 0 check (current_round between 0 and 5),
  winners_revealed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_active_session on public.workshop_sessions (is_active) where is_active;

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workshop_sessions(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  name_key text not null,
  topic text not null default 'food' check (topic in ('food','fintech','education','travel','healthcare','marketplace','entertainment')),
  access_code text not null unique,
  is_active boolean not null default true,
  started_at timestamptz,
  shortlisted boolean not null default false,
  presentation_score int not null default 0 check (presentation_score between 0 and 5),
  final_submitted_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index teams_unique_name on public.teams (session_id, name_key) where is_active;
create index teams_session on public.teams (session_id);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  position int not null check (position between 1 and 3),
  name text not null check (char_length(name) between 2 and 60),
  created_at timestamptz not null default now(),
  unique (team_id, position)
);

create table public.team_access_sessions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '24 hours',
  created_at timestamptz not null default now()
);
create index access_sessions_team on public.team_access_sessions (team_id);

create table public.surprise_events (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  topic text,
  title text not null,
  scenario text not null,
  response_options jsonb not null default '[]'::jsonb,
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workshop_sessions(id) on delete cascade,
  number int not null check (number between 1 and 5),
  duration_seconds int not null default 1200 check (duration_seconds between 30 and 7200),
  status text not null default 'pending' check (status in ('pending','active','paused','closed')),
  started_at timestamptz,
  ends_at timestamptz,
  remaining_seconds int,
  event_id uuid references public.surprise_events(id),
  late_team_ids uuid[] not null default '{}',
  unique (session_id, number)
);

create table public.feature_catalogue (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  topic text,
  name text not null,
  coin_cost int not null check (coin_cost > 0),
  sort_order int not null default 0
);

create table public.team_submissions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  round_id uuid not null references public.rounds(id) on delete cascade,
  round_number int not null check (round_number between 1 and 5),
  payload jsonb not null,
  event_snapshot jsonb,
  override_score int,
  override_reason text,
  submitted_at timestamptz not null default now(),
  unique (team_id, round_number)
);
create index submissions_round on public.team_submissions (round_id);

create table public.submission_answers (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.team_submissions(id) on delete cascade,
  position int not null,
  question_key text not null,
  question_text text not null,
  answer_text text not null,
  unique (submission_id, question_key)
);

create table public.selected_features (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.team_submissions(id) on delete cascade,
  feature_id uuid not null references public.feature_catalogue(id),
  coin_cost int not null,
  priority_rank int check (priority_rank between 1 and 3),
  is_first_release boolean not null default false,
  justification text,
  unique (submission_id, feature_id)
);

create table public.evaluation_jobs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.team_submissions(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','processing','evaluated','failed','needs_review')),
  attempts int not null default 0,
  max_attempts int not null default 4,
  run_after timestamptz not null default now(),
  locked_until timestamptz,
  lock_token uuid,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index jobs_queue on public.evaluation_jobs (status, run_after);

-- One row per request sent to Groq: drives the global rate limit and is the evaluation log.
create table public.evaluation_attempts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.evaluation_jobs(id) on delete cascade,
  lock_token uuid not null,
  started_at timestamptz not null default now(),
  outcome text,
  error text,
  cooldown_until timestamptz
);
create index attempts_recent on public.evaluation_attempts (started_at);
create index attempts_cooldown on public.evaluation_attempts (cooldown_until) where cooldown_until is not null;

create table public.ai_evaluations (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.team_submissions(id) on delete cascade,
  is_current boolean not null default true,
  model text not null,
  prompt_version text not null,
  total_score int not null check (total_score >= 0),
  maximum_score int not null check (maximum_score > 0 and total_score <= maximum_score),
  criteria jsonb not null,
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  reasoning_summary text not null,
  needs_manual_review boolean not null default false,
  review_note text,
  retry_count int not null default 0,
  created_at timestamptz not null default now()
);
create unique index one_current_evaluation on public.ai_evaluations (submission_id) where is_current;

create table public.team_scores (
  team_id uuid primary key references public.teams(id) on delete cascade,
  r1 int, r2 int, r3 int, r4 int, r5 int,
  total int not null default 0 check (total between 0 and 100),
  updated_at timestamptz not null default now()
);

create table public.score_audit_logs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  round_number int,
  action text not null,
  old_value int,
  new_value int,
  reason text,
  actor text not null,
  created_at timestamptz not null default now()
);
create index audit_team on public.score_audit_logs (team_id, created_at);

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.game_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.workshop_sessions(id) on delete cascade,
  team_id uuid references public.teams(id) on delete cascade,
  type text not null,
  detail jsonb not null default '{}'::jsonb,
  actor text not null default 'system',
  created_at timestamptz not null default now()
);
create index game_events_session on public.game_events (session_id, created_at);
create index game_events_team on public.game_events (team_id, created_at);
create index game_events_type on public.game_events (type, created_at);

-- Fase 1 (tambah): tabel Learning OS. Idempoten, aman dijalankan ulang.
create table if not exists public.learning_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'Web Dev',
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'completed', 'mastered', 'archived')),
  mastery_level text not null default 'beginner' check (mastery_level in ('beginner', 'intermediate', 'builder', 'architect')),
  priority int2 not null default 2 check (priority in (1, 2, 3)),
  target_date date,
  resource_url text,
  proof_of_work_url text,
  feynman_notes text,
  self_quiz_qa jsonb default '[]'::jsonb,
  review_stage int2 not null default 0,
  next_review_at date,
  total_focus_minutes int4 not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_vault (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  learning_item_id uuid references public.learning_items(id) on delete set null,
  entry_type text not null check (entry_type in ('error_log', 'code_snippet', 'prompt_template', 'resource')),
  category text not null default 'Web Dev',
  title text not null,
  problem_or_context text,
  solution_or_code text not null,
  tags text[] default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.weekly_retros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start_date date not null,
  wins_summary text not null,
  blockers_summary text,
  next_week_focus text not null,
  created_at timestamptz not null default now()
);

alter table public.learning_items enable row level security;
alter table public.learning_vault enable row level security;
alter table public.weekly_retros enable row level security;

drop policy if exists "User kelola learning_items sendiri" on public.learning_items;
create policy "User kelola learning_items sendiri"
  on public.learning_items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "User kelola learning_vault sendiri" on public.learning_vault;
create policy "User kelola learning_vault sendiri"
  on public.learning_vault for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "User kelola weekly_retros sendiri" on public.weekly_retros;
create policy "User kelola weekly_retros sendiri"
  on public.weekly_retros for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists learning_items_user_status_idx on public.learning_items (user_id, status);
create index if not exists learning_items_next_review_idx on public.learning_items (user_id, next_review_at);
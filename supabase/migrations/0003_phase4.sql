create table public.ai_backgrounds (
  id uuid primary key default gen_random_uuid(),
  prompt text not null check (char_length(prompt) between 5 and 1500),
  asset_path text not null unique,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index ai_backgrounds_created_at_idx
  on public.ai_backgrounds (created_at desc);
create index ai_backgrounds_created_by_idx
  on public.ai_backgrounds (created_by);

alter table public.ai_backgrounds enable row level security;

create policy "Team members can view AI backgrounds"
  on public.ai_backgrounds
  for select
  to authenticated
  using ((select public.is_team_member()));

create policy "Team members can save AI backgrounds"
  on public.ai_backgrounds
  for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_team_member())
    and split_part(asset_path, '/', 1) = (select auth.uid())::text
  );

create policy "Owners and admins can delete AI backgrounds"
  on public.ai_backgrounds
  for delete
  to authenticated
  using (
    created_by = (select auth.uid())
    or (select public.is_admin())
  );

grant select, insert, delete on table public.ai_backgrounds to authenticated;

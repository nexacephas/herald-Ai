create table public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  lyrics text not null check (
    char_length(lyrics) between 1 and 30000
    and char_length(btrim(lyrics)) > 0
  ),
  slides jsonb not null default '[]'::jsonb
    check (jsonb_typeof(slides) = 'array'),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_document tsvector generated always as (
    to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(lyrics, ''))
  ) stored
);

create index songs_search_document_idx
  on public.songs using gin (search_document);
create index songs_created_at_idx
  on public.songs (created_at desc);

alter table public.songs enable row level security;

create policy "Team members can view songs"
  on public.songs
  for select
  to authenticated
  using ((select public.is_team_member()));

create policy "Team members can save songs"
  on public.songs
  for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_team_member())
  );

create policy "Song owners and admins can update songs"
  on public.songs
  for update
  to authenticated
  using (
    created_by = (select auth.uid())
    or (select public.is_admin())
  )
  with check (
    created_by = (select auth.uid())
    or (select public.is_admin())
  );

create policy "Song owners and admins can delete songs"
  on public.songs
  for delete
  to authenticated
  using (
    created_by = (select auth.uid())
    or (select public.is_admin())
  );

create table public.designs (
  id uuid primary key default gen_random_uuid(),
  design_type text not null
    check (design_type in ('flyer', 'lyrics', 'verse')),
  title text not null check (char_length(title) between 1 and 160),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  export_path text not null,
  text_path text,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index designs_created_at_idx
  on public.designs (created_at desc);
create index designs_created_by_idx
  on public.designs (created_by);

alter table public.designs enable row level security;

create policy "Team members can view design history"
  on public.designs
  for select
  to authenticated
  using ((select public.is_team_member()));

create policy "Team members can save designs"
  on public.designs
  for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_team_member())
  );

create policy "Design owners and admins can update designs"
  on public.designs
  for update
  to authenticated
  using (
    created_by = (select auth.uid())
    or (select public.is_admin())
  )
  with check (
    created_by = (select auth.uid())
    or (select public.is_admin())
  );

create policy "Design owners and admins can delete designs"
  on public.designs
  for delete
  to authenticated
  using (
    created_by = (select auth.uid())
    or (select public.is_admin())
  );

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'design-assets',
  'design-assets',
  false,
  20971520,
  array['image/png', 'image/jpeg', 'image/webp', 'application/zip', 'text/plain']
)
on conflict (id) do nothing;

create policy "Team members can view design assets"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'design-assets'
    and (select public.is_team_member())
  );

create policy "Team members can upload their design assets"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'design-assets'
    and (select public.is_team_member())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Owners and admins can update design assets"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'design-assets'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  )
  with check (
    bucket_id = 'design-assets'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );

create policy "Owners and admins can delete design assets"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'design-assets'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select public.is_admin())
    )
  );

grant select, insert, update, delete on table public.songs to authenticated;
grant select, insert, update, delete on table public.designs to authenticated;

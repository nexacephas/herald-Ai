create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null default '',
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_team_member() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_team_member() to authenticated;
grant execute on function public.is_admin() to authenticated;

create policy "Profiles are visible to their owner and admins"
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Admins can update profiles"
  on public.profiles
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create or replace function public.handle_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    lower(new.email),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      split_part(new.email, '@', 1)
    )
  )
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_auth_user_profile();

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute procedure public.handle_auth_user_profile();

insert into public.profiles (id, email, display_name)
select
  id,
  lower(email),
  coalesce(
    nullif(raw_user_meta_data ->> 'display_name', ''),
    split_part(email, '@', 1)
  )
from auth.users
where email is not null
on conflict (id) do update
  set email = excluded.email;

create table public.church_settings (
  id boolean primary key default true check (id),
  name text not null default '' check (char_length(name) <= 120),
  logo_path text,
  primary_color text not null default '#173A32'
    check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#D5AA52'
    check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text not null default '#F1E8D2'
    check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  heading_font text not null default 'Georgia',
  body_font text not null default 'Arial',
  service_times jsonb not null default '[]'::jsonb
    check (jsonb_typeof(service_times) = 'array'),
  address text not null default '' check (char_length(address) <= 240),
  social_handles jsonb not null default '{}'::jsonb
    check (jsonb_typeof(social_handles) = 'object'),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create or replace function public.set_church_settings_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_church_settings_updated_at
  before update on public.church_settings
  for each row execute procedure public.set_church_settings_updated_at();

alter table public.church_settings enable row level security;

create policy "Team members can view church settings"
  on public.church_settings
  for select
  to authenticated
  using ((select public.is_team_member()));

create policy "Admins can create church settings"
  on public.church_settings
  for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update church settings"
  on public.church_settings
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'brand-assets',
  'brand-assets',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

create policy "Team members can view brand assets"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'brand-assets'
    and (select public.is_team_member())
  );

create policy "Admins can upload brand assets"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'brand-assets'
    and (select public.is_admin())
  );

create policy "Admins can update brand assets"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'brand-assets'
    and (select public.is_admin())
  )
  with check (
    bucket_id = 'brand-assets'
    and (select public.is_admin())
  );

create policy "Admins can delete brand assets"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'brand-assets'
    and (select public.is_admin())
  );

grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.church_settings to authenticated;

create table if not exists public.nux_catalog (
  id integer primary key check (id = 1),
  revision integer not null check (revision >= 1),
  data jsonb not null
);
alter table public.nux_catalog enable row level security;
revoke all on public.nux_catalog from anon, authenticated;
grant select, insert, update on public.nux_catalog to service_role;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nux-media', 'nux-media', false, 4194304, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "Users update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'display_name', 80), ''))
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user_profile() from public, anon, authenticated;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

insert into storage.buckets (id, name, public)
values ('images', 'images', false)
on conflict do nothing;

drop policy "Admins upload father images" on storage.objects;
drop policy "Admins update father images" on storage.objects;
drop policy "Admins delete father images" on storage.objects;

create policy "Anyone can view site images" on storage.objects for select to anon, authenticated
  using (bucket_id = 'images');
create policy "Upload site images" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'images' and (
      ((storage.foldername(name))[1] = 'fathers' and (select public.has_role((select auth.uid()), 'admin')))
      or ((storage.foldername(name))[1] = 'avatars' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  );
create policy "Update site images" on storage.objects for update to authenticated
  using (
    bucket_id = 'images' and (
      ((storage.foldername(name))[1] = 'fathers' and (select public.has_role((select auth.uid()), 'admin')))
      or ((storage.foldername(name))[1] = 'avatars' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  );
create policy "Delete site images" on storage.objects for delete to authenticated
  using (
    bucket_id = 'images' and (
      ((storage.foldername(name))[1] = 'fathers' and (select public.has_role((select auth.uid()), 'admin')))
      or ((storage.foldername(name))[1] = 'avatars' and (storage.foldername(name))[2] = (select auth.uid())::text)
    )
  );
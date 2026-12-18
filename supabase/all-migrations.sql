-- ===== drizzle/migrations/0000_create_library_schema.sql =====
create type public.app_role as enum ('admin', 'user');
create type public.content_type as enum ('book', 'sermon', 'article', 'meditation', 'quote');

-- Roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Emails that become admins once confirmed (no API access; managed by the project owner)
create table public.admin_emails (email text primary key);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

create or replace function public.grant_admin_on_confirm()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.admin_emails a where lower(a.email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.grant_admin_on_confirm() from public, anon, authenticated;

create trigger on_auth_user_confirmed_grant_admin
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_admin_on_confirm();

-- Topics
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- Fathers
create table public.fathers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  image_url text,
  bio text not null default '',
  life_story text not null default '',
  birth_year integer,
  repose_year integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Contents
create table public.contents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  type public.content_type not null,
  father_id uuid not null references public.fathers(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  source text not null default '',
  source_url text,
  created_at timestamptz not null default now()
);
create index contents_father_id_idx on public.contents (father_id, created_at desc);
create index contents_topic_id_idx on public.contents (topic_id);
create index contents_type_idx on public.contents (type);
create index contents_created_at_idx on public.contents (created_at desc);

-- Favorites
create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  content_id uuid not null references public.contents(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, content_id)
);
create index favorites_content_id_idx on public.favorites (content_id);

grant select on public.topics, public.fathers, public.contents to anon;
grant select, insert, update, delete on public.topics, public.fathers, public.contents to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant all on public.topics, public.fathers, public.contents, public.favorites to service_role;

alter table public.topics enable row level security;
alter table public.fathers enable row level security;
alter table public.contents enable row level security;
alter table public.favorites enable row level security;

create policy "Anyone can read topics" on public.topics for select to anon, authenticated using (true);
create policy "Admins insert topics" on public.topics for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update topics" on public.topics for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete topics" on public.topics for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Anyone can read fathers" on public.fathers for select to anon, authenticated using (true);
create policy "Admins insert fathers" on public.fathers for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update fathers" on public.fathers for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete fathers" on public.fathers for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Anyone can read contents" on public.contents for select to anon, authenticated using (true);
create policy "Admins insert contents" on public.contents for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update contents" on public.contents for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete contents" on public.contents for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Users read own favorites" on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users add own favorites" on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Users remove own favorites" on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

-- Father images: admins manage files in the father-images bucket
create policy "Admins upload father images" on storage.objects for insert to authenticated
  with check (bucket_id = 'father-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update father images" on storage.objects for update to authenticated
  using (bucket_id = 'father-images' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'father-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete father images" on storage.objects for delete to authenticated
  using (bucket_id = 'father-images' and (select public.has_role((select auth.uid()), 'admin')));

-- Seed
insert into public.topics (id, name, slug) values
  ('10000000-0000-0000-0000-000000000001', 'الصلاة', 'prayer'),
  ('10000000-0000-0000-0000-000000000002', 'التوبة', 'repentance'),
  ('10000000-0000-0000-0000-000000000003', 'المحبة', 'love'),
  ('10000000-0000-0000-0000-000000000004', 'الصوم', 'fasting'),
  ('10000000-0000-0000-0000-000000000005', 'الرجاء', 'hope'),
  ('10000000-0000-0000-0000-000000000006', 'الاتضاع', 'humility');

insert into public.fathers (id, slug, name, bio, birth_year, repose_year, sort_order) values
  ('20000000-0000-0000-0000-000000000001', 'pope-shenouda-iii', 'قداسة البابا شنوده الثالث',
   'البابا السابع عشر بعد المئة على كرسي مار مرقس الرسول. عُرف بالتعليم والوعظ والكتابة، وترك مئات العظات والكتب الروحية.', 1923, 2012, 1),
  ('20000000-0000-0000-0000-000000000002', 'matta-el-meskeen', 'القمص متى المسكين',
   'الأب الروحي لدير القديس أنبا مقار ببرية شيهيت. من أبرز الكتّاب الروحيين واللاهوتيين في الكنيسة القبطية المعاصرة.', 1919, 2006, 2),
  ('20000000-0000-0000-0000-000000000003', 'bishoy-kamel', 'القمص بيشوي كامل',
   'كاهن كنيسة مار جرجس بسبورتنج في الإسكندرية. عُرف بمحبته للصليب وخدمته الباذلة للنفوس.', 1931, 1979, 3),
  ('20000000-0000-0000-0000-000000000004', 'tadros-malaty', 'القمص تادرس يعقوب ملطي',
   'كاهن كنيسة مار جرجس بسبورتنج في الإسكندرية. اشتهر بتفاسيره للكتاب المقدس من أقوال الآباء وبكتاباته الآبائية.', 1937, null, 4),
  ('20000000-0000-0000-0000-000000000005', 'luka-sidarous', 'القمص لوقا سيداروس',
   'كاهن كنيسة مار جرجس بسبورتنج في الإسكندرية. عُرف بعظاته وكتاباته الروحية البسيطة والعميقة.', 1940, 2020, 5);

insert into public.contents (title, body, type, father_id, topic_id, source) values
  ('ربنا موجود', '<p>ربنا موجود.</p>', 'quote', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'من أقواله المأثورة'),
  ('كله للخير', '<p>كله للخير.</p>', 'quote', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'من أقواله المأثورة'),
  ('مسيرها تنتهي', '<p>مسيرها تنتهي.</p>', 'quote', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'من أقواله المأثورة'),
  ('عن الصلاة', '<p>الصلاة وقوف القلب في حضرة الله قبل أن تكون كلامًا يُقال.</p>', 'quote', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'نص تجريبي للعرض — غير موثّق'),
  ('عن التوبة', '<p>التوبة رجوع القلب إلى الله بفرح، لا مجرد ندم على ما مضى.</p>', 'quote', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'نص تجريبي للعرض — غير موثّق'),
  ('عن الاتضاع', '<p>الاتضاع هو الباب الذي تدخل منه النعمة إلى النفس.</p>', 'quote', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000006', 'نص تجريبي للعرض — غير موثّق'),
  ('عن الصليب', '<p>الصليب طريق الفرح الحقيقي لمن يحمله بمحبة.</p>', 'quote', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'نص تجريبي للعرض — غير موثّق'),
  ('عن المحبة', '<p>المحبة الحقيقية تبذل ولا تنتظر مقابلًا.</p>', 'quote', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'نص تجريبي للعرض — غير موثّق'),
  ('عن الرجاء', '<p>مع المسيح لا يوجد يأس، بل رجاء يتجدد كل يوم.</p>', 'quote', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', 'نص تجريبي للعرض — غير موثّق'),
  ('عن الكتاب المقدس', '<p>الكتاب المقدس لقاء حي مع الله، لا مجرد معرفة تُحفظ.</p>', 'quote', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 'نص تجريبي للعرض — غير موثّق'),
  ('عن الصوم', '<p>الصوم تدريب للنفس على أن تشبع بالله.</p>', 'quote', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', 'نص تجريبي للعرض — غير موثّق'),
  ('عن محبة الله', '<p>محبة الله تسبق كل توبة وتحتضن كل راجع إليه.</p>', 'quote', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000003', 'نص تجريبي للعرض — غير موثّق'),
  ('عن الصلاة اليومية', '<p>صلاة قصيرة من قلب صادق تفتح أبواب السماء.</p>', 'quote', '20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000001', 'نص تجريبي للعرض — غير موثّق'),
  ('عن التوبة اليومية', '<p>كل يوم جديد هو فرصة جديدة للرجوع إلى حضن الآب.</p>', 'quote', '20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000002', 'نص تجريبي للعرض — غير موثّق'),
  ('عن الاتضاع في الخدمة', '<p>الخادم الحقيقي يختفي ليظهر المسيح.</p>', 'quote', '20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000006', 'نص تجريبي للعرض — غير موثّق');
-- ===== drizzle/migrations/0001_profiles_and_images.sql =====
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
-- ===== drizzle/migrations/0002_create_messages.sql =====
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255),
  kind text NOT NULL CHECK (kind IN ('suggestion', 'correction', 'copyright', 'other')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 3000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_created_at_idx ON public.messages (created_at DESC);

GRANT INSERT ON public.messages TO anon, authenticated;
GRANT SELECT, DELETE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can send a message" ON public.messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (char_length(body) BETWEEN 1 AND 3000 AND char_length(name) BETWEEN 1 AND 100);

CREATE POLICY "Admins read messages" ON public.messages
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins delete messages" ON public.messages
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
-- ===== drizzle/migrations/0003_sync_and_collections.sql =====
-- Bible reader state synced per user (highlights, notes, bookmarks, plan, settings)
CREATE TABLE public.user_bible_state (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  state jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(state) < 500000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Personal collections of contents
CREATE TABLE public.collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX collections_user_idx ON public.collections (user_id);

CREATE TABLE public.collection_items (
  collection_id uuid NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  content_id uuid NOT NULL REFERENCES public.contents(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, content_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_bible_state, public.collections TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.collection_items TO authenticated;
GRANT ALL ON public.user_bible_state, public.collections, public.collection_items TO service_role;

ALTER TABLE public.user_bible_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own bible state" ON public.user_bible_state FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users insert own bible state" ON public.user_bible_state FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users update own bible state" ON public.user_bible_state FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Users read own collections" ON public.collections FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users add own collections" ON public.collections FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users edit own collections" ON public.collections FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users delete own collections" ON public.collections FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users read own collection items" ON public.collection_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY "Users add own collection items" ON public.collection_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY "Users remove own collection items" ON public.collection_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_id AND c.user_id = (SELECT auth.uid())));

-- ===== drizzle/migrations/0004_editor_requests.sql =====
-- Signed-in users ask for edit access; the owner approves or rejects in the admin area.
CREATE TABLE public.editor_requests (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.editor_requests TO authenticated;
GRANT ALL ON public.editor_requests TO service_role;

ALTER TABLE public.editor_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own request" ON public.editor_requests FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users send own pending request" ON public.editor_requests FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'pending'
    AND lower(email) = lower((SELECT auth.jwt() ->> 'email'))
  );
-- Only a pending request can be withdrawn; a rejected one stays so it cannot be resent.
CREATE POLICY "Users withdraw own pending request" ON public.editor_requests FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND status = 'pending');

-- ===== drizzle/migrations/0005_oauth_profile_name.sql =====
-- Google and Facebook send the person's name as full_name or name.
create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      ''
    ), 80)
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- ===== drizzle/migrations/0006_reading_groups.sql =====
-- Reading groups: friends read the same library item together and share progress and notes.
CREATE TABLE public.reading_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  content_id uuid NOT NULL REFERENCES public.contents(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  invite_code text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.group_members (
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX group_members_user_idx ON public.group_members (user_id);

CREATE TABLE public.group_invites (
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(email) AND char_length(email) BETWEEN 3 AND 254),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, email)
);
CREATE INDEX group_invites_email_idx ON public.group_invites (email);

CREATE TABLE public.group_progress (
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  section text NOT NULL CHECK (char_length(section) BETWEEN 1 AND 40),
  done_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id, section)
);

CREATE TABLE public.group_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('comment', 'highlight')),
  section text CHECK (section IS NULL OR char_length(section) <= 40),
  quote text CHECK (quote IS NULL OR char_length(quote) <= 600),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (char_length(body) > 0 OR quote IS NOT NULL)
);
CREATE INDEX group_posts_group_idx ON public.group_posts (group_id, created_at DESC);

-- Helpers run as the table owner so policies can check membership without recursing into RLS.
CREATE FUNCTION public.is_group_member(_group uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.group_members WHERE group_id = _group AND user_id = auth.uid());
$$;

CREATE FUNCTION public.is_group_owner(_group uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.reading_groups WHERE id = _group AND owner_id = auth.uid());
$$;

CREATE FUNCTION public.shares_group_with(_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members a
    JOIN public.group_members b ON a.group_id = b.group_id
    WHERE a.user_id = auth.uid() AND b.user_id = _user
  );
$$;

CREATE FUNCTION public.add_group_owner_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id) VALUES (NEW.id, NEW.owner_id);
  RETURN NEW;
END $$;

CREATE TRIGGER reading_groups_add_owner
  AFTER INSERT ON public.reading_groups
  FOR EACH ROW EXECUTE FUNCTION public.add_group_owner_member();

-- Join through the secret invite link.
CREATE FUNCTION public.join_group_by_code(_code text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE gid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT id INTO gid FROM public.reading_groups WHERE invite_code = _code;
  IF gid IS NULL THEN RAISE EXCEPTION 'Invalid invite'; END IF;
  INSERT INTO public.group_members (group_id, user_id) VALUES (gid, auth.uid())
    ON CONFLICT DO NOTHING;
  RETURN gid;
END $$;

-- Invitations sent to the signed-in user's email.
CREATE FUNCTION public.my_group_invitations()
RETURNS TABLE (group_id uuid, group_name text, content_title text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT g.id, g.name, c.title
  FROM public.group_invites i
  JOIN public.reading_groups g ON g.id = i.group_id
  JOIN public.contents c ON c.id = g.content_id
  WHERE i.email = lower(auth.jwt() ->> 'email');
$$;

CREATE FUNCTION public.accept_group_invitation(_group uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.group_invites
    WHERE group_id = _group AND email = lower(auth.jwt() ->> 'email')
  ) THEN RAISE EXCEPTION 'No invitation'; END IF;
  INSERT INTO public.group_members (group_id, user_id) VALUES (_group, auth.uid())
    ON CONFLICT DO NOTHING;
  DELETE FROM public.group_invites WHERE group_id = _group AND email = lower(auth.jwt() ->> 'email');
END $$;

REVOKE EXECUTE ON FUNCTION
  public.is_group_member(uuid), public.is_group_owner(uuid), public.shares_group_with(uuid),
  public.add_group_owner_member(), public.join_group_by_code(text),
  public.my_group_invitations(), public.accept_group_invitation(uuid)
  FROM public, anon;
GRANT EXECUTE ON FUNCTION
  public.is_group_member(uuid), public.is_group_owner(uuid), public.shares_group_with(uuid),
  public.join_group_by_code(text), public.my_group_invitations(),
  public.accept_group_invitation(uuid)
  TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reading_groups TO authenticated;
GRANT SELECT, DELETE ON public.group_members TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.group_invites, public.group_progress, public.group_posts TO authenticated;
GRANT ALL ON public.reading_groups, public.group_members, public.group_invites,
  public.group_progress, public.group_posts TO service_role;

ALTER TABLE public.reading_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read group" ON public.reading_groups FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR public.is_group_member(id));
CREATE POLICY "Users create own group" ON public.reading_groups FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owner edits group" ON public.reading_groups FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owner deletes group" ON public.reading_groups FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

CREATE POLICY "Members read members" ON public.group_members FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));
CREATE POLICY "Leave group or owner removes member" ON public.group_members FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_group_owner(group_id));

CREATE POLICY "Owner and invitee read invites" ON public.group_invites FOR SELECT TO authenticated
  USING (public.is_group_owner(group_id) OR email = lower((SELECT auth.jwt() ->> 'email')));
CREATE POLICY "Owner invites" ON public.group_invites FOR INSERT TO authenticated
  WITH CHECK (public.is_group_owner(group_id));
CREATE POLICY "Owner or invitee removes invite" ON public.group_invites FOR DELETE TO authenticated
  USING (public.is_group_owner(group_id) OR email = lower((SELECT auth.jwt() ->> 'email')));

CREATE POLICY "Members read progress" ON public.group_progress FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));
CREATE POLICY "Members record own progress" ON public.group_progress FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.is_group_member(group_id));
CREATE POLICY "Members undo own progress" ON public.group_progress FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Members read posts" ON public.group_posts FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));
CREATE POLICY "Members post as themselves" ON public.group_posts FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.is_group_member(group_id));
CREATE POLICY "Author or owner deletes post" ON public.group_posts FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_group_owner(group_id));

-- Group mates can see each other's display name.
CREATE POLICY "Group mates read profiles" ON public.profiles FOR SELECT TO authenticated
  USING (public.shares_group_with(id));

-- ===== drizzle/migrations/0007_group_realtime.sql =====
-- Push new group posts and progress to members instantly; Realtime applies the RLS policies.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'group_posts') THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.group_posts;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'group_progress') THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.group_progress;
    END IF;
  END IF;
END $$;

-- ===== drizzle/migrations/0008_notes_unread_limits.sql =====
-- Personal notes and highlights.
CREATE TABLE public.user_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id uuid NOT NULL REFERENCES public.contents(id) ON DELETE CASCADE,
  quote text CHECK (char_length(quote) <= 600),
  note text CHECK (char_length(note) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (quote IS NOT NULL OR note IS NOT NULL)
);
CREATE INDEX user_notes_user_idx ON public.user_notes (user_id, created_at DESC);
ALTER TABLE public.user_notes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.user_notes TO authenticated;
GRANT ALL ON public.user_notes TO service_role;
CREATE POLICY "Read own notes" ON public.user_notes FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Add own notes" ON public.user_notes FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Delete own notes" ON public.user_notes FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Unread messages per group.
ALTER TABLE public.group_members ADD COLUMN last_read_at timestamptz NOT NULL DEFAULT now();
CREATE FUNCTION public.mark_group_read(_group uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.group_members SET last_read_at = now()
  WHERE group_id = _group AND user_id = auth.uid();
$$;
REVOKE EXECUTE ON FUNCTION public.mark_group_read(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mark_group_read(uuid) TO authenticated;

-- Spam limits: per user for chat, global for the anonymous contact form.
CREATE FUNCTION public.limit_group_posts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.group_posts
      WHERE user_id = NEW.user_id AND created_at > now() - interval '1 minute') >= 30 THEN
    RAISE EXCEPTION 'Too many messages' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER group_posts_rate_limit BEFORE INSERT ON public.group_posts
  FOR EACH ROW EXECUTE FUNCTION public.limit_group_posts();

CREATE FUNCTION public.limit_contact_messages() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.messages WHERE created_at > now() - interval '10 minutes') >= 20 THEN
    RAISE EXCEPTION 'Too many messages' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER messages_rate_limit BEFORE INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.limit_contact_messages();
REVOKE EXECUTE ON FUNCTION public.limit_group_posts(), public.limit_contact_messages() FROM public, anon, authenticated;

-- Client error reports, readable by admins only.
CREATE TABLE public.error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL CHECK (char_length(message) <= 500),
  stack text CHECK (char_length(stack) <= 4000),
  url text CHECK (char_length(url) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.error_logs TO anon, authenticated;
GRANT SELECT, DELETE ON public.error_logs TO authenticated;
GRANT ALL ON public.error_logs TO service_role;
CREATE FUNCTION public.error_log_has_room() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*) < 60 FROM public.error_logs WHERE created_at > now() - interval '1 minute';
$$;
GRANT EXECUTE ON FUNCTION public.error_log_has_room() TO anon, authenticated;
CREATE POLICY "Anyone reports errors" ON public.error_logs FOR INSERT TO anon, authenticated
  WITH CHECK (public.error_log_has_room());
CREATE POLICY "Admins read errors" ON public.error_logs FOR SELECT TO authenticated
  USING ((SELECT has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete errors" ON public.error_logs FOR DELETE TO authenticated
  USING ((SELECT has_role((SELECT auth.uid()), 'admin')));

-- Draft / published.
ALTER TABLE public.contents ADD COLUMN published boolean NOT NULL DEFAULT true;
DROP POLICY "Anyone can read contents" ON public.contents;
-- Anonymous visitors cannot execute has_role, so the draft check lives in a helper they can call.
CREATE FUNCTION public.can_see_drafts() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.has_role(auth.uid(), 'admin'), false);
$$;
GRANT EXECUTE ON FUNCTION public.can_see_drafts() TO anon, authenticated;
CREATE POLICY "Read published contents" ON public.contents FOR SELECT
  USING (published OR public.can_see_drafts());

-- 0009_content_views
-- Public read counters, used by the assistant to answer "most read".
CREATE TABLE public.content_views (
  content_id uuid PRIMARY KEY REFERENCES public.contents(id) ON DELETE CASCADE,
  views bigint NOT NULL DEFAULT 0
);
ALTER TABLE public.content_views ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.content_views TO service_role;

CREATE FUNCTION public.record_content_view(_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.content_views (content_id, views)
  SELECT id, 1 FROM public.contents WHERE id = _id AND published
  ON CONFLICT (content_id) DO UPDATE SET views = public.content_views.views + 1;
$$;

CREATE FUNCTION public.most_read_contents(_type text DEFAULT NULL, _limit int DEFAULT 5)
RETURNS TABLE (content_id uuid, views bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.content_id, v.views
  FROM public.content_views v
  JOIN public.contents c ON c.id = v.content_id
  WHERE c.published AND (_type IS NULL OR c.type::text = _type)
  ORDER BY v.views DESC
  LIMIT LEAST(GREATEST(_limit, 1), 20);
$$;

REVOKE EXECUTE ON FUNCTION public.record_content_view(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.most_read_contents(text, int) FROM public;
GRANT EXECUTE ON FUNCTION public.record_content_view(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.most_read_contents(text, int) TO anon, authenticated;

-- 0010_group_schedule
-- Reading time chosen by the group owner: weekdays (0 = Sunday) and a Cairo-time hour.
ALTER TABLE public.reading_groups
  ADD COLUMN schedule_days smallint[] NOT NULL DEFAULT '{}'
    CHECK (schedule_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[]),
  ADD COLUMN schedule_time text CHECK (schedule_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- 0011_group_call_posts
-- A "call" post rings the group's other members (see IncomingCall) and stays in the chat history.
ALTER TABLE public.group_posts DROP CONSTRAINT group_posts_kind_check;
ALTER TABLE public.group_posts
  ADD CONSTRAINT group_posts_kind_check CHECK (kind IN ('comment', 'highlight', 'call'));

-- 0012_roles
-- Three roles: admin (owner, full access), contributor (adds only) and editor (adds, and edits or
-- deletes only what they added).
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'contributor';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'editor';

ALTER TABLE public.admin_emails ADD COLUMN role text NOT NULL DEFAULT 'admin'
  CHECK (role IN ('admin', 'contributor', 'editor'));

ALTER TABLE public.fathers ADD COLUMN created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.contents ADD COLUMN created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.topics ADD COLUMN created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL;

-- The new enum values are compared as text so this runs in the same transaction that adds them.
CREATE FUNCTION public.has_any_role(_roles text[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role::text = ANY (_roles)
  );
$$;
GRANT EXECUTE ON FUNCTION public.has_any_role(text[]) TO authenticated;

CREATE FUNCTION public.can_add_content() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_any_role(ARRAY['admin', 'contributor', 'editor']);
$$;
GRANT EXECUTE ON FUNCTION public.can_add_content() TO authenticated;

-- Admin: everything. Editor: only rows they created.
CREATE FUNCTION public.can_change_content(_created_by uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_any_role(ARRAY['admin'])
    OR (public.has_any_role(ARRAY['editor']) AND _created_by = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.can_change_content(uuid) TO authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['fathers', 'contents', 'topics'] LOOP
    EXECUTE format('DROP POLICY "Admins insert %1$s" ON public.%1$s', t);
    EXECUTE format('DROP POLICY "Admins update %1$s" ON public.%1$s', t);
    EXECUTE format('DROP POLICY "Admins delete %1$s" ON public.%1$s', t);
    EXECUTE format('CREATE POLICY "Contributors insert %1$s" ON public.%1$s FOR INSERT TO authenticated WITH CHECK ((SELECT public.can_add_content()))', t);
    EXECUTE format('CREATE POLICY "Owners update %1$s" ON public.%1$s FOR UPDATE TO authenticated USING ((SELECT public.can_change_content(created_by))) WITH CHECK ((SELECT public.can_change_content(created_by)))', t);
    EXECUTE format('CREATE POLICY "Owners delete %1$s" ON public.%1$s FOR DELETE TO authenticated USING ((SELECT public.can_change_content(created_by)))', t);
  END LOOP;
END $$;

-- Draft visibility stays with the admin; the author of a draft can still see it.
DROP POLICY "Read published contents" ON public.contents;
CREATE POLICY "Read published contents" ON public.contents FOR SELECT
  USING (published OR public.can_see_drafts() OR created_by = (SELECT auth.uid()));

-- Anyone who can add may upload father images; changing or removing them stays with the admin.
DROP POLICY "Upload site images" ON storage.objects;
CREATE POLICY "Upload site images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'images' AND (
      ((storage.foldername(name))[1] = 'fathers' AND (SELECT public.can_add_content()))
      OR ((storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = (SELECT auth.uid())::text)
    )
  );

CREATE OR REPLACE FUNCTION public.grant_admin_on_confirm()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r text;
BEGIN
  IF new.email_confirmed_at IS NOT NULL THEN
    SELECT a.role INTO r FROM public.admin_emails a WHERE lower(a.email) = lower(new.email);
    IF r IS NOT NULL THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (new.id, r::public.app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  END IF;
  RETURN new;
END $$;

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
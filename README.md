# Coptic Fathers Library

أنشئ موقعاً مسيحياً أرثوذكسياً باللغة العربية بالكامل (واجهة RTL) اسمه "مكتبة الآباء" ، هدفه جمع تراث بعض آباء الكنيسة القبطية المعاصرين في مكان واحد منظم وسهل التصفح.

## الآباء المبدئيين

1. قداسة البابا شنوده الثالث

2. القمص متى المسكين

3. القمص بيشوي كامل

4. القمص تادرس يعقوب ملطي

5. القمص لوقا سيداروس

(لازم أقدر أضيف آباء جدد لاحقاً من لوحة التحكم)

## الصفحات المطلوبة

1. **الصفحة الرئيسية:** عنوان ترحيبي، بحث سريع، قسم "اقتباس اليوم" (يتغير يومياً)، بطاقات للآباء الخمسة، وآخر المحتوى المضاف.

2. **صفحة كل أب:** صورة، نبذة عن حياته، وتبويبات (تابز) للأقسام: كتب | عظات | مقالات | تأملات | أقوال | قصة حياته.

3. **صفحة المحتوى:** عرض نص مريح للقراءة، اسم الأب، التصنيف، المصدر، زر مشاركة، وزر إضافة للمفضلة.

4. **صفحة البحث:** بحث بالكلمات داخل كل المحتوى مع فلاتر (الأب / نوع المحتوى / الموضوع مثل: الصلاة، التوبة، المحبة، الصوم).

5. **صفحة الاقتباسات:** عرض الأقوال في بطاقات جميلة مع إمكانية نسخها أو مشاركتها كصورة.

6. **صفحة عن الموقع:** الهدف + ملاحظة واضحة عن حقوق النشر وأن المحتوى منسوب لأصحابه مع ذكر المصدر.

## قاعدة البيانات (Supabase)

جداول: fathers (الاسم، الصورة، النبذة، سنة الميلاد والنياحة)، contents (العنوان، النص، النوع، father_id، الموضوع، المصدر، رابط المصدر، تاريخ الإضافة)، topics، favorites (للمستخدمين المسجلين).

## لوحة التحكم (للمشرف فقط)

تسجيل دخول بالإيميل، وصلاحية admin لإضافة وتعديل وحذف الآباء والمحتوى، مع محرر نصوص غني.

## التصميم

- هادئ وروحاني: ألوان بيج دافئ، أزرق غامق، ولمسات ذهبية.

- خط عربي مريح للقراءة (مثل Cairo للعناوين و Amiri أو Noto Naskh للنصوص الطويلة).

- زر لتكبير وتصغير الخط، ووضع ليلي (Dark Mode).

- متجاوب بالكامل مع الموبايل (Mobile First) لأن أغلب المستخدمين هيفتحوه من الموبايل.

- لا تستخدم صور عشوائية، استخدم أماكن فارغة (placeholders) للصور.

## ملاحظات مهمة

- ضع محتوى تجريبي قصير جداً (3 اقتباسات لكل أب فقط) لأغراض العرض.

- كل محتوى لازم يظهر معاه اسم الأب والمصدر.

- الكود نظيف ومقسم لمكونات (components) قابلة لإعادة الاستخدام.

## الميزات الموجودة في الموقع (Features)

الموقع عربي بالكامل (RTL) ومصمم للموبايل أولاً. على الموبايل يظهر شريط تنقل سفلي (الرئيسية، الآباء، بحث، الكتاب، المفضلة)، وعلى الكمبيوتر قائمة علوية.

### للزائر (بدون تسجيل)

- **الصفحة الرئيسية** (`/`): آية اليوم، القراءة اليومية، بحث سريع باقتراحات فورية، وبطاقات الآباء.
- **الآباء** (`/fathers`, `/fathers/<slug>`): صفحة لكل أب فيها الصورة والنبذة وتبويبات: كتب، عظات، مقالات، تأملات، أقوال، وقصة حياته.
- **صفحة المحتوى** (`/content/<id>`): نص مريح للقراءة مع اسم الأب والمصدر ورابط المصدر (مثل Google Drive)، فهرس للعناوين، شريط تقدم القراءة، مشاركة، محتوى ذو صلة، وتذكّر مكان التوقف («أكمل القراءة»).
- **المواضيع** (`/topics`, `/topics/<slug>`): تصفح المحتوى حسب الموضوع (الصلاة، التوبة، المحبة، الصوم…).
- **الأقوال** (`/quotes`): بطاقات اقتباسات يمكن نسخها أو مشاركتها كصورة، مع «اقتباس اليوم» الذي يتغير يومياً.
- **البحث** (`/search`): بحث بالكلمات في المحتوى والكتاب المقدس مع فلاتر (الأب، النوع، الموضوع). البحث يتجاهل التشكيل والفروق الإملائية الشائعة في العربية، والاقتراحات تشمل كلمات الكتاب المقدس والآيات وعناوين المكتبة وأسماء الآباء.
- **الكتاب المقدس** (`/bible`): القراءة بالسفر والأصحاح، الانتقال إلى آية محددة، وخطط قراءة (الأناجيل الأربعة، العهد الجديد، المزامير، الأمثال…).
- **الترانيم** (`/songs`): قائمة ترانيم بالتصنيف وصفحة لكل ترنيمة.
- **المساعد الذكي** (زر عائم): يبحث في مكتبة الآباء والكتاب المقدس ويرد بنتائج مع روابطها. يفهم أسئلة مثل «أكثر كتاب بيتقرى» (بحسب عدد مرات القراءة). مع مفتاح `AI_API_KEY` يكتب ملخصاً قصيراً مبنياً فقط على ما وجده.
- **التواصل** (`/contact`) و**عن الموقع** (`/about`): نموذج تواصل محمي (honeypot وتحقق على الخادم)، وصفحة الهدف وحقوق النشر.
- **تحسينات القراءة:** تكبير وتصغير الخط، الوضع الليلي، حفظ أسفار الكتاب المقدس للقراءة بدون إنترنت، `sitemap.xml` وبيانات SEO لكل صفحة.

### للمستخدم المسجل

التسجيل بالإيميل وكلمة المرور (مع استرجاع كلمة المرور)، أو بحساب Google / Facebook.

- **المفضلة** (`/favorites`): حفظ المحتوى والترانيم المفضلة.
- **مجموعاتي** (`/collections`): تنظيم المحتوى في مجموعات خاصة.
- **ملاحظاتي** (`/notes`) و**علاماتي** (`/bible/my`): علامات وتظليل وملاحظات على آيات الكتاب المقدس، تتزامن بين الأجهزة.
- **القراءة الجماعية** (`/groups`): إنشاء مجموعة قراءة لكتاب معين بكود دعوة (`/join/<code>`)، ودردشة مباشرة داخل المجموعة، ومشاركة مقاطع من النص، وعداد للرسائل غير المقروءة.
- **الملف الشخصي** (`/profile`): الاسم والصورة والبيانات.

### لوحة التحكم (`/admin`)

للمشرفين والمحررين فقط (الصلاحية في جدول `user_roles` وقائمة `admin_emails`):

- **الآباء:** إضافة وتعديل وحذف الآباء مع رفع الصور.
- **المحتوى:** نموذج بسيط (الأب، العنوان، المصدر، رابط الكتاب) مع «خيارات إضافية» (النوع، الموضوع، النص بمحرر غني)، واستيراد جماعي CSV/JSON، وحالة مسودة/منشور.
- **الموضوعات:** إضافة وتعديل الموضوعات.
- **الرسائل:** رسائل التواصل الواردة.
- **المحررون:** منح صلاحية التحرير بالإيميل أو الموافقة على طلبات المحررين. **مالك الموقع** (أقدم حساب مشرف) فقط يستطيع سحب الصلاحيات.
- **الإحصائيات:** عدد المسجلين وآخر من دخل وأخطاء الموقع (تحتاج `SUPABASE_SERVICE_ROLE_KEY`).

### الأمان والبنية

- القراءة العامة تمر عبر server functions (`src/lib/library.functions.ts`)، والكتابة للمستخدم المسجل عبر Supabase تحت سياسات RLS.
- كل HTML مخزّن يُنظَّف على الخادم قبل العرض.
- الصور في bucket خاص وتُخدَم عبر `/api/images/*`.
- عدّاد القراءات (`content_views`) يعمل عبر دوال RPC فقط، وتقديره تقريبي.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Local database

The schema and sample data come from `drizzle/migrations`. With Docker running:

```sh
npx supabase start -x vector,logflare,edge-runtime,imgproxy,studio,mailpit,postgres-meta
for f in drizzle/migrations/000*.sql; do docker exec -i supabase_db_svgsaqncpukldwtnjgue psql -U postgres -v ON_ERROR_STOP=1 -q < "$f"; done
docker exec supabase_db_svgsaqncpukldwtnjgue psql -U postgres -c "insert into storage.buckets (id,name,public) values ('images','images',false) on conflict do nothing;"
```

Put the URL and keys from `npx supabase status -o env` in an untracked `.env.local` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and the two `VITE_` equivalents). Restart `npm run dev` to use it; run `npm run db:remote` to switch to the network database in `.env` and `npm run db:local` to come back (restart `npm run dev` after each switch). To point at your own remote project, put its URL and keys in `.env` and apply the files in `drizzle/migrations/` in its SQL editor (`0006_reading_groups.sql` adds the reading-groups tables, `0007_group_realtime.sql` makes the chat live, `0008_notes_unread_limits.sql` adds notes, unread counts, spam limits, error logs and draft/published; Realtime must be running; `0009_content_views.sql` adds the most-read counter).

## Docker

Build the production image with the public Supabase values used by the browser bundle:

```sh
docker build \
	--build-arg VITE_SUPABASE_URL="https://your-project.supabase.co" \
	--build-arg VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
	-t coptic-fathers-library .
```

Run it with the server-side Supabase values supplied at runtime:

```sh
docker run --rm -p 3000:3000 \
	-e SUPABASE_URL="https://your-project.supabase.co" \
	-e SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
	-e SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
	coptic-fathers-library
```

Then open `http://localhost:3000`. Never pass a service-role key as a Docker build argument; it must only be provided at runtime.

## Optional features

Copy `.env.example` and fill only what you need:

- **Contact email alert:** set `RESEND_API_KEY` and `CONTACT_NOTIFY_EMAIL`. Messages are always stored and shown in the admin "الرسائل" tab.
- **AI answers in the assistant:** set `AI_API_KEY` (any OpenAI-compatible API; also `AI_BASE_URL`, `AI_MODEL`). The assistant always searches first (library items and Bible verses); with a key it also writes a short answer grounded only in what it found, citing the passage numbers. Without a key the rule-based assistant is used.
- **Analytics:** set `VITE_ANALYTICS_SRC` and `VITE_ANALYTICS_ID` (Umami-style script).
- **Canonical URLs:** set `VITE_SITE_URL`.

## Importing content

- Contents: admin → المحتوى → «استيراد جماعي» (CSV or JSON, validated before anything is saved).
- Songs: `node scripts/import-songs.mjs songs.csv` (columns `id,title,category,source,lyrics`, lyric lines separated by `|`). Only import texts you have the right to publish.

## Database changes

Schema lives in `drizzle/migrations/`. Apply a new file to your Supabase database with `psql` or the Supabase SQL editor. Migration `0003` adds Bible sync and collections tables.

## Google and Facebook sign-in

The buttons are on `/auth`. They work once the providers are enabled in your Supabase project (dashboard → Authentication → Providers):

1. **Google:** create an OAuth client in Google Cloud Console (type Web). Add Supabase's callback `https://<project>.supabase.co/auth/v1/callback` as an authorized redirect URI, then paste the client ID and secret into Supabase.
2. **Facebook:** create an app in Meta for Developers, add Facebook Login, add the same callback URL, then paste the app ID and secret into Supabase.
3. In Authentication → URL Configuration, set the Site URL to your site address and add it to the redirect URLs.

Locally, fill the keys in `supabase/.env`, set `enabled = true` in `supabase/config.toml`, and run `npx supabase stop && npx supabase start`.

Anyone who signs in this way can use favorites, collections and the Bible highlights and notes immediately. Editing the library still needs the owner's approval.

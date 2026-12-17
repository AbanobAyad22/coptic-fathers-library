# مكتبة الآباء — Coptic Fathers Library

موقع مسيحي أرثوذكسي عربي بالكامل (RTL) يجمع تراث آباء الكنيسة القبطية المعاصرين — كتب وعظات ومقالات وأقوال — مع الكتاب المقدس والترانيم، في مكان واحد منظم وسهل التصفح. مصمم للموبايل أولاً.

الآباء المبدئيون: قداسة البابا شنوده الثالث، القمص متى المسكين، القمص بيشوي كامل، القمص تادرس يعقوب ملطي، القمص لوقا سيداروس. ويمكن إضافة آباء جدد من لوحة التحكم.

## المحتويات

- [الميزات](#الميزات)
- [التقنيات](#التقنيات)
- [التشغيل محلياً](#التشغيل-محلياً)
- [متغيرات البيئة](#متغيرات-البيئة)
- [قاعدة البيانات](#قاعدة-البيانات)
- [النشر](#النشر)
- [استيراد المحتوى](#استيراد-المحتوى)
- [تسجيل الدخول بـ Google و Facebook](#تسجيل-الدخول-بـ-google-و-facebook)
- [الأمان والبنية](#الأمان-والبنية)
- [ملاحظات حقوق النشر](#ملاحظات-حقوق-النشر)

## الميزات

على الموبايل يظهر شريط تنقل سفلي (الرئيسية، الآباء، بحث، الكتاب، المفضلة)، وعلى الكمبيوتر قائمة علوية. يوجد تكبير وتصغير للخط، ووضع ليلي، وخطوط عربية مريحة للقراءة.

### للزائر (بدون تسجيل)

| الميزة              | المسار                        | الوصف                                                                                                                            |
| ------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| الرئيسية            | `/`                           | آية اليوم، القراءة اليومية، بحث سريع باقتراحات فورية، وبطاقات الآباء                                                             |
| الآباء              | `/fathers`, `/fathers/<slug>` | صورة ونبذة وتبويبات: كتب، عظات، مقالات، تأملات، أقوال، قصة حياته                                                                 |
| المحتوى             | `/content/<id>`               | قراءة مريحة، اسم الأب والمصدر ورابطه (مثل Google Drive)، فهرس، شريط تقدم، مشاركة، محتوى ذو صلة، «أكمل القراءة»                   |
| المواضيع            | `/topics`, `/topics/<slug>`   | تصفح المحتوى حسب الموضوع (الصلاة، التوبة، المحبة، الصوم…)                                                                        |
| الأقوال             | `/quotes`                     | بطاقات اقتباسات للنسخ أو المشاركة كصورة، و«اقتباس اليوم» يتغير يومياً                                                             |
| البحث               | `/search`                     | بحث في المحتوى والكتاب المقدس مع فلاتر (الأب، النوع، الموضوع)؛ يتجاهل التشكيل والفروق الإملائية الشائعة                          |
| الكتاب المقدس       | `/bible`                      | قراءة بالسفر والأصحاح، الانتقال لآية محددة، وخطط قراءة (الأناجيل الأربعة، العهد الجديد، المزامير، الأمثال)                       |
| الترانيم            | `/songs`                      | ترانيم بالتصنيف وصفحة لكل ترنيمة                                                                                                 |
| المساعد الذكي       | زر عائم                       | يبحث في المكتبة والكتاب المقدس ويرد بنتائج وروابط، ويجيب عن «أكثر كتاب بيتقرى». مع `AI_API_KEY` يكتب ملخصاً مبنياً فقط على ما وجده |
| التواصل / عن الموقع | `/contact`, `/about`          | نموذج محمي (honeypot وتحقق على الخادم)، وصفحة الهدف وحقوق النشر                                                                  |

وأيضاً: حفظ أسفار الكتاب المقدس للقراءة بدون إنترنت، و`sitemap.xml`، وبيانات SEO لكل صفحة.

### للمستخدم المسجل

التسجيل بالإيميل (مع استرجاع كلمة المرور) أو Google / Facebook.

- **المفضلة** `/favorites`: المحتوى والترانيم المفضلة.
- **مجموعاتي** `/collections`: تنظيم المحتوى في مجموعات خاصة.
- **الملاحظات** `/notes` و`/bible/my`: علامات وتظليل وملاحظات على الآيات.
- **القراءة الجماعية** `/groups`: مجموعة قراءة لكتاب بكود دعوة (`/join/<code>`)، دردشة مباشرة، مشاركة مقاطع، وعداد للرسائل غير المقروءة.
- **الملف الشخصي** `/profile`.

### لوحة التحكم `/admin`

للمشرفين والمحررين فقط (الصلاحية في جدول `user_roles` وقائمة `admin_emails`):

- **الآباء:** إضافة وتعديل وحذف مع رفع الصور.
- **المحتوى:** نموذج بسيط (الأب، العنوان، المصدر، رابط الكتاب) مع «خيارات إضافية» (النوع، الموضوع، النص بمحرر غني)، مسودة/منشور، واستيراد جماعي.
- **الموضوعات** و**الرسائل** (رسائل التواصل).
- **المحررون:** منح الصلاحية بالإيميل أو الموافقة على الطلبات. مالك الموقع (أقدم حساب مشرف) فقط يستطيع سحب الصلاحيات.
- **الإحصائيات:** عدد المسجلين وآخر من دخل وأخطاء الموقع (تحتاج `SUPABASE_SERVICE_ROLE_KEY`).

## التقنيات

- [TanStack Start](https://tanstack.com/start) (React 19 + TanStack Router/Query) مع Vite و Nitro
- Supabase: Postgres، Auth، Storage، Realtime، مع سياسات RLS
- Tailwind CSS v4 ومكونات Radix / shadcn
- Vitest للاختبارات، وESLint وPrettier
- النشر على Cloudflare Workers أو Docker

## التشغيل محلياً

المطلوب Node.js 22 و npm.

```sh
git clone <this-repository-url>
cd coptic-fathers-library
npm install
cp .env.example .env.local   # ثم املأ القيم
npm run dev
```

| الأمر                                    | الوظيفة                                                                    |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`                            | خادم التطوير                                                               |
| `npm run build` / `npm run preview`      | بناء إنتاجي ومعاينته                                                       |
| `npm test`                               | تشغيل الاختبارات                                                           |
| `npm run lint` / `npm run format`        | فحص الكود وتنسيقه                                                          |
| `npm run db:local` / `npm run db:remote` | التبديل بين قاعدة البيانات المحلية والبعيدة (أعد تشغيل `npm run dev` بعده) |

### قاعدة بيانات محلية

الجداول والبيانات التجريبية في `drizzle/migrations`. مع تشغيل Docker:

```sh
npx supabase start -x vector,logflare,edge-runtime,imgproxy,studio,mailpit,postgres-meta
for f in drizzle/migrations/000*.sql; do docker exec -i <db-container> psql -U postgres -v ON_ERROR_STOP=1 -q < "$f"; done
docker exec <db-container> psql -U postgres -c "insert into storage.buckets (id,name,public) values ('images','images',false) on conflict do nothing;"
```

اسم الحاوية (`<db-container>`) يظهر في `docker ps` (يبدأ بـ `supabase_db_`). ضع الروابط والمفاتيح من `npx supabase status -o env` في `.env.local`.

## متغيرات البيئة

انسخ `.env.example` واملأ ما تحتاجه.

| المتغير                                                        | مطلوب                | الوصف                                                                         |
| -------------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------- |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`                     | نعم                  | للخادم                                                                        |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`           | نعم                  | للمتصفح (وقت البناء)                                                          |
| `SUPABASE_SERVICE_ROLE_KEY`                                    | للإحصائيات والمحررين | **سر**: للخادم فقط. لا تضعه بـ `VITE_` ولا كـ build argument                  |
| `VITE_SITE_URL`                                                | موصى به              | عنوان الموقع للروابط الأساسية و`sitemap.xml`                                  |
| `RESEND_API_KEY`, `CONTACT_NOTIFY_EMAIL`, `CONTACT_FROM_EMAIL` | اختياري              | تنبيه بالإيميل عند وصول رسالة تواصل (الرسائل تُحفظ دائماً وتظهر في لوحة التحكم) |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`                        | اختياري              | ردود ذكية في المساعد (أي API متوافق مع OpenAI). بدونها يعمل المساعد بالقواعد  |
| `VITE_ANALYTICS_SRC`, `VITE_ANALYTICS_ID`                      | اختياري              | تحليلات بأسلوب Umami                                                          |

## قاعدة البيانات

المخطط في `drizzle/migrations/` (والملف المجمع `supabase/all-migrations.sql`). لقاعدة Supabase بعيدة نفّذ الملفات بالترتيب في SQL Editor:

| الملف         | المحتوى                                                         |
| ------------- | --------------------------------------------------------------- |
| `0000`        | الآباء والمحتوى والموضوعات والمفضلة والصلاحيات                  |
| `0001`        | الملفات الشخصية والصور                                          |
| `0002`        | رسائل التواصل                                                   |
| `0003`        | مزامنة الكتاب المقدس والمجموعات                                 |
| `0004`        | طلبات المحررين                                                  |
| `0005`        | اسم الملف الشخصي عند الدخول الاجتماعي                           |
| `0006`–`0007` | القراءة الجماعية والدردشة المباشرة (Realtime يجب أن يكون مفعلاً) |
| `0008`        | الملاحظات، غير المقروء، حدود السبام، سجل الأخطاء، مسودة/منشور   |
| `0009`        | عدّاد القراءات لسؤال «أكثر كتاب بيتقرى»                          |

أنشئ أيضاً bucket خاصاً باسم `images` في Storage.

## النشر

### Cloudflare Workers

1. اربط المستودع بـ Cloudflare (Workers Builds). البناء ينتج `.output/server/wrangler.json` تلقائياً، و`keep_vars` مفعّل فلا تُمسح المتغيرات عند كل نشر.
2. متغيرات البناء (Settings → Builds): `VITE_SUPABASE_URL` و`VITE_SUPABASE_PUBLISHABLE_KEY` و`VITE_SITE_URL`.
3. متغيرات التشغيل (Settings → Variables): `SUPABASE_URL` و`SUPABASE_PUBLISHABLE_KEY`، و`SUPABASE_SERVICE_ROLE_KEY` كـ Secret.
4. بديل من الطرفية: `npx wrangler secret put NAME --name coptic-fathers-library`.
5. في Supabase → Authentication → URL Configuration: اضبط Site URL ورابط الموقع في Redirect URLs (مهم لروابط استرجاع كلمة المرور).

### Docker

```sh
docker build \
  --build-arg VITE_SUPABASE_URL="https://your-project.supabase.co" \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
  -t coptic-fathers-library .

docker run --rm -p 3000:3000 \
  -e SUPABASE_URL="https://your-project.supabase.co" \
  -e SUPABASE_PUBLISHABLE_KEY="your-publishable-key" \
  -e SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
  coptic-fathers-library
```

ثم افتح `http://localhost:3000`.

## استيراد المحتوى

- **المحتوى:** لوحة التحكم ← المحتوى ← «استيراد جماعي» (CSV أو JSON، مع تحقق قبل الحفظ).
- **الترانيم:** `node scripts/import-songs.mjs songs.csv` (الأعمدة `id,title,category,source,lyrics`، وأسطر الترنيمة مفصولة بـ `|`). استورد فقط نصوصاً لديك حق نشرها.
- **الكتب والعظات:** يمكن حفظ الملفات على Google Drive (مشاركة «أي شخص لديه الرابط») ووضع الرابط في حقل «رابط الكتاب».

## تسجيل الدخول بـ Google و Facebook

الأزرار في `/auth` وتعمل بعد تفعيل المزوّدين في Supabase (Authentication ← Providers):

1. **Google:** أنشئ OAuth client (Web) في Google Cloud Console، وأضف `https://<project>.supabase.co/auth/v1/callback` كـ redirect URI، ثم ضع الـ client ID والـ secret في Supabase.
2. **Facebook:** أنشئ تطبيقاً في Meta for Developers وفعّل Facebook Login وأضف نفس الـ callback، ثم ضع الـ app ID والـ secret في Supabase.
3. في URL Configuration اضبط Site URL وأضفه إلى Redirect URLs.

محلياً: املأ المفاتيح في `supabase/.env` وفعّل `enabled = true` في `supabase/config.toml` ثم `npx supabase stop && npx supabase start`.

من يدخل بهذه الطريقة يستخدم المفضلة والمجموعات والتظليل فوراً، أما تعديل المكتبة فيحتاج موافقة المالك.

## الأمان والبنية

- القراءة العامة تمر عبر server functions (`src/lib/library.functions.ts`) لأن الصفحات تُرسم على الخادم، والكتابة للمستخدم المسجل عبر Supabase تحت RLS.
- الصلاحيات في `user_roles` وتُفحص بـ `has_role`.
- كل HTML مخزّن يُنظَّف على الخادم (`sanitizeHtml`) قبل العرض.
- الصور في bucket خاص وتُخدَم عبر `/api/images/*`.
- نموذج التواصل يتحقق ويطبّق الـ honeypot على الخادم.
- عدّاد القراءات يعمل عبر دوال RPC فقط، وأرقامه تقريبية.
- لا تضع أي مفتاح سري في المستودع.

## ملاحظات حقوق النشر

المحتوى منسوب لأصحابه مع ذكر المصدر. أضف فقط ما لديك حق نشره، وكل محتوى يُعرض باسم الأب والمصدر.

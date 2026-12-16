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

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://coptic-fathers-library.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7504cd07-563c-412a-97c8-caff377ae9c5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

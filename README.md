# دفتر المقاضي
تطوير: **سلطان المطيري**

موقع يقرأ صور فواتير المقاضي، يحفظها لكل مستخدم، ويقارن الأسعار. فيه لوحة مدير ودعم.

## التشغيل
الواجهة على GitHub Pages، والحسابات وقاعدة البيانات على Supabase، وقراءة الصور عن طريق Gemini.

### 1) Supabase (supabase.com)
1. ادخل بـ **Continue with GitHub** ثم **New project**. اختر أقرب منطقة، واحتفظ بكلمة مرور قاعدة البيانات لنفسك.
2. **SQL Editor** ← الصق محتوى `supabase/schema.sql` ← **Run**.
3. **Edge Functions** ← **Deploy a new function** ← **Via Editor**. الاسم `read-invoice`، الصق محتوى `supabase/functions/read-invoice/index.ts`، ثم Deploy.
4. في إعدادات الدالة أطفئ خيار **Verify JWT** (الدالة تتحقق من المستخدم بنفسها).
5. **Edge Functions ← Secrets**: أضف `GEMINI_API_KEY`.
6. **Project Settings ← API Keys**: انسخ **Project URL** و **publishable key** وحطهم في `config.js`.

### 2) مفتاح Gemini
من aistudio.google.com ← **Get API key**. لا تحطه في ملفات الموقع أبداً.

### 3) رابط الموقع والإيميل
1. GitHub: **Settings ← Pages ← Deploy from a branch ← main / (root)**.
2. Supabase: **Authentication ← URL Configuration**: حط رابط الموقع في **Site URL** وفي **Redirect URLs**.
3. **مهم:** بريد Supabase الافتراضي يرسل فقط لأعضاء المشروع، ورسالتين بالساعة. عشان توصل رسائل التأكيد والاستعادة للناس فعّل **Authentication ← SMTP** بخدمة بريد. أسهلها Gmail: الخادم `smtp.gmail.com`، المنفذ `465`، واسم المستخدم إيميلك، وكلمة المرور **App Password** من حساب قوقل.

### 4) حساب المدير
سجّل في الموقع بإيميلك، ثم شغّل `supabase/make-admin.sql` بعد ما تحط إيميلك. بيظهر لك زر **لوحة المدير**.

## ملاحظات
- كلمات المرور ما يشوفها أحد، حتى المدير. الاستعادة تكون برابط يوصل لإيميل صاحب الحساب.
- قراءة الصور محدودة بـ 30 طلب لكل مستخدم في اليوم (القراءة المزدوجة تحسب طلبين).
- الباقة المجانية في Gemini: قوقل تستخدم المحتوى لتحسين منتجاتها.
- مشروع Supabase المجاني يتوقف مؤقتاً إذا ما أحد استخدمه فترة، وتشغله من لوحتهم.

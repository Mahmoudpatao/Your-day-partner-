# النشر على Cloudflare Pages

| الإعداد | القيمة |
|---|---|
| Project name | `your-day-partner` |
| Production branch | `main` |
| Build command | `npm ci && npm run build` |
| Deploy command | `npx wrangler pages deploy dist` |
| Build output | `dist` (يُقرأ من `wrangler.toml`) |
| `VITE_CORE_BASE_URL` | `https://api.yourdaypartner.com` |
| `VITE_CORE_MODE` | `http` |
| `NODE_VERSION` | `22` |

> **مصدر الإعدادات: `.env.production` في المستودع، لا لوحة Cloudflare.**
> عند وجود `wrangler.toml` لا تقرأ Pages متغيّرات لوحة البناء — سجلّ البناء يقولها
> صراحةً: `Build environment variables: (none found)`. لذلك القيم غير السرية
> (`VITE_CORE_MODE=http` و`VITE_CORE_BASE_URL`) مكتوبة في `.env.production`
> المرفوع مع الكود، وهو خارج `.gitignore` عن قصد. لا تضع فيه أي سر.

## لماذا فشل البناء

Cloudflare رفضت `wrangler.jsonc` لأنه بصيغة Workers لا Pages:

> A Wrangler configuration file was found but it does not appear to be valid.
> Did you mean to use `wrangler.toml` to configure Pages? If so, then make sure
> the file is valid and contains the `pages_build_output_dir` property.

الحل في المستودع: حُذف `wrangler.jsonc` وأُضيف `wrangler.toml` بالخاصية
`pages_build_output_dir`.

## أمر النشر

`npx wrangler pages deploy dist` — لا `npx wrangler deploy`. الأمر الثاني يرفض
مشروع Pages صراحةً:

> It seems that you have run `wrangler deploy` on a Pages project,
> `wrangler pages deploy` should be used instead.

هذا الإعداد في لوحة Cloudflare عند مالك الحساب، لا في المستودع.

## لماذا فشل البناء رغم صحة الحاجز

الحاجز كان صحيحًا، والقيمة كانت غائبة. ولكن `.env.production` وحده لم يكن كافيًا
في أول محاولة: `vite.config.ts` يُقيَّم **قبل** أن يقرأ Vite ملفات `.env`، فكان
الحاجز يرى `process.env` فقط — وهو فارغ على Pages. لذلك يقرأ الحاجز الآن ملفات
`.env` بنفسه (`readDotenvValue`)، بأسبقية Vite: متغيّر مُصدَّر من المضيف أولًا، ثم
`.env.production.local` و`.env.production` و`.env.local` و`.env`.

## حماية البناء

`vite.config.ts` يرفض البناء عندما يكون `CF_PAGES=1` (تضبطه Cloudflare) ولا
يكون الوضع/العنوان مضبوطًا — سواء جاءت القيمة من المضيف أو من `.env.production`. بدون ذلك ينجح البناء وينتج موقعًا يعمل في الوضع المحلي
ويعرض بيانات تجريبية كأنها بيانات المنشأة الحقيقية — يبدو سليمًا وهو خاطئ.

يجب ضبط **الاثنين** معًا:

- `VITE_CORE_MODE=http`
- `VITE_CORE_BASE_URL=https://api.yourdaypartner.com`

`npm run build` محليًا بلا `CF_PAGES` لا يتأثر، فيبقى تطوير الوضع المحلي كما هو.

## الدخول بجوجل: المعرّف في المستودع لا في اللوحة

`VITE_GOOGLE_CLIENT_ID` مكتوب في `.env.production` المرفوع مع الكود، بنفس سبب
`VITE_CORE_*`: عند وجود `wrangler.toml` لا تقرأ Pages متغيّرات اللوحة، فسجل البناء
يقولها صراحةً `Build environment variables: (none found)`. المعرّف **عام** بالتصميم
— Vite يحقنه في الحزمة نصًّا لأن التدفق الضمني في SPA لا يحتاج سرًّا.

القيمة المنشورة:

```
VITE_GOOGLE_CLIENT_ID=459940717561-u9nfs6jtuo18auc5978fqtask0c89d5h.apps.googleusercontent.com
```

يُتحقق منها بثلاث طبقات، بحيث لا يمرّ خطأ صامت:

| الطبقة | ماذا تفحص | مكانها |
|---|---|---|
| حاجز البناء | فارغ/غير مضبوط/شكل خاطئ ⇒ **يفشل البناء** عند `CF_PAGES=1` | `src/core/http/deployRules.ts` |
| فحص الملف | القيمة نفسها في `.env.production` + عدم وجود أقواس | `scripts/check_production_env.mjs` |
| الاختبارات | الزر يختفي بغياب المعرّف، ويظهر بوجوده | `googleAuth.test.ts`, `GoogleSignInButton.test.tsx` |

لماذا حاجز لا تحذير: بناء صحيح بلا معرّف ينتج موقعًا **بلا زر جوجل إطلاقًا** ولا
شيء يبدو معطوبًا — نفس شكل الفشل الصامت الذي أوقفنا البناء بسببه سابقًا في وضع
Core المحلي. لذلك يوقف البناء.

### حالات الزر

| الوضع | المعرّف | ما يظهر |
|---|---|---|
| `http` | موجود | زر «الدخول بجوجل» + الفاصل «أو» |
| `http` | غائب/فارغ | **لا شيء** — لا زر ولا فاصل معلّق بلا شيء |
| `local` | أي قيمة | لا شيء |

الزر على شاشتي الدخول والتسجيل معًا، والنقر يفتح نافذة جوجل ثم يرسل `idToken`
إلى `POST /auth/google`. التجربة في المتصفح (`accounts.google.com/gsi/client`)
هي الشيء الوحيد الذي لا يمكن تشغيله في هذه البيئة؛ ما يمكن إثباته من هنا أن
المعرّف **داخل الحزمة**:

```bash
grep -c "apps.googleusercontent.com" dist/assets/*.js   # يجب أن يكون 1
```

ولو كان المعرّف فارغًا لفشل البناء أصلًا، فلا توجد حزمة تُفحص.

### ما يجب أن يكون مضبوطًا في Google Cloud

Authorised JavaScript origins — الثلاثة، وإلا رفضت جوجل النافذة:

```
https://yourdaypartner.com
https://www.yourdaypartner.com
https://your-day-partner.pages.dev
```

و`YD050` من Core تعني أن **الخدمة** بلا معرّف عميل: عطل نشر، لا خطأ مستخدم.

## الروابط العميقة و F5: 404.html لا _redirects

`public/_redirects` كان يحمل `/*  /index.html  200`. رفضته Pages عند النشر:

```
Found invalid redirect lines: /*  /index.html  200
Infinite loop detected in this rule and has been ignored.
```

قاعدة مُتجاهَلة أسوأ من غيابها: النشر «ينجح»، ثم كل رابط داخلي وكل F5 يعيد 404.

الآن: يُحذف `_redirects` تمامًا، ويُنتج البناء `dist/404.html` **نسخة مطابقة
بايتًا** من `dist/index.html` (خطوة `node scripts/copy_spa_fallback.mjs` بعد
`vite build`). سلوك Pages الموثّق أن يُخدم `404.html` للمسارات غير المطابقة،
فيرسم الراوتر الشاشة الصحيحة وتبقى حالة HTTP صادقة.

للتحقق بعد النشر: افتح `/bookings` ثم اضغط F5. يجب أن تظهر الشاشة نفسها.

## التحقق

`.github/workflows/build.yml` يحاكي نشر Cloudflare حرفيًا: Node 22، `npm ci`، ثم
`npm run build` مع `CF_PAGES=1` وعنوان Core. لو كان هذا أخضر وCloudflare أحمر،
فالفرق في إعدادات اللوحة لا في الكود.

لا تنسَ `CORS_ORIGINS` على خدمة Core: يجب أن يتضمن
`https://your-day-partner.pages.dev` ومعاينات النشر.

## التحقق من الإعداد

```bash
# نفس ما تفعله Pages
CF_PAGES=1 npm ci && CF_PAGES=1 npm run build
# النجاح: ✓ built in … ثم [spa-fallback] dist/404.html ready
#         ومجلد dist به index.html و 404.html و assets — وبلا _redirects
```

للتحقق من أن الحزمة تحمل عنوان Core لا localhost:

```bash
grep -c "localhost:8090" dist/assets/*.js   # يجب أن يكون 0
grep -o "api.yourdaypartner.com" dist/assets/*.js | head -1
```

اسم الحزمة يتغير بتغيّر القيم: تغيير `VITE_CORE_MODE` من `local` إلى `http`
يغيّر بصمة الملف (`index-CabSyCx2.js` مقابل `index-Bt6q7eSo.js`) لأن القيم
تُحقن نصًّا في الحزمة. في Pages، تأكّد أن البصمة في آخر نشر تختلف عن السابق —
هذا دليل أن الإعداد وصل فعلًا.
